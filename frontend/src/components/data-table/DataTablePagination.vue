<script setup lang="ts">
import { ChevronLeftIcon, ChevronRightIcon } from '@lucide/vue'
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'

import { Label } from '@/components/ui/label'
import {
  Pagination,
  PaginationContent,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useFormat } from '@/composables/useFormat'

const props = withDefaults(
  defineProps<{
    page: number
    lastPage: number
    perPage: number
    total: number
    from?: number | null
    to?: number | null
    perPageOptions?: readonly number[]
    disabled?: boolean
  }>(),
  { from: null, to: null, perPageOptions: () => [10, 15, 25, 50], disabled: false },
)

const emit = defineEmits<{
  'update:page': [page: number]
  'update:perPage': [perPage: number]
}>()

const { t } = useI18n()
const { number } = useFormat()
const perPageId = useId()

const range = computed(() =>
  t('users.dataTable.range', {
    from: number(props.from ?? 0),
    to: number(props.to ?? 0),
    total: number(props.total),
  }),
)

const pageOf = computed(() =>
  t('users.dataTable.pageOf', {
    page: number(props.page),
    pages: number(Math.max(1, props.lastPage)),
  }),
)

function onPerPage(value: unknown): void {
  const perPage = Number(value)
  if (Number.isFinite(perPage)) emit('update:perPage', perPage)
}
</script>

<template>
  <div
    class="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between"
    data-test="pagination"
  >
    <p class="text-muted-foreground tabular-nums" aria-live="polite" data-test="range">
      {{ range }}
    </p>

    <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
      <div class="flex items-center gap-2">
        <Label :for="perPageId" class="text-muted-foreground font-normal whitespace-nowrap">
          {{ t('users.dataTable.rowsPerPage') }}
        </Label>
        <Select :model-value="perPage" :disabled="disabled" @update:model-value="onPerPage">
          <SelectTrigger :id="perPageId" size="sm" class="min-w-16" data-test="per-page">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="option in perPageOptions"
              :key="option"
              :value="option"
              :data-test="`per-page-${option}`"
            >
              {{ number(option) }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div class="flex items-center gap-2">
        <span class="font-medium whitespace-nowrap tabular-nums" data-test="page-of">
          {{ pageOf }}
        </span>
        <Pagination
          :page="page"
          :total="total"
          :items-per-page="perPage"
          :disabled="disabled"
          :aria-label="t('users.dataTable.pagination')"
          class="mx-0 w-auto"
          @update:page="emit('update:page', $event)"
        >
          <PaginationContent>
            <PaginationPrevious
              size="sm"
              :aria-label="t('users.dataTable.previousPage')"
              data-test="prev"
            >
              <ChevronLeftIcon data-icon="inline-start" class="rtl:rotate-180" aria-hidden="true" />
              <span class="hidden sm:inline">{{ t('users.dataTable.previous') }}</span>
            </PaginationPrevious>
            <PaginationNext size="sm" :aria-label="t('users.dataTable.nextPage')" data-test="next">
              <span class="hidden sm:inline">{{ t('users.dataTable.next') }}</span>
              <ChevronRightIcon data-icon="inline-end" class="rtl:rotate-180" aria-hidden="true" />
            </PaginationNext>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  </div>
</template>
