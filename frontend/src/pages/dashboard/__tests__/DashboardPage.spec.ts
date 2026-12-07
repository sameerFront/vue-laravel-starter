import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import type { InternalAxiosRequestConfig } from 'axios'

import { fakeAdapter, type FakeReply, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'
import { makeUser } from '@/__tests__/fixtures/user'
import { http } from '@/api'
import ComingSoonPage from '@/pages/common/ComingSoonPage.vue'
import { useAuthStore } from '@/stores/auth'
import { useLocaleStore } from '@/stores/locale'
import type { DashboardStats } from '@/types/dashboard'

import DashboardPage from '../DashboardPage.vue'

// jsdom can't render ApexCharts: stand in a component that exposes its props.
vi.mock('@/components/dashboard/LazyApexChart', () => ({
  ApexChart: defineComponent({
    name: 'ApexChartStub',
    props: { type: String, height: [String, Number], options: Object, series: Array },
    setup: () => () => h('div', { 'data-test': 'apexchart' }),
  }),
}))

function makeStats(overrides: Partial<DashboardStats> = {}): DashboardStats {
  return {
    total_users: 1234,
    new_this_week: 14,
    new_last_week: 16,
    new_users_change: -12.5,
    users_by_role: { admin: 2, manager: 5, user: 1227 },
    signups_per_day: Array.from({ length: 30 }, (_, index) => ({
      date: `2026-11-${String(index + 1).padStart(2, '0')}`,
      count: index % 3,
    })),
    generated_at: '2026-12-07T10:30:00+00:00',
    ...overrides,
  }
}

const statsCalls = (calls: InternalAxiosRequestConfig[]) =>
  calls.filter((call) => call.url === '/dashboard/stats')

/** A transport whose requests never settle (the page stays in its loading state). */
function hang(): InternalAxiosRequestConfig[] {
  const calls: InternalAxiosRequestConfig[] = []
  http.defaults.adapter = (config) => {
    calls.push(config)
    return new Promise(() => {})
  }
  return calls
}

function serve(reply: () => FakeReply) {
  return fakeAdapter((config) =>
    config.url === '/dashboard/stats' ? reply() : { status: 404, data: {} },
  )
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
})

afterEach(() => {
  restoreAdapter()
})

