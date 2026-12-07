<script setup lang="ts">
import { usePreferredReducedMotion } from '@vueuse/core'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useFormat } from '@/composables/useFormat'
import { useLocaleStore } from '@/stores/locale'
import { useThemeStore } from '@/stores/theme'
import type { RoleName } from '@/types/permissions'

import { ROLE_ORDER, rolesChartOptions } from './chartOptions'
import { ApexChart } from './LazyApexChart'

const props = withDefaults(
  defineProps<{ byRole?: Record<RoleName, number> | null; loading?: boolean }>(),
  { byRole: null, loading: false },
)

const { t } = useI18n()
const { number } = useFormat()
const { locale, dir } = storeToRefs(useLocaleStore())
const { resolved: theme } = storeToRefs(useThemeStore())
const reducedMotion = usePreferredReducedMotion()

const rows = computed(() =>
  ROLE_ORDER.map((role) => ({ role, label: t(`roles.${role}`), count: props.byRole?.[role] ?? 0 })),
)
const total = computed(() => rows.value.reduce((sum, row) => sum + row.count, 0))

const options = computed(() =>
  rolesChartOptions({
    dir: dir.value,
    theme: theme.value,
    labels: rows.value.map((row) => row.label),
    totalLabel: t('dashboard.charts.roles.total'),
    total: total.value,
    formatNumber: (value) => number(value),
    reducedMotion: reducedMotion.value === 'reduce',
  }),
)

const series = computed(() => rows.value.map((row) => row.count))

const chartKey = computed(() => `${locale.value}-${theme.value}`)
</script>

<template>
  <Card data-test="roles-chart">
    <CardHeader>
      <CardTitle>{{ t('dashboard.charts.roles.title') }}</CardTitle>
      <CardDescription>{{ t('dashboard.charts.roles.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div v-if="loading" class="flex h-65 items-center justify-center" data-test="chart-skeleton">
        <Skeleton class="size-48 rounded-full" />
      </div>
      <template v-else>
        <div class="h-65" aria-hidden="true">
          <ApexChart
            :key="chartKey"
            type="donut"
            height="100%"
            :options="options"
            :series="series"
          />
        </div>
        <table class="sr-only">
          <caption>
            {{
              t('dashboard.charts.roles.description')
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col">{{ t('dashboard.charts.roles.role') }}</th>
              <th scope="col">{{ t('dashboard.charts.roles.count') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.role">
              <th scope="row">{{ row.label }}</th>
              <td>{{ number(row.count) }}</td>
            </tr>
            <tr>
              <th scope="row">{{ t('dashboard.charts.roles.total') }}</th>
              <td>{{ number(total) }}</td>
            </tr>
          </tbody>
        </table>
      </template>
    </CardContent>
  </Card>
</template>
