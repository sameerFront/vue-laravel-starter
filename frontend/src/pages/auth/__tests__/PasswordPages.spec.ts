import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'vue-sonner'

import { resetCsrfCookie } from '@/api'
import { makeUser } from '@/__tests__/fixtures/user'
import { fakeAdapter, isCsrfCall, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'

import { mountRoute } from './mountRoute'

let wrapper: VueWrapper | undefined

async function open(path: string) {
  const mounted = await mountRoute(path)
  wrapper = mounted.wrapper
  return mounted
}

function bodyOf(calls: { url?: string; data?: unknown }[], url: string): unknown {
  const call = calls.find((c) => c.url === url)
  return call ? JSON.parse(call.data as string) : undefined
}

// The first lazy route import transforms the page and its dependencies; keep it out of test timeouts.
beforeAll(async () => {
  await Promise.all([import('../ForgotPasswordPage.vue'), import('../ResetPasswordPage.vue')])
}, 30_000)

beforeEach(() => {
  resetCsrfCookie()
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  restoreAdapter()
})

describe('ForgotPasswordPage', () => {
  it('sends the email and replaces the form with a success state', async () => {
    const calls = fakeAdapter((config) =>
      isCsrfCall(config) ? { status: 204 } : { status: 200, data: { message: 'Sent.' } },
    )
    const { wrapper } = await open('/forgot-password')

    expect(wrapper.get('h1').text()).toBe('Forgot your password?')
    await wrapper.get('[data-test="email-input"]').setValue(' sara@example.com ')
    await wrapper.get('[data-test="forgot-form"]').trigger('submit')
    await flushPromises()

    expect(bodyOf(calls, '/forgot-password')).toEqual({ email: 'sara@example.com' })
    expect(wrapper.find('[data-test="forgot-form"]').exists()).toBe(false)
    const success = wrapper.get('[data-test="forgot-success"]')
    expect(success.text()).toContain(
      "If an account exists for sara@example.com, we've sent a link to reset your password.",
    )
    expect(success.get('[data-test="back-to-login"]').attributes('href')).toBe('/login')
    expect(document.activeElement?.tagName).toBe('H2')

    await success.get('[data-test="try-again"]').trigger('click')
    expect((wrapper.get('[data-test="email-input"]').element as HTMLInputElement).value).toBe('')
  })

  it('prefills the email from the query', async () => {
    const { wrapper } = await open('/forgot-password?email=sara%40example.com')

    expect((wrapper.get('[data-test="email-input"]').element as HTMLInputElement).value).toBe(
      'sara@example.com',
    )
  })

  it('shows throttling (429) as a general error and keeps the form', async () => {
    fakeAdapter((config) =>
      isCsrfCall(config)
        ? { status: 204 }
        : { status: 429, data: { message: 'Please wait before retrying.' } },
    )
    const { wrapper } = await open('/forgot-password')

    await wrapper.get('[data-test="email-input"]').setValue('sara@example.com')
    await wrapper.get('[data-test="forgot-form"]').trigger('submit')
    await flushPromises()

    const alert = wrapper.get('[data-test="form-error"]')
    expect(alert.attributes('role')).toBe('alert')
    expect(alert.text()).toBe('Please wait before retrying.')
    expect(wrapper.find('[data-test="forgot-success"]').exists()).toBe(false)
  })

  it('shows validation errors on the email field', async () => {
    fakeAdapter((config) =>
      isCsrfCall(config)
        ? { status: 204 }
        : {
            status: 422,
            data: { message: 'Invalid.', errors: { email: ['The email must be valid.'] } },
          },
    )
    const { wrapper } = await open('/forgot-password')

    await wrapper.get('[data-test="forgot-form"]').trigger('submit')
    await flushPromises()

    const input = wrapper.get('[data-test="email-input"]')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('#email-error').text()).toBe('The email must be valid.')
  })

  it('is guest-only', async () => {
    const { router } = await mountRoute('/forgot-password', makeUser())
    expect(router.currentRoute.value.path).toBe('/')
  })
})

