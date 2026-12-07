<script setup lang="ts">
import {
  CircleAlertIcon,
  ImageUpIcon,
  LoaderCircleIcon,
  Trash2Icon,
  UploadIcon,
  UserIcon,
  XIcon,
} from '@lucide/vue'
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { profileApi } from '@/api'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useForm } from '@/composables/useForm'
import { useFormat } from '@/composables/useFormat'
import { initials } from '@/lib/initials'
import { useAuthStore } from '@/stores/auth'

import { AVATAR_ACCEPT, AVATAR_MAX_KILOBYTES, checkAvatarFile } from './avatarRules'

const { t } = useI18n()
const auth = useAuthStore()
const format = useFormat()

// Only used for its error mapping (422 → `avatar`, network/500 → general).
const { errors, generalError, processing, submit, setError, clearErrors } = useForm({
  avatar: null,
})

const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const selectedFile = ref<File | null>(null)
const previewUrl = ref<string | null>(null)
const pendingAction = ref<'upload' | 'remove' | null>(null)
const confirmOpen = ref(false)

const userInitials = computed(() => initials(auth.user?.name))
const avatarUrl = computed(() => auth.user?.avatar_url ?? null)
const maxSize = computed(() =>
  format.number(AVATAR_MAX_KILOBYTES / 1024, { style: 'unit', unit: 'megabyte' }),
)
const error = computed(() => errors.avatar ?? generalError.value)

function setPreview(file: File | null): void {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  selectedFile.value = file
  previewUrl.value = file ? URL.createObjectURL(file) : null
}

function chooseFile(): void {
  fileInput.value?.click()
}

function onFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  // Allow picking the same file again after cancelling.
  input.value = ''
  if (!file) return

  clearErrors()
  const problem = checkAvatarFile(file)
  if (problem) {
    setPreview(null)
    setError(
      'avatar',
      problem === 'type'
        ? t('profile.avatar.invalidType')
        : t('profile.avatar.tooLarge', { size: maxSize.value }),
    )
    return
  }
  setPreview(file)
}

function cancelPreview(): void {
  setPreview(null)
  clearErrors()
}

async function upload(): Promise<void> {
  const file = selectedFile.value
  if (!file) return
  pendingAction.value = 'upload'
  const updated = await submit(() => profileApi.uploadAvatar(file))
  pendingAction.value = null
  if (!updated) return

  auth.setUser(updated)
  setPreview(null)
  toast.success(t('profile.avatar.uploaded'))
}

async function remove(): Promise<void> {
  confirmOpen.value = false
  pendingAction.value = 'remove'
  const updated = await submit(() => profileApi.removeAvatar())
  pendingAction.value = null
  if (!updated) return

  auth.setUser(updated)
  toast.success(t('profile.avatar.removed'))
}

onBeforeUnmount(() => setPreview(null))
</script>

