import type { RouteRecordRaw } from 'vue-router'

/**
 * Email verification (logged-in users). Deliberately not `requiresVerified`:
 * unverified users are sent here. Guests clicking the email link log in first
 * and come back via `?redirect=` with the signed query string intact.
 */
export const verificationRoutes: RouteRecordRaw[] = [
  {
    path: '/verify-email',
    name: 'verify-email',
    component: () => import('@/pages/auth/VerifyEmailPage.vue'),
    meta: { requiresAuth: true },
  },
  {
    // Linked from the verification email: /email/verify/{id}/{hash}?expires=...&signature=...
    path: '/email/verify/:id/:hash',
    name: 'verify-email-confirm',
    component: () => import('@/pages/auth/VerifyEmailConfirmPage.vue'),
    meta: { requiresAuth: true },
  },
]
