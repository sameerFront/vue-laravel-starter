/**
 * Mirrors the backend enums (App\Enums\Permission, App\Enums\Role).
 * The API is the source of truth: these only give the UI type-safe names.
 */
export const Permission = {
  DashboardView: 'dashboard.view',
  UsersView: 'users.view',
  UsersCreate: 'users.create',
  UsersUpdate: 'users.update',
  UsersDelete: 'users.delete',
  ActivityView: 'activity.view',
} as const

export type PermissionName = (typeof Permission)[keyof typeof Permission]

export const Role = {
  Admin: 'admin',
  Manager: 'manager',
  User: 'user',
} as const

export type RoleName = (typeof Role)[keyof typeof Role]
