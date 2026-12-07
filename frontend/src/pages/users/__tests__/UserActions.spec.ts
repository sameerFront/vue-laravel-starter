import { DOMWrapper, flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import type { InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { paginated } from '@/__tests__/fixtures/paginated'
import { adminUser, makeUser } from '@/__tests__/fixtures/user'
import {
  fakeAdapter,
  isCsrfCall,
  restoreAdapter,
  type FakeReply,
} from '@/__tests__/helpers/fakeAdapter'
import { resetCsrfCookie } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useLocaleStore } from '@/stores/locale'
import { Permission, Role } from '@/types/permissions'
import type { User } from '@/types/user'

import UsersPage from '../UsersPage.vue'

const toast = vi.hoisted(() => ({
  success: vi.fn<(message: string) => void>(),
}))
vi.mock('vue-sonner', () => ({ toast }))

const admin = adminUser() // id 2
const manager = makeUser({
  id: 3,
  name: 'Mona Manager',
  email: 'mona@example.com',
  roles: [Role.Manager],
  permissions: [
    Permission.DashboardView,
    Permission.UsersView,
    Permission.UsersCreate,
    Permission.UsersUpdate,
  ],
})
const member = makeUser({ id: 4, name: 'Omar', email: 'omar@example.com', roles: [Role.User] })
const otherAdmin = makeUser({ id: 5, name: 'Lina Admin', roles: [Role.Admin] })

const listed = [admin, manager, member, otherAdmin]

type Handler = (config: InternalAxiosRequestConfig) => FakeReply | undefined

/**
 * Fake API: the list endpoint returns `rows`; `handler` answers the rest
 * (returning `undefined` falls back to a 204).
 */
function mockApi(handler: Handler = () => undefined, rows: User[] = listed, meta = {}) {
  const calls = fakeAdapter((config) => {
    if (isCsrfCall(config)) return { status: 204 }
    if (config.method === 'get' && config.url === '/users') {
      return { status: 200, data: paginated(rows, meta) }
    }
    return handler(config) ?? { status: 204 }
  })
  const requests = () => calls.filter((call) => !isCsrfCall(call))
  return {
    lists: () => requests().filter((call) => call.method === 'get'),
    writes: () => requests().filter((call) => call.method !== 'get'),
  }
}

async function mountPage(actor: User | null, url = '/users') {
  if (actor) useAuthStore().setUser(actor)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/users', component: UsersPage }],
  })
  await router.push(url)
  await router.isReady()
  const wrapper = mount(UsersPage, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}

const body = () => new DOMWrapper(document.body)

function rowOf(wrapper: VueWrapper, name: string) {
  const row = wrapper
    .findAll('[data-test="row"]')
    .find((candidate) => candidate.get('[data-test="user-name"]').text() === name)
  if (!row) throw new Error(`No row for ${name}`)
  return row
}

async function openMenu(wrapper: VueWrapper, name: string) {
  await rowOf(wrapper, name).get('[data-test="row-actions"]').trigger('keydown', { key: 'Enter' })
  await flushPromises()
}

async function chooseMenuItem(item: 'row-edit' | 'row-delete') {
  document.querySelector<HTMLElement>(`[data-test="${item}"]`)?.click()
  await flushPromises()
}

const dialog = (name: 'user-form-dialog' | 'delete-user-dialog') =>
  document.querySelector(`[data-test="${name}"]`)

/** PasswordInput sets its own data-test, so its fields are found by name. */
const FIELDS: Record<string, string> = {
  'user-password-input': 'input[name="password"]',
  'user-password-confirmation-input': 'input[name="password_confirmation"]',
}

async function fill(field: string, value: string) {
  await body()
    .get(FIELDS[field] ?? `[data-test="${field}"]`)
    .setValue(value)
}

async function openRoleOptions() {
  await body().get('[data-test="user-role-select"]').trigger('keydown', { key: 'Enter' })
  await flushPromises()
  return Array.from(document.querySelectorAll('[data-test^="role-option-"]')).map((option) =>
    option.textContent?.trim(),
  )
}

async function submitForm() {
  await body().get('[data-test="user-form"]').trigger('submit')
  await flushPromises()
}

