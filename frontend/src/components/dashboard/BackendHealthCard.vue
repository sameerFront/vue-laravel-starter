<script setup lang="ts">
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useHealth } from '@/composables/useHealth'

const { health, error, loading, check } = useHealth()
const { t } = useI18n()

const status = (value: 'ok' | 'down') => t(`health.status.${value}`)

onMounted(check)
</script>

<template>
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
</template>
