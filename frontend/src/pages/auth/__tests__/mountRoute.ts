import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { authGuard } from '@/router/guards'
import { passwordRoutes } from '@/router/modules/password'
import { verificationRoutes } from '@/router/modules/verification'
import { useAuthStore } from '@/stores/auth'
import type { User } from '@/types/user'

const Stub = (name: string) => defineComponent({ render: () => h('div', { 'data-test': name }) })

/** Mounts the real password/verification routes (with the auth guard) at `path`. */
export async function mountRoute(path: string, user: User | null = null) {
  useAuthStore().setUser(user)

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Stub('home-page') },
      { path: '/login', component: Stub('login-page') },
      ...passwordRoutes,
      ...verificationRoutes,
    ],
  })
  router.beforeEach(authGuard)
  await router.push(path)

  const wrapper = mount(defineComponent({ render: () => h(RouterView) }), {
    global: { plugins: [router] },
    attachTo: document.body,
  })
  await flushPromises()

  return { wrapper, router }
}
