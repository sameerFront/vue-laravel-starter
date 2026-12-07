<script setup lang="ts">
import { LogOutIcon, MailIcon } from '@lucide/vue'
import { ref, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import ResendVerificationButton from '@/components/auth/ResendVerificationButton.vue'
import { Button } from '@/components/ui/button'
import AuthLayout from '@/layouts/AuthLayout.vue'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const router = useRouter()
const auth = useAuthStore()

// Nothing to do here once verified (e.g. after verifying in another tab and reloading).
watchEffect(() => {
  if (auth.isVerified) void router.replace('/')
})

const loggingOut = ref(false)

async function logout(): Promise<void> {
  loggingOut.value = true
  try {
    await auth.logout()
  } catch {
    // The store forgets the session locally even when the request fails.
  } finally {
    loggingOut.value = false
  }
  await router.replace('/login')
}
</script>

<template>
  <AuthLayout>
    <template #title
      ><h1>{{ t('verification.notice.title') }}</h1></template
    >

    <div class="grid gap-4" data-test="verify-notice">
      <div
        class="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-full"
      >
        <MailIcon class="size-6" aria-hidden="true" />
      </div>
      <p class="text-center" data-test="verify-description">
        <i18n-t keypath="verification.notice.description" scope="global">
          <template #email>
            <strong class="font-medium break-all" dir="ltr">{{ auth.user?.email }}</strong>
          </template>
        </i18n-t>
      </p>
      <p class="text-muted-foreground text-center text-xs">{{ t('verification.notice.hint') }}</p>

      <ResendVerificationButton />

      <Button
        type="button"
        variant="ghost"
        :disabled="loggingOut"
        data-test="logout-button"
        @click="logout"
      >
        <LogOutIcon data-icon="inline-start" class="rtl:-scale-x-100" />
        {{ t('verification.notice.logout') }}
      </Button>
    </div>
  </AuthLayout>
</template>
