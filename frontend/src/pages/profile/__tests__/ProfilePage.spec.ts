import { DOMWrapper, flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import type { InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { makeUser } from '@/__tests__/fixtures/user'
import {
  fakeAdapter,
  isCsrfCall,
  restoreAdapter,
  type FakeReply,
} from '@/__tests__/helpers/fakeAdapter'
import { resetCsrfCookie } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useLocaleStore } from '@/stores/locale'
import { Role } from '@/types/permissions'
import type { User } from '@/types/user'

import ProfilePage from '../ProfilePage.vue'

const toast = vi.hoisted(() => ({
  success: vi.fn<(message: string) => void>(),
  info: vi.fn<(message: string) => void>(),
}))
vi.mock('vue-sonner', () => ({ toast }))

const createObjectURL = vi.fn<(file: Blob) => string>()
const revokeObjectURL = vi.fn<(url: string) => void>()

beforeEach(() => {
  let next = 0
  createObjectURL.mockImplementation(() => `blob:preview-${++next}`)
  // jsdom has no object URLs.
  Object.assign(URL, { createObjectURL, revokeObjectURL })
})

afterEach(() => {
  restoreAdapter()
  resetCsrfCookie()
  createObjectURL.mockReset()
  revokeObjectURL.mockReset()
  toast.success.mockReset()
  toast.info.mockReset()
  document.body.innerHTML = ''
})

const VerifyStub = defineComponent({ render: () => h('div', { 'data-test': 'verify-page' }) })

async function mountProfile(user: User = makeUser()) {
  useAuthStore().setUser(user)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/profile', component: ProfilePage },
      { path: '/verify-email', component: VerifyStub },
    ],
  })
  await router.push('/profile')
  await router.isReady()

  const wrapper = mount(ProfilePage, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}

/** Fake API: CSRF calls succeed, everything else goes to `handler`. */
function api(handler: (config: InternalAxiosRequestConfig) => FakeReply) {
  const calls = fakeAdapter((config) => (isCsrfCall(config) ? { status: 204 } : handler(config)))
  return () => calls.filter((call) => !isCsrfCall(call))
}

const validation = (field: string, message: string): FakeReply => ({
  status: 422,
  data: { message, errors: { [field]: [message] } },
})

const png = (size = 1024) => new File([new Uint8Array(size)], 'me.png', { type: 'image/png' })

async function pickFile(wrapper: VueWrapper, file: File) {
  const input = wrapper.get<HTMLInputElement>('[data-test="avatar-input"]')
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
  await flushPromises()
}

const body = (config: InternalAxiosRequestConfig) => JSON.parse(String(config.data)) as unknown

