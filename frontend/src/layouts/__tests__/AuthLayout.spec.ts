import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import AuthLayout from '../AuthLayout.vue'

describe('AuthLayout', () => {
  it('renders the slot in a card with the app name and toolbar', () => {
    const wrapper = mount(AuthLayout, {
      slots: { default: '<form data-test="form">Sign in</form>' },
    })

    expect(wrapper.get('[data-test="auth-card"] [data-test="form"]').text()).toBe('Sign in')
    expect(wrapper.get('[data-test="app-brand"]').text()).toContain('Vue + Laravel Starter')
    expect(wrapper.find('[data-test="locale-switcher"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="theme-toggle"]').exists()).toBe(true)
    expect(wrapper.find('[data-slot="card-header"]').exists()).toBe(false)
  })

  it('renders optional title and description slots in the card header', () => {
    const wrapper = mount(AuthLayout, {
      slots: { title: 'Welcome back', description: 'Sign in to continue', default: 'form' },
    })

    expect(wrapper.get('[data-slot="card-title"]').text()).toBe('Welcome back')
    expect(wrapper.get('[data-slot="card-description"]').text()).toBe('Sign in to continue')
  })
})
