import { flushPromises, mount } from '@vue/test-utils'
import type { InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { paginated } from '@/__tests__/fixtures/paginated'
import { makeUser } from '@/__tests__/fixtures/user'
import { fakeAdapter, restoreAdapter, type FakeHandler } from '@/__tests__/helpers/fakeAdapter'
import { http } from '@/api'
import { Select } from '@/components/ui/select'
import { useLocaleStore } from '@/stores/locale'
import { Role } from '@/types/permissions'
import type { User } from '@/types/user'

import UsersPage from '../UsersPage.vue'

const users: User[] = [
  makeUser({ id: 1, name: 'Sara Ahmed', email: 'sara@example.com', roles: [Role.Admin] }),
  makeUser({
    id: 2,
    name: 'Omar',
    email: 'omar@example.com',
    roles: [Role.Manager, Role.User],
    email_verified_at: null,
    avatar_url: 'https://example.com/omar.png',
    created_at: null,
  }),
]

const ok: FakeHandler = () => ({ status: 200, data: paginated(users, { total: 40 }) })

/** Query params of a recorded request (`filter[role]` etc. as flat keys). */
function paramsOf(config: InternalAxiosRequestConfig | undefined): Record<string, string> {
  if (!config) return {}
  const url = new URL(http.getUri(config), 'http://localhost')
  return Object.fromEntries(url.searchParams)
}

async function mountPage(url = '/users', handler: FakeHandler = ok) {
  const calls = fakeAdapter(handler)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/users', component: UsersPage },
      { path: '/', component: defineComponent({ render: () => null }) },
    ],
  })
  await router.push(url)
  await router.isReady()

  const wrapper = mount(UsersPage, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router, calls, lastParams: () => paramsOf(calls[calls.length - 1]) }
}

afterEach(() => {
  restoreAdapter()
  vi.useRealTimers()
})

