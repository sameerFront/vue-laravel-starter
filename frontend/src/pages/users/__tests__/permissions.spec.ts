import { describe, expect, it } from 'vitest'

import { adminUser, makeUser } from '@/__tests__/fixtures/user'
import { Permission, Role } from '@/types/permissions'

import {
  assignableRoles,
  canCreate,
  canDelete,
  canEdit,
  isAdmin,
  primaryRole,
} from '../permissions'

const admin = adminUser()
const manager = makeUser({
  id: 3,
  roles: [Role.Manager],
  permissions: [
    Permission.DashboardView,
    Permission.UsersView,
    Permission.UsersCreate,
    Permission.UsersUpdate,
  ],
})
const member = makeUser({ id: 4, roles: [Role.User], permissions: [Permission.DashboardView] })
const otherAdmin = makeUser({ id: 5, roles: [Role.Admin] })

describe('users permissions', () => {
  it('knows admins and the primary role', () => {
    expect(isAdmin(admin)).toBe(true)
    expect(isAdmin(manager)).toBe(false)
    expect(isAdmin(null)).toBe(false)
    expect(primaryRole(makeUser({ roles: [Role.User, Role.Manager] }))).toBe(Role.Manager)
    expect(primaryRole(makeUser({ roles: [] }))).toBe(Role.User)
  })

  it('lists the roles each actor may assign', () => {
    expect(assignableRoles(admin)).toEqual([Role.Admin, Role.Manager, Role.User])
    expect(assignableRoles(manager)).toEqual([Role.Manager, Role.User])
    expect(assignableRoles(member)).toEqual([])
    expect(assignableRoles(null)).toEqual([])
  })

  it('allows creating with users.create only', () => {
    expect(canCreate(admin)).toBe(true)
    expect(canCreate(manager)).toBe(true)
    expect(canCreate(member)).toBe(false)
    expect(canCreate(undefined)).toBe(false)
  })

  it('lets only admins edit admins', () => {
    expect(canEdit(admin, otherAdmin)).toBe(true)
    expect(canEdit(admin, admin)).toBe(true)
    expect(canEdit(manager, member)).toBe(true)
    expect(canEdit(manager, manager)).toBe(true)
    expect(canEdit(manager, otherAdmin)).toBe(false)
    expect(canEdit(member, member)).toBe(false)
    expect(canEdit(null, member)).toBe(false)
  })

  it('never deletes yourself, and only admins delete admins', () => {
    expect(canDelete(admin, member)).toBe(true)
    expect(canDelete(admin, otherAdmin)).toBe(true)
    expect(canDelete(admin, admin)).toBe(false)
    // An actor with users.delete who isn't an admin still can't delete admins.
    const deleter = { ...manager, permissions: [...manager.permissions, Permission.UsersDelete] }
    expect(canDelete(deleter, member)).toBe(true)
    expect(canDelete(deleter, otherAdmin)).toBe(false)
    expect(canDelete(manager, member)).toBe(false)
    expect(canDelete(null, member)).toBe(false)
  })
})
