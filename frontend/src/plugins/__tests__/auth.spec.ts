import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { http, resetApiConfig, resetCsrfCookie } from '@/api'
import { fakeAdapter, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'
import { makeUser } from '@/__tests__/fixtures/user'
import { useAuthStore } from '@/stores/auth'

import { setupAuth } from '../auth'

const Stub = { template: '<div />' }

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Stub },
      { path: '/login', component: Stub, meta: { guestOnly: true } },
      { path: '/app/users', component: Stub, meta: { requiresAuth: true } },
    ],
  })
}

beforeEach(() => {
  resetCsrfCookie()
  resetApiConfig()
})

afterEach(() => restoreAdapter())

describe('setupAuth', () => {
  it('installs the auth guard', async () => {
    useAuthStore().setUser(null)
    const router = makeRouter()
    setupAuth(router)

    await router.push('/app/users')

    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('logs out and redirects to login when the session expires', async () => {
    const auth = useAuthStore()
    auth.setUser(makeUser())
    const router = makeRouter()
    setupAuth(router)
    await router.push('/app/users?page=2')

    fakeAdapter(() => ({ status: 401, data: { message: 'Unauthenticated.' } }))
    await http.get('/users').catch(() => undefined)
    await router.isReady()
    await new Promise((resolve) => setTimeout(resolve))

    expect(auth.user).toBeNull()
    expect(router.currentRoute.value.path).toBe('/login')
    expect(router.currentRoute.value.query.redirect).toBe('/app/users?page=2')
  })

  it('ignores 401s while already a guest', async () => {
    useAuthStore().setUser(null)
    const router = makeRouter()
    setupAuth(router)
    await router.push('/')

    fakeAdapter(() => ({ status: 401 }))
    await http.get('/user').catch(() => undefined)

    expect(router.currentRoute.value.path).toBe('/')
  })
})
