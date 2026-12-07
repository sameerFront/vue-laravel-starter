<script setup lang="ts">
import {
  CalendarDaysIcon,
  CircleAlertIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  UserPlusIcon,
  UsersIcon,
} from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import BackendHealthCard from '@/components/dashboard/BackendHealthCard.vue'
import RolesChart from '@/components/dashboard/RolesChart.vue'
import SignupsChart from '@/components/dashboard/SignupsChart.vue'
import StatCard from '@/components/dashboard/StatCard.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useFormat } from '@/composables/useFormat'
import { SIGNUPS_WINDOW_DAYS } from '@/config/limits'
import { useAuthStore } from '@/stores/auth'

import { useDashboardStats } from './useDashboardStats'

const auth = useAuthStore()
const { t } = useI18n()
const { number, dateTime } = useFormat()
const { stats, loading, error, reload } = useDashboardStats()

const staff = computed(() =>
  stats.value ? stats.value.users_by_role.admin + stats.value.users_by_role.manager : null,
)

const recentSignups = computed(() =>
  stats.value ? stats.value.signups_per_day.reduce((sum, day) => sum + day.count, 0) : null,
)

const dailyAverage = computed(() => {
  const days = stats.value?.signups_per_day.length ?? 0
  return days && recentSignups.value !== null ? recentSignups.value / days : 0
})
</script>

<template>
  <div class="grid gap-6">
    <header class="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div class="grid gap-1">
        <h2 class="text-2xl font-semibold tracking-tight" data-test="welcome">
          {{ t('dashboard.welcome', { name: auth.user?.name ?? '' }) }}
        </h2>
        <p class="text-muted-foreground">{{ t('dashboard.subtitle') }}</p>
      </div>
      <p v-if="stats && !error" class="text-muted-foreground text-xs" data-test="updated-at">
        <time :datetime="stats.generated_at">
          {{ t('dashboard.updatedAt', { time: dateTime(stats.generated_at) }) }}
        </time>
      </p>
    </header>

    <Card v-if="error" role="alert" data-test="stats-error">
      <CardContent
        class="flex flex-col items-center gap-4 py-6 text-center sm:flex-row sm:text-start"
      >
        <span
          class="bg-destructive/10 text-destructive flex size-10 shrink-0 items-center justify-center rounded-full"
          aria-hidden="true"
        >
          <CircleAlertIcon class="size-5" />
        </span>
        <p class="flex-1 font-medium">{{ t('common.loadError') }}</p>
        <Button variant="outline" :disabled="loading" data-test="stats-retry" @click="reload">
          <RefreshCwIcon :class="loading && 'animate-spin'" aria-hidden="true" />
          {{ t('common.retry') }}
        </Button>
      </CardContent>
    </Card>

    <template v-else>
      <section
        class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        :aria-busy="loading"
        data-test="stats"
      >
        <span v-if="loading" class="sr-only" role="status">{{ t('common.loading') }}</span>

        <StatCard
          :title="t('dashboard.stats.totalUsers.title')"
          :value="stats?.total_users"
          :hint="t('dashboard.stats.totalUsers.hint')"
          :loading="loading"
          data-test="stat-total"
        >
          <template #icon><UsersIcon /></template>
        </StatCard>

        <StatCard
          :title="t('dashboard.stats.newThisWeek.title')"
          :value="stats?.new_this_week"
          :delta="stats ? stats.new_users_change : undefined"
          :delta-label="t('dashboard.stats.newThisWeek.vsLastWeek')"
          :no-delta-label="t('dashboard.stats.newThisWeek.noComparison')"
          :loading="loading"
          data-test="stat-new"
        >
          <template #icon><UserPlusIcon /></template>
        </StatCard>

        <StatCard
          :title="t('dashboard.stats.staff.title')"
          :value="staff"
          :hint="
            stats
              ? t('dashboard.stats.staff.hint', {
                  admins: number(stats.users_by_role.admin),
                  managers: number(stats.users_by_role.manager),
                })
              : ''
          "
          :loading="loading"
          data-test="stat-staff"
        >
          <template #icon><ShieldCheckIcon /></template>
        </StatCard>

        <StatCard
          :title="t('dashboard.stats.recentSignups.title', { days: number(SIGNUPS_WINDOW_DAYS) })"
          :value="recentSignups"
          :hint="
            t('dashboard.stats.recentSignups.hint', {
              average: number(dailyAverage, { maximumFractionDigits: 1 }),
            })
          "
          :loading="loading"
          data-test="stat-signups"
        >
          <template #icon><CalendarDaysIcon /></template>
        </StatCard>
      </section>

      <div class="grid gap-4 lg:grid-cols-3">
        <SignupsChart
          class="lg:col-span-2"
          :points="stats?.signups_per_day ?? []"
          :loading="loading"
        />
        <RolesChart :by-role="stats?.users_by_role ?? null" :loading="loading" />
      </div>
    </template>

    <div class="grid gap-4 lg:grid-cols-2">
      <BackendHealthCard />
    </div>
  </div>
</template>