describe('DashboardPage', () => {
  it('greets the user and shows the health card', async () => {
    serve(() => ({ status: 200, data: { data: makeStats() } }))
    useAuthStore().setUser(makeUser({ name: 'Sara' }))

    const wrapper = mount(DashboardPage)
    await flushPromises()

    expect(wrapper.get('[data-test="welcome"]').text()).toBe('Welcome back, Sara')
    expect(wrapper.find('[data-test="health-error"]').exists()).toBe(true)
  })

  it('greets in Arabic', async () => {
    serve(() => ({ status: 200, data: { data: makeStats() } }))
    useAuthStore().setUser(makeUser({ name: 'سارة' }))
    await useLocaleStore().setLocale('ar')

    const wrapper = mount(DashboardPage)

    expect(wrapper.get('[data-test="welcome"]').text()).toBe('مرحبًا بعودتك يا سارة')
  })

  it('formats the signups window in Arabic-Indic digits', async () => {
    serve(() => ({ status: 200, data: { data: makeStats() } }))
    await useLocaleStore().setLocale('ar')

    const wrapper = mount(DashboardPage)
    await flushPromises()

    expect(wrapper.get('[data-test="stat-signups"] [data-test="stat-title"]').text()).toBe(
      'التسجيلات (٣٠ يومًا)',
    )
    expect(wrapper.get('[data-test="signups-chart"]').text()).toContain(
      'الحسابات الجديدة يوميًا خلال آخر ٣٠ يومًا',
    )
  })

  it('shows skeletons while the stats are pending', async () => {
    hang()

    const wrapper = mount(DashboardPage)
    await flushPromises()

    expect(wrapper.findAll('[data-test="stat-skeleton"]')).toHaveLength(4)
    expect(wrapper.findAll('[data-test="chart-skeleton"]')).toHaveLength(2)
    expect(wrapper.get('[data-test="stats"]').attributes('aria-busy')).toBe('true')
    expect(wrapper.find('[data-test="updated-at"]').exists()).toBe(false)
  })

  it('shows the stats from the API', async () => {
    serve(() => ({ status: 200, data: { data: makeStats() } }))

    const wrapper = mount(DashboardPage)
    await flushPromises()

    expect(wrapper.get('[data-test="stat-total"] [data-test="stat-value"]').text()).toBe('1,234')
    expect(wrapper.get('[data-test="stat-new"] [data-test="stat-value"]').text()).toBe('14')
    expect(
      wrapper.get('[data-test="stat-new"] [data-test="stat-delta"]').attributes('data-trend'),
    ).toBe('down')
    expect(wrapper.get('[data-test="stat-new"] [data-test="stat-delta-sr"]').text()).toBe(
      'Down 12.5% vs last week',
    )
    expect(wrapper.get('[data-test="stat-staff"] [data-test="stat-value"]').text()).toBe('7')
    expect(wrapper.get('[data-test="stat-staff"] [data-test="stat-hint"]').text()).toBe(
      'Admins: 2 · Managers: 5',
    )
    expect(wrapper.get('[data-test="stat-signups"] [data-test="stat-title"]').text()).toBe(
      'Signups (30 days)',
    )
    // 10 × (0 + 1 + 2) = 30 signups over 30 days.
    expect(wrapper.get('[data-test="stat-signups"] [data-test="stat-value"]').text()).toBe('30')
    expect(wrapper.get('[data-test="stat-signups"] [data-test="stat-hint"]').text()).toBe(
      'Daily average: 1',
    )
    expect(wrapper.get('[data-test="updated-at"]').text()).toMatch(/^Updated Dec 7, 2026/)
  })

  it('passes 30 points to the signups chart and the roles to the donut', async () => {
    serve(() => ({ status: 200, data: { data: makeStats() } }))

    const wrapper = mount(DashboardPage)
    await flushPromises()

    const charts = wrapper.findAllComponents({ name: 'ApexChartStub' })
    const area = charts.find((chart) => chart.props('type') === 'area')
    const donut = charts.find((chart) => chart.props('type') === 'donut')
    expect(area?.props('series')[0].data).toHaveLength(30)
    expect(area?.props('options').xaxis.categories).toHaveLength(30)
    expect(donut?.props('series')).toEqual([2, 5, 1227])
  })

  it('shows the neutral delta when last week had no signups', async () => {
    serve(() => ({ status: 200, data: { data: makeStats({ new_users_change: null }) } }))

    const wrapper = mount(DashboardPage)
    await flushPromises()

    expect(wrapper.get('[data-test="stat-new"] [data-test="stat-delta-empty"]').text()).toBe(
      'No signups last week to compare with',
    )
  })

  it('shows an error with a retry that requests the stats again', async () => {
    let fail = true
    const calls = serve(() =>
      fail ? { status: 500, data: {} } : { status: 200, data: { data: makeStats() } },
    )

    const wrapper = mount(DashboardPage)
    await flushPromises()

    expect(wrapper.get('[data-test="stats-error"]').text()).toContain("Couldn't load this data.")
    expect(wrapper.find('[data-test="stats"]').exists()).toBe(false)

    fail = false
    await wrapper.get('[data-test="stats-retry"]').trigger('click')
    await flushPromises()

    expect(statsCalls(calls)).toHaveLength(2)
    expect(wrapper.find('[data-test="stats-error"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="stat-total"] [data-test="stat-value"]').text()).toBe('1,234')
  })

  it('aborts the request when unmounted', async () => {
    const calls = hang()

    const wrapper = mount(DashboardPage)
    await flushPromises()
    const signal = statsCalls(calls)[0]?.signal
    expect(signal?.aborted).toBe(false)

    wrapper.unmount()

    expect(signal?.aborted).toBe(true)
  })
})

describe('ComingSoonPage', () => {
  it('renders a placeholder', () => {
    expect(mount(ComingSoonPage).text()).toContain('Coming soon')
  })
})
