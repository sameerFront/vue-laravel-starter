import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import AppSidebar from '../AppSidebar.vue'
import { makeRouter, navItems } from './fixtures'

async function mountSidebar(collapsed: boolean, path = '/') {
  const router = await makeRouter(path)
  return mount(AppSidebar, {
    props: { items: navItems, collapsed },
    global: { plugins: [router] },
  })
}

describe('AppSidebar', () => {
  it('renders the brand and a labelled link per item', async () => {
    const wrapper = await mountSidebar(false)

    expect(wrapper.get('[data-test="app-brand"]').text()).toContain('Vue + Laravel Starter')
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Main navigation')
    expect(wrapper.findAll('nav a').map((a) => a.text())).toEqual([
      'Dashboard',
      'Users',
      'Activity',
    ])
  })

  it('marks the active link with aria-current="page"', async () => {
    const wrapper = await mountSidebar(false, '/users')

    expect(wrapper.get('[data-test="nav-users"]').attributes('aria-current')).toBe('page')
    expect(wrapper.get('[data-test="nav-dashboard"]').attributes('aria-current')).toBeUndefined()
  })

  it('uses w-64 expanded, sits on the start edge and offers a collapse button', async () => {
    const wrapper = await mountSidebar(false)
    const aside = wrapper.get('aside')

    expect(aside.classes()).toContain('w-64')
    expect(aside.classes()).toContain('border-e')

    const toggle = wrapper.get('[data-test="sidebar-toggle"]')
    expect(toggle.attributes('aria-label')).toBe('Collapse sidebar')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(toggle.get('svg').classes()).toContain('rtl:rotate-180')

    await toggle.trigger('click')
    expect(wrapper.emitted('toggle')).toHaveLength(1)
  })

  it('keeps accessible labels when collapsed to icons', async () => {
    const wrapper = await mountSidebar(true)

    expect(wrapper.get('aside').classes()).toContain('w-16')
    const link = wrapper.get('[data-test="nav-activity"]')
    expect(link.attributes('title')).toBe('Activity')
    expect(link.get('span').classes()).toContain('sr-only')
    expect(link.text()).toBe('Activity')
    expect(wrapper.get('[data-test="sidebar-toggle"]').attributes('aria-label')).toBe(
      'Expand sidebar',
    )
  })
})
