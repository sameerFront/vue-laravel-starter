<script setup lang="ts">
import { computed } from 'vue'

import { Label } from '@/components/ui/label'

/**
 * Label + control + error/description, with the accessibility wiring done once.
 * The default slot receives `{ id, invalid, describedBy }` to bind on the control:
 *
 * <FormField id="email" :label="t('...')" :error="form.errors.email" v-slot="field">
 *   <Input :id="field.id" :aria-invalid="field.invalid" :aria-describedby="field.describedBy" />
 * </FormField>
 */
const props = defineProps<{
  id: string
  label: string
  error?: string | null
  description?: string
}>()

const errorId = computed(() => `${props.id}-error`)
const descriptionId = computed(() => `${props.id}-description`)

const describedBy = computed(
  () =>
    [props.description ? descriptionId.value : null, props.error ? errorId.value : null]
      .filter(Boolean)
      .join(' ') || undefined,
)
</script>

<template>
  <div class="grid gap-1.5" data-slot="form-field">
    <div class="flex items-center justify-between gap-2">
      <Label :for="id">{{ label }}</Label>
      <slot name="label-end" />
    </div>
    <slot :id="id" :invalid="error ? true : undefined" :described-by="describedBy" />
    <p v-if="description" :id="descriptionId" class="text-muted-foreground text-xs">
      {{ description }}
    </p>
    <p v-if="error" :id="errorId" class="text-destructive text-xs" role="alert">
      {{ error }}
    </p>
  </div>
</template>
