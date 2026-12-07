<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import BackendHealthCard from '@/components/dashboard/BackendHealthCard.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const { t } = useI18n()
</script>

<template>
  <div class="grid gap-6">
    <header class="grid gap-1">
      <h2 class="text-2xl font-semibold tracking-tight" data-test="welcome">
        {{ t('dashboard.welcome', { name: auth.user?.name ?? '' }) }}
      </h2>
      <p class="text-muted-foreground">{{ t('dashboard.subtitle') }}</p>
    </header>

    <div class="grid gap-4 lg:grid-cols-2">
      <BackendHealthCard />
    </div>
  </div>
</template>