const bodyOf = (config: InternalAxiosRequestConfig | undefined): unknown =>
  typeof config?.data === 'string' ? JSON.parse(config.data) : config?.data

beforeAll(() => {
  // jsdom has no scrollIntoView; the select scrolls its active option into view.
  Element.prototype.scrollIntoView = vi.fn<() => void>()
})

afterEach(() => {
  restoreAdapter()
  resetCsrfCookie()
  toast.success.mockReset()
  document.body.innerHTML = ''
})

describe('UsersPage actions: visibility', () => {
  it('hides the add button and the actions column without permissions', async () => {
    mockApi()
    const { wrapper } = await mountPage(member)

    expect(wrapper.find('[data-test="add-user"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="header-actions"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="row-actions"]').exists()).toBe(false)
  })

  it('labels the actions column for screen readers and each menu by name', async () => {
    mockApi()
    const { wrapper } = await mountPage(admin)

    expect(wrapper.get('[data-test="add-user"]').text()).toBe('Add user')
    const header = wrapper.get('[data-test="header-actions"]')
    expect(header.get('.sr-only').text()).toBe('Actions')
    expect(rowOf(wrapper, 'Omar').get('[data-test="row-actions"]').attributes('aria-label')).toBe(
      'Actions for Omar',
    )
  })

  it('gives admins edit everywhere and delete on everyone but themselves', async () => {
    mockApi()
    const { wrapper } = await mountPage(admin)

    await openMenu(wrapper, 'Admin User')
    expect(document.querySelector('[data-test="row-edit"]')).not.toBeNull()
    expect(document.querySelector('[data-test="row-delete"]')).toBeNull()

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()

    await openMenu(wrapper, 'Lina Admin')
    expect(document.querySelector('[data-test="row-edit"]')).not.toBeNull()
    expect(document.querySelector('[data-test="row-delete"]')).not.toBeNull()
  })

  it('never shows delete to managers and hides admin rows from their menu', async () => {
    mockApi()
    const { wrapper } = await mountPage(manager)

    expect(wrapper.find('[data-test="add-user"]').exists()).toBe(true)
    // Nothing a manager may do to an admin: no menu at all.
    expect(rowOf(wrapper, 'Lina Admin').find('[data-test="row-actions"]').exists()).toBe(false)

    await openMenu(wrapper, 'Omar')
    expect(document.querySelector('[data-test="row-edit"]')).not.toBeNull()
    expect(document.querySelector('[data-test="row-delete"]')).toBeNull()
  })

  it('offers managers only the roles they may assign', async () => {
    mockApi()
    const { wrapper } = await mountPage(manager)

    await wrapper.get('[data-test="add-user"]').trigger('click')
    await flushPromises()
    expect(await openRoleOptions()).toEqual(['Manager', 'User'])
  })

  it('offers admins every role', async () => {
    mockApi()
    const { wrapper } = await mountPage(admin)

    await wrapper.get('[data-test="add-user"]').trigger('click')
    await flushPromises()
    expect(await openRoleOptions()).toEqual(['Admin', 'Manager', 'User'])
  })
})

