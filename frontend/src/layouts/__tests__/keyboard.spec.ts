import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

import { makeRouter, navItems, user } from '@/components/layout/__tests__/fixtures'

import DashboardLayout from '../DashboardLayout.vue'

/** Keyboard and focus behaviour of the app shell. */
async function mountLayout(path = '/') {
  const router = await makeRouter(path)
  const wrapper = mount(DashboardLayout, {
    props: { items: navItems, user },
    slots: { default: '<p>Page body</p>', title: '<h1>Title</h1>' },
    global: { plugins: [router] },
    attachTo: document.body,
  })
  await flushPromises()
  return { wrapper, router }
}

const active = () => document.activeElement as HTMLElement | null

afterEach(() => {
  document.body.innerHTML = ''
})

describe('DashboardLayout keyboard support', () => {
  it('makes the skip link the first focusable element', async () => {
    await mountLayout()
    const first = document.body.querySelector<HTMLElement>('a[href], button')
    expect(first?.dataset.test).toBe('skip-link')
  })

  it('moves focus to main from the skip link without touching the route', async () => {
    const { wrapper, router } = await mountLayout('/users')

    const main = wrapper.get('main')
    expect(main.attributes('id')).toBe('main-content')
    expect(main.attributes('tabindex')).toBe('-1')

    await wrapper.get('[data-test="skip-link"]').trigger('click')

    expect(active()).toBe(main.element)
    expect(router.currentRoute.value.fullPath).toBe('/users')
  })

  it('marks only the current nav item with aria-current="page"', async () => {
    const { wrapper } = await mountLayout('/activity')
    const current = wrapper.findAll('[aria-current="page"]')
    expect(current.map((link) => link.attributes('data-test'))).toEqual(['nav-activity'])
  })

  it('traps focus in the mobile nav sheet and returns it to the menu button', async () => {
    const { wrapper } = await mountLayout()
    const trigger = wrapper.get('[data-test="mobile-menu-button"]')
    ;(trigger.element as HTMLElement).focus()

    await trigger.trigger('click')
    await flushPromises()

    const sheet = document.querySelector<HTMLElement>('[data-test="mobile-nav"]')
    expect(sheet).not.toBeNull()
    expect(sheet?.getAttribute('role')).toBe('dialog')
    expect(sheet?.contains(active())).toBe(true)
    // Everything behind the modal sheet is hidden from assistive tech.
    expect(wrapper.element.closest('[aria-hidden="true"]')).not.toBeNull()

    sheet?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()

    expect(document.querySelector('[data-test="mobile-nav"]')).toBeNull()
    expect(active()).toBe(trigger.element)
  })

  it('gives every button in the shell an accessible name', async () => {
    await mountLayout()
    const unnamed = [...document.body.querySelectorAll('button')].filter(
      (button) => !(button.getAttribute('aria-label') ?? button.textContent?.trim()),
    )
    expect(unnamed.map((button) => button.outerHTML)).toEqual([])
  })
})
