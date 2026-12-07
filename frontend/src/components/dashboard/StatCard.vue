<script setup lang="ts">
import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useFormat } from '@/composables/useFormat'
import { cn } from '@/lib/utils'

const props = withDefaults(
  defineProps<{
    title: string
    value?: number | null
    /**
     * Percent change (12.5 means +12.5 %). `undefined` hides the delta row;
     * `null` means there is nothing to compare with (shows `noDeltaLabel`).
     */
    delta?: number | null
    /** Context after the delta, e.g. "vs last week". */
    deltaLabel?: string
    /** Shown instead of the delta when `delta` is `null`. */
    noDeltaLabel?: string
    hint?: string
    loading?: boolean
  }>(),
  { value: null, delta: undefined, deltaLabel: '', noDeltaLabel: '', hint: '', loading: false },
)

const { t } = useI18n()
const { number } = useFormat()

const formattedValue = computed(() => (props.value === null ? '—' : number(props.value)))

type Trend = 'up' | 'down' | 'flat' | 'none'

const trend = computed<Trend>(() => {
  if (props.delta === null) return 'none'
  if (props.delta === undefined || props.delta === 0) return 'flat'
  return props.delta > 0 ? 'up' : 'down'
})

const trendIcon = computed(
  () =>
    ({ up: TrendingUpIcon, down: TrendingDownIcon, flat: MinusIcon, none: MinusIcon })[trend.value],
)

/** Visible badge text: "+12.5%", "-3%", "0%" in the active locale's digits and signs. */
const deltaText = computed(() =>
  number((props.delta ?? 0) / 100, {
    style: 'percent',
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  }),
)

/** Full sentence for screen readers ("Up 12.5% vs last week"). */
const deltaSrText = computed(() => {
  if (trend.value === 'none') return props.noDeltaLabel
  const value = number(Math.abs(props.delta ?? 0) / 100, {
    style: 'percent',
    maximumFractionDigits: 1,
  })
  return t(`dashboard.delta.${trend.value as Exclude<Trend, 'none'>}`, {
    value,
    context: props.deltaLabel,
  }).trim()
})

const trendClass = computed(
  () =>
    ({
      up: 'bg-emerald-600/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400',
      down: 'bg-destructive/10 text-destructive',
      flat: 'bg-muted text-muted-foreground',
      none: 'bg-muted text-muted-foreground',
    })[trend.value],
)
</script>

<template>
  <Card class="gap-3" data-test="stat-card" :aria-busy="loading || undefined">
    <CardHeader class="grid-cols-[1fr_auto] items-center">
      <CardTitle class="text-muted-foreground text-sm font-medium" data-test="stat-title">
        {{ title }}
      </CardTitle>
      <span
        v-if="$slots.icon"
        class="bg-primary/5 text-primary flex size-8 items-center justify-center rounded-lg [&_svg]:size-4"
        aria-hidden="true"
      >
        <slot name="icon" />
      </span>
    </CardHeader>

    <CardContent v-if="loading" class="grid gap-2" data-test="stat-skeleton">
      <Skeleton class="h-8 w-24" />
      <Skeleton class="h-4 w-36" />
    </CardContent>

    <CardContent v-else class="grid gap-2">
      <p class="text-3xl font-semibold tracking-tight tabular-nums" data-test="stat-value">
        {{ formattedValue }}
      </p>

      <div
        v-if="delta !== undefined"
        class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"
        data-test="stat-delta"
        :data-trend="trend"
      >
        <template v-if="trend === 'none'">
          <span
            :class="cn('inline-flex items-center rounded-md p-0.5', trendClass)"
            aria-hidden="true"
          >
            <component :is="trendIcon" class="size-3.5" />
          </span>
          <span class="text-muted-foreground" data-test="stat-delta-empty">{{ noDeltaLabel }}</span>
        </template>
        <template v-else>
          <span
            :class="
              cn(
                'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium tabular-nums',
                trendClass,
              )
            "
            data-test="stat-delta-badge"
            aria-hidden="true"
          >
            <!-- Trend arrows are mirrored, not rotated, in RTL: up must stay up. -->
            <component :is="trendIcon" class="size-3.5 rtl:-scale-x-100" :data-icon="trend" />
            <bdi>{{ deltaText }}</bdi>
          </span>
          <span class="text-muted-foreground" aria-hidden="true">{{ deltaLabel }}</span>
          <span class="sr-only" data-test="stat-delta-sr">{{ deltaSrText }}</span>
        </template>
      </div>

      <p v-if="hint" class="text-muted-foreground text-xs" data-test="stat-hint">{{ hint }}</p>
    </CardContent>
  </Card>
</template>
