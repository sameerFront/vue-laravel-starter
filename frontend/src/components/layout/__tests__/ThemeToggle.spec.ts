import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ThemeToggle from '../ThemeToggle.vue'

describe('ThemeToggle', () => {
  it('cycles the mode and labels the icon button with the current mode', async () => {
    localStorage.setItem('theme', 'light')
    const wrapper = mount(ThemeToggle)
    const button = wrapper.get('[data-test="theme-toggle"]')

    expect(button.attributes('aria-label')).toBe('Change theme (current: light)')

    await button.trigger('click')
    expect(button.attributes('aria-label')).toBe('Change theme (current: dark)')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    await button.trigger('click')
    expect(button.attributes('aria-label')).toBe('Change theme (current: system)')
  })

  it('shows the mode as text in the text variant', () => {
    localStorage.setItem('theme', 'dark')
    const wrapper = mount(ThemeToggle, { props: { variant: 'text' } })

    expect(wrapper.text()).toBe('Theme: dark')
  })
})
