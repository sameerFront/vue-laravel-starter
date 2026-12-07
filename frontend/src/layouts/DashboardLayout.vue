<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import AppHeader from '@/components/layout/AppHeader.vue'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import { useLayoutStore } from '@/stores/layout'
import type { LayoutUser, NavItem } from '@/types/navigation'

defineProps<{ items: NavItem[]; user: LayoutUser | null }>()

const emit = defineEmits<{ logout: [] }>()

defineSlots<{
  default?: () => unknown
  title?: () => unknown
  breadcrumb?: () => unknown
}>()

const layout = useLayoutStore()
const { t } = useI18n()

const MAIN_ID = 'main-content'

/**
 * Move focus to <main> ourselves: following the `#main-content` hash would go
 * through the router (history mode) and, in some browsers, only scroll without
 * moving the keyboard focus. The href stays as a no-JS fallback.
 */
function skipToContent(): void {
  const main = document.getElementById(MAIN_ID)
  if (!main) return
  main.focus()
  main.scrollIntoView?.({ block: 'start' })
}
</script>

<template>
  <div class="flex min-h-svh bg-background text-foreground">
    <a
      :href="`#${MAIN_ID}`"
      class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg"
      data-test="skip-link"
      @click.prevent="skipToContent"
    >
      {{ t('layout.skipToContent') }}
    </a>

    <!-- Desktop sidebar; below md the header's menu button opens the same nav in a sheet. -->
    <div class="hidden shrink-0 md:block">
      <AppSidebar
        class="sticky top-0 h-svh"
        :items="items"
        :collapsed="layout.sidebarCollapsed"
        @toggle="layout.toggleSidebar()"
      />
    </div>

    <div class="flex min-w-0 flex-1 flex-col">
      <AppHeader :items="items" :user="user" @logout="emit('logout')">
        <template #breadcrumb>
          <slot name="breadcrumb" />
        </template>
        <template #title>
          <slot name="title" />
        </template>
      </AppHeader>

      <main :id="MAIN_ID" tabindex="-1" class="flex-1 p-4 outline-none md:p-6 lg:p-8">
        <slot />
      </main>
    </div>
  </div>
</template>
