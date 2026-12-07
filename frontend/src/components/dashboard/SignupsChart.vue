<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useFormat } from '@/composables/useFormat'
import { SIGNUPS_WINDOW_DAYS } from '@/config/limits'
import { useLocaleStore } from '@/stores/locale'
import { useThemeStore } from '@/stores/theme'
import type { SignupsPerDay } from '@/types/dashboard'

import { orderForDirection, signupsChartOptions } from './chartOptions'
import { ApexChart } from './LazyApexChart'

const props = withDefaults(defineProps<{ points?: SignupsPerDay[]; loading?: boolean }>(), {
  points: () => [],
  loading: false,
})

const { t } = useI18n()
const { number, date } = useFormat()
const { locale, dir } = storeToRefs(useLocaleStore())
const { resolved: theme } = storeToRefs(useThemeStore())
const reducedMotion = usePreferredReducedMotion()

// `YYYY-MM-DD` parses as UTC midnight; format in UTC so the day never shifts.
const dayLabel = (value: string) => date(value, { day: 'numeric', month: 'short', timeZone: 'UTC' })
const fullDay = (value: string) => date(value, { dateStyle: 'medium', timeZone: 'UTC' })

const options = computed(() =>
  signupsChartOptions({
    dir: dir.value,
    theme: theme.value,
    labels: props.points.map((point) => dayLabel(point.date)),
    formatNumber: (value) => number(value),
    reducedMotion: reducedMotion.value === 'reduce',
  }),
)

const series = computed(() => [
  {
    name: t('dashboard.charts.signups.series'),
    data: orderForDirection(
      props.points.map((point) => point.count),
      dir.value,
    ),
  },
])

// A fresh chart per locale/theme: ApexCharts re-reads fonts, colours and axis side.
const chartKey = computed(() => `${locale.value}-${theme.value}`)

const description = computed(() =>
  t('dashboard.charts.signups.description', { days: number(SIGNUPS_WINDOW_DAYS) }),
)
</script>

<template>
  <Card data-test="signups-chart">
    <CardHeader>
      <CardTitle>{{ t('dashboard.charts.signups.title') }}</CardTitle>
      <CardDescription>{{ description }}</CardDescription>
    </CardHeader>
    <CardContent>
      <Skeleton v-if="loading" class="h-65 w-full" data-test="chart-skeleton" />
      <template v-else>
        <div class="h-65" aria-hidden="true">
          <ApexChart
            :key="chartKey"
            type="area"
            height="100%"
            :options="options"
            :series="series"
          />
        </div>
        <table class="sr-only">
          <caption>
            {{
              description
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col">{{ t('dashboard.charts.signups.date') }}</th>
              <th scope="col">{{ t('dashboard.charts.signups.count') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="point in points" :key="point.date">
              <th scope="row">{{ fullDay(point.date) }}</th>
              <td>{{ number(point.count) }}</td>
            </tr>
          </tbody>
        </table>
      </template>
    </CardContent>
  </Card>
</template>
