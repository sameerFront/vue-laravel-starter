import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import { useLocaleStore } from '@/stores/locale'

import BackendHealthCard from '../BackendHealthCard.vue'

const healthy = (redis = 'ok') =>
  vi.fn<() => Promise<Partial<Response>>>().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ status: 'ok', services: { database: 'ok', redis } }),
  })

describe('BackendHealthCard', () => {
  it('shows a loading state, then service statuses', async () => {
    vi.stubGlobal('fetch', healthy())

    const wrapper = mount(BackendHealthCard)
    await nextTick()
    expect(wrapper.find('[data-test="health-loading"]').exists()).toBe(true)
    await flushPromises()

    expect(wrapper.get('[data-test="health-ok"]').text()).toContain('Database: ok')
  })

  it('shows an error when the backend is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))

    const wrapper = mount(BackendHealthCard)
    await flushPromises()

    expect(wrapper.find('[data-test="health-error"]').exists()).toBe(true)
  })

  it('translates statuses', async () => {
    vi.stubGlobal('fetch', healthy('down'))
    await useLocaleStore().setLocale('ar')

    const wrapper = mount(BackendHealthCard)
    await flushPromises()

    expect(wrapper.get('[data-test="health-ok"]').text()).toContain('قاعدة البيانات: يعمل')
    expect(wrapper.get('[data-test="health-ok"]').text()).toContain('Redis: متوقف')
  })
})
