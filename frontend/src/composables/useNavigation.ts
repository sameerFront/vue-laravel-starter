import { computed } from 'vue'

import { NAV_ITEMS } from '@/config/navigation'
import { useAuthStore } from '@/stores/auth'
import type { NavItem } from '@/types/navigation'

/** Sidebar items the current user is allowed to see. */
export function useNavigation(items: NavItem[] = NAV_ITEMS) {
  const auth = useAuthStore()

  return computed(() => items.filter((item) => !item.permission || auth.can(item.permission)))
}
