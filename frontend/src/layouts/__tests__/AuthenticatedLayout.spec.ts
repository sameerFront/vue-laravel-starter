import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { fakeAdapter, isCsrfCall, restoreAdapter } from '@/__tests__/helpers/fakeAdapter'
import { adminUser, makeUser } from '@/__tests__/fixtures/user'
import { resetCsrfCookie } from '@/api'
import { useAuthStore } from '@/stores/auth'

import AuthenticatedLayout from '../AuthenticatedLayout.vue'
import DashboardLayout from '../DashboardLayout.vue'

const Page = { template: '<p data-test="page">page</p>' }

async function mountLayout() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        component: AuthenticatedLayout,
        children: [
          { path: '', component: Page, meta: { titleKey: 'nav.dashboard' } },
          { path: 'users', component: Page, meta: { titleKey: 'nav.users' } },
        ],
      },
      { path: '/login', component: { template: '<p>login</p>' } },
    ],
  })
  await router.push('/')
  await router.isReady()

  const wrapper = mount(
    { template: '<RouterView />' },
    { global: { plugins: [router] }, attachTo: document.body },
  )
  await flushPromises()
  return { wrapper, router }
}

afterEach(() => {
  restoreAdapter()
  resetCsrfCookie()
  document.body.innerHTML = ''
})

describe('AuthenticatedLayout', () => {
  it('renders the child page with its title', async () => {
    useAuthStore().setUser(makeUser())
    const { wrapper } = await mountLayout()

    expect(wrapper.find('[data-test="page"]').exists()).toBe(true)
    expect(wrapper.get('[data-test="page-title"]').text()).toBe('Dashboard')
  })

  it('hides items the user has no permission for', async () => {
    useAuthStore().setUser(makeUser())
    const { wrapper } = await mountLayout()

    expect(wrapper.find('[data-test="nav-dashboard"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="nav-profile"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="nav-users"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="nav-activity"]').exists()).toBe(false)
  })

  it('shows every item to admins', async () => {
    useAuthStore().setUser(adminUser())
    const { wrapper } = await mountLayout()

    for (const key of ['dashboard', 'users', 'activity', 'profile']) {
      expect(wrapper.find(`[data-test="nav-${key}"]`).exists()).toBe(true)
    }
  })

  it('passes the signed-in user to the layout', async () => {
    useAuthStore().setUser(makeUser({ name: 'Sara Ahmed', avatar_url: 'http://x.test/a.png' }))
    const { wrapper } = await mountLayout()

    expect(wrapper.findComponent(DashboardLayout).props('user')).toEqual({
      name: 'Sara Ahmed',
      email: 'sara@example.com',
      avatarUrl: 'http://x.test/a.png',
    })
  })

  it('logs out, clears the store and goes to the login page', async () => {
    const calls = fakeAdapter(() => ({ status: 204 }))
    const auth = useAuthStore()
    auth.setUser(makeUser())
    const { wrapper, router } = await mountLayout()

    wrapper.findComponent(DashboardLayout).vm.$emit('logout')
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/login'))

    expect(auth.user).toBeNull()
    expect(calls.some((c) => c.url === '/logout')).toBe(true)
    expect(calls.some(isCsrfCall)).toBe(true)
  })

  it('still leaves when the logout request fails', async () => {
    fakeAdapter((config) => (isCsrfCall(config) ? { status: 204 } : 'network'))
    const auth = useAuthStore()
    auth.setUser(makeUser())
    const { wrapper, router } = await mountLayout()

    wrapper.findComponent(DashboardLayout).vm.$emit('logout')
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/login'))
    expect(auth.user).toBeNull()
  })
})
