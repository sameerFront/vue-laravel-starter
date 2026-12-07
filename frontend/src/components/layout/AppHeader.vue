<script setup lang="ts">
import { MenuIcon, XIcon } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import LocaleSwitcher from '@/components/LocaleSwitcher.vue'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useLayoutStore } from '@/stores/layout'
import type { LayoutUser, NavItem } from '@/types/navigation'

import AppBrand from './AppBrand.vue'
import SidebarNav from './SidebarNav.vue'
import ThemeToggle from './ThemeToggle.vue'
import UserMenu from './UserMenu.vue'

defineProps<{ items: NavItem[]; user: LayoutUser | null }>()

const emit = defineEmits<{ logout: [] }>()

defineSlots<{ title?: () => unknown; breadcrumb?: () => unknown }>()

const layout = useLayoutStore()
const { t } = useI18n()

const mobileNavOpen = computed({
  get: () => layout.mobileNavOpen,
  set: (open: boolean) => layout.setMobileNav(open),
})
</script>

<template>
  <header
    class="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur supports-backdrop-filter:bg-background/80 md:px-6"
  >
    <Sheet v-model:open="mobileNavOpen">
      <SheetTrigger as-child>
        <Button
          variant="ghost"
          size="icon"
          class="md:hidden"
          :aria-label="t('layout.openMenu')"
          data-test="mobile-menu-button"
        >
          <MenuIcon aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="start"
        :show-close-button="false"
        :aria-describedby="undefined"
        class="w-72 gap-0 bg-sidebar p-0 text-sidebar-foreground"
        data-test="mobile-nav"
      >
        <SheetHeader class="h-14 flex-row items-center justify-between border-b px-4 py-0">
          <SheetTitle>
            <AppBrand />
          </SheetTitle>
          <SheetClose as-child>
            <Button variant="ghost" size="icon-sm" :aria-label="t('layout.closeMenu')">
              <XIcon aria-hidden="true" />
            </Button>
          </SheetClose>
        </SheetHeader>
        <SidebarNav
          :items="items"
          class="flex-1 overflow-y-auto p-3"
          @navigate="mobileNavOpen = false"
        />
      </SheetContent>
    </Sheet>

    <div class="flex min-w-0 flex-1 flex-col justify-center">
      <slot name="breadcrumb" />
      <slot name="title" />
    </div>

    <div class="flex shrink-0 items-center gap-1 sm:gap-2">
      <LocaleSwitcher />
      <ThemeToggle />
      <UserMenu :user="user" @logout="emit('logout')" />
    </div>
  </header>
</template>
