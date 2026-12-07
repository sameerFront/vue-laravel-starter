import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

import UserMenu from '../UserMenu.vue'
import { makeRouter, user } from './fixtures'

async function mountMenu(props: InstanceType<typeof UserMenu>['$props']) {
  const router = await makeRouter()
  const wrapper = mount(UserMenu, {
    props,
    attachTo: document.body,
    global: { plugins: [router] },
  })
  return { wrapper, router }
}

async function open(wrapper: Awaited<ReturnType<typeof mountMenu>>['wrapper']) {
  await wrapper.get('[data-test="user-menu-trigger"]').trigger('keydown', { key: 'Enter' })
  await flushPromises()
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('UserMenu', () => {
  it('shows initials when there is no avatar', async () => {
    const { wrapper } = await mountMenu({ user: { ...user, name: 'Jane Q. Doe' } })
    await flushPromises()

    expect(wrapper.get('[data-test="user-initials"]').text()).toBe('JD')
    expect(wrapper.get('[data-test="user-menu-trigger"]').attributes('aria-label')).toBe(
      'Account menu',
    )
    wrapper.unmount()
  })

  it('lists name, email and a profile link, and emits logout', async () => {
    const { wrapper } = await mountMenu({ user })
    await open(wrapper)

    const content = document.body.querySelector('[data-test="user-menu-content"]')
    expect(content?.textContent).toContain('Jane Doe')
    expect(content?.textContent).toContain('jane@example.com')
    expect(
      document.body.querySelector('[data-test="user-menu-profile"]')?.getAttribute('href'),
    ).toBe('/profile')

    document.body.querySelector<HTMLElement>('[data-test="user-menu-logout"]')?.click()
    await flushPromises()

    expect(wrapper.emitted('logout')).toHaveLength(1)
    wrapper.unmount()
  })

  it('renders a placeholder while there is no user', async () => {
    const { wrapper } = await mountMenu({ user: null })

    expect(wrapper.find('[data-test="user-menu-placeholder"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="user-menu-trigger"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
