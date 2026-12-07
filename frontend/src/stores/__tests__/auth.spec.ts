import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { NetworkError, resetApiConfig, resetCsrfCookie } from '@/api'
import { fakeAdapter, isCsrfCall, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'
import { adminUser, makeUser } from '@/__tests__/fixtures/user'
import { Permission, Role } from '@/types/permissions'

import { useAuthStore } from '../auth'

beforeEach(() => {
  resetCsrfCookie()
  resetApiConfig()
})

afterEach(() => restoreAdapter())

describe('useAuthStore', () => {
  it('starts as a guest that has not loaded yet', () => {
    const auth = useAuthStore()

    expect(auth.user).toBeNull()
    expect(auth.loaded).toBe(false)
    expect(auth.isAuthenticated).toBe(false)
    expect(auth.isVerified).toBe(false)
  })

  it('loads the current user', async () => {
    fakeAdapter(() => ({ status: 200, data: { data: makeUser() } }))
    const auth = useAuthStore()

    await auth.fetchUser()

    expect(auth.user?.email).toBe('sara@example.com')
    expect(auth.isAuthenticated).toBe(true)
    expect(auth.isVerified).toBe(true)
    expect(auth.loaded).toBe(true)
  })

  it('treats 401 as a guest', async () => {
    fakeAdapter(() => ({ status: 401, data: { message: 'Unauthenticated.' } }))
    const auth = useAuthStore()

    await auth.fetchUser()

    expect(auth.user).toBeNull()
    expect(auth.loaded).toBe(true)
  })

  it('rethrows other failures but still marks itself loaded', async () => {
    fakeAdapter(() => 'network')
    const auth = useAuthStore()

    await expect(auth.fetchUser()).rejects.toBeInstanceOf(NetworkError)
    expect(auth.user).toBeNull()
    expect(auth.loaded).toBe(true)
  })

  it('asks the API only once for concurrent and later ensureLoaded calls', async () => {
    const calls = fakeAdapter(() => ({ status: 200, data: { data: makeUser() } }))
    const auth = useAuthStore()

    await Promise.all([auth.ensureLoaded(), auth.ensureLoaded()])
    await auth.ensureLoaded()

    expect(calls.filter((c) => c.url === '/user')).toHaveLength(1)
  })

  it('logs in and stores the returned user', async () => {
    const calls = fakeAdapter((config) =>
      isCsrfCall(config) ? { status: 204 } : { status: 200, data: { data: makeUser() } },
    )
    const auth = useAuthStore()

    const user = await auth.login({ email: 'sara@example.com', password: 'secret' })

    expect(user.id).toBe(1)
    expect(auth.isAuthenticated).toBe(true)
    const login = calls.find((c) => c.url === '/login')
    expect(JSON.parse(login?.data as string)).toEqual({
      email: 'sara@example.com',
      password: 'secret',
    })
  })

  it('registers and stores the returned user', async () => {
    fakeAdapter((config) =>
      isCsrfCall(config)
        ? { status: 204 }
        : { status: 201, data: { data: makeUser({ email_verified_at: null }) } },
    )
    const auth = useAuthStore()

    await auth.register({
      name: 'Sara',
      email: 'sara@example.com',
      password: 'password123',
      password_confirmation: 'password123',
    })

    expect(auth.isAuthenticated).toBe(true)
    expect(auth.isVerified).toBe(false)
  })

  it('logs out and fetches a fresh CSRF cookie before the next login', async () => {
    const calls = fakeAdapter((config) => {
      if (isCsrfCall(config) || config.url === '/logout') return { status: 204 }
      return { status: 200, data: { data: makeUser() } }
    })
    const auth = useAuthStore()
    auth.setUser(makeUser())

    await auth.logout()
    expect(auth.user).toBeNull()

    await auth.login({ email: 'sara@example.com', password: 'secret' })
    expect(calls.map((c) => c.url)).toEqual([
      '/sanctum/csrf-cookie',
      '/logout',
      '/sanctum/csrf-cookie',
      '/login',
    ])
  })

  it('clears the user even when the logout request fails', async () => {
    fakeAdapter((config) => (isCsrfCall(config) ? { status: 204 } : 'network'))
    const auth = useAuthStore()
    auth.setUser(makeUser())

    await expect(auth.logout()).rejects.toBeInstanceOf(NetworkError)
    expect(auth.user).toBeNull()
  })

  it('checks permissions and roles from the API payload', () => {
    const auth = useAuthStore()
    expect(auth.can(Permission.DashboardView)).toBe(false)

    auth.setUser(makeUser())
    expect(auth.can(Permission.DashboardView)).toBe(true)
    expect(auth.can(Permission.UsersDelete)).toBe(false)
    expect(auth.hasRole(Role.User)).toBe(true)
    expect(auth.hasRole(Role.Admin)).toBe(false)

    auth.setUser(adminUser())
    expect(auth.can(Permission.UsersDelete)).toBe(true)
    expect(auth.hasRole(Role.Admin)).toBe(true)
  })
})
