import type { RouteRecordRaw } from 'vue-router'

/**
 * Route meta drives the auth guard (see guards.ts): `requiresAuth`, `guestOnly`,
 * `requiresVerified`, `permission`. Auth pages and the dashboard arrive in Wave 3.
 */
export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/HomePage.vue'),
  },
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('@/pages/errors/ForbiddenPage.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/errors/NotFoundPage.vue'),
  },
]