<template>
  <Card aria-labelledby="profile-avatar-title" role="region" data-test="profile-avatar">
    <CardHeader>
      <CardTitle
        ><h2 id="profile-avatar-title">{{ t('profile.avatar.title') }}</h2></CardTitle
      >
      <CardDescription id="profile-avatar-description">
        {{ t('profile.avatar.description', { size: maxSize }) }}
      </CardDescription>
    </CardHeader>

    <CardContent class="flex flex-col items-center gap-4 text-center">
      <div class="relative">
        <div
          v-if="previewUrl"
          class="ring-primary ring-offset-background size-28 overflow-hidden rounded-full ring-2 ring-offset-2"
        >
          <img
            :src="previewUrl"
            :alt="t('profile.avatar.preview')"
            class="size-full object-cover"
            data-test="avatar-preview"
          />
        </div>
        <Avatar v-else class="size-28 text-3xl" data-test="avatar-current">
          <AvatarImage v-if="avatarUrl" :src="avatarUrl" :alt="t('profile.avatar.current')" />
          <AvatarFallback data-test="avatar-initials">
            <template v-if="userInitials">{{ userInitials }}</template>
            <UserIcon v-else class="size-10" aria-hidden="true" />
          </AvatarFallback>
        </Avatar>
        <div
          v-if="pendingAction"
          class="bg-background/70 absolute inset-0 flex items-center justify-center rounded-full"
          data-test="avatar-spinner"
        >
          <LoaderCircleIcon class="text-primary size-8 animate-spin" aria-hidden="true" />
        </div>
      </div>

      <p
        class="text-muted-foreground min-h-0 text-xs empty:hidden"
        aria-live="polite"
        data-test="avatar-status"
      >
        {{ previewUrl ? t('profile.avatar.previewHint') : '' }}
      </p>

      <p
        v-if="error"
        id="profile-avatar-error"
        role="alert"
        class="text-destructive flex items-start gap-1.5 text-start text-xs"
        data-test="avatar-error"
      >
        <CircleAlertIcon class="size-4 shrink-0" aria-hidden="true" />
        {{ error }}
      </p>

      <input
        ref="fileInput"
        type="file"
        name="avatar"
        class="sr-only"
        tabindex="-1"
        aria-hidden="true"
        :accept="AVATAR_ACCEPT"
        data-test="avatar-input"
        @change="onFileChange"
      />

      <div v-if="previewUrl" class="flex flex-wrap justify-center gap-2">
        <Button type="button" :disabled="processing" data-test="avatar-upload" @click="upload">
          <LoaderCircleIcon
            v-if="pendingAction === 'upload'"
            class="animate-spin"
            aria-hidden="true"
            data-icon="inline-start"
          />
          <UploadIcon v-else aria-hidden="true" data-icon="inline-start" />
          {{
            pendingAction === 'upload' ? t('profile.avatar.uploading') : t('profile.avatar.upload')
          }}
        </Button>
        <Button
          type="button"
          variant="outline"
          :disabled="processing"
          data-test="avatar-cancel"
          @click="cancelPreview"
        >
          <XIcon aria-hidden="true" data-icon="inline-start" />
          {{ t('profile.avatar.cancel') }}
        </Button>
      </div>

      <div v-else class="flex flex-wrap justify-center gap-2">
        <Button
          type="button"
          variant="outline"
          :disabled="processing"
          :aria-describedby="
            error ? 'profile-avatar-description profile-avatar-error' : 'profile-avatar-description'
          "
          data-test="avatar-choose"
          @click="chooseFile"
        >
          <ImageUpIcon aria-hidden="true" data-icon="inline-start" />
          {{ avatarUrl ? t('profile.avatar.change') : t('profile.avatar.choose') }}
        </Button>
        <Dialog v-if="avatarUrl" v-model:open="confirmOpen">
          <DialogTrigger as-child>
            <Button
              type="button"
              variant="destructive"
              :disabled="processing"
              data-test="avatar-remove"
            >
              <LoaderCircleIcon
                v-if="pendingAction === 'remove'"
                class="animate-spin"
                aria-hidden="true"
                data-icon="inline-start"
              />
              <Trash2Icon v-else aria-hidden="true" data-icon="inline-start" />
              {{
                pendingAction === 'remove'
                  ? t('profile.avatar.removing')
                  : t('profile.avatar.remove')
              }}
            </Button>
          </DialogTrigger>
          <DialogContent :show-close-button="false" data-test="avatar-remove-dialog">
            <DialogHeader>
              <DialogTitle>{{ t('profile.avatar.confirmTitle') }}</DialogTitle>
              <DialogDescription>{{ t('profile.avatar.confirmDescription') }}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose as-child>
                <Button type="button" variant="outline" data-test="avatar-remove-cancel">
                  {{ t('profile.avatar.cancel') }}
                </Button>
              </DialogClose>
              <Button
                type="button"
                variant="destructive"
                data-test="avatar-remove-confirm"
                @click="remove"
              >
                {{ t('profile.avatar.confirmRemove') }}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CardContent>
  </Card>
</template>