describe('ResetPasswordPage', () => {
  const path = '/reset-password?token=reset-token&email=sara%40example.com'

  async function fillAndSubmit(wrapper: VueWrapper) {
    await wrapper.get('#password').setValue('new-secret-123')
    await wrapper.get('#password_confirmation').setValue('new-secret-123')
    await wrapper.get('[data-test="reset-form"]').trigger('submit')
    await flushPromises()
  }

  it('posts the token and email from the link, then goes to login with a toast', async () => {
    const success = vi.spyOn(toast, 'success')
    const calls = fakeAdapter((config) =>
      isCsrfCall(config) ? { status: 204 } : { status: 200, data: { message: 'Reset.' } },
    )
    const { wrapper, router } = await open(path)

    const email = wrapper.get('[data-test="email-input"]')
    expect((email.element as HTMLInputElement).value).toBe('sara@example.com')
    expect(email.attributes('readonly')).toBeDefined()
    expect(wrapper.get('#password').attributes('autocomplete')).toBe('new-password')
    expect(wrapper.get('#password_confirmation').attributes('autocomplete')).toBe('new-password')

    await fillAndSubmit(wrapper)

    expect(bodyOf(calls, '/reset-password')).toEqual({
      token: 'reset-token',
      email: 'sara@example.com',
      password: 'new-secret-123',
      password_confirmation: 'new-secret-123',
    })
    expect(success).toHaveBeenCalledWith('Your password has been reset. You can now sign in.')
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('explains a missing token and links to request a new one', async () => {
    const { wrapper } = await open('/reset-password?email=sara%40example.com')

    expect(wrapper.find('[data-test="reset-form"]').exists()).toBe(false)
    expect(wrapper.get('h1').text()).toBe("This reset link isn't complete")
    expect(wrapper.find('[data-test="missing-token"] [role="alert"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="request-new-link"]').attributes('href')).toBe(
      '/forgot-password',
    )
  })

  it('shows an invalid token clearly with a link to request a new one', async () => {
    fakeAdapter((config) =>
      isCsrfCall(config)
        ? { status: 204 }
        : {
            status: 422,
            data: {
              message: 'This password reset token is invalid.',
              errors: { email: ['This password reset token is invalid.'] },
            },
          },
    )
    const { wrapper, router } = await open(path)

    await fillAndSubmit(wrapper)

    const alert = wrapper.get('[data-test="invalid-token"]')
    expect(alert.attributes('role')).toBe('alert')
    expect(alert.text()).toContain("This reset link can't be used")
    expect(alert.text()).toContain('This password reset token is invalid.')
    expect(alert.get('[data-test="request-new-link"]').attributes('href')).toBe(
      '/forgot-password?email=sara@example.com',
    )
    expect(wrapper.find('[data-test="form-error"]').exists()).toBe(false)
    expect(router.currentRoute.value.path).toBe('/reset-password')
  })

  it('shows password validation errors under the field', async () => {
    fakeAdapter((config) =>
      isCsrfCall(config)
        ? { status: 204 }
        : {
            status: 422,
            data: {
              message: 'Invalid.',
              errors: { password: ['The password must be at least 8 characters.'] },
            },
          },
    )
    const { wrapper } = await open(path)

    await fillAndSubmit(wrapper)

    expect(wrapper.get('#password-error').text()).toBe(
      'The password must be at least 8 characters.',
    )
    expect(wrapper.find('[data-test="invalid-token"]').exists()).toBe(false)
  })

  it('lets the user type the email when the link has none', async () => {
    const calls = fakeAdapter((config) =>
      isCsrfCall(config) ? { status: 204 } : { status: 200, data: { message: 'Reset.' } },
    )
    const { wrapper } = await open('/reset-password?token=reset-token')

    const email = wrapper.get('[data-test="email-input"]')
    expect(email.attributes('readonly')).toBeUndefined()
    await email.setValue('sara@example.com')
    await fillAndSubmit(wrapper)

    expect(bodyOf(calls, '/reset-password')).toMatchObject({
      token: 'reset-token',
      email: 'sara@example.com',
    })
  })

  it('shows network failures as a general error', async () => {
    fakeAdapter((config) => (isCsrfCall(config) ? { status: 204 } : 'network'))
    const { wrapper } = await open(path)

    await fillAndSubmit(wrapper)

    expect(wrapper.get('[data-test="form-error"]').text()).toBe(
      "Can't reach the server. Check your connection and try again.",
    )
  })
})
