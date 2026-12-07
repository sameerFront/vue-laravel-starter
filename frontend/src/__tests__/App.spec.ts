import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { makeUser } from '@/__tests__/fixtures/user'
import { useAuthStore } from '@/stores/auth'

import App from '../App.vue'
import { routes } from '../router/routes'

describe('App', () => {
  it('renders the signed-in area at the root', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    useAuthStore().setUser(makeUser({ name: 'Sara' }))
    const router = createRouter({ history: createMemoryHistory(), routes })
    await router.push('/')
    await router.isReady()

    const wrapper = mount(App, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('Vue + Laravel Starter')
    expect(wrapper.text()).toContain('Welcome back, Sara')
  })
})
