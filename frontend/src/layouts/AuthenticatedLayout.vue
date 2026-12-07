<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterView, useRoute, useRouter } from 'vue-router'

import { useNavigation } from '@/composables/useNavigation'
import { GUARD_PATHS } from '@/router/guards'
import { useAuthStore } from '@/stores/auth'
import type { LayoutUser } from '@/types/navigation'

import DashboardLayout from './DashboardLayout.vue'

/**
 * Route-level layout for the signed-in area: connects DashboardLayout to the
 * auth store (user, permission-filtered navigation, logout) and the route title.
 */
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const items = useNavigation()

const user = computed<LayoutUser | null>(() =>
  auth.user
    ? { name: auth.user.name, email: auth.user.email, avatarUrl: auth.user.avatar_url ?? null }
    : null,
)

const title = computed(() => (route.meta.titleKey ? t(route.meta.titleKey) : ''))

async function logout(): Promise<void> {
  try {
    await auth.logout()
  } catch {
    // The store forgets the session locally even when the request fails
    // (e.g. offline or already expired), so leaving is still correct.
  }
  await router.replace(GUARD_PATHS.login)
}
</script>

<template>
  <DashboardLayout :items="items" :user="user" @logout="logout">
    <template #title>
      <h1 class="truncate text-base font-semibold" data-test="page-title">{{ title }}</h1>
    </template>
    <RouterView />
  </DashboardLayout>
</template>
