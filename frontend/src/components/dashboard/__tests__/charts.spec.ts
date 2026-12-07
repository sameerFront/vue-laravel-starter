import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

import { useLocaleStore } from '@/stores/locale'
import { useThemeStore } from '@/stores/theme'

import RolesChart from '../RolesChart.vue'
import SignupsChart from '../SignupsChart.vue'

// jsdom can't render ApexCharts: stand in a component that exposes its props.
vi.mock('../LazyApexChart', () => ({
  ApexChart: defineComponent({
    name: 'ApexChartStub',
    props: { type: String, height: [String, Number], options: Object, series: Array },
    setup: () => () => h('div', { 'data-test': 'apexchart' }),
  }),
}))

const points = [
  { date: '2026-12-01', count: 1 },
  { date: '2026-12-02', count: 1500 },
  { date: '2026-12-03', count: 3 },
]

describe('SignupsChart', () => {
  it('passes day labels and counts to the chart', () => {
    const wrapper = mount(SignupsChart, { props: { points } })
    const chart = wrapper.getComponent({ name: 'ApexChartStub' })

    expect(chart.props('type')).toBe('area')
    expect(chart.props('series')).toEqual([{ name: 'Signups', data: [1, 1500, 3] }])
    expect(chart.props('options').xaxis.categories).toEqual(['Dec 1', 'Dec 2', 'Dec 3'])
  })

  it('renders an accessible data table', () => {
    const wrapper = mount(SignupsChart, { props: { points } })

    expect(wrapper.get('table').text()).toContain('Dec 2, 2026')
    expect(wrapper.get('table').text()).toContain('1,500')
  })

  it('reverses time and moves the y-axis in Arabic', async () => {
    await useLocaleStore().setLocale('ar')
    const wrapper = mount(SignupsChart, { props: { points } })

    const chart = wrapper.getComponent({ name: 'ApexChartStub' })
    expect(chart.props('series')[0].data).toEqual([3, 1500, 1])
    expect(chart.props('options').yaxis.opposite).toBe(true)
    expect(chart.props('options').xaxis.categories[0]).toContain('٣')
  })

  it('re-creates the chart when the theme changes', async () => {
    const wrapper = mount(SignupsChart, { props: { points } })
    const before = wrapper.getComponent({ name: 'ApexChartStub' })

    useThemeStore().setMode('dark')
    await nextTick()

    const after = wrapper.getComponent({ name: 'ApexChartStub' })
    expect(after.props('options').theme.mode).toBe('dark')
    expect(after.vm).not.toBe(before.vm)
  })

  it('shows a skeleton while loading', () => {
    const wrapper = mount(SignupsChart, { props: { loading: true } })

    expect(wrapper.find('[data-test="chart-skeleton"]').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'ApexChartStub' }).exists()).toBe(false)
  })
})

describe('RolesChart', () => {
  const byRole = { admin: 2, manager: 5, user: 1227 }

  it('passes translated roles, counts and the total', () => {
    const wrapper = mount(RolesChart, { props: { byRole } })
    const chart = wrapper.getComponent({ name: 'ApexChartStub' })

    expect(chart.props('type')).toBe('donut')
    expect(chart.props('series')).toEqual([2, 5, 1227])
    expect(chart.props('options').labels).toEqual(['Admin', 'Manager', 'User'])
    expect(chart.props('options').plotOptions.pie.donut.labels.total.formatter()).toBe('1,234')
    expect(wrapper.get('table').text()).toContain('1,234')
  })

  it('formats the total with Arabic-Indic digits in Arabic', async () => {
    await useLocaleStore().setLocale('ar')
    const wrapper = mount(RolesChart, { props: { byRole } })

    const options = wrapper.getComponent({ name: 'ApexChartStub' }).props('options')
    await vi.waitFor(() =>
      expect(options.plotOptions.pie.donut.labels.total.formatter()).toBe('١٬٢٣٤'),
    )
  })

  it('shows a skeleton while loading', () => {
    const wrapper = mount(RolesChart, { props: { loading: true } })

    expect(wrapper.find('[data-test="chart-skeleton"]').exists()).toBe(true)
  })
})
