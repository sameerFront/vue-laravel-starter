import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { useLocaleStore } from '@/stores/locale'

import ForbiddenPage from '../ForbiddenPage.vue'
import NotFoundPage from '../NotFoundPage.vue'

function mountWithRouter(component: object) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })
  return mount(component, { global: { plugins: [router] } })
}

describe('error pages', () => {
  it('renders the 403 page with a link home', () => {
    const wrapper = mountWithRouter(ForbiddenPage)

    expect(wrapper.text()).toContain('403')
    expect(wrapper.get('h1').text()).toBe('Access denied')
    expect(wrapper.get('[data-test="back-home"]').attributes('href')).toBe('/')
  })

  it('renders the 404 page in Arabic', async () => {
    await useLocaleStore().setLocale('ar')
    const wrapper = mountWithRouter(NotFoundPage)

    await vi.waitFor(() => expect(wrapper.get('h1').text()).toBe('الصفحة غير موجودة'))
    expect(wrapper.text()).toContain('العودة إلى الرئيسية')
  })
})
