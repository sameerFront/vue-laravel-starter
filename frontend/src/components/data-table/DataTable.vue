<script setup lang="ts" generic="T">
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronsUpDownIcon,
  RotateCwIcon,
  TriangleAlertIcon,
} from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

import type { DataTableColumn, DataTableSortOption, SortState } from './types'

const props = withDefaults(
  defineProps<{
    columns: readonly DataTableColumn[]
    rows: readonly T[]
    rowKey: (row: T) => string | number
    /** The sort the rows are currently in (drives `aria-sort` and the icons). */
    sort?: SortState | null
    loading?: boolean
    error?: boolean
    /** Accessible name of the table (visually hidden). */
    caption?: string
    skeletonRows?: number
    /** Classes for the `<table>`, e.g. a min width so narrow screens scroll. */
    tableClass?: string
  }>(),
  { sort: null, loading: false, error: false, caption: undefined, skeletonRows: 5, tableClass: '' },
)

const emit = defineEmits<{
  sort: [key: string]
  retry: []
}>()

defineSlots<
  {
    [K in `cell-${string}`]?: (props: { row: T; value: unknown }) => unknown
  } & {
    empty?: () => unknown
  }
>()

const { t } = useI18n()

const showSkeleton = computed(() => props.loading && !props.rows.length && !props.error)
const SKELETON_WIDTHS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-2/5']

function sortOptions(column: DataTableColumn): readonly DataTableSortOption[] {
  if (!column.sortable) return []
  return column.sortable === true ? [{ key: column.key, label: column.label }] : column.sortable
}

function directionOf(key: string): SortState['direction'] | null {
  return props.sort?.column === key ? props.sort.direction : null
}

function ariaSort(column: DataTableColumn): 'ascending' | 'descending' | 'none' | undefined {
  const options = sortOptions(column)
  if (!options.length) return undefined
  const active = options.find((option) => directionOf(option.key))
  if (!active) return 'none'
  return directionOf(active.key) === 'asc' ? 'ascending' : 'descending'
}

function valueOf(row: T, key: string): unknown {
  return (row as Record<string, unknown>)[key]
}

const alignClass = (column: DataTableColumn) => (column.align === 'end' ? 'text-end' : 'text-start')
</script>

<template>
  <div class="bg-card text-card-foreground overflow-hidden rounded-xl border">
    <Table :class="tableClass" :aria-busy="loading || undefined" data-test="data-table">
      <TableCaption v-if="caption" class="sr-only">{{ caption }}</TableCaption>
      <TableHeader class="bg-muted/40">
        <TableRow class="hover:bg-transparent">
          <TableHead
            v-for="column in columns"
            :key="column.key"
            :aria-sort="ariaSort(column)"
            :class="cn('text-muted-foreground h-11 px-4', alignClass(column), column.class)"
            :data-test="`header-${column.key}`"
          >
            <span v-if="column.hideLabel" class="sr-only">{{ column.label }}</span>
            <span v-else-if="!sortOptions(column).length">{{ column.label }}</span>
            <span v-else class="inline-flex items-center gap-1">
              <template v-for="(option, index) in sortOptions(column)" :key="option.key">
                <span v-if="index > 0" aria-hidden="true" class="text-muted-foreground/50">/</span>
                <button
                  type="button"
                  :data-test="`sort-${option.key}`"
                  :class="
                    cn(
                      '-mx-2 inline-flex h-8 items-center gap-1.5 rounded-md px-2 font-medium transition-colors outline-none',
                      'hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 focus-visible:ring-3',
                      directionOf(option.key) && 'text-foreground',
                    )
                  "
                  @click="emit('sort', option.key)"
                >
                  {{ option.label }}
                  <ArrowUpIcon
                    v-if="directionOf(option.key) === 'asc'"
                    class="size-3.5"
                    aria-hidden="true"
                  />
                  <ArrowDownIcon
                    v-else-if="directionOf(option.key) === 'desc'"
                    class="size-3.5"
                    aria-hidden="true"
                  />
                  <ChevronsUpDownIcon v-else class="size-3.5 opacity-50" aria-hidden="true" />
                </button>
              </template>
            </span>
          </TableHead>
        </TableRow>
      </TableHeader>

      <TableBody
        :class="cn('transition-opacity', loading && rows.length && 'opacity-60')"
        data-test="data-table-body"
      >
        <TableRow v-if="error" class="hover:bg-transparent">
          <TableCell :colspan="columns.length" class="p-0">
            <div
              role="alert"
              class="flex flex-col items-center gap-3 px-4 py-12 text-center"
              data-test="table-error"
            >
              <TriangleAlertIcon class="text-destructive size-6" aria-hidden="true" />
              <p class="text-sm font-medium">{{ t('common.loadError') }}</p>
              <Button variant="outline" size="sm" data-test="retry" @click="emit('retry')">
                <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
                {{ t('common.retry') }}
              </Button>
            </div>
          </TableCell>
        </TableRow>

        <template v-else-if="showSkeleton">
          <TableRow
            v-for="index in skeletonRows"
            :key="`skeleton-${index}`"
            class="hover:bg-transparent"
            data-test="skeleton-row"
          >
            <TableCell v-for="column in columns" :key="column.key" class="h-14 px-4">
              <Skeleton
                :class="
                  cn('h-4', SKELETON_WIDTHS[(index + columns.indexOf(column)) % 4], {
                    'ms-auto': column.align === 'end',
                  })
                "
              />
            </TableCell>
          </TableRow>
        </template>

        <TableEmpty v-else-if="!rows.length" :colspan="columns.length" class="whitespace-normal">
          <div data-test="table-empty" class="w-full">
            <slot name="empty" />
          </div>
        </TableEmpty>

        <template v-else>
          <TableRow v-for="row in rows" :key="rowKey(row)" data-test="row">
            <TableCell
              v-for="column in columns"
              :key="column.key"
              :class="cn('px-4 py-3', alignClass(column), column.class)"
            >
              <slot :name="`cell-${column.key}`" :row="row" :value="valueOf(row, column.key)">
                {{ valueOf(row, column.key) }}
              </slot>
            </TableCell>
          </TableRow>
        </template>
      </TableBody>
    </Table>

    <p role="status" class="sr-only">{{ loading ? t('common.loading') : '' }}</p>
  </div>
</template>
