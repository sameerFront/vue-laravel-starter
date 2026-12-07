import type { RouteRecordRaw } from 'vue-router'

import { appRoutes } from './modules/app'
import { authRoutes } from './modules/auth'
import { errorRoutes } from './modules/errors'
import { passwordRoutes } from './modules/password'
import { verificationRoutes } from './modules/verification'

/**
 * Route meta drives the auth guard (see guards.ts): `requiresAuth`, `guestOnly`,
 * `requiresVerified`, `permission`. Each feature owns a module in ./modules.
 */
export const routes: RouteRecordRaw[] = [
  ...appRoutes,
  ...authRoutes,
  ...passwordRoutes,
  ...verificationRoutes,
  ...errorRoutes,
]
