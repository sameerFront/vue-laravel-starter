import type { RouteRecordRaw } from 'vue-router'

/** Children of the signed-in area (see ./app.ts). */
export const profileRoutes: RouteRecordRaw[] = [
  {
    path: 'profile',
    name: 'profile',
    component: () => import('@/pages/profile/ProfilePage.vue'),
    meta: { titleKey: 'nav.profile' },
  },
]
