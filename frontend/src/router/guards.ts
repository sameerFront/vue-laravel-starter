import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import type { PermissionName } from '@/types/permissions'

declare module 'vue-router' {
  interface RouteMeta {
    /** Only for logged-in users; guests go to /login?redirect=... */
    requiresAuth?: boolean
    /** Only for guests (login, register...); logged-in users go home. */
    guestOnly?: boolean
    /** Logged-in users must have verified their email. */
    requiresVerified?: boolean
    /** Logged-in users need this permission, else /403. */
    permission?: PermissionName
    /** Translation key of the page title (header and document title). */
    titleKey?: string
  }
}

export const GUARD_PATHS = {
  home: '/',
  login: '/login',
  verifyEmail: '/verify-email',
  forbidden: '/403',
} as const

/**
 * Global navigation guard. Meta from parent routes is merged by vue-router,
 * so putting `requiresAuth` on a layout route protects all its children.
 */
export async function authGuard(to: RouteLocationNormalized): Promise<true | RouteLocationRaw> {
  const auth = useAuthStore()

  try {
    await auth.ensureLoaded()
  } catch {
    // Backend unreachable: continue as a guest; protected pages redirect to login.
  }

  const { requiresAuth, guestOnly, requiresVerified, permission } = to.meta

  if (guestOnly && auth.isAuthenticated) {
    return GUARD_PATHS.home
  }

  if ((requiresAuth || requiresVerified || permission) && !auth.isAuthenticated) {
    return { path: GUARD_PATHS.login, query: { redirect: to.fullPath } }
  }

  if (requiresVerified && !auth.isVerified) {
    return GUARD_PATHS.verifyEmail
  }

  if (permission && !auth.can(permission)) {
    return GUARD_PATHS.forbidden
  }

  return true
}
