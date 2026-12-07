<script setup lang="ts">
import { LoaderCircleIcon, RefreshCwIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import InlineAlert from '@/components/feedback/InlineAlert.vue'
import { Button } from '@/components/ui/button'
import { useFormat } from '@/composables/useFormat'
import { useResendVerification } from '@/composables/useResendVerification'

/** "Resend email" button with its cooldown and error message. */
withDefaults(defineProps<{ variant?: 'default' | 'outline' }>(), { variant: 'default' })

const { t } = useI18n()
const { number } = useFormat()
const { resend, cooldown, canResend, processing, error } = useResendVerification()
</script>

<template>
  <div class="grid gap-3">
    <InlineAlert v-if="error" data-test="resend-error">{{ error }}</InlineAlert>
    <Button
      type="button"
      class="w-full"
      :variant="variant"
      :disabled="!canResend"
      :aria-busy="processing || undefined"
      data-test="resend-button"
      @click="resend"
    >
      <LoaderCircleIcon v-if="processing" data-icon="inline-start" class="animate-spin" />
      <RefreshCwIcon v-else data-icon="inline-start" />
      <span v-if="cooldown > 0" class="tabular-nums">
        {{ t('verification.resendIn', { seconds: number(cooldown) }) }}
      </span>
      <span v-else>{{ t('verification.resend') }}</span>
    </Button>
  </div>
</template>
