<script setup lang="ts">
import { ChevronsLeftIcon, ChevronsRightIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { NavItem } from '@/types/navigation'

import AppBrand from './AppBrand.vue'
import SidebarNav from './SidebarNav.vue'

defineProps<{ items: NavItem[]; collapsed: boolean }>()

const emit = defineEmits<{ toggle: [] }>()

const { t } = useI18n()
</script>

<template>
  <aside
    id="app-sidebar"
    data-test="app-sidebar"
    :data-collapsed="collapsed"
    :class="
      cn(
        'flex h-full flex-col border-e bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-in-out motion-reduce:transition-none',
        collapsed ? 'w-16' : 'w-64',
      )
    "
  >
    <div
      :class="cn('flex h-14 shrink-0 items-center border-b', collapsed ? 'justify-center' : 'px-4')"
    >
      <RouterLink
        to="/"
        class="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      >
        <AppBrand :compact="collapsed" />
      </RouterLink>
    </div>

    <SidebarNav :items="items" :collapsed="collapsed" class="flex-1 overflow-y-auto p-3" />

    <div
      :class="cn('shrink-0 border-t p-3', collapsed ? 'flex justify-center' : 'flex justify-end')"
    >
      <!-- The chevron points toward the inline-start edge (where the sidebar collapses to). -->
      <Button
        variant="ghost"
        size="icon"
        data-test="sidebar-toggle"
        aria-controls="app-sidebar"
        :aria-expanded="!collapsed"
        :aria-label="collapsed ? t('layout.expandSidebar') : t('layout.collapseSidebar')"
        :title="collapsed ? t('layout.expandSidebar') : t('layout.collapseSidebar')"
        @click="emit('toggle')"
      >
        <ChevronsRightIcon v-if="collapsed" class="rtl:rotate-180" aria-hidden="true" />
        <ChevronsLeftIcon v-else class="rtl:rotate-180" aria-hidden="true" />
      </Button>
    </div>
  </aside>
</template>
