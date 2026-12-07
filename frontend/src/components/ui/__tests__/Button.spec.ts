import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { Button, buttonVariants } from '@/components/ui/button'

describe('Button', () => {
  it('renders the default variant as a button', () => {
    const wrapper = mount(Button, { slots: { default: 'Save' } })

    expect(wrapper.element.tagName).toBe('BUTTON')
    expect(wrapper.text()).toBe('Save')
    expect(wrapper.attributes('data-variant')).toBeUndefined()
    expect(wrapper.classes()).toContain('bg-primary')
  })

  it.each([
    ['destructive', 'text-destructive'],
    ['outline', 'border-border'],
    ['secondary', 'bg-secondary'],
    ['ghost', 'hover:bg-muted'],
    ['link', 'underline-offset-4'],
  ] as const)('renders the %s variant', (variant, expected) => {
    const wrapper = mount(Button, { props: { variant } })

    expect(wrapper.attributes('data-variant')).toBe(variant)
    expect(wrapper.classes()).toContain(expected)
  })

  it('applies sizes and merges custom classes', () => {
    const wrapper = mount(Button, { props: { size: 'icon', class: 'size-10' } })

    expect(wrapper.classes()).toContain('size-10')
    expect(wrapper.classes()).not.toContain('size-8')
  })

  it('uses only logical inline padding utilities', () => {
    const classes = buttonVariants({ size: 'default' })

    expect(classes).toMatch(/\bps-2\b/)
    expect(classes).not.toMatch(/\b(pl|pr|ml|mr)-/)
  })
})
