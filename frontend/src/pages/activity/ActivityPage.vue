<script setup lang="ts">
import { ChevronLeftIcon, ChevronRightIcon, HistoryIcon, RotateCwIcon } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { type LocationQueryRaw, useRoute, useRouter } from 'vue-router'

import { activityApi, type Paginated } from '@/api'
import ActivityEntry from '@/components/activity/ActivityEntry.vue'
import { ACTIVITY_EVENTS, type ActivityEvent, isActivityEvent } from '@/components/activity/events'
import InlineAlert from '@/components/feedback/InlineAlert.vue'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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
import { Skeleton } from '@/components/ui/skeleton'
import { useFormat } from '@/composables/useFormat'
import { useRelativeTime } from '@/composables/useRelativeTime'
import type { Activity, ActivityListParams } from '@/types/activity'

const ALL = 'all'
const SKELETON_ROWS = 5

const { t } = useI18n()
const { number } = useFormat()
const { relative } = useRelativeTime()
const route = useRoute()
const router = useRouter()

// The filter and page live in the URL (?event=login&page=2) so reload and back keep them.
const eventFilter = computed<ActivityEvent | null>(() =>
  isActivityEvent(route.query.event) ? route.query.event : null,
)
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isInteger(value) && value > 1 ? value : 1
})

const result = shallowRef<Paginated<Activity> | null>(null)
const loading = ref(false)
const failed = ref(false)

let controller: AbortController | null = null

async function load(): Promise<void> {
  controller?.abort()
  const current = new AbortController()
  controller = current

  loading.value = true
  failed.value = false

  const params: ActivityListParams = { page: page.value }
  if (eventFilter.value) params.filter = { event: eventFilter.value }

  try {
    const response = await activityApi.list(params, current.signal)
    result.value = response

    // A stale URL (e.g. ?page=9 after entries were pruned): jump to the last page.
    const { last_page: lastPage } = response.meta
    if (response.data.length === 0 && page.value > lastPage) updateQuery({ page: lastPage })
  } catch {
    // A newer request (or unmount) superseded this one: nothing to report.
    if (current.signal.aborted) return
    result.value = null
    failed.value = true
  } finally {
    if (controller === current) loading.value = false
  }
}

watch([eventFilter, page], load, { immediate: true })
onBeforeUnmount(() => controller?.abort())

function updateQuery(changes: { event?: ActivityEvent | null; page?: number }): void {
  const query: LocationQueryRaw = { ...route.query }
  if ('event' in changes) query.event = changes.event ?? undefined
  const nextPage = changes.page ?? 1
  query.page = nextPage > 1 ? String(nextPage) : undefined
  void router.replace({ query })
}

function onFilterChange(value: unknown): void {
  updateQuery({ event: isActivityEvent(value) ? value : null })
}

const entries = computed(() => result.value?.data ?? [])
const meta = computed(() => result.value?.meta ?? null)
const showSkeleton = computed(() => loading.value || (!failed.value && !result.value))
const pageStatus = computed(() =>
  meta.value
    ? t('activity.pagination.status', {
        page: number(meta.value.current_page),
        total: number(meta.value.last_page),
      })
    : '',
)
</script>

