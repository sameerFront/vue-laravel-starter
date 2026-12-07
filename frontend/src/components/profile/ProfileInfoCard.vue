<script setup lang="ts">
import { CalendarIcon, CircleAlertIcon, LoaderCircleIcon, MailWarningIcon } from '@lucide/vue'
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import { profileApi } from '@/api'
import FormField from '@/components/forms/FormField.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useForm } from '@/composables/useForm'
import { useFormat } from '@/composables/useFormat'
import { useAuthStore } from '@/stores/auth'
import type { ProfilePayload } from '@/types/user'

const { t } = useI18n()
const auth = useAuthStore()
const router = useRouter()
const format = useFormat()

const { values, errors, generalError, processing, submit, clearError } = useForm({
  name: auth.user?.name ?? '',
  email: auth.user?.email ?? '',
} satisfies ProfilePayload)

// Keep the fields in sync when the user changes elsewhere (e.g. refreshed session).
watch(
  () => [auth.user?.name, auth.user?.email] as const,
  ([name, email]) => {
    values.name = name ?? ''
    values.email = email ?? ''
  },
)

const emailChanged = computed(
  () => values.email.trim().toLowerCase() !== (auth.user?.email ?? '').toLowerCase(),
)
const dirty = computed(() => values.name.trim() !== (auth.user?.name ?? '') || emailChanged.value)

const memberSince = computed(() =>
  auth.user?.created_at ? format.date(auth.user.created_at, { dateStyle: 'long' }) : null,
)

async function onSubmit(): Promise<void> {
  const wasVerified = auth.isVerified
  const previousEmail = auth.user?.email
  const updated = await submit((payload) =>
    profileApi.update({ name: payload.name.trim(), email: payload.email.trim() }),
  )
  if (!updated) return

  auth.setUser(updated)

  // The backend resets `email_verified_at` and mails a link when the email changes;
  // the signed-in area requires a verified email, so continue on the verify page.
  if (updated.email !== previousEmail && wasVerified && !updated.email_verified_at) {
    toast.info(t('profile.info.verifyNewEmail', { email: updated.email }))
    await router.push('/verify-email')
    return
  }

  toast.success(t('profile.info.saved'))
}
</script>

<template>
  <Card aria-labelledby="profile-info-title" data-test="profile-info" role="region">
    <form
      class="flex flex-col gap-4"
      novalidate
      :aria-busy="processing"
      data-test="profile-form"
      @submit.prevent="onSubmit"
    >
      <CardHeader>
        <CardTitle
          ><h2 id="profile-info-title">{{ t('profile.info.title') }}</h2></CardTitle
        >
        <CardDescription>{{ t('profile.info.description') }}</CardDescription>
      </CardHeader>

      <CardContent class="grid gap-4">
        <div
          class="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"
          data-test="profile-meta"
        >
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="sr-only">{{ t('profile.info.roles') }}</span>
            <Badge
              v-for="role in auth.user?.roles ?? []"
              :key="role"
              variant="secondary"
              data-test="role-badge"
            >
              {{ t(`roles.${role}`) }}
            </Badge>
          </div>
          <p v-if="memberSince" class="flex items-center gap-1.5" data-test="member-since">
            <CalendarIcon class="size-4" aria-hidden="true" />
            {{ t('profile.info.memberSince', { date: memberSince }) }}
          </p>
        </div>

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
          id="profile-name"
          v-slot="field"
          :label="t('profile.info.name')"
          :error="errors.name"
        >
          <Input
            :id="field.id"
            v-model="values.name"
            name="name"
            autocomplete="name"
            required
            :aria-invalid="field.invalid"
            :aria-describedby="field.describedBy"
            data-test="name"
            @update:model-value="clearError('name')"
          />
        </FormField>

        <FormField
          id="profile-email"
          v-slot="field"
          :label="t('profile.info.email')"
          :error="errors.email"
        >
          <Input
            :id="field.id"
            v-model="values.email"
            type="email"
            name="email"
            autocomplete="email"
            dir="ltr"
            class="text-start"
            required
            :aria-invalid="field.invalid"
            :aria-describedby="
              [field.describedBy, emailChanged ? 'profile-email-note' : null]
                .filter(Boolean)
                .join(' ') || undefined
            "
            data-test="email"
            @update:model-value="clearError('email')"
          />
          <p
            v-if="emailChanged"
            id="profile-email-note"
            class="bg-muted text-muted-foreground flex items-start gap-2 rounded-lg px-3 py-2 text-xs"
            data-test="email-change-note"
          >
            <MailWarningIcon class="mt-px size-4 shrink-0" aria-hidden="true" />
            {{ t('profile.info.emailChangeNote') }}
          </p>
        </FormField>
      </CardContent>

      <CardFooter class="justify-end">
        <Button type="submit" :disabled="processing || !dirty" data-test="profile-submit">
          <LoaderCircleIcon
            v-if="processing"
            class="animate-spin"
            aria-hidden="true"
            data-icon="inline-start"
          />
          {{ processing ? t('profile.info.saving') : t('profile.info.save') }}
        </Button>
      </CardFooter>
    </form>
  </Card>
</template>
