<script setup lang="ts">
import { LanguagesIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import { useLocaleStore } from '@/stores/locale'

/**
 * Switches to the other locale. The accessible name contains the visible
 * language name ("Switch language to العربية") so voice-control users can say
 * what they see (WCAG 2.5.3); only that name carries the other locale's `lang`.
 */
const store = useLocaleStore()
const { t } = useI18n()
</script>

<template>
  <Button variant="outline" size="sm" data-test="locale-switcher" @click="store.toggle()">
    <LanguagesIcon data-icon="inline-start" aria-hidden="true" />
    <!-- The trailing space is part of the name; Vue would drop a whitespace-only text node. -->
    <span class="sr-only">{{ `${t('locale.label')} ` }}</span>
    <span :lang="store.otherLocale" data-test="locale-name">{{ t('locale.switchTo') }}</span>
  </Button>
</template>
