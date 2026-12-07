import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter, type RouteRecordRaw } from 'vue-router'

import { adminUser, makeUser } from '@/__tests__/fixtures/user'
import { useAuthStore } from '@/stores/auth'
import { Permission } from '@/types/permissions'
import type { User } from '@/types/user'

import { authGuard } from '../guards'

const Stub = { template: '<div />' }

const testRoutes: RouteRecordRaw[] = [
  { path: '/', component: Stub },
  { path: '/login', component: Stub, meta: { guestOnly: true } },
  { path: '/verify-email', component: Stub, meta: { requiresAuth: true } },
  { path: '/403', component: Stub },
  {
    path: '/app',
    component: Stub,
    meta: { requiresAuth: true, requiresVerified: true },
    children: [
      { path: 'dashboard', component: Stub },
      { path: 'users', component: Stub, meta: { permission: Permission.UsersView } },
    ],
  },
]

async function navigate(path: string, user: User | null) {
  const auth = useAuthStore()
  auth.setUser(user)

  const router = createRouter({ history: createMemoryHistory(), routes: testRoutes })
  router.beforeEach(authGuard)
  await router.push(path)

  return router.currentRoute.value
}

describe('authGuard', () => {
  it('sends guests from protected pages to login with a redirect back', async () => {
    const route = await navigate('/app/dashboard?tab=1', null)

    expect(route.path).toBe('/login')
    expect(route.query.redirect).toBe('/app/dashboard?tab=1')
  })

  it('lets guests open public and guest-only pages', async () => {
    expect((await navigate('/', null)).path).toBe('/')
    expect((await navigate('/login', null)).path).toBe('/login')
  })

  it('sends logged-in users away from guest-only pages', async () => {
    expect((await navigate('/login', makeUser())).path).toBe('/')
  })

  it('sends unverified users to the verify-email page', async () => {
    const route = await navigate('/app/dashboard', makeUser({ email_verified_at: null }))

    expect(route.path).toBe('/verify-email')
  })

  it('lets unverified users reach the verify-email page itself', async () => {
    expect((await navigate('/verify-email', makeUser({ email_verified_at: null }))).path).toBe(
      '/verify-email',
    )
  })

  it('applies parent meta to child routes', async () => {
    expect((await navigate('/app/dashboard', makeUser())).path).toBe('/app/dashboard')
  })

  it('sends users without the permission to /403', async () => {
    expect((await navigate('/app/users', makeUser())).path).toBe('/403')
  })

  it('lets users with the permission through', async () => {
    expect((await navigate('/app/users', adminUser())).path).toBe('/app/users')
  })

  it('loads the user from the API on the first navigation', async () => {
    const { fakeAdapter, restoreAdapter } = await import('@/__tests__/helpers/fakeAdapter')
    fakeAdapter(() => ({ status: 200, data: { data: makeUser() } }))

    const router = createRouter({ history: createMemoryHistory(), routes: testRoutes })
    router.beforeEach(authGuard)
    await router.push('/app/dashboard')

    expect(router.currentRoute.value.path).toBe('/app/dashboard')
    restoreAdapter()
  })

  it('treats an unreachable backend as a guest', async () => {
    const { fakeAdapter, restoreAdapter } = await import('@/__tests__/helpers/fakeAdapter')
    fakeAdapter(() => 'network')

    const router = createRouter({ history: createMemoryHistory(), routes: testRoutes })
    router.beforeEach(authGuard)
    await router.push('/app/dashboard')

    expect(router.currentRoute.value.path).toBe('/login')
    restoreAdapter()
  })
})
