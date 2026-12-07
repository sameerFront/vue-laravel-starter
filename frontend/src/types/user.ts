import type { PermissionName, RoleName } from './permissions'

/** The authenticated user, as returned by Laravel's `UserResource`. */
export interface User {
  id: number
  name: string
  email: string
  email_verified_at: string | null
  /** Added by the profile API; absent on older payloads. */
  avatar_url?: string | null
  created_at: string | null
  roles: RoleName[]
  permissions: PermissionName[]
}

export interface LoginPayload {
  email: string
  password: string
  remember?: boolean
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
}

export interface ResetPasswordPayload {
  token: string
  email: string
  password: string
  password_confirmation: string
}
