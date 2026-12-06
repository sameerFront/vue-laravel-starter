import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import HomePage from '../HomePage.vue'

describe('HomePage', () => {
  it('shows service statuses when healthy', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ status: 'ok', services: { database: 'ok', redis: 'ok' } }),
      }),
    )

    const wrapper = mount(HomePage)
    await nextTick()
    expect(wrapper.find('[data-test="health-loading"]').exists()).toBe(true)
    await flushPromises()

    expect(wrapper.find('[data-test="health-ok"]').text()).toContain('Database: ok')
  })

  it('shows an error when the backend is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))

    const wrapper = mount(HomePage)
    await flushPromises()

    expect(wrapper.find('[data-test="health-error"]').exists()).toBe(true)
  })
})
