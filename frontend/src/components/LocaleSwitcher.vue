<script setup lang="ts">
import { LanguagesIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import { useLocaleStore } from '@/stores/locale'

const store = useLocaleStore()
const { t } = useI18n()
</script>

<template>
  <Button
    variant="outline"
    size="sm"
    :lang="store.otherLocale"
    :aria-label="t('locale.label')"
    data-test="locale-switcher"
    @click="store.toggle()"
  >
    <LanguagesIcon data-icon="inline-start" />
    {{ t('locale.switchTo') }}
  </Button>
</template>
