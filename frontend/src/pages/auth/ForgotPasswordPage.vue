<script setup lang="ts">
import { ArrowLeftIcon, LoaderCircleIcon, MailCheckIcon } from '@lucide/vue'
import { nextTick, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import { authApi } from '@/api'
import InlineAlert from '@/components/feedback/InlineAlert.vue'
import FormField from '@/components/forms/FormField.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useForm } from '@/composables/useForm'
import AuthLayout from '@/layouts/AuthLayout.vue'

const { t } = useI18n()
const route = useRoute()

// The reset page links here with `?email=` when a link turned out to be invalid.
const form = useForm({ email: typeof route.query.email === 'string' ? route.query.email : '' })
/** Email the link was requested for; set once the request succeeded. */
const sentTo = ref<string | null>(null)
const successHeading = useTemplateRef<HTMLElement>('successHeading')

async function onSubmit(): Promise<void> {
  const email = form.values.email.trim()
  const message = await form.submit(() => authApi.forgotPassword(email))
  if (message === undefined) return

  sentTo.value = email
  // Move focus to the new content so screen readers announce it.
  await nextTick()
  successHeading.value?.focus()
}

function tryAgain(): void {
  sentTo.value = null
  form.reset()
}
</script>

<template>
  <AuthLayout>
    <template #title
      ><h1>{{ t('password.forgot.title') }}</h1></template
    >
    <template v-if="sentTo === null" #description>
      {{ t('password.forgot.description') }}
    </template>

    <div v-if="sentTo !== null" class="grid gap-4 text-center" data-test="forgot-success">
      <div
        class="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-full"
      >
        <MailCheckIcon class="size-6" aria-hidden="true" />
      </div>
      <h2 ref="successHeading" tabindex="-1" class="text-base font-semibold outline-none">
        {{ t('password.forgot.sentTitle') }}
      </h2>
      <p class="text-muted-foreground">
        <i18n-t keypath="password.forgot.sent" scope="global">
          <template #email>
            <strong class="text-foreground font-medium break-all" dir="ltr">{{ sentTo }}</strong>
          </template>
        </i18n-t>
      </p>
      <p class="text-muted-foreground text-xs">{{ t('password.forgot.sentHint') }}</p>
      <div class="grid gap-2">
        <Button as-child>
          <RouterLink to="/login" data-test="back-to-login">
            <ArrowLeftIcon data-icon="inline-start" class="rtl:rotate-180" />
            {{ t('password.backToLogin') }}
          </RouterLink>
        </Button>
        <Button variant="ghost" type="button" data-test="try-again" @click="tryAgain">
          {{ t('password.forgot.tryAgain') }}
        </Button>
      </div>
    </div>

    <form v-else class="grid gap-4" novalidate data-test="forgot-form" @submit.prevent="onSubmit">
      <InlineAlert v-if="form.generalError.value" data-test="form-error">
        {{ form.generalError.value }}
      </InlineAlert>

      <FormField id="email" v-slot="field" :label="t('password.email')" :error="form.errors.email">
        <Input
          :id="field.id"
          v-model="form.values.email"
          type="email"
          name="email"
          autocomplete="email"
          inputmode="email"
          dir="ltr"
          required
          autofocus
          :aria-invalid="field.invalid"
          :aria-describedby="field.describedBy"
          data-test="email-input"
          @input="form.clearError('email')"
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
        {{ t('password.forgot.submit') }}
      </Button>

      <Button as-child variant="link" class="justify-self-center">
        <RouterLink to="/login" data-test="back-to-login">
          <ArrowLeftIcon data-icon="inline-start" class="rtl:rotate-180" />
          {{ t('password.backToLogin') }}
        </RouterLink>
      </Button>
    </form>
  </AuthLayout>
</template>
