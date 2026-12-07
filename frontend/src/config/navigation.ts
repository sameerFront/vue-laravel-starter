import { ActivityIcon, LayoutDashboardIcon, UserIcon, UsersIcon } from '@lucide/vue'

import { Permission } from '@/types/permissions'
import type { NavItem } from '@/types/navigation'

/**
 * Sidebar items. `permission` hides an item from users who lack it; the route
 * itself is protected separately by the router guard (see router/modules/app.ts).
 */
export const NAV_ITEMS: NavItem[] = [
  {
    key: 'dashboard',
    labelKey: 'nav.dashboard',
    to: '/',
    icon: LayoutDashboardIcon,
    permission: Permission.DashboardView,
  },
  {
    key: 'users',
    labelKey: 'nav.users',
    to: '/users',
    icon: UsersIcon,
    permission: Permission.UsersView,
  },
  {
    key: 'activity',
    labelKey: 'nav.activity',
    to: '/activity',
    icon: ActivityIcon,
    permission: Permission.ActivityView,
  },
  { key: 'profile', labelKey: 'nav.profile', to: '/profile', icon: UserIcon },
]
