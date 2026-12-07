<script setup lang="ts">
import { CircleAlertIcon, LoaderCircleIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { profileApi } from '@/api'
import FormField from '@/components/forms/FormField.vue'
import PasswordInput from '@/components/forms/PasswordInput.vue'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useForm } from '@/composables/useForm'
import { useFormat } from '@/composables/useFormat'
import { PASSWORD_MIN_LENGTH } from '@/config/limits'
import type { UpdatePasswordPayload } from '@/types/user'

const { t } = useI18n()
const { number } = useFormat()

const { values, errors, generalError, processing, submit, clearError, reset } = useForm({
  current_password: '',
  password: '',
  password_confirmation: '',
} satisfies UpdatePasswordPayload)

async function onSubmit(): Promise<void> {
  const done = await submit(async (payload) => {
    await profileApi.updatePassword(payload)
    return true
  })
  if (!done) return

  reset()
  toast.success(t('profile.password.saved'))
}
</script>

<template>
  <Card aria-labelledby="profile-password-title" role="region" data-test="profile-password">
    <form
      class="flex flex-col gap-4"
      novalidate
      :aria-busy="processing"
      data-test="password-form"
      @submit.prevent="onSubmit"
    >
      <CardHeader>
        <CardTitle
          ><h2 id="profile-password-title">{{ t('profile.password.title') }}</h2></CardTitle
        >
        <CardDescription>{{ t('profile.password.description') }}</CardDescription>
      </CardHeader>

      <CardContent class="grid gap-4">
        <div
          v-if="generalError"
          role="alert"
          class="border-destructive/30 bg-destructive/10 text-destructive flex items-start gap-2 rounded-lg border px-3 py-2 text-sm"
          data-test="general-error"
        >
          <CircleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{{ generalError }}</p>
        </div>

        <FormField
          id="current-password"
          v-slot="field"
          :label="t('profile.password.current')"
          :error="errors.current_password"
        >
          <PasswordInput
            :id="field.id"
            v-model="values.current_password"
            name="current_password"
            autocomplete="current-password"
            required
            :aria-invalid="field.invalid"
            :aria-describedby="field.describedBy"
            data-test="current-password"
            @update:model-value="clearError('current_password')"
          />
        </FormField>

        <FormField
          id="new-password"
          v-slot="field"
          :label="t('profile.password.new')"
          :description="t('form.passwordHint', { min: number(PASSWORD_MIN_LENGTH) })"
          :error="errors.password"
        >
          <PasswordInput
            :id="field.id"
            v-model="values.password"
            name="password"
            autocomplete="new-password"
            required
            :aria-invalid="field.invalid"
            :aria-describedby="field.describedBy"
            data-test="new-password"
            @update:model-value="clearError('password')"
          />
        </FormField>

        <FormField
          id="new-password-confirmation"
          v-slot="field"
          :label="t('profile.password.confirmation')"
          :error="errors.password_confirmation"
        >
          <PasswordInput
            :id="field.id"
            v-model="values.password_confirmation"
            name="password_confirmation"
            autocomplete="new-password"
            required
            :aria-invalid="field.invalid"
            :aria-describedby="field.describedBy"
            data-test="password-confirmation"
            @update:model-value="clearError('password_confirmation')"
          />
        </FormField>
      </CardContent>

      <CardFooter class="justify-end">
        <Button type="submit" :disabled="processing" data-test="password-submit">
          <LoaderCircleIcon
            v-if="processing"
            class="animate-spin"
            aria-hidden="true"
            data-icon="inline-start"
          />
          {{ processing ? t('profile.password.saving') : t('profile.password.save') }}
        </Button>
      </CardFooter>
    </form>
  </Card>
</template>