<template>
  <div class="grid gap-6">
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div class="grid gap-1">
        <h2 class="text-2xl font-semibold tracking-tight">{{ t('activity.title') }}</h2>
        <p class="text-muted-foreground">{{ t('activity.subtitle') }}</p>
      </div>

      <div class="grid gap-1.5">
        <Label for="activity-event-filter">{{ t('activity.filter.label') }}</Label>
        <Select :model-value="eventFilter ?? ALL" @update:model-value="onFilterChange">
          <SelectTrigger id="activity-event-filter" class="w-48" data-test="event-filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="ALL">{{ t('activity.filter.all') }}</SelectItem>
            <SelectItem v-for="event in ACTIVITY_EVENTS" :key="event" :value="event">
              {{ t(`activity.events.${event}`) }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </header>

    <InlineAlert v-if="failed" data-test="activity-error">
      {{ t('common.loadError') }}
      <template #actions>
        <Button variant="outline" size="sm" data-test="retry" @click="load">
          <RotateCwIcon aria-hidden="true" />
          {{ t('common.retry') }}
        </Button>
      </template>
    </InlineAlert>

    <Card v-else class="gap-0 py-0" :aria-busy="loading">
      <div v-if="showSkeleton" data-test="activity-loading">
        <span class="sr-only" role="status">{{ t('common.loading') }}</span>
        <div
          v-for="row in SKELETON_ROWS"
          :key="row"
          class="flex gap-3 border-b px-4 py-4 last:border-b-0 sm:gap-4 sm:px-6"
          aria-hidden="true"
        >
          <Skeleton class="size-9 shrink-0 rounded-full" />
          <div class="grid flex-1 gap-2 pt-1">
            <div class="flex justify-between gap-4">
              <Skeleton class="h-4 w-2/3 max-w-80" />
              <Skeleton class="h-3 w-16" />
            </div>
            <Skeleton class="h-4 w-20 rounded-full" />
          </div>
        </div>
      </div>

      <div
        v-else-if="entries.length === 0"
        class="flex flex-col items-center gap-3 px-6 py-14 text-center"
        data-test="activity-empty"
      >
        <span
          class="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full"
        >
          <HistoryIcon class="size-6" aria-hidden="true" />
        </span>
        <template v-if="eventFilter">
          <p class="font-medium">{{ t('activity.empty.filteredTitle') }}</p>
          <p class="text-muted-foreground max-w-sm text-sm">
            {{
              t('activity.empty.filteredDescription', {
                event: t(`activity.events.${eventFilter}`),
              })
            }}
          </p>
          <Button variant="outline" size="sm" data-test="clear-filter" @click="onFilterChange(ALL)">
            {{ t('activity.filter.clear') }}
          </Button>
        </template>
        <template v-else>
          <p class="font-medium">{{ t('activity.empty.title') }}</p>
          <p class="text-muted-foreground max-w-sm text-sm">
            {{ t('activity.empty.description') }}
          </p>
        </template>
      </div>

      <ol v-else class="divide-y" :aria-label="t('activity.listLabel')" data-test="activity-list">
        <ActivityEntry
          v-for="entry in entries"
          :key="entry.id"
          :activity="entry"
          :relative-time="entry.created_at ? relative(entry.created_at) : ''"
        />
      </ol>
    </Card>

    <Pagination
      v-if="!failed && meta && meta.last_page > 1"
      :page="meta.current_page"
      :total="meta.total"
      :items-per-page="meta.per_page"
      :disabled="loading"
      :aria-label="t('activity.pagination.label')"
      data-test="activity-pagination"
      @update:page="(next: number) => updateQuery({ event: eventFilter, page: next })"
    >
      <PaginationContent class="w-full justify-between gap-4">
        <PaginationPrevious
          :aria-label="t('activity.pagination.previousPage')"
          data-test="page-previous"
        >
          <ChevronLeftIcon data-icon="inline-start" class="rtl:rotate-180" aria-hidden="true" />
          <span class="hidden sm:block">{{ t('activity.pagination.previous') }}</span>
        </PaginationPrevious>
        <p class="text-muted-foreground text-sm" aria-live="polite" data-test="page-status">
          {{ pageStatus }}
        </p>
        <PaginationNext :aria-label="t('activity.pagination.nextPage')" data-test="page-next">
          <span class="hidden sm:block">{{ t('activity.pagination.next') }}</span>
          <ChevronRightIcon data-icon="inline-end" class="rtl:rotate-180" aria-hidden="true" />
        </PaginationNext>
      </PaginationContent>
    </Pagination>
  </div>
</template>
