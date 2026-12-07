import type { Router } from 'vue-router'

import { configureApi } from '@/api'
import { authGuard, GUARD_PATHS } from '@/router/guards'
import { useAuthStore } from '@/stores/auth'

/**
 * Wires authentication into the router and the API client:
 * - every navigation passes through `authGuard`;
 * - a 401 from any API call while logged in means the session expired:
 *   clear it and send the user to the login page, coming back afterwards.
 */
export function setupAuth(router: Router): void {
  router.beforeEach(authGuard)

  configureApi({
    onUnauthorized: () => {
      const auth = useAuthStore()
      if (!auth.isAuthenticated) return

      auth.clear()
      const current = router.currentRoute.value
      if (current.path !== GUARD_PATHS.login) {
        void router.push({ path: GUARD_PATHS.login, query: { redirect: current.fullPath } })
      }
    },
  })
}