describe('ProfilePage – profile information', () => {
  it('prefills the form and shows roles and the member-since date', async () => {
    const { wrapper } = await mountProfile(
      makeUser({ roles: [Role.Admin, Role.Manager], created_at: '2026-03-15T10:00:00+00:00' }),
    )

    expect(wrapper.get<HTMLInputElement>('#profile-name').element.value).toBe('Sara Ahmed')
    expect(wrapper.get<HTMLInputElement>('#profile-email').element.value).toBe('sara@example.com')
    expect(wrapper.findAll('[data-test="role-badge"]').map((b) => b.text())).toEqual([
      'Admin',
      'Manager',
    ])
    expect(wrapper.get('[data-test="member-since"]').text()).toBe('Member since March 15, 2026')
    // Nothing changed yet.
    expect(wrapper.get('[data-test="profile-submit"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-test="email-change-note"]').exists()).toBe(false)
  })

  it('saves the name, updates the store user and shows a toast', async () => {
    const updated = makeUser({ name: 'Sara Q. Ahmed' })
    const calls = api(() => ({ status: 200, data: { data: updated } }))
    const { wrapper, router } = await mountProfile()

    await wrapper.get('#profile-name').setValue('  Sara Q. Ahmed ')
    expect(wrapper.get('[data-test="profile-submit"]').attributes('disabled')).toBeUndefined()
    await wrapper.get('[data-test="profile-form"]').trigger('submit')
    await flushPromises()

    const [request] = calls()
    expect(request?.method).toBe('put')
    expect(request?.url).toBe('/profile')
    expect(body(request!)).toEqual({ name: 'Sara Q. Ahmed', email: 'sara@example.com' })
    expect(useAuthStore().user).toEqual(updated)
    expect(toast.success).toHaveBeenCalledWith('Your profile has been updated.')
    expect(router.currentRoute.value.path).toBe('/profile')
  })

  it('shows a 422 on email under the email field', async () => {
    api(() => validation('email', 'The email has already been taken.'))
    const { wrapper } = await mountProfile()

    await wrapper.get('#profile-email').setValue('taken@example.com')
    await wrapper.get('[data-test="profile-form"]').trigger('submit')
    await flushPromises()

    expect(wrapper.get('#profile-email-error').text()).toBe('The email has already been taken.')
    expect(wrapper.get('#profile-email').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('#profile-email').attributes('aria-describedby')).toContain(
      'profile-email-error',
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(useAuthStore().user?.email).toBe('sara@example.com')
  })

  it('shows a general error when the server is unreachable', async () => {
    api(() => 'network')
    const { wrapper } = await mountProfile()

    await wrapper.get('#profile-name').setValue('Someone')
    await wrapper.get('[data-test="profile-form"]').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[data-test="profile-info"] [data-test="general-error"]').text()).toContain(
      "Can't reach the server",
    )
  })

  it('warns about verification and goes to /verify-email after an email change', async () => {
    const updated = makeUser({ email: 'new@example.com', email_verified_at: null })
    api(() => ({ status: 200, data: { data: updated } }))
    const { wrapper, router } = await mountProfile()

    await wrapper.get('#profile-email').setValue('new@example.com')
    const note = wrapper.get('[data-test="email-change-note"]')
    expect(note.text()).toContain('verification link to the new address')
    expect(wrapper.get('#profile-email').attributes('aria-describedby')).toContain(
      'profile-email-note',
    )

    await wrapper.get('[data-test="profile-form"]').trigger('submit')
    await flushPromises()

    expect(useAuthStore().user).toEqual(updated)
    expect(useAuthStore().isVerified).toBe(false)
    expect(toast.info).toHaveBeenCalledWith(
      'Profile updated. Check new@example.com for a link to verify your new address.',
    )
    expect(toast.success).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/verify-email'))
  })
})

