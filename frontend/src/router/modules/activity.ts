import type { RouteRecordRaw } from 'vue-router'

import { Permission } from '@/types/permissions'

/** Children of the signed-in area (see ./app.ts). */
export const activityRoutes: RouteRecordRaw[] = [
  {
    path: 'activity',
    name: 'activity',
    component: () => import('@/pages/activity/ActivityPage.vue'),
    meta: { permission: Permission.ActivityView, titleKey: 'nav.activity' },
  },
]
