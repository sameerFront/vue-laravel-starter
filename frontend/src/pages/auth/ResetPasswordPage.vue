<script setup lang="ts">
import { ArrowLeftIcon, LoaderCircleIcon } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import { authApi } from '@/api'
import InlineAlert from '@/components/feedback/InlineAlert.vue'
import FormField from '@/components/forms/FormField.vue'
import PasswordInput from '@/components/forms/PasswordInput.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useForm } from '@/composables/useForm'
import { useFormat } from '@/composables/useFormat'
import { PASSWORD_MIN_LENGTH } from '@/config/limits'
import AuthLayout from '@/layouts/AuthLayout.vue'

const { t } = useI18n()
const { number } = useFormat()
const route = useRoute()
const router = useRouter()

function queryString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

// The reset email links to /reset-password?token=...&email=...
const token = queryString(route.query.token)
const emailFromLink = queryString(route.query.email)

const form = useForm({ email: emailFromLink, password: '', password_confirmation: '' })

/**
 * Laravel reports an invalid/expired token (or unknown user) as a 422 on `email`.
 * The email isn't editable when it came from the link, so explain the link instead.
 */
const linkError = computed(() => form.errors.email)

const forgotLink = computed(() => ({
  path: '/forgot-password',
  query: form.values.email ? { email: form.values.email } : {},
}))

async function onSubmit(): Promise<void> {
  const message = await form.submit((values) =>
    authApi.resetPassword({ token, ...values, email: values.email.trim() }),
  )
  if (message === undefined) return

  toast.success(t('password.reset.success'))
  await router.replace('/login')
}
</script>

<template>
  <AuthLayout>
    <template #title>
      <h1>{{ token ? t('password.reset.title') : t('password.reset.missingTitle') }}</h1>
    </template>
    <template v-if="token" #description>{{ t('password.reset.description') }}</template>

    <div v-if="!token" class="grid gap-4" data-test="missing-token">
      <InlineAlert>{{ t('password.reset.missingDescription') }}</InlineAlert>
      <Button as-child>
        <RouterLink to="/forgot-password" data-test="request-new-link">
          {{ t('password.requestNewLink') }}
        </RouterLink>
      </Button>
      <Button as-child variant="link" class="justify-self-center">
        <RouterLink to="/login">
          <ArrowLeftIcon data-icon="inline-start" class="rtl:rotate-180" />
          {{ t('password.backToLogin') }}
        </RouterLink>
      </Button>
    </div>

    <form v-else class="grid gap-4" novalidate data-test="reset-form" @submit.prevent="onSubmit">
      <InlineAlert
        v-if="linkError"
        :title="t('password.reset.invalidTitle')"
        data-test="invalid-token"
      >
        <p>{{ linkError }}</p>
        <p>{{ t('password.reset.invalidHint') }}</p>
        <template #actions>
          <Button as-child size="sm" variant="outline">
            <RouterLink :to="forgotLink" data-test="request-new-link">
              {{ t('password.requestNewLink') }}
            </RouterLink>
          </Button>
        </template>
      </InlineAlert>
      <InlineAlert v-else-if="form.generalError.value" data-test="form-error">
        {{ form.generalError.value }}
      </InlineAlert>

      <FormField id="email" v-slot="field" :label="t('password.email')">
        <Input
          :id="field.id"
          v-model="form.values.email"
          type="email"
          name="email"
          autocomplete="username"
          dir="ltr"
          required
          :readonly="emailFromLink !== ''"
          :class="emailFromLink !== '' ? 'bg-muted/50 text-muted-foreground' : undefined"
          :aria-invalid="linkError ? true : undefined"
          data-test="email-input"
          @input="form.clearError('email')"
        />
      </FormField>

      <FormField
        id="password"
        v-slot="field"
        :label="t('password.reset.password')"
        :description="t('form.passwordHint', { min: number(PASSWORD_MIN_LENGTH) })"
        :error="form.errors.password"
      >
        <PasswordInput
          :id="field.id"
          v-model="form.values.password"
          name="password"
          autocomplete="new-password"
          required
          :autofocus="emailFromLink !== ''"
          :aria-invalid="field.invalid"
          :aria-describedby="field.describedBy"
          @input="form.clearError('password')"
        />
      </FormField>

      <FormField
        id="password_confirmation"
        v-slot="field"
        :label="t('password.reset.confirmation')"
        :error="form.errors.password_confirmation"
      >
        <PasswordInput
          :id="field.id"
          v-model="form.values.password_confirmation"
          name="password_confirmation"
          autocomplete="new-password"
          required
          :aria-invalid="field.invalid"
          :aria-describedby="field.describedBy"
          @input="form.clearError('password_confirmation')"
        />
      </FormField>

      <Button
        type="submit"
        class="w-full"
        :disabled="form.processing.value"
        :aria-busy="form.processing.value || undefined"
        data-test="submit"
      >
        <LoaderCircleIcon
          v-if="form.processing.value"
          data-icon="inline-start"
          class="animate-spin"
        />
        {{ t('password.reset.submit') }}
      </Button>

      <Button as-child variant="link" class="justify-self-center">
        <RouterLink to="/login">
          <ArrowLeftIcon data-icon="inline-start" class="rtl:rotate-180" />
          {{ t('password.backToLogin') }}
        </RouterLink>
      </Button>
    </form>
  </AuthLayout>
</template>
