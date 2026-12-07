import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import LocaleSwitcher from '../LocaleSwitcher.vue'

describe('LocaleSwitcher', () => {
  it('offers the other language and flips the document direction', async () => {
    const wrapper = mount(LocaleSwitcher)
    const button = wrapper.get('[data-test="locale-switcher"]')

    expect(button.text()).toBe('العربية')
    expect(button.attributes('lang')).toBe('ar')

    await button.trigger('click')
    // Arabic messages are code-split, so the switch completes after a dynamic import.
    await vi.waitFor(() => expect(document.documentElement.dir).toBe('rtl'))

    expect(button.text()).toBe('English')
    expect(button.attributes('lang')).toBe('en')
    expect(button.attributes('aria-label')).toBe('اللغة')
  })
})
