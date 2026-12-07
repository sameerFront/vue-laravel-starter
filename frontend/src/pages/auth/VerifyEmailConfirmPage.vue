<script setup lang="ts">
import { ArrowLeftIcon, LoaderCircleIcon, RefreshCwIcon } from '@lucide/vue'
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import { authApi, ForbiddenError, NetworkError } from '@/api'
import ResendVerificationButton from '@/components/auth/ResendVerificationButton.vue'
import InlineAlert from '@/components/feedback/InlineAlert.vue'
import { Button } from '@/components/ui/button'
import AuthLayout from '@/layouts/AuthLayout.vue'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

type State = 'loading' | 'invalid' | 'error'
const state = ref<State>('loading')
const errorMessage = ref('')

/**
 * The query string exactly as it appears in the address bar (without `#hash`).
 * `route.query` would be decoded and re-encoded, which can break the signature.
 */
function rawQuery(): string {
  const [withoutHash = ''] = route.fullPath.split('#')
  const index = withoutHash.indexOf('?')
  return index === -1 ? '' : withoutHash.slice(index + 1)
}

function param(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '')
}

async function verify(): Promise<void> {
  state.value = 'loading'
  try {
    const user = await authApi.verifyEmail(
      param(route.params.id),
      param(route.params.hash),
      rawQuery(),
    )
    auth.setUser(user)
    toast.success(t('verification.confirm.success'))
    await router.replace('/')
  } catch (error) {
    if (error instanceof ForbiddenError) {
      state.value = 'invalid'
      return
    }
    state.value = 'error'
    errorMessage.value =
      error instanceof NetworkError
        ? t('form.networkError')
        : (error instanceof Error && error.message) || t('form.unexpectedError')
  }
}

onMounted(verify)
</script>

<template>
  <AuthLayout>
    <template #title>
      <h1>
        {{
          state === 'invalid'
            ? t('verification.confirm.invalidTitle')
            : t('verification.confirm.title')
        }}
      </h1>
    </template>

    <div
      v-if="state === 'loading'"
      class="text-muted-foreground flex flex-col items-center gap-3 py-6"
      role="status"
      data-test="verify-loading"
    >
      <LoaderCircleIcon class="size-6 animate-spin" aria-hidden="true" />
      <p>{{ t('verification.confirm.loading') }}</p>
    </div>

    <div v-else-if="state === 'invalid'" class="grid gap-4" data-test="verify-invalid">
      <InlineAlert>{{ t('verification.confirm.invalidDescription') }}</InlineAlert>
      <ResendVerificationButton />
      <Button as-child variant="link" class="justify-self-center">
        <RouterLink to="/">
          <ArrowLeftIcon data-icon="inline-start" class="rtl:rotate-180" />
          {{ t('verification.confirm.backHome') }}
        </RouterLink>
      </Button>
    </div>

    <div v-else class="grid gap-4" data-test="verify-error">
      <InlineAlert>{{ errorMessage }}</InlineAlert>
      <Button type="button" data-test="retry-button" @click="verify">
        <RefreshCwIcon data-icon="inline-start" />
        {{ t('verification.confirm.retry') }}
      </Button>
    </div>
  </AuthLayout>
</template>
