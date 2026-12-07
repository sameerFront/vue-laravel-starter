import type { SortState } from '@/composables/useServerTable'

export type { SortState }

/** One sort toggle in a header cell. */
export interface DataTableSortOption {
  key: string
  label: string
}

export interface DataTableColumn {
  /** Row property shown by default, and the name of the `#cell-<key>` slot. */
  key: string
  label: string
  /**
   * `true` sorts by `key`. A list renders one toggle per entry, for a column
   * that shows several fields (e.g. a "User" column sortable by name and email).
   */
  sortable?: boolean | readonly DataTableSortOption[]
  align?: 'start' | 'end'
  /** Keep the header for screen readers only (e.g. an actions column). */
  hideLabel?: boolean
  /** Extra classes for the header and body cells. */
  class?: string
}
