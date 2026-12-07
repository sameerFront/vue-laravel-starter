import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import type { InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'

import { paginated } from '@/__tests__/fixtures/paginated'
import { fakeAdapter, type FakeReply, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'
import { activityApi, http } from '@/api'
import { Select } from '@/components/ui/select'
import { useLocaleStore } from '@/stores/locale'
import type { Activity } from '@/types/activity'

import ActivityPage from '../ActivityPage.vue'

const NOW = new Date('2026-03-10T12:00:00Z')
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString()

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: 1,
    log_name: 'auth',
    event: 'login',
    description: 'login',
    subject_type: null,
    subject_id: null,
    causer: { id: 7, name: 'Sara' },
    properties: { ip: '127.0.0.1' },
    changes: {},
    created_at: minutesAgo(5),
    ...overrides,
  }
}

const updated = makeActivity({
  id: 2,
  log_name: 'users',
  event: 'updated',
  description: 'updated',
  subject_type: 'User',
  subject_id: 12,
  properties: {},
  changes: {
    attributes: { name: 'New Name', email_verified_at: '2026-03-01T09:30:00Z' },
    old: { name: 'Old Name', email_verified_at: null },
  },
})

const created = makeActivity({
  id: 3,
  log_name: 'users',
  event: 'created',
  description: 'created',
  subject_type: 'User',
  subject_id: 3,
  causer: null,
  properties: {},
  changes: { attributes: { name: 'Omar', email: 'omar@example.com' } },
  created_at: minutesAgo(26 * 60),
})

const failedLogin = makeActivity({
  id: 4,
  event: 'login_failed',
  description: 'login_failed',
  causer: null,
  properties: { ip: '10.0.0.1', email: 'ghost@example.com' },
})

const urlOf = (config: InternalAxiosRequestConfig) => decodeURIComponent(http.getUri(config))
const last = <T>(items: T[]): T => items[items.length - 1]!

let router: Router

async function mountPage(path = '/activity', reply: () => FakeReply = () => ok([updated])) {
  const calls = fakeAdapter(() => reply())
  router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/activity', name: 'activity', component: ActivityPage }],
  })
  await router.push(path)
  await router.isReady()

  const wrapper = mount(ActivityPage, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, calls }
}

const ok = (rows: Activity[], meta = {}): FakeReply => ({
  status: 200,
  data: paginated(rows, meta),
})

enableAutoUnmount(afterEach)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
  restoreAdapter()
})

