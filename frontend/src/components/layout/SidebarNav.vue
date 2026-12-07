<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import { cn } from '@/lib/utils'
import type { NavItem } from '@/types/navigation'

const props = withDefaults(defineProps<{ items: NavItem[]; collapsed?: boolean }>(), {
  collapsed: false,
})

/** Fired when a link is activated, so a surrounding sheet can close itself. */
const emit = defineEmits<{ navigate: [item: NavItem] }>()

const { t } = useI18n()
</script>

<template>
  <nav :aria-label="t('nav.label')">
    <ul class="flex flex-col gap-1">
      <li v-for="item in props.items" :key="item.key">
        <RouterLink
          :to="item.to"
          :title="collapsed ? t(item.labelKey) : undefined"
          :data-test="`nav-${item.key}`"
          :class="
            cn(
              'flex h-9 items-center gap-3 rounded-md px-2.5 text-sm font-medium text-sidebar-foreground/80 transition-colors outline-none',
              'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring',
              'aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground',
              collapsed && 'justify-center px-0',
            )
          "
          @click="emit('navigate', item)"
        >
          <component :is="item.icon" class="size-4 shrink-0" aria-hidden="true" />
          <span :class="collapsed ? 'sr-only' : 'truncate'">{{ t(item.labelKey) }}</span>
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>
