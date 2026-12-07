import { Permission, Role } from '@/types/permissions'
import type { User } from '@/types/user'

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    name: 'Sara Ahmed',
    email: 'sara@example.com',
    email_verified_at: '2026-01-01T00:00:00+00:00',
    avatar_url: null,
    created_at: '2026-01-01T00:00:00+00:00',
    roles: [Role.User],
    permissions: [Permission.DashboardView],
    ...overrides,
  }
}

export const adminUser = (): User =>
  makeUser({
    id: 2,
    name: 'Admin User',
    roles: [Role.Admin],
    permissions: Object.values(Permission),
  })