describe('UsersPage', () => {
  it('lists users with roles, status, date and total', async () => {
    const { wrapper, calls, lastParams } = await mountPage()

    expect(calls).toHaveLength(1)
    expect(lastParams()).toEqual({ page: '1', per_page: '15' })

    const rows = wrapper.findAll('[data-test="row"]')
    expect(rows).toHaveLength(2)
    expect(rows[0]?.text()).toContain('Sara Ahmed')
    expect(rows[0]?.text()).toContain('sara@example.com')
    expect(rows[0]?.text()).toContain('SA')
    expect(rows[0]?.text()).toContain('Admin')
    expect(rows[0]?.find('[data-test="status-verified"]').text()).toBe('Verified')
    expect(rows[0]?.find('time').attributes('datetime')).toBe('2026-01-01T00:00:00+00:00')
    expect(rows[0]?.find('time').text()).toBe('Jan 1, 2026')
    expect(rows[1]?.findAll('[data-test="role-badge"]').map((b) => b.text())).toEqual([
      'Manager',
      'User',
    ])
    expect(rows[1]?.find('[data-test="status-unverified"]').text()).toBe('Unverified')
    expect(rows[1]?.text()).toContain('—')

    expect(wrapper.get('[data-test="users-count"]').text()).toBe('40 users')
    expect(wrapper.get('[data-test="page-of"]').text()).toBe('Page 1 of 3')
    // The joined column shows the server's default sort (newest first).
    expect(wrapper.get('[data-test="header-created_at"]').attributes('aria-sort')).toBe(
      'descending',
    )
  })

  it('debounces the search into one request from page 1', async () => {
    vi.useFakeTimers()
    const { wrapper, router, calls, lastParams } = await mountPage('/users?page=2')
    expect(lastParams().page).toBe('2')

    const input = wrapper.get('[data-test="search"]')
    for (const value of ['s', 'sa', 'sar', 'sara']) {
      await input.setValue(value)
      vi.advanceTimersByTime(100)
    }
    expect(calls).toHaveLength(1)

    vi.advanceTimersByTime(300)
    await flushPromises()

    expect(calls).toHaveLength(2)
    expect(lastParams()).toEqual({ search: 'sara', page: '1', per_page: '15' })
    expect(router.currentRoute.value.query).toEqual({ search: 'sara' })
  })

  it('clears the search with the clear button', async () => {
    const { wrapper, router, lastParams } = await mountPage('/users?search=sara')
    expect(lastParams().search).toBe('sara')

    await wrapper.get('[data-test="clear-search"]').trigger('click')
    await flushPromises()

    expect(lastParams().search).toBeUndefined()
    expect(router.currentRoute.value.query).toEqual({})
    expect(wrapper.find('[data-test="clear-search"]').exists()).toBe(false)
  })

  it('sorts by clicking headers and mirrors the sort in the URL', async () => {
    const { wrapper, router, lastParams } = await mountPage()

    await wrapper.get('[data-test="sort-name"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ sort: 'name' })
    expect(lastParams().sort).toBe('name')
    expect(wrapper.get('[data-test="header-user"]').attributes('aria-sort')).toBe('ascending')

    await wrapper.get('[data-test="sort-name"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ sort: '-name' })
    expect(lastParams().sort).toBe('-name')

    await wrapper.get('[data-test="sort-name"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({})
    expect(lastParams().sort).toBeUndefined()
  })

  it('restores the controls from the URL and sends them on the first request', async () => {
    const { wrapper, calls, lastParams } = await mountPage(
      '/users?search=sara&sort=-email&page=2&role=admin&verified=true',
    )

    expect(calls).toHaveLength(1)
    expect(lastParams()).toEqual({
      search: 'sara',
      page: '2',
      per_page: '15',
      sort: '-email',
      'filter[role]': 'admin',
      'filter[verified]': 'true',
    })
    expect((wrapper.get('[data-test="search"]').element as HTMLInputElement).value).toBe('sara')
    expect(wrapper.get('[data-test="role-filter"]').text()).toBe('Admin')
    expect(wrapper.get('[data-test="verified-filter"]').text()).toBe('Verified')
    expect(wrapper.get('[data-test="header-user"]').attributes('aria-sort')).toBe('descending')
    expect(wrapper.get('[data-test="page-of"]').text()).toBe('Page 2 of 3')
    expect(wrapper.find('[data-test="reset-filters"]').exists()).toBe(true)
  })

  it('falls back to defaults for invalid query values', async () => {
    const { wrapper, router, lastParams } = await mountPage(
      '/users?sort=hack&page=-1&per_page=500&role=root&verified=maybe',
    )

    expect(lastParams()).toEqual({ page: '1', per_page: '15' })
    expect(router.currentRoute.value.query).toEqual({})
    expect(wrapper.get('[data-test="role-filter"]').text()).toBe('All roles')
    expect(wrapper.get('[data-test="verified-filter"]').text()).toBe('All statuses')
    expect(wrapper.find('[data-test="reset-filters"]').exists()).toBe(false)
  })

  it('resets the page when a filter changes', async () => {
    const { wrapper, router, lastParams } = await mountPage('/users?page=3')
    const [roleSelect, verifiedSelect] = wrapper.findAllComponents(Select)

    roleSelect?.vm.$emit('update:modelValue', 'manager')
    await flushPromises()
    expect(lastParams()).toEqual({ page: '1', per_page: '15', 'filter[role]': 'manager' })
    expect(router.currentRoute.value.query).toEqual({ role: 'manager' })

    verifiedSelect?.vm.$emit('update:modelValue', 'false')
    await flushPromises()
    expect(lastParams()['filter[verified]']).toBe('false')

    roleSelect?.vm.$emit('update:modelValue', 'all')
    verifiedSelect?.vm.$emit('update:modelValue', 'all')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({})
  })

  it('pages forward and changes the page size', async () => {
    const { wrapper, router, lastParams } = await mountPage()

    await wrapper.get('[data-test="next"]').trigger('click')
    await flushPromises()
    expect(lastParams().page).toBe('2')
    expect(router.currentRoute.value.query).toEqual({ page: '2' })

    const selects = wrapper.findAllComponents(Select)
    const perPageSelect = selects[selects.length - 1]
    perPageSelect?.vm.$emit('update:modelValue', 50)
    await flushPromises()
    expect(lastParams()).toEqual({ page: '1', per_page: '50' })
    expect(router.currentRoute.value.query).toEqual({ per_page: '50' })
  })

  it('shows the empty state when there are no users at all', async () => {
    const { wrapper } = await mountPage('/users', () => ({ status: 200, data: paginated([]) }))

    expect(wrapper.find('[data-test="empty"]').text()).toContain('No users yet')
    expect(wrapper.get('[data-test="users-count"]').text()).toBe('No users yet')
    expect(wrapper.find('[data-test="filtered-empty"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="pagination"]').exists()).toBe(false)
  })

  it('distinguishes the filtered empty state and resets from it', async () => {
    const { wrapper, router, lastParams } = await mountPage('/users?search=zzz&role=admin', () => ({
      status: 200,
      data: paginated([]),
    }))

    expect(wrapper.get('[data-test="filtered-empty"]').text()).toContain(
      'No users match your filters',
    )
    expect(wrapper.find('[data-test="empty"]').exists()).toBe(false)
    // The header counts matches, not users, so it doesn't claim the list is empty.
    expect(wrapper.get('[data-test="users-count"]').text()).toBe('No matches')

    await wrapper.get('[data-test="empty-reset"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({})
    expect(lastParams()).toEqual({ page: '1', per_page: '15' })
    expect((wrapper.get('[data-test="search"]').element as HTMLInputElement).value).toBe('')
  })

  it('shows an error state and retries', async () => {
    let fail = true
    const { wrapper, calls } = await mountPage('/users', (config) =>
      fail ? { status: 500, data: { message: 'Server Error' } } : ok(config),
    )

    expect(wrapper.get('[data-test="table-error"]').text()).toContain("Couldn't load this data.")
    expect(wrapper.find('[data-test="pagination"]').exists()).toBe(false)

    fail = false
    await wrapper.get('[data-test="retry"]').trigger('click')
    await flushPromises()

    expect(calls).toHaveLength(2)
    expect(wrapper.find('[data-test="table-error"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-test="row"]')).toHaveLength(2)
  })

  it('aborts the previous request when a newer one starts', async () => {
    const { wrapper, calls } = await mountPage()

    await wrapper.get('[data-test="sort-email"]').trigger('click')
    await wrapper.get('[data-test="sort-name"]').trigger('click')
    await nextTick()
    await flushPromises()

    expect(calls[calls.length - 2]?.signal?.aborted).toBe(true)
    expect(calls[calls.length - 1]?.signal?.aborted).toBe(false)
    expect(paramsOf(calls[calls.length - 1]).sort).toBe('name')
  })

  it('renders roles and statuses in Arabic', async () => {
    await useLocaleStore().setLocale('ar')
    await vi.waitFor(() => expect(document.documentElement.dir).toBe('rtl'))

    const { wrapper } = await mountPage()

    const rows = wrapper.findAll('[data-test="row"]')
    expect(rows[0]?.find('[data-test="role-badge"]').text()).toBe('مدير النظام')
    expect(rows[1]?.findAll('[data-test="role-badge"]').map((b) => b.text())).toEqual([
      'مشرف',
      'مستخدم',
    ])
    expect(rows[1]?.find('[data-test="status-unverified"]').text()).toBe('غير موثّق')
    expect(wrapper.get('[data-test="users-count"]').text()).toBe('عدد المستخدمين: ٤٠')
  })

  it('counts matches in Arabic while a filter is active', async () => {
    await useLocaleStore().setLocale('ar')
    await vi.waitFor(() => expect(document.documentElement.dir).toBe('rtl'))

    const { wrapper } = await mountPage('/users?search=sara')
    expect(wrapper.get('[data-test="users-count"]').text()).toBe('عدد النتائج: ٤٠')

    const empty = await mountPage('/users?search=zzz', () => ({ status: 200, data: paginated([]) }))
    expect(empty.wrapper.get('[data-test="users-count"]').text()).toBe('لا توجد نتائج')
  })
})
