<script setup lang="ts">
import { CircleAlertIcon, CircleCheckIcon, InfoIcon } from '@lucide/vue'
import { computed } from 'vue'

import { cn } from '@/lib/utils'

/**
 * Inline message box. Errors are announced immediately (`role="alert"`),
 * success/info messages politely (`role="status"`).
 */
const props = withDefaults(
  defineProps<{
    variant?: 'error' | 'success' | 'info'
    title?: string
  }>(),
  { variant: 'error', title: undefined },
)

defineSlots<{
  default?: () => unknown
  actions?: () => unknown
}>()

const icon = computed(
  () => ({ error: CircleAlertIcon, success: CircleCheckIcon, info: InfoIcon })[props.variant],
)
</script>

<template>
  <div
    :role="variant === 'error' ? 'alert' : 'status'"
    :data-variant="variant"
    data-test="inline-alert"
    :class="
      cn(
        'flex gap-3 rounded-lg border p-3 text-sm',
        variant === 'error' && 'border-destructive/30 bg-destructive/5 text-destructive',
        variant === 'success' &&
          'border-emerald-600/30 bg-emerald-600/5 text-emerald-800 dark:text-emerald-300',
        variant === 'info' && 'bg-muted/50 text-foreground',
      )
    "
  >
    <component :is="icon" class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <div class="grid min-w-0 gap-1">
      <p v-if="title" class="font-medium">{{ title }}</p>
      <div v-if="$slots.default" :class="title ? 'opacity-90' : undefined"><slot /></div>
      <div v-if="$slots.actions" class="mt-1 flex flex-wrap gap-2"><slot name="actions" /></div>
    </div>
  </div>
</template>
