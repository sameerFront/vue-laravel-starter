<script setup lang="ts">
import { CircleAlertIcon, LoaderCircleIcon } from '@lucide/vue'
import { computed, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { usersApi } from '@/api'
import FormField from '@/components/forms/FormField.vue'
import PasswordInput from '@/components/forms/PasswordInput.vue'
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
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useForm } from '@/composables/useForm'
import { useFormat } from '@/composables/useFormat'
import { PASSWORD_MIN_LENGTH } from '@/config/limits'
import { useAuthStore } from '@/stores/auth'
import { Role, type RoleName } from '@/types/permissions'
import type { UpdateUserPayload, User } from '@/types/user'

import { assignableRoles, primaryRole, ROLE_ORDER } from '../permissions'

/**
 * Create (no `user`) or edit (`user` given) a user account. Validation errors
 * stay inside the dialog; it closes and emits `saved` only on success.
 */
const props = defineProps<{
  user?: User | null
  /** Element to focus when the dialog closes (e.g. the row menu that opened it). */
  returnFocus?: () => HTMLElement | null
}>()

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{ saved: [user: User] }>()

const { t } = useI18n()
const { number } = useFormat()
const passwordHint = computed(() => t('form.passwordHint', { min: number(PASSWORD_MIN_LENGTH) }))
const auth = useAuthStore()
const uid = useId()

const { values, errors, generalError, processing, submit, clearError, clearErrors } = useForm({
  name: '',
  email: '',
  role: Role.User as RoleName,
  password: '',
  password_confirmation: '',
})

const editing = computed(() => props.user ?? null)
const assignable = computed(() => assignableRoles(auth.user))

/**
 * Roles to pick from. A role the signed-in user can't assign stays visible (but
 * disabled) when it is the edited user's current one, so the field isn't blank.
 */
const roleOptions = computed(() => {
  const current = editing.value ? primaryRole(editing.value) : null
  return ROLE_ORDER.filter((role) => assignable.value.includes(role) || role === current).map(
    (role) => ({ role, disabled: !assignable.value.includes(role) }),
  )
})

const roleModel = computed({
  get: () => values.role,
  set: (value: string) => {
    values.role = value as RoleName
    clearError('role')
  },
})

function defaultRole(): RoleName {
  return assignable.value.includes(Role.User) ? Role.User : (assignable.value[0] ?? Role.User)
}

// Start from the target's data (or a blank form) every time the dialog opens.
watch(
  open,
  (isOpen) => {
    if (!isOpen) return
    const user = editing.value
    Object.assign(values, {
      name: user?.name ?? '',
      email: user?.email ?? '',
      role: user ? primaryRole(user) : defaultRole(),
      password: '',
      password_confirmation: '',
    })
    clearErrors()
  },
  { immediate: true },
)

async function onSubmit(): Promise<void> {
  const target = editing.value
  const saved = await submit((form) => {
    const details = { name: form.name.trim(), email: form.email.trim().toLowerCase() }
    if (!target) {
      return usersApi.create({
        ...details,
        role: form.role,
        password: form.password,
        password_confirmation: form.password_confirmation,
      })
    }

    const payload: UpdateUserPayload = { ...details }
    // `role` is optional on update; leaving it out keeps the current one untouched.
    if (form.role !== primaryRole(target)) payload.role = form.role
    // Blank password fields mean "keep the current password".
    if (form.password || form.password_confirmation) {
      payload.password = form.password
      payload.password_confirmation = form.password_confirmation
    }
    return usersApi.update(target.id, payload)
  })
  if (!saved) return

  emit('saved', saved)
  open.value = false
  toast.success(
    t(target ? 'users.form.updated' : 'users.form.created', {
      name: saved.name,
    }),
  )
}

/** Don't let a stray click or Escape close the dialog mid-request. */
function guardDismiss(event: Event): void {
  if (processing.value) event.preventDefault()
}

function onCloseAutoFocus(event: Event): void {
  const target = props.returnFocus?.()
  if (!target) return
  event.preventDefault()
  target.focus()
}

