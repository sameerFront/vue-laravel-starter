<script setup lang="ts">
import { CircleAlertIcon, LoaderCircleIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import FormField from '@/components/forms/FormField.vue'
import PasswordInput from '@/components/forms/PasswordInput.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useForm } from '@/composables/useForm'
import AuthLayout from '@/layouts/AuthLayout.vue'
import { safeRedirect } from '@/router/redirect'
import { useAuthStore } from '@/stores/auth'
import type { LoginPayload } from '@/types/user'

const { t } = useI18n()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const { values, errors, generalError, processing, submit, clearError } = useForm({
  email: '',
  password: '',
  remember: false,
} satisfies Required<LoginPayload>)

async function onSubmit(): Promise<void> {
  const user = await submit((payload) => auth.login(payload))
  if (!user) return

  toast.success(t('auth.login.welcome', { name: user.name }))
  await router.replace(safeRedirect(route.query.redirect))
}

const linkClass =
  'focus-visible:ring-ring/50 rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3'
</script>

<template>
  <AuthLayout>
    <template #title>
      <h1>{{ t('auth.login.title') }}</h1>
    </template>
    <template #description>{{ t('auth.login.description') }}</template>

    <div class="grid gap-6">
      <form
        class="grid gap-4"
        novalidate
        :aria-busy="processing"
        data-test="login-form"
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

        <FormField id="email" v-slot="field" :label="t('auth.fields.email')" :error="errors.email">
          <Input
            :id="field.id"
            v-model="values.email"
            type="email"
            name="email"
            autocomplete="email"
            autofocus
            required
            :aria-invalid="field.invalid"
            :aria-describedby="field.describedBy"
            data-test="email"
            @update:model-value="clearError('email')"
          />
        </FormField>

        <FormField id="password" :label="t('auth.fields.password')" :error="errors.password">
          <template #label-end>
            <RouterLink
              to="/forgot-password"
              :class="['text-muted-foreground hover:text-foreground text-sm', linkClass]"
              data-test="forgot-password"
            >
              {{ t('auth.login.forgotPassword') }}
            </RouterLink>
          </template>
          <template #default="field">
            <PasswordInput
              :id="field.id"
              v-model="values.password"
              name="password"
              autocomplete="current-password"
              required
              :aria-invalid="field.invalid"
              :aria-describedby="field.describedBy"
              @update:model-value="clearError('password')"
            />
          </template>
        </FormField>

        <label class="flex w-fit cursor-pointer items-center gap-2 text-sm select-none">
          <input
            v-model="values.remember"
            type="checkbox"
            name="remember"
            class="accent-primary focus-visible:ring-ring/50 size-4 cursor-pointer rounded outline-none focus-visible:ring-3"
            data-test="remember"
          />
          {{ t('auth.login.remember') }}
        </label>

        <Button type="submit" size="lg" class="w-full" :disabled="processing" data-test="submit">
          <LoaderCircleIcon
            v-if="processing"
            class="animate-spin"
            aria-hidden="true"
            data-icon="inline-start"
            data-test="spinner"
          />
          {{ processing ? t('auth.login.submitting') : t('auth.login.submit') }}
        </Button>
      </form>

      <p class="text-muted-foreground text-center text-sm">
        {{ t('auth.login.noAccount') }}
        <RouterLink
          to="/register"
          :class="['text-foreground font-medium', linkClass]"
          data-test="register-link"
        >
          {{ t('auth.login.registerLink') }}
        </RouterLink>
      </p>
    </div>
  </AuthLayout>
</template>
