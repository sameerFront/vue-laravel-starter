import { computed, onScopeDispose, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import { authApi, type ResendVerificationResult } from '@/api'
import { useForm } from '@/composables/useForm'
import { useAuthStore } from '@/stores/auth'

/** Seconds to wait after a successful send before another one is allowed. */
export const RESEND_COOLDOWN_SECONDS = 60

/**
 * "Resend verification email" with a cooldown.
 *
 * - success: toast + `cooldown` counts down from 60 (the button stays disabled)
 * - already verified (204): refreshes the user and goes home
 * - 429 / network / other: message in `error`
 */
export function useResendVerification() {
  const { t } = useI18n()
  const router = useRouter()
  const auth = useAuthStore()
  const form = useForm({})

  const cooldown = ref(0)
  let timer: ReturnType<typeof setInterval> | undefined

  function stopCooldown(): void {
    if (timer !== undefined) clearInterval(timer)
    timer = undefined
  }

  function startCooldown(seconds = RESEND_COOLDOWN_SECONDS): void {
    stopCooldown()
    cooldown.value = seconds
    timer = setInterval(() => {
      cooldown.value -= 1
      if (cooldown.value <= 0) {
        cooldown.value = 0
        stopCooldown()
      }
    }, 1000)
  }

  onScopeDispose(stopCooldown)

  const canResend = computed(() => cooldown.value === 0 && !form.processing.value)

  async function resend(): Promise<ResendVerificationResult | undefined> {
    if (!canResend.value) return undefined

    const result = await form.submit(() => authApi.resendVerification())

    if (result === 'sent') {
      startCooldown()
      toast.success(t('verification.resent'))
    } else if (result === 'already-verified') {
      toast.info(t('verification.alreadyVerified'))
      try {
        await auth.fetchUser()
      } catch {
        // The redirect below still makes sense; the next guard run refetches.
      }
      await router.replace('/')
    }

    return result
  }

  return {
    resend,
    cooldown,
    canResend,
    processing: form.processing,
    error: form.generalError,
  }
}
