<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import AvatarCard from '@/components/profile/AvatarCard.vue'
import PasswordCard from '@/components/profile/PasswordCard.vue'
import ProfileInfoCard from '@/components/profile/ProfileInfoCard.vue'

const { t } = useI18n()
</script>

<template>
  <div class="mx-auto grid w-full max-w-5xl gap-6" data-test="profile-page">
    <p class="text-muted-foreground text-sm">{{ t('profile.description') }}</p>

    <!-- One column on small screens; on large screens the forms take two thirds
         and the avatar card sits beside them. -->
    <div class="grid items-start gap-6 lg:grid-cols-3">
      <ProfileInfoCard class="lg:col-span-2" />
      <AvatarCard class="lg:col-start-3 lg:row-span-2 lg:row-start-1" />
      <PasswordCard class="lg:col-span-2" />
    </div>
  </div>
</template>
