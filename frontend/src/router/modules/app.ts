import type { RouteRecordRaw } from 'vue-router'

import { Permission } from '@/types/permissions'

import { activityRoutes } from './activity'
import { profileRoutes } from './profile'
import { usersRoutes } from './users'

/**
 * Signed-in area. Meta on the parent (auth + verified email) applies to every
 * child; each child adds its permission and page title. Feature pages own a
 * module each (./users.ts, ./activity.ts, ./profile.ts).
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
      ...usersRoutes,
      ...activityRoutes,
      ...profileRoutes,
    ],
  },
]
