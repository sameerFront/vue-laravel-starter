import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { makeRouter, navItems, user } from '@/components/layout/__tests__/fixtures'
import { SIDEBAR_STORAGE_KEY } from '@/stores/layout'

import DashboardLayout from '../DashboardLayout.vue'

async function mountLayout() {
  const router = await makeRouter()
  return mount(DashboardLayout, {
    props: { items: navItems, user },
    slots: {
      default: '<p data-test="page">Page body</p>',
      title: '<h1>Dashboard</h1>',
      breadcrumb: '<span data-test="crumb">Home</span>',
    },
    global: { plugins: [router] },
  })
}

describe('DashboardLayout', () => {
  it('renders slots inside main with a skip link targeting it', async () => {
    const wrapper = await mountLayout()

    const main = wrapper.get('main')
    expect(main.attributes('id')).toBe('main-content')
    expect(main.get('[data-test="page"]').text()).toBe('Page body')
    expect(wrapper.get('header h1').text()).toBe('Dashboard')
    expect(wrapper.find('header [data-test="crumb"]').exists()).toBe(true)

    const skip = wrapper.get('[data-test="skip-link"]')
    expect(skip.attributes('href')).toBe('#main-content')
    expect(skip.text()).toBe('Skip to main content')
  })

  it('collapses the sidebar and persists the choice', async () => {
    const wrapper = await mountLayout()
    const aside = () => wrapper.get('[data-test="app-sidebar"]')

    expect(aside().classes()).toContain('w-64')

    await wrapper.get('[data-test="sidebar-toggle"]').trigger('click')

    expect(aside().classes()).toContain('w-16')
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe('true')
  })

  it('restores a collapsed sidebar', async () => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, 'true')
    const wrapper = await mountLayout()

    expect(wrapper.get('[data-test="app-sidebar"]').classes()).toContain('w-16')
  })

  it('re-emits logout from the header', async () => {
    const wrapper = await mountLayout()

    wrapper.findComponent({ name: 'AppHeader' }).vm.$emit('logout')

    expect(wrapper.emitted('logout')).toHaveLength(1)
  })
})
