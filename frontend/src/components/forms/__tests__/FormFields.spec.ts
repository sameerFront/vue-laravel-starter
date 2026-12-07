import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import { Input } from '@/components/ui/input'

import FormField from '../FormField.vue'
import PasswordInput from '../PasswordInput.vue'

describe('FormField', () => {
  const mountField = (props: Record<string, unknown>) =>
    mount(FormField, {
      props: { id: 'email', label: 'Email', ...props },
      slots: {
        default: (field: { id: string; invalid?: boolean; describedBy?: string }) =>
          h(Input, {
            id: field.id,
            'aria-invalid': field.invalid,
            'aria-describedby': field.describedBy,
          }),
      },
    })

  it('links the label to the control', () => {
    const wrapper = mountField({})

    expect(wrapper.get('label').attributes('for')).toBe('email')
    expect(wrapper.get('input').attributes('id')).toBe('email')
    expect(wrapper.get('input').attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('shows the error and marks the control invalid', () => {
    const wrapper = mountField({ error: 'Email is required.', description: 'We never share it.' })

    expect(wrapper.get('[role="alert"]').text()).toBe('Email is required.')
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('input').attributes('aria-describedby')).toBe(
      'email-description email-error',
    )
  })
})

describe('PasswordInput', () => {
  it('binds v-model and toggles visibility with an accessible label', async () => {
    const Host = defineComponent({
      setup() {
        const password = ref('secret')
        return () =>
          h(PasswordInput, {
            modelValue: password.value,
            'onUpdate:modelValue': (v: string) => (password.value = v),
            id: 'password',
            autocomplete: 'current-password',
          })
      },
    })
    const wrapper = mount(Host)
    const input = wrapper.get('[data-test="password-input"]')
    const toggle = wrapper.get('[data-test="password-toggle"]')

    expect(input.attributes('type')).toBe('password')
    expect(input.attributes('id')).toBe('password')
    expect(input.attributes('autocomplete')).toBe('current-password')
    expect((input.element as HTMLInputElement).value).toBe('secret')
    expect(toggle.attributes('aria-label')).toBe('Show password')

    await toggle.trigger('click')
    expect(input.attributes('type')).toBe('text')
    expect(toggle.attributes('aria-label')).toBe('Hide password')
    expect(toggle.attributes('aria-pressed')).toBe('true')
  })
})
