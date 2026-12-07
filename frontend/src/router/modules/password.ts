import type { RouteRecordRaw } from 'vue-router'

/** Forgot / reset password (guest-only). */
export const passwordRoutes: RouteRecordRaw[] = [
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: () => import('@/pages/auth/ForgotPasswordPage.vue'),
    meta: { guestOnly: true },
  },
  {
    // Linked from the reset email: /reset-password?token=...&email=...
    path: '/reset-password',
    name: 'reset-password',
    component: () => import('@/pages/auth/ResetPasswordPage.vue'),
    meta: { guestOnly: true },
  },
]
