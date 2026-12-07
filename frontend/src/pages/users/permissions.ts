import { Permission, Role, type RoleName } from '@/types/permissions'
import type { User } from '@/types/user'

/**
 * Who may do what on the users page. Mirrors the backend (UserPolicy,
 * Role::assignableBy) so the UI only offers actions the server will accept;
 * the server stays the source of truth and still has the final word.
 */

/** Roles from most to least privileged (also the order shown in pickers). */
export const ROLE_ORDER: readonly RoleName[] = [Role.Admin, Role.Manager, Role.User]

type Actor = Pick<User, 'id' | 'roles' | 'permissions'> | null | undefined
type Target = Pick<User, 'id' | 'roles'>

export function isAdmin(user: Pick<User, 'roles'> | null | undefined): boolean {
  return user?.roles.includes(Role.Admin) ?? false
}

/** The most privileged role a user holds (the one the edit form starts from). */
export function primaryRole(user: Pick<User, 'roles'>): RoleName {
  return ROLE_ORDER.find((role) => user.roles.includes(role)) ?? Role.User
}

/** Roles the actor may give to someone: Admins assign any role, staff only Manager and User. */
export function assignableRoles(actor: Actor): RoleName[] {
  if (!actor) return []
  if (isAdmin(actor)) return [...ROLE_ORDER]
  const canAssign =
    actor.permissions.includes(Permission.UsersCreate) ||
    actor.permissions.includes(Permission.UsersUpdate)
  return canAssign ? [Role.Manager, Role.User] : []
}

export function canCreate(actor: Actor): boolean {
  return actor?.permissions.includes(Permission.UsersCreate) ?? false
}

/** Needs `users.update`; only an Admin may edit an Admin. */
export function canEdit(actor: Actor, target: Target): boolean {
  if (!actor?.permissions.includes(Permission.UsersUpdate)) return false
  return !isAdmin(target) || isAdmin(actor)
}

/**
 * Needs `users.delete`; nobody deletes themselves and only an Admin deletes an
 * Admin. (The last Admin is protected by the server, which explains why.)
 */
export function canDelete(actor: Actor, target: Target): boolean {
  if (!actor?.permissions.includes(Permission.UsersDelete)) return false
  if (actor.id === target.id) return false
  return !isAdmin(target) || isAdmin(actor)
}
