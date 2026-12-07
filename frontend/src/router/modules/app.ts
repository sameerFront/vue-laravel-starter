import type { RouteRecordRaw } from 'vue-router'

import { Permission } from '@/types/permissions'

/**
 * Signed-in area. Meta on the parent (auth + verified email) applies to every
 * child; each child adds its permission and page title.
 */
export const appRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/layouts/AuthenticatedLayout.vue'),
    meta: { requiresAuth: true, requiresVerified: true },
    children: [
      {
        path: '',
        name: 'dashboard',
        component: () => import('@/pages/dashboard/DashboardPage.vue'),
        meta: { permission: Permission.DashboardView, titleKey: 'nav.dashboard' },
      },
      {
        path: 'users',
        name: 'users',
        component: () => import('@/pages/common/ComingSoonPage.vue'),
        meta: { permission: Permission.UsersView, titleKey: 'nav.users' },
      },
      {
        path: 'activity',
        name: 'activity',
        component: () => import('@/pages/common/ComingSoonPage.vue'),
        meta: { permission: Permission.ActivityView, titleKey: 'nav.activity' },
      },
      {
        path: 'profile',
        name: 'profile',
        component: () => import('@/pages/common/ComingSoonPage.vue'),
        meta: { titleKey: 'nav.profile' },
      },
    ],
  },
]
