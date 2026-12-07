import type { RouteRecordRaw } from 'vue-router'

import { Permission } from '@/types/permissions'

/** Children of the signed-in area (see ./app.ts). */
export const usersRoutes: RouteRecordRaw[] = [
  {
    path: 'users',
    name: 'users',
    component: () => import('@/pages/users/UsersPage.vue'),
    meta: { permission: Permission.UsersView, titleKey: 'nav.users' },
  },
]
