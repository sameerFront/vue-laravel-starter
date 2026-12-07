<script setup lang="ts">
import { CircleAlertIcon, LoaderCircleIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import FormField from '@/components/forms/FormField.vue'
import PasswordInput from '@/components/forms/PasswordInput.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useForm } from '@/composables/useForm'
import { useFormat } from '@/composables/useFormat'
import { PASSWORD_MIN_LENGTH } from '@/config/limits'
import AuthLayout from '@/layouts/AuthLayout.vue'
import { GUARD_PATHS } from '@/router/guards'
import { useAuthStore } from '@/stores/auth'
import type { RegisterPayload } from '@/types/user'

const { t } = useI18n()
const { number } = useFormat()
const auth = useAuthStore()
const router = useRouter()

const { values, errors, generalError, processing, submit, clearError } = useForm({
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
} satisfies RegisterPayload)

async function onSubmit(): Promise<void> {
  const user = await submit((payload) => auth.register(payload))
  if (!user) return

  toast.success(t('auth.register.success'))
  await router.replace(GUARD_PATHS.verifyEmail)
}
</script>

<template>
  <AuthLayout>
    <template #title>
      <h1>{{ t('auth.register.title') }}</h1>
    </template>
    <template #description>{{ t('auth.register.description') }}</template>

    <div class="grid gap-6">
      <form
        class="grid gap-4"
        novalidate
        :aria-busy="processing"
        data-test="register-form"
        @submit.prevent="onSubmit"
      >
        <div
          v-if="generalError"
          role="alert"
          class="border-destructive/30 bg-destructive/10 text-destructive flex items-start gap-2 rounded-lg border px-3 py-2 text-sm"
          data-test="general-error"
        >
          <CircleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{{ generalError }}</p>
        </div>

        <FormField id="name" v-slot="field" :label="t('auth.fields.name')" :error="errors.name">
          <Input
            :id="field.id"
            v-model="values.name"
            name="name"
            autocomplete="name"
            autofocus
            required
            :aria-invalid="field.invalid"
            :aria-describedby="field.describedBy"
            data-test="name"
            @update:model-value="clearError('name')"
          />
        </FormField>

        <FormField id="email" v-slot="field" :label="t('auth.fields.email')" :error="errors.email">
          <Input
            :id="field.id"
            v-model="values.email"
            type="email"
            name="email"
            autocomplete="email"
            required
            :aria-invalid="field.invalid"
            :aria-describedby="field.describedBy"
            data-test="email"
            @update:model-value="clearError('email')"
          />
        </FormField>

        <FormField
          id="password"
          v-slot="field"
          :label="t('auth.fields.password')"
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
            @update:model-value="clearError('password')"
          />
        </FormField>

        <FormField
          id="password_confirmation"
          v-slot="field"
          :label="t('auth.fields.passwordConfirmation')"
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
            @update:model-value="clearError('password_confirmation')"
          />
        </FormField>

        <Button type="submit" size="lg" class="w-full" :disabled="processing" data-test="submit">
          <LoaderCircleIcon
            v-if="processing"
            class="animate-spin"
            aria-hidden="true"
            data-icon="inline-start"
            data-test="spinner"
          />
          {{ processing ? t('auth.register.submitting') : t('auth.register.submit') }}
        </Button>
      </form>

      <p class="text-muted-foreground text-center text-sm">
        {{ t('auth.register.hasAccount') }}
        <RouterLink
          to="/login"
          class="text-foreground focus-visible:ring-ring/50 rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3"
          data-test="login-link"
        >
          {{ t('auth.register.loginLink') }}
        </RouterLink>
      </p>
    </div>
  </AuthLayout>
</template>
