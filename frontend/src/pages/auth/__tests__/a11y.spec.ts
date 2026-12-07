import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { makeUser } from '@/__tests__/fixtures/user'
import { axe } from '@/__tests__/helpers/axe'
import { fakeAdapter, isCsrfCall, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'
import { resetCsrfCookie } from '@/api'
import { useLocaleStore } from '@/stores/locale'

import LoginPage from '../LoginPage.vue'
import RegisterPage from '../RegisterPage.vue'
import { mountPage } from './mountPage'
import { mountRoute } from './mountRoute'

vi.mock('vue-sonner', () => ({
  toast: {
    success: vi.fn<(message: string) => void>(),
    info: vi.fn<(message: string) => void>(),
    error: vi.fn<(message: string) => void>(),
  },
}))

let wrapper: VueWrapper | undefined

// The first lazy route import transforms the page and its dependencies; keep it out of test timeouts.
beforeAll(async () => {
  await Promise.all([
    import('../ForgotPasswordPage.vue'),
    import('../ResetPasswordPage.vue'),
    import('../VerifyEmailPage.vue'),
    import('../VerifyEmailConfirmPage.vue'),
  ])
}, 30_000)

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  restoreAdapter()
  resetCsrfCookie()
  vi.unstubAllEnvs()
  document.body.innerHTML = ''
})

/** Every validation error from a 422 on all fields of a form. */
function rejectWith(errors: Record<string, string[]>) {
  fakeAdapter((config) =>
    isCsrfCall(config) ? { status: 204 } : { status: 422, data: { message: 'Invalid.', errors } },
  )
}

async function submit(form: string) {
  await wrapper!.get(form).trigger('submit')
  await flushPromises()
}

describe('auth pages accessibility', () => {
  it('login: has no violations, with the demo accounts and with errors', async () => {
    vi.stubEnv('VITE_SHOW_DEMO_ACCOUNTS', 'true')
    ;({ wrapper } = await mountPage(LoginPage, '/login'))
    expect(await axe(document.body)).toHaveNoViolations()

    rejectWith({ email: ['These credentials do not match our records.'] })
    await submit('form')
    expect(wrapper.find('#email-error').exists()).toBe(true)
    expect(await axe(document.body)).toHaveNoViolations()
  })

  it('register: has no violations, with errors and in Arabic', async () => {
    ;({ wrapper } = await mountPage(RegisterPage, '/register'))
    expect(await axe(document.body)).toHaveNoViolations()

    rejectWith({ name: ['Required.'], email: ['Taken.'], password: ['Too short.'] })
    await submit('form')
    expect(wrapper.find('#password-error').exists()).toBe(true)
    expect(await axe(document.body)).toHaveNoViolations()

    await useLocaleStore().setLocale('ar')
    expect(await axe(document.body)).toHaveNoViolations()
  })

  it('forgot password: has no violations in the form and success states', async () => {
    fakeAdapter((config) =>
      isCsrfCall(config) ? { status: 204 } : { status: 200, data: { message: 'Sent.' } },
    )
    ;({ wrapper } = await mountRoute('/forgot-password'))
    expect(await axe(document.body)).toHaveNoViolations()

    await wrapper.get('[data-test="email-input"]').setValue('sara@example.com')
    await submit('[data-test="forgot-form"]')
    expect(wrapper.find('[data-test="forgot-success"]').exists()).toBe(true)
    expect(await axe(document.body)).toHaveNoViolations()
  })

  it('reset password: has no violations with and without a token', async () => {
    ;({ wrapper } = await mountRoute('/reset-password'))
    expect(wrapper.find('[data-test="missing-token"]').exists()).toBe(true)
    expect(await axe(document.body)).toHaveNoViolations()
    wrapper.unmount()

    ;({ wrapper } = await mountRoute('/reset-password?token=abc&email=sara%40example.com'))
    expect(await axe(document.body)).toHaveNoViolations()

    rejectWith({ password: ['Too short.'] })
    await submit('[data-test="reset-form"]')
    expect(await axe(document.body)).toHaveNoViolations()
  })

  it('verify email notice: has no violations', async () => {
    ;({ wrapper } = await mountRoute('/verify-email', makeUser({ email_verified_at: null })))
    expect(wrapper.find('[data-test="verify-notice"]').exists()).toBe(true)
    expect(await axe(document.body)).toHaveNoViolations()
  })

  it('verify email confirm: has no violations when the link is invalid', async () => {
    fakeAdapter((config) => (isCsrfCall(config) ? { status: 204 } : { status: 403, data: {} }))
    ;({ wrapper } = await mountRoute(
      '/email/verify/1/hash?expires=1&signature=x',
      makeUser({ email_verified_at: null }),
    ))
    expect(wrapper.find('[data-test="verify-invalid"]').exists()).toBe(true)
    expect(await axe(document.body)).toHaveNoViolations()
  })
})