describe('ActivityPage', () => {
  it('loads the first page and renders a sentence, badge and relative time per entry', async () => {
    const { wrapper, calls } = await mountPage('/activity', () =>
      ok([makeActivity(), updated, created]),
    )

    expect(calls).toHaveLength(1)
    expect(urlOf(calls[0]!)).toBe('/api/activity?page=1')

    const login = wrapper.get('[data-test="activity-1"]')
    expect(login.get('[data-test="sentence"]').text()).toBe('Sara signed in')
    expect(login.get('[data-test="event-badge"]').text()).toBe('Sign-in')
    expect(login.get('[data-test="ip"]').text()).toBe('IP 127.0.0.1')
    const time = login.get('time')
    expect(time.text()).toBe('5 minutes ago')
    expect(time.attributes('datetime')).toBe(minutesAgo(5))
    expect(time.attributes('title')).toContain('2026')

    expect(wrapper.get('[data-test="activity-2"] [data-test="sentence"]').text()).toBe(
      'Sara updated User #12',
    )
    // Null causer on a model event: the system did it.
    const system = wrapper.get('[data-test="activity-3"]')
    expect(system.get('[data-test="sentence"]').text()).toBe('System created User #3')
    expect(system.get('time').text()).toBe('yesterday')
  })

  it('describes failed sign-ins by the attempted email', async () => {
    const { wrapper } = await mountPage('/activity', () =>
      ok([
        failedLogin,
        makeActivity({ id: 5, event: 'login_failed', causer: null, properties: {} }),
        makeActivity({ id: 6, event: 'logout', causer: null }),
      ]),
    )

    const failed = wrapper.get('[data-test="activity-4"]')
    expect(failed.get('[data-test="sentence"]').text()).toBe('Failed sign-in for ghost@example.com')
    expect(failed.get('[data-test="event-icon"]').attributes('data-event')).toBe('login_failed')
    expect(wrapper.get('[data-test="activity-5"] [data-test="sentence"]').text()).toBe(
      'Failed sign-in attempt',
    )
    expect(wrapper.get('[data-test="activity-6"] [data-test="sentence"]').text()).toBe(
      'Unknown user signed out',
    )
  })

  it('falls back to the description for unknown events', async () => {
    const { wrapper } = await mountPage('/activity', () =>
      ok([makeActivity({ event: 'exported', description: 'Exported users' })]),
    )

    const entry = wrapper.get('[data-test="activity-1"]')
    expect(entry.get('[data-test="sentence"]').text()).toBe('Sara: Exported users')
    expect(entry.get('[data-test="event-badge"]').text()).toBe('Other')
  })

  it('expands an updated entry to show old → new values', async () => {
    const { wrapper } = await mountPage()
    const toggle = wrapper.get('[data-test="toggle-changes"]')

    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(toggle.text()).toBe('Show changes (2)')
    expect(wrapper.find('[data-test="changes"]').exists()).toBe(false)

    await toggle.trigger('click')

    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(toggle.text()).toBe('Hide changes')
    const name = wrapper.get('[data-test="diff-value-name"]')
    expect(wrapper.get('[data-test="diff-field-name"]').text()).toBe('Name')
    expect(name.get('[data-test="diff-old"]').text()).toBe('Before:Old Name')
    expect(name.get('[data-test="diff-new"]').text()).toBe('After:New Name')

    const verified = wrapper.get('[data-test="diff-value-email_verified_at"]')
    expect(wrapper.get('[data-test="diff-field-email_verified_at"]').text()).toBe('Email verified')
    // null is an em dash (with a screen-reader word); dates are formatted.
    expect(verified.get('[data-test="diff-old"]').text()).toContain('—')
    expect(verified.get('[data-test="diff-old"]').text()).toContain('empty')
    expect(verified.get('[data-test="diff-new"]').text()).toContain('Mar 1, 2026')

    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('false')
  })

  it('shows only new values for a created entry', async () => {
    const { wrapper } = await mountPage('/activity', () => ok([created]))

    await wrapper.get('[data-test="toggle-changes"]').trigger('click')

    expect(wrapper.find('[data-test="diff-old"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-test="diff-new"]').map((node) => node.text())).toEqual([
      'After:Omar',
      'After:omar@example.com',
    ])
    expect(wrapper.get('[data-test="diff-field-email"]').text()).toBe('Email')
  })

  it('filters by event and keeps the filter in the URL', async () => {
    const { wrapper, calls } = await mountPage('/activity?page=3', () =>
      ok([makeActivity()], { current_page: 1, total: 1 }),
    )

    wrapper.getComponent(Select).vm.$emit('update:modelValue', 'login')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ event: 'login' })
    expect(urlOf(last(calls))).toBe('/api/activity?page=1&filter[event]=login')

    wrapper.getComponent(Select).vm.$emit('update:modelValue', 'all')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({})
    expect(urlOf(last(calls))).toBe('/api/activity?page=1')
  })

  it('restores the filter and page from the URL', async () => {
    const { wrapper, calls } = await mountPage('/activity?event=logout&page=2', () =>
      ok([makeActivity({ event: 'logout' })], { current_page: 2, total: 16 }),
    )

    expect(calls).toHaveLength(1)
    expect(urlOf(calls[0]!)).toBe('/api/activity?page=2&filter[event]=logout')
    expect(wrapper.getComponent(Select).props('modelValue')).toBe('logout')
    expect(wrapper.get('[data-test="page-status"]').text()).toBe('Page 2 of 2')
  })

  it('ignores unknown events and invalid pages in the URL', async () => {
    const { calls } = await mountPage('/activity?event=hack&page=abc')

    expect(urlOf(calls[0]!)).toBe('/api/activity?page=1')
  })

  it('requests the next page from the pagination', async () => {
    const { wrapper, calls } = await mountPage('/activity?event=login', () =>
      ok([makeActivity()], { current_page: 1, total: 40 }),
    )

    expect(wrapper.get('[data-test="page-status"]').text()).toBe('Page 1 of 3')
    const previous = wrapper.get('[data-test="page-previous"]')
    expect(previous.attributes('disabled')).toBeDefined()
    expect(previous.attributes('aria-label')).toBe('Go to previous page')
    expect(wrapper.get('[data-test="page-next"]').attributes('aria-label')).toBe('Go to next page')

    await wrapper.get('[data-test="page-next"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ event: 'login', page: '2' })
    expect(urlOf(last(calls))).toBe('/api/activity?page=2&filter[event]=login')
  })

  it('hides the pagination when everything fits on one page', async () => {
    const { wrapper } = await mountPage()

    expect(wrapper.find('[data-test="activity-pagination"]').exists()).toBe(false)
  })

  it('jumps to the last page when the URL points past it', async () => {
    let requests = 0
    const { calls } = await mountPage('/activity?page=9', () =>
      ++requests === 1 ? ok([], { current_page: 9, total: 20 }) : ok([makeActivity()]),
    )

    expect(router.currentRoute.value.query).toEqual({ page: '2' })
    expect(urlOf(last(calls))).toBe('/api/activity?page=2')
  })

  it('shows skeletons while loading', async () => {
    fakeAdapter(() => ok([]))
    router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/activity', component: ActivityPage }],
    })
    await router.push('/activity')

    const wrapper = mount(ActivityPage, { global: { plugins: [router] } })

    expect(wrapper.find('[data-test="activity-loading"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading…')
    await flushPromises()
    expect(wrapper.find('[data-test="activity-loading"]').exists()).toBe(false)
  })

  it('shows an empty state', async () => {
    const { wrapper } = await mountPage('/activity', () => ok([]))

    expect(wrapper.get('[data-test="activity-empty"]').text()).toContain('No activity yet')
    expect(wrapper.find('[data-test="clear-filter"]').exists()).toBe(false)
  })

  it('offers to clear the filter when a filtered page is empty', async () => {
    const { wrapper } = await mountPage('/activity?event=deleted', () => ok([]))

    expect(wrapper.get('[data-test="activity-empty"]').text()).toContain(
      'No “Deleted” events were recorded.',
    )

    await wrapper.get('[data-test="clear-filter"]').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({})
  })

  it('shows an error with a working retry', async () => {
    let fail = true
    const { wrapper, calls } = await mountPage('/activity', () =>
      fail ? { status: 500, data: { message: 'Server Error' } } : ok([updated]),
    )

    const alert = wrapper.get('[data-test="activity-error"]')
    expect(alert.attributes('role')).toBe('alert')
    expect(alert.text()).toContain("Couldn't load this data.")
    expect(wrapper.find('[data-test="activity-list"]').exists()).toBe(false)

    fail = false
    await wrapper.get('[data-test="retry"]').trigger('click')
    await flushPromises()

    expect(calls).toHaveLength(2)
    expect(wrapper.find('[data-test="activity-error"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="activity-2"]').exists()).toBe(true)
  })

  it('aborts the in-flight request when the filter changes and on unmount', async () => {
    const signals: (AbortSignal | undefined)[] = []
    vi.spyOn(activityApi, 'list').mockImplementation((_params, signal) => {
      signals.push(signal)
      return new Promise(() => {})
    })
    router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/activity', component: ActivityPage }],
    })
    await router.push('/activity')

    const wrapper = mount(ActivityPage, { global: { plugins: [router] } })
    wrapper.getComponent(Select).vm.$emit('update:modelValue', 'login')
    await flushPromises()

    expect(signals).toHaveLength(2)
    expect(signals[0]?.aborted).toBe(true)
    expect(signals[1]?.aborted).toBe(false)

    wrapper.unmount()
    expect(signals[1]?.aborted).toBe(true)
  })

  it('renders in Arabic', async () => {
    await useLocaleStore().setLocale('ar')
    await vi.waitFor(() => expect(document.documentElement.dir).toBe('rtl'))

    const { wrapper } = await mountPage('/activity', () =>
      ok([updated, failedLogin], { current_page: 1, total: 20 }),
    )

    expect(wrapper.get('h2').text()).toBe('سجل النشاط')
    const entry = wrapper.get('[data-test="activity-2"]')
    expect(entry.get('[data-test="sentence"]').text()).toBe('عدّل Sara المستخدم #١٢')
    expect(entry.get('time').text()).toBe('قبل ٥ دقائق')
    expect(entry.get('[data-test="event-badge"]').text()).toBe('تعديل')
    expect(wrapper.get('[data-test="activity-4"] [data-test="sentence"]').text()).toBe(
      'محاولة دخول فاشلة بالبريد ghost@example.com',
    )
    expect(wrapper.get('[data-test="page-status"]').text()).toBe('الصفحة ١ من ٢')

    await entry.get('[data-test="toggle-changes"]').trigger('click')
    expect(entry.get('[data-test="diff-field-name"]').text()).toBe('الاسم')
  })
})
