<script setup lang="ts">
import { LayersIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

/** Logo mark + app name. With `compact`, only the mark is visible (the name stays for screen readers). */
defineProps<{ compact?: boolean }>()

const { t } = useI18n()
</script>

<template>
  <span class="flex min-w-0 items-center gap-2 font-semibold" data-test="app-brand">
    <span
      class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
      aria-hidden="true"
    >
      <LayersIcon class="size-4" />
    </span>
    <span :class="compact ? 'sr-only' : 'truncate'">{{ t('app.name') }}</span>
  </span>
</template>
