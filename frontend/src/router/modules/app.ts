import type { RouteRecordRaw } from 'vue-router'

/** Main application area. */
export const appRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/HomePage.vue'),
  },
]
