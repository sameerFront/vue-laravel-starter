import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { fakeAdapter, isCsrfCall, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'
import { makeUser } from '@/__tests__/fixtures/user'
import { resetCsrfCookie } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useLocaleStore } from '@/stores/locale'

import RegisterPage from '../RegisterPage.vue'
import { bodyOf, mountPage } from './mountPage'

const toast = vi.hoisted(() => ({ success: vi.fn<(message: string) => void>() }))
vi.mock('vue-sonner', () => ({ toast }))

function replyWith(status: number, data?: unknown) {
  return fakeAdapter((config) => {
    if (isCsrfCall(config)) return { status: 204 }
    return { status, data }
  })
}

async function fillAndSubmit(wrapper: VueWrapper) {
  await wrapper.get('#name').setValue('Sara Ahmed')
  await wrapper.get('#email').setValue('sara@example.com')
  await wrapper.get('#password').setValue('secret-password')
  await wrapper.get('#password_confirmation').setValue('secret-password')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
}

afterEach(() => {
  restoreAdapter()
  resetCsrfCookie()
  toast.success.mockReset()
  document.body.innerHTML = ''
})

describe('RegisterPage', () => {
  it('renders the fields with the right autocomplete hints', async () => {
    const { wrapper } = await mountPage(RegisterPage, '/register')

    expect(wrapper.get('h1').text()).toBe('Create an account')
    expect(wrapper.get('#name').attributes('autocomplete')).toBe('name')
    expect(wrapper.get('#email').attributes('autocomplete')).toBe('email')
    expect(wrapper.get('#password').attributes('autocomplete')).toBe('new-password')
    expect(wrapper.get('#password').attributes('aria-describedby')).toBe('password-description')
    expect(wrapper.get('#password-description').text()).toBe('At least 8 characters.')
    expect(wrapper.get('#password_confirmation').attributes('autocomplete')).toBe('new-password')
    expect(wrapper.get('[data-test="login-link"]').attributes('href')).toBe('/login')
  })

  it('shows the password hint with the minimum length in the locale digits', async () => {
    const { wrapper } = await mountPage(RegisterPage, '/register')
    expect(wrapper.get('#password-description').text()).toBe('At least 8 characters.')

    await useLocaleStore().setLocale('ar')
    expect(wrapper.get('#password-description').text()).toBe('٨ أحرف على الأقل.')
  })

  it('registers and goes to the verify-email page', async () => {
    const user = makeUser({ email_verified_at: null })
    const calls = replyWith(201, { data: user })
    const { wrapper, router } = await mountPage(RegisterPage, '/register')

    await fillAndSubmit(wrapper)

    const register = calls.find((c) => c.url === '/register')
    expect(register && bodyOf(register)).toEqual({
      name: 'Sara Ahmed',
      email: 'sara@example.com',
      password: 'secret-password',
      password_confirmation: 'secret-password',
    })
    expect(useAuthStore().user).toEqual(user)
    expect(toast.success).toHaveBeenCalledWith(
      'Account created. Check your inbox to verify your email.',
    )
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/verify-email'))
  })

  it('shows 422 errors under the matching fields and clears them on edit', async () => {
    replyWith(422, {
      message: 'The email has already been taken. (and 1 more error)',
      errors: {
        email: ['The email has already been taken.'],
        password: ['The password field must be at least 8 characters.'],
      },
    })
    const { wrapper, router } = await mountPage(RegisterPage, '/register')

    await fillAndSubmit(wrapper)

    expect(wrapper.get('#email-error').text()).toBe('The email has already been taken.')
    expect(wrapper.get('#email').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('#password-error').text()).toBe(
      'The password field must be at least 8 characters.',
    )
    expect(wrapper.get('#password').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('#password').attributes('aria-describedby')).toBe(
      'password-description password-error',
    )
    expect(wrapper.find('#name-error').exists()).toBe(false)
    expect(router.currentRoute.value.path).toBe('/register')

    await wrapper.get('#password').setValue('a-longer-password')
    expect(wrapper.find('#password-error').exists()).toBe(false)
    expect(wrapper.find('#email-error').exists()).toBe(true)
  })

  it('shows network failures in the alert box', async () => {
    fakeAdapter((config) => (isCsrfCall(config) ? { status: 204 } : 'network'))
    const { wrapper } = await mountPage(RegisterPage, '/register')

    await fillAndSubmit(wrapper)

    expect(wrapper.get('[data-test="general-error"]').text()).toBe(
      "Can't reach the server. Check your connection and try again.",
    )
    expect(wrapper.get('[data-test="submit"]').attributes('disabled')).toBeUndefined()
  })
})
