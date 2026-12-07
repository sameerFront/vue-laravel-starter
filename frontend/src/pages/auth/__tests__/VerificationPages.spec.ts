import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'vue-sonner'

import { resetCsrfCookie } from '@/api'
import { makeUser } from '@/__tests__/fixtures/user'
import { fakeAdapter, isCsrfCall, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'
import { RESEND_COOLDOWN_SECONDS } from '@/composables/useResendVerification'
import { useAuthStore } from '@/stores/auth'
import { useLocaleStore } from '@/stores/locale'
import type { User } from '@/types/user'

import { mountRoute } from './mountRoute'

const unverified = (): User => makeUser({ email_verified_at: null })

let wrapper: VueWrapper | undefined

async function open(path: string, user: User | null = unverified()) {
  const mounted = await mountRoute(path, user)
  wrapper = mounted.wrapper
  return mounted
}

const resendButton = (w: VueWrapper) => w.get('[data-test="resend-button"]')

// The first lazy route import transforms the page and its dependencies; keep it out of test timeouts.
beforeAll(async () => {
  await Promise.all([import('../VerifyEmailPage.vue'), import('../VerifyEmailConfirmPage.vue')])
}, 30_000)

beforeEach(() => {
  resetCsrfCookie()
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  restoreAdapter()
  vi.useRealTimers()
})

describe('VerifyEmailPage', () => {
  it('tells the user where the link was sent', async () => {
    const { wrapper } = await open('/verify-email')

    expect(wrapper.get('h1').text()).toBe('Verify your email')
    expect(wrapper.get('[data-test="verify-description"]').text()).toBe(
      'We sent a verification link to sara@example.com. Open it to activate your account.',
    )
    expect(resendButton(wrapper).text()).toBe('Resend email')
  })

  it('resends the email, then disables the button for 60 seconds', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const success = vi.spyOn(toast, 'success')
    const calls = fakeAdapter((config) => (isCsrfCall(config) ? { status: 204 } : { status: 202 }))
    const { wrapper } = await open('/verify-email')

    await resendButton(wrapper).trigger('click')
    await flushPromises()

    expect(calls.filter((c) => c.url === '/email/verification-notification')).toHaveLength(1)
    expect(success).toHaveBeenCalledWith('A new verification link is on its way.')
    expect(resendButton(wrapper).attributes('disabled')).toBeDefined()
    expect(resendButton(wrapper).text()).toBe(`Resend in ${RESEND_COOLDOWN_SECONDS}s`)

    await vi.advanceTimersByTimeAsync(1000)
    expect(resendButton(wrapper).text()).toBe('Resend in 59s')

    // A click while cooling down sends nothing.
    await resendButton(wrapper).trigger('click')
    await flushPromises()
    expect(calls.filter((c) => c.url === '/email/verification-notification')).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(59_000)
    expect(resendButton(wrapper).attributes('disabled')).toBeUndefined()
    expect(resendButton(wrapper).text()).toBe('Resend email')
  })

  it('shows throttling (429) as an error without starting the cooldown', async () => {
    fakeAdapter((config) =>
      isCsrfCall(config)
        ? { status: 204 }
        : { status: 429, data: { message: 'Too Many Attempts.' } },
    )
    const { wrapper } = await open('/verify-email')

    await resendButton(wrapper).trigger('click')
    await flushPromises()

    const alert = wrapper.get('[data-test="resend-error"]')
    expect(alert.attributes('role')).toBe('alert')
    expect(alert.text()).toBe('Too Many Attempts.')
    expect(resendButton(wrapper).attributes('disabled')).toBeUndefined()
  })

  it('refreshes the user and goes home when the email turns out to be verified', async () => {
    const info = vi.spyOn(toast, 'info')
    fakeAdapter((config) => {
      if (isCsrfCall(config)) return { status: 204 }
      if (config.url === '/user') return { status: 200, data: { data: makeUser() } }
      return { status: 204 }
    })
    const { wrapper, router } = await open('/verify-email')

    await resendButton(wrapper).trigger('click')
    await flushPromises()

    expect(info).toHaveBeenCalledWith('Your email is already verified.')
    expect(useAuthStore().isVerified).toBe(true)
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('redirects verified users home', async () => {
    const { router } = await open('/verify-email', makeUser())
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/')
  })

  it('logs out and goes to login', async () => {
    const calls = fakeAdapter(() => ({ status: 204 }))
    const { wrapper, router } = await open('/verify-email')

    await wrapper.get('[data-test="logout-button"]').trigger('click')
    await flushPromises()

    expect(calls.some((c) => c.url === '/logout')).toBe(true)
    expect(useAuthStore().user).toBeNull()
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('still goes to login when the logout request fails', async () => {
    fakeAdapter(() => 'network')
    const { wrapper, router } = await open('/verify-email')

    await wrapper.get('[data-test="logout-button"]').trigger('click')
    await flushPromises()

    expect(useAuthStore().user).toBeNull()
    expect(router.currentRoute.value.path).toBe('/login')
  })

  it('renders in Arabic', async () => {
    const { wrapper } = await open('/verify-email')

    await useLocaleStore().setLocale('ar')
    await vi.waitFor(() => expect(wrapper.get('h1').text()).toBe('وثّق بريدك الإلكتروني'))

    expect(document.documentElement.dir).toBe('rtl')
    expect(wrapper.get('[data-test="verify-description"]').text()).toContain(
      'أرسلنا رابط التحقّق إلى sara@example.com',
    )
    expect(resendButton(wrapper).text()).toBe('إعادة إرسال الرسالة')
    expect(wrapper.get('[data-test="logout-button"]').text()).toBe('استخدام حساب آخر')
  })
})

describe('VerifyEmailConfirmPage', () => {
  const rawQuery = 'expires=1767225600&signature=5f3a%2Fb9c'
  const path = `/email/verify/1/abc123?${rawQuery}`

  it('forwards the exact signed query, stores the user and goes home', async () => {
    const success = vi.spyOn(toast, 'success')
    const verified = makeUser()
    const calls = fakeAdapter(() => ({ status: 200, data: { data: verified } }))

    const { router } = await open(path)

    expect(calls[0]?.method).toBe('get')
    expect(calls[0]?.url).toBe(`/email/verify/1/abc123?${rawQuery}`)
    expect(useAuthStore().user).toEqual(verified)
    expect(success).toHaveBeenCalledWith('Your email is verified. Welcome aboard!')
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('shows a loading state while verifying', async () => {
    let release: (() => void) | undefined
    fakeAdapter(() => ({ status: 200, data: { data: makeUser() } }))
    const { http } = await import('@/api')
    const adapter = http.defaults.adapter as (c: unknown) => Promise<unknown>
    http.defaults.adapter = (config) =>
      new Promise((resolve) => {
        release = () => resolve(adapter(config))
      }) as never

    const { wrapper } = await open(path)

    const loading = wrapper.get('[data-test="verify-loading"]')
    expect(loading.attributes('role')).toBe('status')
    expect(loading.text()).toBe('Confirming your email address…')
    release?.()
    await flushPromises()
  })

  it('explains an invalid or expired link (403) and offers a resend', async () => {
    const calls = fakeAdapter((config) => {
      if (isCsrfCall(config)) return { status: 204 }
      if (config.url === '/email/verification-notification') return { status: 202 }
      return { status: 403, data: { message: 'Invalid signature.' } }
    })
    const { wrapper, router } = await open(path)

    expect(wrapper.get('h1').text()).toBe('This link is invalid or has expired')
    expect(wrapper.find('[data-test="verify-invalid"] [role="alert"]').exists()).toBe(true)
    expect(useAuthStore().isVerified).toBe(false)
    expect(router.currentRoute.value.path).toBe('/email/verify/1/abc123')

    await resendButton(wrapper).trigger('click')
    await flushPromises()

    expect(calls.some((c) => c.url === '/email/verification-notification')).toBe(true)
    expect(resendButton(wrapper).attributes('disabled')).toBeDefined()
  })

  it('offers a retry after a network failure', async () => {
    let fail = true
    fakeAdapter(() => (fail ? 'network' : { status: 200, data: { data: makeUser() } }))
    const { wrapper, router } = await open(path)

    expect(wrapper.get('[data-test="verify-error"]').text()).toContain(
      "Can't reach the server. Check your connection and try again.",
    )

    fail = false
    await wrapper.get('[data-test="retry-button"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/')
  })

  it('sends guests to login and keeps the signed link as the redirect', async () => {
    const { router } = await open(path, null)

    expect(router.currentRoute.value.path).toBe('/login')
    expect(router.currentRoute.value.query.redirect).toBe(path)
  })
})
