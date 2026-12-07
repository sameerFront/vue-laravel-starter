import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { fakeAdapter, isCsrfCall, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'
import { makeUser } from '@/__tests__/fixtures/user'
import { http, resetCsrfCookie } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useLocaleStore } from '@/stores/locale'

import LoginPage from '../LoginPage.vue'
import { bodyOf, mountPage } from './mountPage'

const toast = vi.hoisted(() => ({ success: vi.fn<(message: string) => void>() }))
vi.mock('vue-sonner', () => ({ toast }))

const user = makeUser()

function replyWith(status: number, data?: unknown) {
  return fakeAdapter((config) => {
    if (isCsrfCall(config)) return { status: 204 }
    return { status, data }
  })
}

async function fillAndSubmit(wrapper: VueWrapper, email = 'sara@example.com', password = 'secret') {
  await wrapper.get('#email').setValue(email)
  await wrapper.get('#password').setValue(password)
  await wrapper.get('form').trigger('submit')
  await flushPromises()
}

afterEach(() => {
  restoreAdapter()
  resetCsrfCookie()
  vi.unstubAllEnvs()
  toast.success.mockReset()
  document.body.innerHTML = ''
})

describe('LoginPage', () => {
  it('renders an accessible form', async () => {
    const { wrapper } = await mountPage(LoginPage, '/login')

    expect(wrapper.get('h1').text()).toBe('Welcome back')
    const email = wrapper.get('#email')
    expect(email.attributes('type')).toBe('email')
    expect(email.attributes('autocomplete')).toBe('email')
    expect(wrapper.get('#password').attributes('autocomplete')).toBe('current-password')
    expect(wrapper.get('label[for="email"]').text()).toBe('Email')
    expect(wrapper.get('[data-test="remember"]').element.closest('label')?.textContent).toContain(
      'Remember me',
    )
    expect(wrapper.get('[data-test="forgot-password"]').attributes('href')).toBe('/forgot-password')
    expect(wrapper.get('[data-test="register-link"]').attributes('href')).toBe('/register')
  })

  it('logs in, shows a welcome toast and goes to the safe redirect', async () => {
    const calls = replyWith(200, { data: user })
    const { wrapper, router } = await mountPage(LoginPage, '/login?redirect=/app/users')

    await fillAndSubmit(wrapper)

    const login = calls.find((c) => c.url === '/login')
    expect(login && bodyOf(login)).toEqual({
      email: 'sara@example.com',
      password: 'secret',
      remember: false,
    })
    expect(useAuthStore().user).toEqual(user)
    expect(toast.success).toHaveBeenCalledWith('Welcome back, Sara Ahmed!')
    await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/app/users'))
  })

  it('ignores an unsafe redirect', async () => {
    replyWith(200, { data: user })
    const { wrapper, router } = await mountPage(LoginPage, '/login?redirect=//evil.test')

    await fillAndSubmit(wrapper)

    await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/'))
  })

  it('sends the remember-me choice', async () => {
    const calls = replyWith(200, { data: user })
    const { wrapper } = await mountPage(LoginPage, '/login')

    await wrapper.get('[data-test="remember"]').setValue(true)
    await fillAndSubmit(wrapper)

    const login = calls.find((c) => c.url === '/login')
    expect(login && bodyOf(login).remember).toBe(true)
  })

  it('shows a 422 message under the email field and clears it on edit', async () => {
    replyWith(422, {
      message: 'These credentials do not match our records.',
      errors: { email: ['These credentials do not match our records.'] },
    })
    const { wrapper, router } = await mountPage(LoginPage, '/login')

    await fillAndSubmit(wrapper)

    const email = wrapper.get('#email')
    expect(email.attributes('aria-invalid')).toBe('true')
    expect(email.attributes('aria-describedby')).toBe('email-error')
    expect(wrapper.get('#email-error').text()).toBe('These credentials do not match our records.')
    expect(wrapper.find('[data-test="general-error"]').exists()).toBe(false)
    expect(router.currentRoute.value.path).toBe('/login')

    await email.setValue('sara@example.org')
    expect(wrapper.find('#email-error').exists()).toBe(false)
    expect(email.attributes('aria-invalid')).toBeUndefined()
  })

  it('shows throttling errors in the alert box', async () => {
    replyWith(429, { message: 'Too many login attempts. Please try again in 60 seconds.' })
    const { wrapper } = await mountPage(LoginPage, '/login')

    await fillAndSubmit(wrapper)

    const alert = wrapper.get('[data-test="general-error"]')
    expect(alert.attributes('role')).toBe('alert')
    expect(alert.text()).toBe('Too many login attempts. Please try again in 60 seconds.')
  })

  it('disables the submit button and shows a spinner while processing', async () => {
    let respond: (value: unknown) => void = () => {}
    http.defaults.adapter = (config) =>
      new Promise((resolve) => {
        const reply = { data: isCsrfCall(config) ? {} : { data: user }, status: 200 }
        const send = () => resolve({ ...reply, statusText: '', headers: {}, config })
        if (isCsrfCall(config)) send()
        else respond = send
      })
    const { wrapper } = await mountPage(LoginPage, '/login')

    await fillAndSubmit(wrapper)

    const button = wrapper.get('[data-test="submit"]')
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.text()).toBe('Signing in…')
    expect(wrapper.find('[data-test="spinner"]').exists()).toBe(true)
    expect(wrapper.get('form').attributes('aria-busy')).toBe('true')

    respond(undefined)
    await flushPromises()
    expect(button.attributes('disabled')).toBeUndefined()
    expect(wrapper.find('[data-test="spinner"]').exists()).toBe(false)
  })

  it('fills a demo account when the demo flag is on', async () => {
    vi.stubEnv('VITE_SHOW_DEMO_ACCOUNTS', 'true')
    const { wrapper } = await mountPage(LoginPage, '/login')

    const manager = wrapper.get('[data-test="demo-manager"]')
    expect(manager.attributes('aria-label')).toBe('Fill in the Manager demo account')
    await manager.trigger('click')

    expect((wrapper.get('#email').element as HTMLInputElement).value).toBe('manager@example.com')
    expect((wrapper.get('#password').element as HTMLInputElement).value).toBe('password')

    await wrapper.get('[data-test="demo-admin"]').trigger('click')
    expect((wrapper.get('#email').element as HTMLInputElement).value).toBe('admin@example.com')
    expect(wrapper.find('[data-test="demo-user"]').exists()).toBe(true)
  })

  it('hides the demo accounts when the flag is off', async () => {
    vi.stubEnv('VITE_SHOW_DEMO_ACCOUNTS', 'false')
    const { wrapper } = await mountPage(LoginPage, '/login')

    expect(wrapper.find('[data-test="demo-accounts"]').exists()).toBe(false)
  })

  it('renders in Arabic', async () => {
    await useLocaleStore().setLocale('ar')
    const { wrapper } = await mountPage(LoginPage, '/login')

    await vi.waitFor(() => expect(wrapper.get('h1').text()).toBe('مرحبًا بعودتك'))
    expect(wrapper.get('label[for="email"]').text()).toBe('البريد الإلكتروني')
    expect(wrapper.get('[data-test="submit"]').text()).toBe('تسجيل الدخول')
  })
})
