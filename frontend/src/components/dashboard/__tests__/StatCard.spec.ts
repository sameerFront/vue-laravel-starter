import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import { useLocaleStore } from '@/stores/locale'

import StatCard from '../StatCard.vue'

describe('StatCard', () => {
  it('formats the value for English', () => {
    const wrapper = mount(StatCard, { props: { title: 'Total users', value: 1234 } })

    expect(wrapper.get('[data-test="stat-title"]').text()).toBe('Total users')
    expect(wrapper.get('[data-test="stat-value"]').text()).toBe('1,234')
    expect(wrapper.find('[data-test="stat-delta"]').exists()).toBe(false)
  })

  it('formats the value with Arabic-Indic digits in Arabic', async () => {
    await useLocaleStore().setLocale('ar')
    const wrapper = mount(StatCard, { props: { title: 'x', value: 1234 } })

    await vi.waitFor(() => expect(wrapper.get('[data-test="stat-value"]').text()).toBe('١٬٢٣٤'))
  })

  it('shows a positive delta in the success colour with an up icon', () => {
    const wrapper = mount(StatCard, {
      props: { title: 'New', value: 9, delta: 12.5, deltaLabel: 'vs last week' },
    })

    const delta = wrapper.get('[data-test="stat-delta"]')
    expect(delta.attributes('data-trend')).toBe('up')
    expect(wrapper.get('[data-test="stat-delta-badge"]').text()).toBe('+12.5%')
    expect(wrapper.get('[data-test="stat-delta-badge"]').classes()).toContain('text-emerald-700')
    expect(wrapper.find('[data-icon="up"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="stat-delta-sr"]').text()).toBe('Up 12.5% vs last week')
  })

  it('shows a negative delta in the destructive colour with a down icon', () => {
    const wrapper = mount(StatCard, {
      props: { title: 'New', value: 7, delta: -12.5, deltaLabel: 'vs last week' },
    })

    const badge = wrapper.get('[data-test="stat-delta-badge"]')
    expect(badge.classes()).toContain('text-destructive')
    expect(badge.text()).toBe('-12.5%')
    expect(wrapper.find('[data-icon="down"]').exists()).toBe(true)
    expect(wrapper.find('[data-icon="up"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="stat-delta-sr"]').text()).toBe('Down 12.5% vs last week')
  })

  it('shows a zero delta as muted', () => {
    const wrapper = mount(StatCard, {
      props: { title: 'New', value: 7, delta: 0, deltaLabel: 'vs last week' },
    })

    expect(wrapper.get('[data-test="stat-delta"]').attributes('data-trend')).toBe('flat')
    expect(wrapper.get('[data-test="stat-delta-badge"]').classes()).toContain(
      'text-muted-foreground',
    )
    expect(wrapper.get('[data-test="stat-delta-sr"]').text()).toBe('No change vs last week')
  })

  it('shows the neutral text when there is nothing to compare with', () => {
    const wrapper = mount(StatCard, {
      props: { title: 'New', value: 3, delta: null, noDeltaLabel: 'No signups last week' },
    })

    expect(wrapper.get('[data-test="stat-delta"]').attributes('data-trend')).toBe('none')
    expect(wrapper.get('[data-test="stat-delta-empty"]').text()).toBe('No signups last week')
    expect(wrapper.find('[data-test="stat-delta-badge"]').exists()).toBe(false)
  })

  it('renders the hint and icon slot', () => {
    const wrapper = mount(StatCard, {
      props: { title: 'Total', value: 1, hint: 'All accounts' },
      slots: { icon: '<svg data-test="icon" />' },
    })

    expect(wrapper.get('[data-test="stat-hint"]').text()).toBe('All accounts')
    expect(wrapper.find('[data-test="icon"]').exists()).toBe(true)
  })

  it('shows skeletons while loading', () => {
    const wrapper = mount(StatCard, { props: { title: 'Total', loading: true } })

    expect(wrapper.find('[data-test="stat-skeleton"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="stat-value"]').exists()).toBe(false)
    expect(wrapper.get('[data-test="stat-card"]').attributes('aria-busy')).toBe('true')
  })

  it('shows a dash when there is no value', () => {
    const wrapper = mount(StatCard, { props: { title: 'Total' } })

    expect(wrapper.get('[data-test="stat-value"]').text()).toBe('—')
  })
})