describe('UsersPage actions: create and edit', () => {
  it('creates a user, closes the dialog and reloads the table', async () => {
    const created = makeUser({ id: 9, name: 'New Person', email: 'new@example.com' })
    const api = mockApi((config) =>
      config.method === 'post' ? { status: 201, data: { data: created } } : undefined,
    )
    const { wrapper } = await mountPage(admin)
    expect(api.lists()).toHaveLength(1)

    await wrapper.get('[data-test="add-user"]').trigger('click')
    await flushPromises()
    const form = dialog('user-form-dialog')
    expect(form?.textContent).toContain('Add user')
    // Focus starts on the first field.
    await vi.waitFor(() =>
      expect(document.activeElement?.getAttribute('data-test')).toBe('user-name-input'),
    )

    await fill('user-name-input', ' New Person ')
    await fill('user-email-input', 'New@Example.com')
    await fill('user-password-input', 'secret-password')
    await fill('user-password-confirmation-input', 'secret-password')
    await submitForm()

    expect(api.writes()).toHaveLength(1)
    expect(api.writes()[0]?.url).toBe('/users')
    expect(bodyOf(api.writes()[0])).toEqual({
      name: 'New Person',
      email: 'new@example.com',
      role: 'user',
      password: 'secret-password',
      password_confirmation: 'secret-password',
    })
    expect(toast.success).toHaveBeenCalledWith('New Person was added.')
    expect(api.lists()).toHaveLength(2)
    await vi.waitFor(() => expect(dialog('user-form-dialog')).toBeNull())
  })

  it('keeps the dialog open and shows a 422 under the email field', async () => {
    const api = mockApi((config) =>
      config.method === 'post'
        ? {
            status: 422,
            data: {
              message: 'The email has already been taken.',
              errors: { email: ['The email has already been taken.'] },
            },
          }
        : undefined,
    )
    const { wrapper } = await mountPage(admin)

    await wrapper.get('[data-test="add-user"]').trigger('click')
    await flushPromises()
    await fill('user-name-input', 'Dup')
    await fill('user-email-input', 'sara@example.com')
    await fill('user-password-input', 'secret-password')
    await fill('user-password-confirmation-input', 'secret-password')
    await submitForm()

    expect(dialog('user-form-dialog')).not.toBeNull()
    const email = body().get('[data-test="user-email-input"]')
    expect(email.attributes('aria-invalid')).toBe('true')
    const errorId = email.attributes('aria-describedby')
    expect(document.getElementById(errorId ?? '')?.textContent?.trim()).toBe(
      'The email has already been taken.',
    )
    expect(toast.success).not.toHaveBeenCalled()
    expect(api.lists()).toHaveLength(1)
  })

  it('shows a 403 from the server inside the form', async () => {
    mockApi((config) =>
      config.method === 'put'
        ? { status: 403, data: { message: 'This action is unauthorized.' } }
        : undefined,
    )
    const { wrapper } = await mountPage(admin)

    await openMenu(wrapper, 'Omar')
    await chooseMenuItem('row-edit')
    await submitForm()

    expect(body().get('[data-test="user-form-error"]').text()).toBe('This action is unauthorized.')
    expect(dialog('user-form-dialog')).not.toBeNull()
  })

  it('edits without sending blank password fields or an unchanged role', async () => {
    const api = mockApi((config) =>
      config.method === 'put'
        ? { status: 200, data: { data: { ...member, name: 'Omar Ali' } } }
        : undefined,
    )
    const { wrapper } = await mountPage(admin)

    await openMenu(wrapper, 'Omar')
    await chooseMenuItem('row-edit')
    const form = new DOMWrapper(dialog('user-form-dialog'))
    expect(form.text()).toContain('Edit user')
    expect(form.text()).toContain('Leave blank to keep the current password.')
    expect((body().get('[data-test="user-name-input"]').element as HTMLInputElement).value).toBe(
      'Omar',
    )
    expect(body().get('[data-test="user-role-select"]').text()).toBe('User')

    await fill('user-name-input', 'Omar Ali')
    await submitForm()

    expect(api.writes()[0]?.method).toBe('put')
    expect(api.writes()[0]?.url).toBe('/users/4')
    expect(bodyOf(api.writes()[0])).toEqual({ name: 'Omar Ali', email: 'omar@example.com' })
    expect(toast.success).toHaveBeenCalledWith('Changes to Omar Ali were saved.')
    expect(api.lists()).toHaveLength(2)
  })

  it('moves focus into the dialog and back to the row menu on cancel', async () => {
    mockApi()
    const { wrapper } = await mountPage(admin)
    const trigger = rowOf(wrapper, 'Omar').get('[data-test="row-actions"]')

    await openMenu(wrapper, 'Omar')
    await chooseMenuItem('row-edit')
    await vi.waitFor(() =>
      expect(document.activeElement?.getAttribute('data-test')).toBe('user-name-input'),
    )

    await body().get('[data-test="user-form-cancel"]').trigger('click')
    await vi.waitFor(() => expect(dialog('user-form-dialog')).toBeNull())
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger.element))
  })

  it('sends both password fields when a new password is typed', async () => {
    const api = mockApi((config) =>
      config.method === 'put' ? { status: 200, data: { data: member } } : undefined,
    )
    const { wrapper } = await mountPage(admin)

    await openMenu(wrapper, 'Omar')
    await chooseMenuItem('row-edit')
    await fill('user-password-input', 'new-password')
    await fill('user-password-confirmation-input', 'new-password')
    await submitForm()

    expect(bodyOf(api.writes()[0])).toEqual({
      name: 'Omar',
      email: 'omar@example.com',
      password: 'new-password',
      password_confirmation: 'new-password',
    })
  })

  it('updates the signed-in user after editing yourself', async () => {
    const renamed = { ...admin, name: 'Renamed Admin' }
    mockApi((config) =>
      config.method === 'put' ? { status: 200, data: { data: renamed } } : undefined,
    )
    const { wrapper } = await mountPage(admin)

    await openMenu(wrapper, 'Admin User')
    await chooseMenuItem('row-edit')
    await fill('user-name-input', 'Renamed Admin')
    await submitForm()

    expect(useAuthStore().user?.name).toBe('Renamed Admin')
  })
})

