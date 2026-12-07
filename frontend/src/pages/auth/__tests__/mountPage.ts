import { flushPromises, mount } from '@vue/test-utils'
import type { Component } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

const Stub = { template: '<div />' }

/** Mounts an auth page at `path` with a memory router of stub destinations. */
export async function mountPage(page: Component, path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Stub },
      { path: '/login', component: page },
      { path: '/register', component: page },
      { path: '/forgot-password', component: Stub },
      { path: '/verify-email', component: Stub },
      { path: '/app/users', component: Stub },
    ],
  })
  await router.push(path)
  await router.isReady()

  const wrapper = mount(page, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}

/** JSON body of a captured request. */
export const bodyOf = (config: { data?: unknown }): Record<string, unknown> =>
  JSON.parse(String(config.data)) as Record<string, unknown>
