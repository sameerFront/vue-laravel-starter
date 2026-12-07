import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { adminUser } from '@/__tests__/fixtures/user'
import { axe } from '@/__tests__/helpers/axe'
import { makeRouter, navItems, user } from '@/components/layout/__tests__/fixtures'
import { useAuthStore } from '@/stores/auth'
import { useLayoutStore } from '@/stores/layout'
import { useLocaleStore } from '@/stores/locale'

import AuthenticatedLayout from '../AuthenticatedLayout.vue'
import AuthLayout from '../AuthLayout.vue'
import DashboardLayout from '../DashboardLayout.vue'

afterEach(() => {
  document.body.innerHTML = ''
})

async function mountDashboardLayout() {
  const router = await makeRouter('/users')
  const wrapper = mount(DashboardLayout, {
    props: { items: navItems, user },
    slots: {
      default: '<p>Page body</p>',
      title: '<h1>Users</h1>',
    },
    global: { plugins: [router] },
    attachTo: document.body,
  })
  await flushPromises()
  return wrapper
}

describe('DashboardLayout accessibility', () => {
  it('has no violations with the sidebar expanded', async () => {
    await mountDashboardLayout()
    expect(await axe(document.body)).toHaveNoViolations()
  })

  it('has no violations with the sidebar collapsed', async () => {
    useLayoutStore().toggleSidebar()
    await mountDashboardLayout()
    expect(await axe(document.body)).toHaveNoViolations()
  })

  it('has no violations with the user menu open', async () => {
    const wrapper = await mountDashboardLayout()

    const trigger = wrapper.get('[data-test="user-menu-trigger"]')
    await trigger.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(document.querySelector('[data-test="user-menu-content"]')).not.toBeNull()

    // The open menu (role="menu") is portalled to <body>, outside the header's
    // landmark; `region` can't tell it belongs to its trigger, so it's off here only.
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations()
  })

  it('has no violations with the mobile navigation open', async () => {
    useLayoutStore().setMobileNav(true)
    await mountDashboardLayout()
    expect(document.querySelector('[data-test="mobile-nav"]')).not.toBeNull()

    expect(await axe(document.body)).toHaveNoViolations()
  })

  it('has no violations in Arabic (RTL)', async () => {
    await useLocaleStore().setLocale('ar')
    await mountDashboardLayout()
    expect(await axe(document.body)).toHaveNoViolations()
  })
})

describe('AuthenticatedLayout accessibility', () => {
  it('has no violations around a routed page', async () => {
    useAuthStore().setUser(adminUser())
    const Page = defineComponent({ render: () => h('p', 'Page body') })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/',
          component: AuthenticatedLayout,
          children: [{ path: '', component: Page, meta: { titleKey: 'nav.dashboard' } }],
        },
        { path: '/login', component: Page },
      ],
    })
    await router.push('/')
    await router.isReady()

    mount(RouterView, { global: { plugins: [router] }, attachTo: document.body })
    await flushPromises()

    expect(document.querySelector('h1')?.textContent).toBe('Dashboard')
    expect(await axe(document.body)).toHaveNoViolations()
  })
})

describe('AuthLayout accessibility', () => {
  it('has no violations', async () => {
    mount(AuthLayout, {
      slots: { title: '<h1>Welcome</h1>', description: 'Sign in', default: '<p>Form</p>' },
      attachTo: document.body,
    })
    await flushPromises()
    expect(await axe(document.body)).toHaveNoViolations()
  })
})
