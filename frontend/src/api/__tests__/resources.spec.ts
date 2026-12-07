import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { activityApi, dashboardApi, http, profileApi, resetCsrfCookie, usersApi } from '..'
import { paginated } from '@/__tests__/fixtures/paginated'
import { makeUser } from '@/__tests__/fixtures/user'
import { fakeAdapter, isCsrfCall, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'

beforeEach(() => {
  resetCsrfCookie()
})

afterEach(() => {
  restoreAdapter()
})

/** Full URL the request would hit, query string included. */
const urlOf = (config: Parameters<typeof http.getUri>[0]) => decodeURIComponent(http.getUri(config))

describe('usersApi', () => {
  it('lists users with nested filters serialized for Laravel', async () => {
    const page = paginated([makeUser()])
    const calls = fakeAdapter(() => ({ status: 200, data: page }))

    await expect(
      usersApi.list({
        search: 'sara',
        sort: '-name',
        page: 2,
        filter: { role: 'admin', verified: true },
      }),
    ).resolves.toEqual(page)

    expect(urlOf(calls[0]!)).toBe(
      '/api/users?search=sara&sort=-name&page=2&filter[role]=admin&filter[verified]=true',
    )
  })

  it('creates, updates, shows and deletes a user', async () => {
    const user = makeUser({ id: 7 })
    const calls = fakeAdapter((config) =>
      isCsrfCall(config)
        ? { status: 204 }
        : config.method === 'delete'
          ? { status: 204 }
          : { status: 200, data: { data: user } },
    )

    await expect(usersApi.get(7)).resolves.toEqual(user)
    await expect(
      usersApi.create({
        name: 'Sara',
        email: 'sara@example.com',
        password: 'password123',
        password_confirmation: 'password123',
        role: 'user',
      }),
    ).resolves.toEqual(user)
    await expect(
      usersApi.update(7, { name: 'Sara', email: 'sara@example.com', role: 'manager' }),
    ).resolves.toEqual(user)
    await expect(usersApi.remove(7)).resolves.toBeUndefined()

    const api = calls.filter((call) => !isCsrfCall(call)).map((c) => `${c.method} ${c.url}`)
    expect(api).toEqual(['get /users/7', 'post /users', 'put /users/7', 'delete /users/7'])
  })
})

describe('activityApi', () => {
  it('lists activity with an event filter', async () => {
    const calls = fakeAdapter(() => ({ status: 200, data: paginated([]) }))

    await activityApi.list({ page: 3, filter: { event: 'login' } })

    expect(urlOf(calls[0]!)).toBe('/api/activity?page=3&filter[event]=login')
  })
})

describe('dashboardApi', () => {
  it('unwraps the stats payload', async () => {
    const stats = { total_users: 3 }
    const calls = fakeAdapter(() => ({ status: 200, data: { data: stats } }))

    await expect(dashboardApi.stats()).resolves.toEqual(stats)
    expect(calls[0]?.url).toBe('/dashboard/stats')
  })
})

describe('profileApi', () => {
  it('updates the profile and password', async () => {
    const user = makeUser()
    const calls = fakeAdapter((config) =>
      isCsrfCall(config) || config.url === '/profile/password'
        ? { status: 204 }
        : { status: 200, data: { data: user } },
    )

    await expect(profileApi.update({ name: 'Sara', email: 'sara@example.com' })).resolves.toEqual(
      user,
    )
    await expect(
      profileApi.updatePassword({
        current_password: 'old-password',
        password: 'new-password',
        password_confirmation: 'new-password',
      }),
    ).resolves.toBeUndefined()

    const api = calls.filter((call) => !isCsrfCall(call)).map((c) => `${c.method} ${c.url}`)
    expect(api).toEqual(['put /profile', 'put /profile/password'])
  })

  it('uploads the avatar as multipart form data and removes it', async () => {
    const user = makeUser({ avatar_url: '/storage/avatars/1.png' })
    const calls = fakeAdapter((config) =>
      isCsrfCall(config) ? { status: 204 } : { status: 200, data: { data: user } },
    )
    const file = new File(['png'], 'me.png', { type: 'image/png' })

    await expect(profileApi.uploadAvatar(file)).resolves.toEqual(user)
    await expect(profileApi.removeAvatar()).resolves.toEqual(user)

    const [upload, remove] = calls.filter((call) => !isCsrfCall(call))
    expect(upload?.method).toBe('post')
    expect(upload?.url).toBe('/profile/avatar')
    expect(upload?.data).toBeInstanceOf(FormData)
    expect((upload!.data as FormData).get('avatar')).toBe(file)
    expect(remove?.method).toBe('delete')
  })
})
