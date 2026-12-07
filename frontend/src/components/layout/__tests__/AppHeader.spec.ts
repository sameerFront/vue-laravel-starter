import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useLayoutStore } from '@/stores/layout'

import AppHeader from '../AppHeader.vue'
import { makeRouter, navItems, user } from './fixtures'

async function mountHeader() {
  const router = await makeRouter()
  return mount(AppHeader, {
    props: { items: navItems, user },
    slots: { title: '<h1>Overview</h1>' },
    attachTo: document.body,
    global: { plugins: [router] },
  })
}

const sheet = () => document.body.querySelector<HTMLElement>('[data-test="mobile-nav"]')

afterEach(() => {
  document.body.innerHTML = ''
})

describe('AppHeader', () => {
  it('renders the title slot and the end-side controls', async () => {
    const wrapper = await mountHeader()

    expect(wrapper.get('h1').text()).toBe('Overview')
    expect(wrapper.find('[data-test="locale-switcher"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="theme-toggle"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="user-menu-trigger"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('flips the document direction from the locale switcher', async () => {
    const wrapper = await mountHeader()

    await wrapper.get('[data-test="locale-switcher"]').trigger('click')
    await vi.waitFor(() => expect(document.documentElement.dir).toBe('rtl'))

    expect(document.documentElement.lang).toBe('ar')
    expect(wrapper.get('[data-test="mobile-menu-button"]').attributes('aria-label')).toBe(
      'فتح القائمة',
    )
    wrapper.unmount()
  })

  it('opens the navigation sheet on the start side and closes it on navigation', async () => {
    const wrapper = await mountHeader()
    const layout = useLayoutStore()
    const button = wrapper.get('[data-test="mobile-menu-button"]')

    expect(button.attributes('aria-label')).toBe('Open menu')
    expect(sheet()).toBeNull()

    await button.trigger('click')
    await flushPromises()

    expect(layout.mobileNavOpen).toBe(true)
    expect(sheet()?.dataset.side).toBe('start')
    expect(sheet()?.classList).toContain('start-0')
    expect(sheet()?.querySelector('[aria-label="Close menu"]')).not.toBeNull()

    sheet()?.querySelector<HTMLElement>('[data-test="nav-users"]')?.click()
    await flushPromises()

    expect(layout.mobileNavOpen).toBe(false)
    wrapper.unmount()
  })

  it('re-emits logout from the user menu', async () => {
    const wrapper = await mountHeader()

    wrapper.findComponent({ name: 'UserMenu' }).vm.$emit('logout')

    expect(wrapper.emitted('logout')).toHaveLength(1)
    wrapper.unmount()
  })
})
