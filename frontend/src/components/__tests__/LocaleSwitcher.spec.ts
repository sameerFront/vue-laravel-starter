import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import LocaleSwitcher from '../LocaleSwitcher.vue'

describe('LocaleSwitcher', () => {
  it('offers the other language and flips the document direction', async () => {
    const wrapper = mount(LocaleSwitcher)
    const button = wrapper.get('[data-test="locale-switcher"]')

    // Accessible name = sr-only prefix + the visible name (label-in-name).
    expect(button.text()).toBe('Switch language to العربية')
    expect(button.attributes('aria-label')).toBeUndefined()
    expect(button.get('[data-test="locale-name"]').text()).toBe('العربية')
    expect(button.get('[data-test="locale-name"]').attributes('lang')).toBe('ar')
    expect(button.attributes('lang')).toBeUndefined()

    await button.trigger('click')
    // Arabic messages are code-split, so the switch completes after a dynamic import.
    await vi.waitFor(() => expect(document.documentElement.dir).toBe('rtl'))

    expect(button.text()).toBe('تغيير اللغة إلى English')
    expect(button.get('[data-test="locale-name"]').attributes('lang')).toBe('en')
  })
})
