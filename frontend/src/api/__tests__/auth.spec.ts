import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { authApi, resetCsrfCookie } from '..'
import { makeUser } from '@/__tests__/fixtures/user'
import { fakeAdapter, isCsrfCall, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'

beforeEach(() => {
  resetCsrfCookie()
})

afterEach(() => {
  restoreAdapter()
})

describe('authApi password and verification calls', () => {
  it('posts the email to forgot-password and returns the message', async () => {
    const calls = fakeAdapter((config) =>
      isCsrfCall(config) ? { status: 204 } : { status: 200, data: { message: 'Sent.' } },
    )

    await expect(authApi.forgotPassword('sara@example.com')).resolves.toBe('Sent.')

    const request = calls.find((call) => call.url === '/forgot-password')
    expect(request?.method).toBe('post')
    expect(JSON.parse(request?.data as string)).toEqual({ email: 'sara@example.com' })
  })

  it('posts the reset payload', async () => {
    const calls = fakeAdapter((config) =>
      isCsrfCall(config) ? { status: 204 } : { status: 200, data: { message: 'Reset.' } },
    )
    const payload = {
      token: 'tok',
      email: 'sara@example.com',
      password: 'new-password',
      password_confirmation: 'new-password',
    }

    await expect(authApi.resetPassword(payload)).resolves.toBe('Reset.')

    const request = calls.find((call) => call.url === '/reset-password')
    expect(JSON.parse(request?.data as string)).toEqual(payload)
  })

  it.each([
    [202, 'sent'],
    [204, 'already-verified'],
  ] as const)('maps a %i resend answer to "%s"', async (status, expected) => {
    fakeAdapter((config) => (isCsrfCall(config) ? { status: 204 } : { status }))

    await expect(authApi.resendVerification()).resolves.toBe(expected)
  })

  it('forwards the raw signed query string untouched', async () => {
    const user = makeUser()
    const calls = fakeAdapter(() => ({ status: 200, data: { data: user } }))
    const rawQuery = 'expires=1767225600&signature=ab%2Fcd'

    await expect(authApi.verifyEmail('1', 'abc123', rawQuery)).resolves.toEqual(user)
    expect(calls[0]?.url).toBe(`/email/verify/1/abc123?${rawQuery}`)
    expect(calls[0]?.params).toBeUndefined()
  })

  it('omits the "?" when there is no query', async () => {
    const calls = fakeAdapter(() => ({ status: 200, data: { data: makeUser() } }))

    await authApi.verifyEmail('1', 'abc123', '')

    expect(calls[0]?.url).toBe('/email/verify/1/abc123')
  })
})