describe('ProfilePage – avatar', () => {
  it('shows the initials when there is no avatar', async () => {
    const { wrapper } = await mountProfile()

    expect(wrapper.get('[data-test="avatar-initials"]').text()).toBe('SA')
    expect(wrapper.find('[data-test="avatar-remove"]').exists()).toBe(false)
    const input = wrapper.get('[data-test="avatar-input"]')
    expect(input.attributes('accept')).toBe('image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp')
    expect(wrapper.get('[data-test="avatar-choose"]').text()).toBe('Choose image')
  })

  it('opens the file picker from the button', async () => {
    const { wrapper } = await mountProfile()
    const input = wrapper.get<HTMLInputElement>('[data-test="avatar-input"]').element
    const click = vi.spyOn(input, 'click').mockImplementation(() => {})

    await wrapper.get('[data-test="avatar-choose"]').trigger('click')

    expect(click).toHaveBeenCalledOnce()
  })

  it('previews the chosen image before uploading anything', async () => {
    const calls = api(() => ({ status: 200, data: { data: makeUser() } }))
    const { wrapper } = await mountProfile()
    const file = png()

    await pickFile(wrapper, file)

    expect(createObjectURL).toHaveBeenCalledWith(file)
    expect(wrapper.get('[data-test="avatar-preview"]').attributes('src')).toBe('blob:preview-1')
    expect(wrapper.get('[data-test="avatar-status"]').text()).toContain('This is a preview')
    expect(wrapper.find('[data-test="avatar-upload"]').exists()).toBe(true)
    expect(calls()).toHaveLength(0)
  })

  it('cancels the preview and revokes the object URL', async () => {
    const calls = api(() => ({ status: 200, data: { data: makeUser() } }))
    const { wrapper } = await mountProfile()

    await pickFile(wrapper, png())
    await wrapper.get('[data-test="avatar-cancel"]').trigger('click')

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:preview-1')
    expect(wrapper.find('[data-test="avatar-preview"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="avatar-current"]').exists()).toBe(true)
    expect(calls()).toHaveLength(0)
  })

  it('revokes the previous preview when another file is chosen, and on unmount', async () => {
    api(() => ({ status: 200, data: { data: makeUser() } }))
    const { wrapper } = await mountProfile()

    await pickFile(wrapper, png())
    // A second pick replaces the first preview.
    await pickFile(wrapper, png())
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:preview-1')

    wrapper.unmount()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:preview-2')
  })

  it('uploads the file as multipart and updates the store user', async () => {
    const updated = makeUser({ avatar_url: '/storage/avatars/1.png' })
    const calls = api(() => ({ status: 200, data: { data: updated } }))
    const { wrapper } = await mountProfile()
    const file = png()

    await pickFile(wrapper, file)
    await wrapper.get('[data-test="avatar-upload"]').trigger('click')
    expect(wrapper.find('[data-test="avatar-spinner"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="avatar-upload"]').text()).toBe('Uploading…')
    await flushPromises()

    const [request] = calls()
    expect(request?.method).toBe('post')
    expect(request?.url).toBe('/profile/avatar')
    expect(request?.data).toBeInstanceOf(FormData)
    expect((request!.data as FormData).get('avatar')).toBe(file)
    expect(useAuthStore().user?.avatar_url).toBe('/storage/avatars/1.png')
    expect(toast.success).toHaveBeenCalledWith('Your profile picture has been updated.')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:preview-1')
    expect(wrapper.find('[data-test="avatar-preview"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="avatar-spinner"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="avatar-choose"]').text()).toBe('Change image')
  })

  it.each([
    [
      'an unsupported type',
      new File(['gif'], 'me.gif', { type: 'image/gif' }),
      'Choose a JPG, PNG or WebP image.',
    ],
    ['an oversized image', png(2048 * 1024 + 1), 'The image must be 2 MB or smaller.'],
  ])('rejects %s without sending anything', async (_label, file, message) => {
    const calls = api(() => ({ status: 200, data: { data: makeUser() } }))
    const { wrapper } = await mountProfile()

    await pickFile(wrapper, file)

    expect(wrapper.get('[data-test="avatar-error"]').text()).toBe(message)
    expect(wrapper.find('[data-test="avatar-preview"]').exists()).toBe(false)
    expect(createObjectURL).not.toHaveBeenCalled()
    expect(calls()).toHaveLength(0)
    expect(wrapper.get('[data-test="avatar-choose"]').attributes('aria-describedby')).toContain(
      'profile-avatar-error',
    )
  })

  it('accepts a file without a MIME type when its extension is allowed', async () => {
    api(() => ({ status: 200, data: { data: makeUser() } }))
    const { wrapper } = await mountProfile()

    await pickFile(wrapper, new File(['x'], 'photo.WEBP'))

    expect(wrapper.find('[data-test="avatar-error"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="avatar-preview"]').exists()).toBe(true)
  })

  it('shows a server 422 on avatar and keeps the preview', async () => {
    api(() => validation('avatar', 'The avatar field has invalid image dimensions.'))
    const { wrapper } = await mountProfile()

    await pickFile(wrapper, png())
    await wrapper.get('[data-test="avatar-upload"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-test="avatar-error"]').text()).toBe(
      'The avatar field has invalid image dimensions.',
    )
    expect(wrapper.find('[data-test="avatar-preview"]').exists()).toBe(true)
    expect(useAuthStore().user?.avatar_url).toBeNull()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('removes the avatar after confirming in a dialog', async () => {
    const updated = makeUser({ avatar_url: null })
    const calls = api(() => ({ status: 200, data: { data: updated } }))
    const { wrapper } = await mountProfile(makeUser({ avatar_url: '/storage/avatars/1.png' }))

    await wrapper.get('[data-test="avatar-remove"]').trigger('click')
    await flushPromises()
    const dialog = new DOMWrapper(document.querySelector('[data-test="avatar-remove-dialog"]'))
    expect(dialog.text()).toContain('Remove your profile picture?')
    expect(calls()).toHaveLength(0)

    await dialog.get('[data-test="avatar-remove-confirm"]').trigger('click')
    await flushPromises()

    const [request] = calls()
    expect(request?.method).toBe('delete')
    expect(request?.url).toBe('/profile/avatar')
    expect(useAuthStore().user?.avatar_url).toBeNull()
    expect(toast.success).toHaveBeenCalledWith('Your profile picture has been removed.')
    expect(wrapper.find('[data-test="avatar-remove"]').exists()).toBe(false)
  })

  it('keeps the avatar when the removal is cancelled', async () => {
    const calls = api(() => ({ status: 200, data: { data: makeUser() } }))
    const { wrapper } = await mountProfile(makeUser({ avatar_url: '/storage/avatars/1.png' }))

    await wrapper.get('[data-test="avatar-remove"]').trigger('click')
    await flushPromises()
    await new DOMWrapper(document.querySelector('[data-test="avatar-remove-cancel"]')).trigger(
      'click',
    )
    await flushPromises()

    expect(document.querySelector('[data-test="avatar-remove-dialog"]')).toBeNull()
    expect(calls()).toHaveLength(0)
    expect(useAuthStore().user?.avatar_url).toBe('/storage/avatars/1.png')
  })
})

describe('ProfilePage – password', () => {
  async function fillPassword(wrapper: VueWrapper) {
    await wrapper.get('#current-password').setValue('old-password')
    await wrapper.get('#new-password').setValue('new-password')
    await wrapper.get('#new-password-confirmation').setValue('new-password')
    await wrapper.get('[data-test="password-form"]').trigger('submit')
    await flushPromises()
  }

  it('uses the right autocomplete values and shows the hint', async () => {
    const { wrapper } = await mountProfile()

    expect(wrapper.get('#current-password').attributes('autocomplete')).toBe('current-password')
    expect(wrapper.get('#new-password').attributes('autocomplete')).toBe('new-password')
    expect(wrapper.get('#new-password-confirmation').attributes('autocomplete')).toBe(
      'new-password',
    )
    expect(wrapper.get('#new-password-description').text()).toBe('At least 8 characters.')
  })

  it('changes the password, clears the fields and shows a toast', async () => {
    const calls = api(() => ({ status: 204 }))
    const { wrapper } = await mountProfile()

    await fillPassword(wrapper)

    const [request] = calls()
    expect(request?.method).toBe('put')
    expect(request?.url).toBe('/profile/password')
    expect(body(request!)).toEqual({
      current_password: 'old-password',
      password: 'new-password',
      password_confirmation: 'new-password',
    })
    for (const id of ['#current-password', '#new-password', '#new-password-confirmation']) {
      expect(wrapper.get<HTMLInputElement>(id).element.value).toBe('')
    }
    expect(toast.success).toHaveBeenCalledWith('Your password has been changed.')
  })

  it('maps a 422 on current_password to that field and keeps the values', async () => {
    api(() => validation('current_password', 'The password is incorrect.'))
    const { wrapper } = await mountProfile()

    await fillPassword(wrapper)

    expect(wrapper.get('#current-password-error').text()).toBe('The password is incorrect.')
    expect(wrapper.find('#new-password-error').exists()).toBe(false)
    expect(wrapper.get<HTMLInputElement>('#new-password').element.value).toBe('new-password')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('maps a 422 on password to the new password field', async () => {
    api(() => validation('password', 'The password field confirmation does not match.'))
    const { wrapper } = await mountProfile()

    await fillPassword(wrapper)

    expect(wrapper.get('#new-password-error').text()).toBe(
      'The password field confirmation does not match.',
    )
    expect(wrapper.get('#new-password').attributes('aria-describedby')).toBe(
      'new-password-description new-password-error',
    )
  })
})

describe('ProfilePage – Arabic', () => {
  it('renders the page in Arabic', async () => {
    await useLocaleStore().setLocale('ar')
    const { wrapper } = await mountProfile(makeUser({ roles: [Role.Admin] }))

    expect(wrapper.get('#profile-info-title').text()).toBe('معلومات الملف الشخصي')
    expect(wrapper.get('#profile-avatar-title').text()).toBe('الصورة الشخصية')
    expect(wrapper.get('#profile-password-title').text()).toBe('تغيير كلمة المرور')
    expect(wrapper.get('[data-test="avatar-choose"]').text()).toBe('اختيار صورة')
    expect(wrapper.get('[data-test="member-since"]').text()).toMatch(/^عضو منذ .*[٠-٩]/)
    expect(wrapper.get('[data-test="profile-avatar"]').text()).toContain('٢')
  })
})
