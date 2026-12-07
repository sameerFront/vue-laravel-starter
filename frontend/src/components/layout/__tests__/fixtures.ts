import { ActivityIcon, LayoutDashboardIcon, UsersIcon } from '@lucide/vue'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'

import type { LayoutUser, NavItem } from '@/types/navigation'

export const navItems: NavItem[] = [
  { key: 'dashboard', labelKey: 'nav.dashboard', to: '/', icon: LayoutDashboardIcon },
  { key: 'users', labelKey: 'nav.users', to: '/users', icon: UsersIcon, permission: 'users.view' },
  { key: 'activity', labelKey: 'nav.activity', to: '/activity', icon: ActivityIcon },
]

export const user: LayoutUser = { name: 'Jane Doe', email: 'jane@example.com' }

const Stub = defineComponent({ render: () => h('div') })

/** Memory router with stub pages for every nav target, already navigated to `path`. */
export async function makeRouter(path = '/'): Promise<Router> {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/', '/users', '/activity', '/profile'].map((p) => ({ path: p, component: Stub })),
  })
  await router.push(path)
  await router.isReady()
  return router
}
