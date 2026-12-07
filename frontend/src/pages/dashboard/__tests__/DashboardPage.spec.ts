import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import { makeUser } from '@/__tests__/fixtures/user'
import ComingSoonPage from '@/pages/common/ComingSoonPage.vue'
import { useAuthStore } from '@/stores/auth'
import { useLocaleStore } from '@/stores/locale'

import DashboardPage from '../DashboardPage.vue'

describe('DashboardPage', () => {
  it('greets the user and shows the health card', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    useAuthStore().setUser(makeUser({ name: 'Sara' }))

    const wrapper = mount(DashboardPage)
    await flushPromises()

    expect(wrapper.get('[data-test="welcome"]').text()).toBe('Welcome back, Sara')
    expect(wrapper.find('[data-test="health-error"]').exists()).toBe(true)
  })

  it('greets in Arabic', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    useAuthStore().setUser(makeUser({ name: 'سارة' }))
    await useLocaleStore().setLocale('ar')

    const wrapper = mount(DashboardPage)

    expect(wrapper.get('[data-test="welcome"]').text()).toBe('مرحبًا بعودتك يا سارة')
  })
})

describe('ComingSoonPage', () => {
  it('renders a placeholder', () => {
    expect(mount(ComingSoonPage).text()).toContain('Coming soon')
  })
})
