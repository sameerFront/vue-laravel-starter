<script setup lang="ts">
import { LogOutIcon, UserIcon } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { initials } from '@/lib/initials'
import type { LayoutUser } from '@/types/navigation'

const props = defineProps<{ user: LayoutUser | null }>()

const emit = defineEmits<{ logout: [] }>()

const { t } = useI18n()

const userInitials = computed(() => initials(props.user?.name))
</script>

<template>
  <DropdownMenu v-if="user">
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        class="rounded-full"
        :aria-label="t('userMenu.label')"
        data-test="user-menu-trigger"
      >
        <Avatar>
          <AvatarImage v-if="user.avatarUrl" :src="user.avatarUrl" alt="" />
          <AvatarFallback data-test="user-initials">
            <template v-if="userInitials">{{ userInitials }}</template>
            <UserIcon v-else class="size-4" aria-hidden="true" />
          </AvatarFallback>
        </Avatar>
      </Button>
    </DropdownMenuTrigger>

    <DropdownMenuContent align="end" class="w-56" data-test="user-menu-content">
      <DropdownMenuLabel class="flex flex-col gap-0.5 font-normal">
        <span class="truncate text-sm font-medium text-foreground">{{ user.name }}</span>
        <span class="truncate text-xs text-muted-foreground"
          ><bdi>{{ user.email }}</bdi></span
        >
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem as-child>
        <RouterLink to="/profile" data-test="user-menu-profile">
          <UserIcon aria-hidden="true" />
          {{ t('userMenu.profile') }}
        </RouterLink>
      </DropdownMenuItem>
      <DropdownMenuItem variant="destructive" data-test="user-menu-logout" @select="emit('logout')">
        <LogOutIcon class="rtl:-scale-x-100" aria-hidden="true" />
        {{ t('userMenu.logout') }}
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>

  <!-- User not loaded yet: keep the header layout stable with a placeholder. -->
  <span
    v-else
    class="size-8 animate-pulse rounded-full bg-muted motion-reduce:animate-none"
    aria-hidden="true"
    data-test="user-menu-placeholder"
  />
</template>
