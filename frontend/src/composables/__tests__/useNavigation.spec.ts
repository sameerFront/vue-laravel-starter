import { describe, expect, it } from 'vitest'

import { adminUser, makeUser } from '@/__tests__/fixtures/user'
import { useAuthStore } from '@/stores/auth'
import { Permission, Role } from '@/types/permissions'

import { useNavigation } from '../useNavigation'

const keysFor = (user: ReturnType<typeof makeUser> | null) => {
  useAuthStore().setUser(user)
  return useNavigation().value.map((item) => item.key)
}

describe('useNavigation', () => {
  it('shows a regular user only the dashboard and profile', () => {
    expect(keysFor(makeUser())).toEqual(['dashboard', 'profile'])
  })

  it('shows managers users and activity', () => {
    const manager = makeUser({
      roles: [Role.Manager],
      permissions: [
        Permission.DashboardView,
        Permission.UsersView,
        Permission.UsersCreate,
        Permission.UsersUpdate,
        Permission.ActivityView,
      ],
    })
    expect(keysFor(manager)).toEqual(['dashboard', 'users', 'activity', 'profile'])
  })

  it('shows admins everything', () => {
    expect(keysFor(adminUser())).toEqual(['dashboard', 'users', 'activity', 'profile'])
  })

  it('updates when the user changes', () => {
    const auth = useAuthStore()
    auth.setUser(adminUser())
    const items = useNavigation()
    expect(items.value).toHaveLength(4)

    auth.setUser(null)
    expect(items.value.map((item) => item.key)).toEqual(['profile'])
  })
})
