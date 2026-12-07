<script setup lang="ts">
import { ArrowLeftIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'

defineProps<{
  code: string
  title: string
  description: string
}>()

const { t } = useI18n()
</script>

<template>
  <main
    class="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center"
  >
    <p class="text-muted-foreground text-6xl font-bold tabular-nums" aria-hidden="true">
      {{ code }}
    </p>
    <h1 class="text-2xl font-semibold">{{ title }}</h1>
    <p class="text-muted-foreground">{{ description }}</p>
    <Button as-child variant="outline">
      <RouterLink to="/" data-test="back-home">
        <ArrowLeftIcon data-icon="inline-start" class="rtl:rotate-180" />
        {{ t('errors.backHome') }}
      </RouterLink>
    </Button>
  </main>
</template>
