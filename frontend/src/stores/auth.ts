import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { authApi, resetCsrfCookie, UnauthorizedError } from '@/api'
import type { PermissionName, RoleName } from '@/types/permissions'
import type { LoginPayload, RegisterPayload, User } from '@/types/user'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  /** True once we asked the API who is logged in (so guards don't ask twice). */
  const loaded = ref(false)

  const isAuthenticated = computed(() => user.value !== null)
  const isVerified = computed(() => Boolean(user.value?.email_verified_at))

  function can(permission: PermissionName): boolean {
    return user.value?.permissions.includes(permission) ?? false
  }

  function hasRole(role: RoleName): boolean {
    return user.value?.roles.includes(role) ?? false
  }

  function setUser(next: User | null): void {
    user.value = next
    loaded.value = true
  }

  /** Forget the session locally (after logout or a 401). */
  function clear(): void {
    setUser(null)
    // Laravel rotates the CSRF token with the session; fetch a new one next time.
    resetCsrfCookie()
  }

  async function fetchUser(): Promise<void> {
    try {
      setUser(await authApi.me())
    } catch (error) {
      setUser(null)
      // 401 simply means "guest"; anything else (network, 500) is worth surfacing.
      if (!(error instanceof UnauthorizedError)) throw error
    }
  }

  let pending: Promise<void> | null = null

  /** Loads the current user once; concurrent callers share the same request. */
  function ensureLoaded(): Promise<void> {
    if (loaded.value) return Promise.resolve()
    pending ??= fetchUser().finally(() => {
      pending = null
    })
    return pending
  }

  async function login(payload: LoginPayload): Promise<User> {
    const loggedIn = await authApi.login(payload)
    setUser(loggedIn)
    return loggedIn
  }

  async function register(payload: RegisterPayload): Promise<User> {
    const registered = await authApi.register(payload)
    setUser(registered)
    return registered
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout()
    } finally {
      // Even if the request fails (e.g. session already expired), the UI logs out.
      clear()
    }
  }

  return {
    user,
    loaded,
    isAuthenticated,
    isVerified,
    can,
    hasRole,
    setUser,
    clear,
    fetchUser,
    ensureLoaded,
    login,
    register,
    logout,
  }
})
