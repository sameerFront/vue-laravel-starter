<script setup lang="ts">
import { EyeIcon, EyeOffIcon } from '@lucide/vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { Input } from '@/components/ui/input'

/** Password input with a show/hide toggle on the inline-end side. */
defineOptions({ inheritAttrs: false })

const model = defineModel<string>({ default: '' })
const visible = ref(false)
const { t } = useI18n()
</script>

<template>
  <div class="relative">
    <Input
      v-bind="$attrs"
      v-model="model"
      :type="visible ? 'text' : 'password'"
      class="pe-9"
      data-test="password-input"
    />
    <button
      type="button"
      class="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute inset-y-0 end-0 flex w-9 items-center justify-center rounded-e-lg outline-none focus-visible:ring-3"
      :aria-label="visible ? t('form.hidePassword') : t('form.showPassword')"
      :aria-pressed="visible"
      data-test="password-toggle"
      @click="visible = !visible"
    >
      <EyeOffIcon v-if="visible" class="size-4" />
      <EyeIcon v-else class="size-4" />
    </button>
  </div>
</template>
