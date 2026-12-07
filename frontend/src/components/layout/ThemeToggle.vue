<script setup lang="ts">
import { MonitorIcon, MoonIcon, SunIcon } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import { useThemeStore } from '@/stores/theme'

/**
 * Cycles light → dark → system. `icon` (default) is a compact icon button for
 * toolbars; `text` also shows the current mode, e.g. "Theme: dark".
 */
withDefaults(defineProps<{ variant?: 'icon' | 'text' }>(), { variant: 'icon' })

const theme = useThemeStore()
const { t } = useI18n()

const icon = computed(() => ({ light: SunIcon, dark: MoonIcon, system: MonitorIcon })[theme.mode])
const modeName = computed(() => t(`theme.mode.${theme.mode}`))
</script>

<template>
  <Button
    v-if="variant === 'text'"
    variant="outline"
    size="sm"
    data-test="theme-toggle"
    @click="theme.cycle()"
  >
    <component :is="icon" data-icon="inline-start" />
    {{ t('theme.label', { mode: modeName }) }}
  </Button>
  <Button
    v-else
    variant="ghost"
    size="icon"
    :aria-label="t('theme.toggle', { mode: modeName })"
    :title="t('theme.toggle', { mode: modeName })"
    data-test="theme-toggle"
    @click="theme.cycle()"
  >
    <component :is="icon" aria-hidden="true" />
  </Button>
</template>
