<script setup lang="ts">
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

import ThemeToggle from '@/components/layout/ThemeToggle.vue'
import LocaleSwitcher from '@/components/LocaleSwitcher.vue'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useHealth } from '@/composables/useHealth'

const { health, error, loading, check } = useHealth()
const { t } = useI18n()

const status = (value: 'ok' | 'down') => t(`health.status.${value}`)

onMounted(check)
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-6 text-start">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h1 class="text-3xl font-bold">{{ t('app.name') }}</h1>
      <div class="flex items-center gap-2">
        <LocaleSwitcher />
        <ThemeToggle variant="text" />
      </div>
    </div>
    <p class="text-muted-foreground">{{ t('app.tagline') }}</p>

    <Card aria-live="polite">
      <CardHeader>
        <CardTitle>{{ t('health.title') }}</CardTitle>
      </CardHeader>
      <CardContent>
        <p v-if="loading" data-test="health-loading">{{ t('health.checking') }}</p>
        <p v-else-if="error || !health" class="text-destructive" data-test="health-error">
          {{ t('health.error') }}
        </p>
        <ul v-else class="space-y-1" data-test="health-ok">
          <li>{{ t('health.api', { status: status(health.status) }) }}</li>
          <li>{{ t('health.database', { status: status(health.services.database) }) }}</li>
          <li>{{ t('health.redis', { status: status(health.services.redis) }) }}</li>
        </ul>
      </CardContent>
    </Card>
  </main>
</template>
