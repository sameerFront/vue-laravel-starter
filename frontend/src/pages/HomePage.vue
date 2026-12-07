<script setup lang="ts">
import { MonitorIcon, MoonIcon, SunIcon } from '@lucide/vue'
import { computed, onMounted } from 'vue'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useHealth } from '@/composables/useHealth'
import { useThemeStore } from '@/stores/theme'

const { health, error, loading, check } = useHealth()
const theme = useThemeStore()

const themeIcon = computed(
  () => ({ light: SunIcon, dark: MoonIcon, system: MonitorIcon })[theme.mode],
)

onMounted(check)
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-6 text-start">
    <div class="flex items-center justify-between gap-4">
      <h1 class="text-3xl font-bold">Vue + Laravel Starter</h1>
      <Button variant="outline" size="sm" data-test="theme-toggle" @click="theme.cycle()">
        <component :is="themeIcon" data-icon="inline-start" />
        Theme: {{ theme.mode }}
      </Button>
    </div>
    <p class="text-muted-foreground">Foundation is up. Features land wave by wave.</p>

    <Card aria-live="polite">
      <CardHeader>
        <CardTitle>Backend health</CardTitle>
      </CardHeader>
      <CardContent>
        <p v-if="loading" data-test="health-loading">Checking…</p>
        <p v-else-if="error || !health" class="text-destructive" data-test="health-error">
          Backend unreachable or unhealthy.
        </p>
        <ul v-else class="space-y-1" data-test="health-ok">
          <li>API: {{ health.status }}</li>
          <li>Database: {{ health.services.database }}</li>
          <li>Redis: {{ health.services.redis }}</li>
        </ul>
      </CardContent>
    </Card>
  </main>
</template>
