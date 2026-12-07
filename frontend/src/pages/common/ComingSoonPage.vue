<script setup lang="ts">
import { ConstructionIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <div
    class="text-muted-foreground flex min-h-64 flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-8 text-center"
    data-test="coming-soon"
  >
    <ConstructionIcon class="size-8" aria-hidden="true" />
    <p class="text-foreground font-medium">{{ t('dashboard.comingSoon.title') }}</p>
    <p class="text-sm">{{ t('dashboard.comingSoon.description') }}</p>
  </div>
</template>
