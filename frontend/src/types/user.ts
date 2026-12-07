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

/** Columns `GET /api/users` can sort by; prefix with `-` for descending. */
export type UserSortColumn = 'name' | 'email' | 'created_at'
export type UserSort = UserSortColumn | `-${UserSortColumn}`

export interface UserListParams {
  search?: string
  page?: number
  per_page?: number
  /** Defaults to `-created_at` on the server. */
  sort?: UserSort
  filter?: {
    role?: RoleName
    verified?: boolean
  }
}

/** Body of `POST /api/users`. */
export interface CreateUserPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
  role: RoleName
}

/** Body of `PUT /api/users/{id}`; password is optional on update. */
export interface UpdateUserPayload {
  name: string
  email: string
  role?: RoleName
  password?: string
  password_confirmation?: string
}

export interface ProfilePayload {
  name: string
  email: string
}

export interface UpdatePasswordPayload {
  current_password: string
  password: string
  password_confirmation: string
}
