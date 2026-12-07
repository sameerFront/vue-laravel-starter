<script setup lang="ts">
import { CircleAlertIcon, LoaderCircleIcon, Trash2Icon } from '@lucide/vue'
import { watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { usersApi } from '@/api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useForm } from '@/composables/useForm'
import type { User } from '@/types/user'

/**
 * Confirms a (soft) delete. When the server refuses (e.g. the last Admin), its
 * translated message is shown here and the dialog stays open.
 */
const props = defineProps<{
  user: User | null
  /** Element to focus when the dialog closes. */
  returnFocus?: () => HTMLElement | null
}>()

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{ deleted: [user: User] }>()

const { t } = useI18n()

// Only used for its error mapping (403 message, network, 500 → generalError).
const { generalError, processing, submit, clearErrors } = useForm({})

watch(open, (isOpen) => {
  if (isOpen) clearErrors()
})

async function confirm(): Promise<void> {
  const user = props.user
  if (!user) return
  const done = await submit(async () => {
    await usersApi.remove(user.id)
    return true
  })
  if (!done) return

  emit('deleted', user)
  open.value = false
  toast.success(t('users.delete.deleted', { name: user.name }))
}

function guardDismiss(event: Event): void {
  if (processing.value) event.preventDefault()
}

function onCloseAutoFocus(event: Event): void {
  const target = props.returnFocus?.()
  if (!target) return
  event.preventDefault()
  target.focus()
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      role="alertdialog"
      :show-close-button="false"
      data-test="delete-user-dialog"
      @escape-key-down="guardDismiss"
      @interact-outside="guardDismiss"
      @close-auto-focus="onCloseAutoFocus"
    >
      <DialogHeader>
        <DialogTitle>{{ t('users.delete.title') }}</DialogTitle>
        <DialogDescription data-test="delete-user-description">
          {{ t('users.delete.description', { name: user?.name ?? '' }) }}
        </DialogDescription>
      </DialogHeader>

      <div
        v-if="generalError"
        role="alert"
        class="border-destructive/30 bg-destructive/10 text-destructive flex items-start gap-2 rounded-lg border px-3 py-2 text-sm"
        data-test="delete-user-error"
      >
        <CircleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>{{ generalError }}</p>
      </div>

      <DialogFooter>
        <DialogClose as-child>
          <Button
            type="button"
            variant="outline"
            :disabled="processing"
            data-test="delete-user-cancel"
          >
            {{ t('users.delete.cancel') }}
          </Button>
        </DialogClose>
        <Button
          type="button"
          variant="destructive"
          :disabled="processing"
          :aria-busy="processing"
          data-test="delete-user-confirm"
          @click="confirm"
        >
          <LoaderCircleIcon
            v-if="processing"
            class="animate-spin"
            aria-hidden="true"
            data-icon="inline-start"
          />
          <Trash2Icon v-else aria-hidden="true" data-icon="inline-start" />
          {{ processing ? t('users.delete.deleting') : t('users.delete.confirm') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