describe('UsersPage actions: delete', () => {
  it('confirms by name, deletes and reloads the table', async () => {
    const api = mockApi()
    const { wrapper } = await mountPage(admin)

    await openMenu(wrapper, 'Omar')
    await chooseMenuItem('row-delete')
    expect(dialog('delete-user-dialog')?.getAttribute('role')).toBe('alertdialog')
    expect(body().get('[data-test="delete-user-description"]').text()).toBe(
      'Delete Omar? They will no longer be able to sign in.',
    )

    await body().get('[data-test="delete-user-confirm"]').trigger('click')
    await flushPromises()

    expect(api.writes()).toHaveLength(1)
    expect(api.writes()[0]?.method).toBe('delete')
    expect(api.writes()[0]?.url).toBe('/users/4')
    expect(toast.success).toHaveBeenCalledWith('Omar was deleted.')
    expect(api.lists()).toHaveLength(2)
    await vi.waitFor(() => expect(dialog('delete-user-dialog')).toBeNull())
  })

  it('goes back a page after deleting the last row of a page', async () => {
    const api = mockApi(undefined, [member], { current_page: 2, total: 16 })
    const { wrapper, router } = await mountPage(admin, '/users?page=2')

    await openMenu(wrapper, 'Omar')
    await chooseMenuItem('row-delete')
    await body().get('[data-test="delete-user-confirm"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({})
    expect(api.lists()).toHaveLength(2)
    expect(api.lists()[1]?.params).toMatchObject({ page: 1 })
  })

  it('shows the server refusal inside the dialog', async () => {
    const api = mockApi((config) =>
      config.method === 'delete'
        ? { status: 403, data: { message: 'The last administrator cannot be deleted.' } }
        : undefined,
    )
    const { wrapper } = await mountPage(admin)

    await openMenu(wrapper, 'Lina Admin')
    await chooseMenuItem('row-delete')
    await body().get('[data-test="delete-user-confirm"]').trigger('click')
    await flushPromises()

    expect(body().get('[data-test="delete-user-error"]').text()).toBe(
      'The last administrator cannot be deleted.',
    )
    expect(dialog('delete-user-dialog')).not.toBeNull()
    expect(toast.success).not.toHaveBeenCalled()
    expect(api.lists()).toHaveLength(1)
  })
})

describe('UsersPage actions: Arabic', () => {
  it('renders the form dialog in Arabic', async () => {
    await useLocaleStore().setLocale('ar')
    await vi.waitFor(() => expect(document.documentElement.dir).toBe('rtl'))
    mockApi()
    const { wrapper } = await mountPage(admin)

    expect(wrapper.get('[data-test="add-user"]').text()).toBe('إضافة مستخدم')
    await wrapper.get('[data-test="add-user"]').trigger('click')
    await flushPromises()

    const form = new DOMWrapper(dialog('user-form-dialog'))
    expect(form.get('h2').text()).toBe('إضافة مستخدم')
    expect(form.text()).toContain('الاسم الكامل')
    expect(form.text()).toContain('تأكيد كلمة المرور')
    expect(form.get('[data-test="user-role-select"]').text()).toBe('مستخدم')
    expect(form.get('[data-test="user-form-submit"]').text()).toBe('إنشاء المستخدم')
  })
})
