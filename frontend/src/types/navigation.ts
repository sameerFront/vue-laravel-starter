import type { Component } from 'vue'

import type { MessageSchema } from '@/locales/en'
import type { PermissionName } from '@/types/permissions'

/** A translation key under `nav.*`, e.g. `nav.dashboard`. */
export type NavLabelKey = `nav.${Exclude<keyof MessageSchema['nav'], 'label'>}`

export interface NavItem {
  /** Stable identifier, used as the list key and in test selectors. */
  key: string
  labelKey: NavLabelKey
  to: string
  icon: Component
  /** Permission required to see the item (see useNavigation). */
  permission?: PermissionName
}

export interface LayoutUser {
  name: string
  email: string
  avatarUrl?: string | null
}