const ids = {
  name: `${uid}-name`,
  email: `${uid}-email`,
  role: `${uid}-role`,
  password: `${uid}-password`,
  confirmation: `${uid}-password-confirmation`,
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      :show-close-button="false"
      class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
      data-test="user-form-dialog"
      @escape-key-down="guardDismiss"
      @interact-outside="guardDismiss"
      @close-auto-focus="onCloseAutoFocus"
    >
      <form
        class="grid gap-4"
        novalidate
        :aria-busy="processing"
        data-test="user-form"
        @submit.prevent="onSubmit"
      >
        <DialogHeader>
          <DialogTitle>
            {{ editing ? t('users.form.editTitle') : t('users.form.createTitle') }}
          </DialogTitle>
          <DialogDescription>
            {{
              editing
                ? t('users.form.editDescription', { name: editing.name })
                : t('users.form.createDescription')
            }}
          </DialogDescription>
        </DialogHeader>

        <div
          v-if="generalError"
          role="alert"
          class="border-destructive/30 bg-destructive/10 text-destructive flex items-start gap-2 rounded-lg border px-3 py-2 text-sm"
          data-test="user-form-error"
        >
          <CircleAlertIcon class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{{ generalError }}</p>
        </div>

        <FormField :id="ids.name" v-slot="field" :label="t('users.form.name')" :error="errors.name">
          <Input
            :id="field.id"
            v-model="values.name"
            name="name"
            autocomplete="off"
            required
            :aria-invalid="field.invalid"
            :aria-describedby="field.describedBy"
            data-test="user-name-input"
            @update:model-value="clearError('name')"
          />
        </FormField>

        <FormField
          :id="ids.email"
          v-slot="field"
          :label="t('users.form.email')"
          :error="errors.email"
        >
          <Input
            :id="field.id"
            v-model="values.email"
            type="email"
            name="email"
            dir="ltr"
            autocomplete="off"
            spellcheck="false"
            required
            :aria-invalid="field.invalid"
            :aria-describedby="field.describedBy"
            class="text-start"
            data-test="user-email-input"
            @update:model-value="clearError('email')"
          />
        </FormField>

        <FormField :id="ids.role" v-slot="field" :label="t('users.form.role')" :error="errors.role">
          <Select v-model="roleModel">
            <SelectTrigger
              :id="field.id"
              class="w-full"
              :aria-invalid="field.invalid"
              :aria-describedby="field.describedBy"
              data-test="user-role-select"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent data-test="user-role-options">
              <SelectItem
                v-for="option in roleOptions"
                :key="option.role"
                :value="option.role"
                :disabled="option.disabled"
                :data-test="`role-option-${option.role}`"
              >
                {{ t(`roles.${option.role}`) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FormField>

        <FormField
          :id="ids.password"
          v-slot="field"
          :label="t('users.form.password')"
          :description="editing ? t('users.form.keepPassword') : passwordHint"
          :error="errors.password"
        >
          <PasswordInput
            :id="field.id"
            v-model="values.password"
            name="password"
            autocomplete="new-password"
            :required="!editing"
            :aria-invalid="field.invalid"
            :aria-describedby="field.describedBy"
            data-test="user-password-input"
            @update:model-value="clearError('password')"
          />
        </FormField>

        <FormField
          :id="ids.confirmation"
          v-slot="field"
          :label="t('users.form.passwordConfirmation')"
          :error="errors.password_confirmation"
        >
          <PasswordInput
            :id="field.id"
            v-model="values.password_confirmation"
            name="password_confirmation"
            autocomplete="new-password"
            :required="!editing"
            :aria-invalid="field.invalid"
            :aria-describedby="field.describedBy"
            data-test="user-password-confirmation-input"
            @update:model-value="clearError('password_confirmation')"
          />
        </FormField>

        <DialogFooter>
          <DialogClose as-child>
            <Button
              type="button"
              variant="outline"
              :disabled="processing"
              data-test="user-form-cancel"
            >
              {{ t('users.form.cancel') }}
            </Button>
          </DialogClose>
          <Button type="submit" :disabled="processing" data-test="user-form-submit">
            <LoaderCircleIcon
              v-if="processing"
              class="animate-spin"
              aria-hidden="true"
              data-icon="inline-start"
            />
            <template v-if="editing">
              {{ processing ? t('users.form.saving') : t('users.form.save') }}
            </template>
            <template v-else>
              {{ processing ? t('users.form.creating') : t('users.form.create') }}
            </template>
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
