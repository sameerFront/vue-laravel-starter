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
import type { LayoutUser } from '@/types/navigation'

const props = defineProps<{ user: LayoutUser | null }>()

const emit = defineEmits<{ logout: [] }>()

const { t } = useI18n()

/** Up to two initials from the first and last words of the name ("Jane Q. Doe" → "JD"). */
const initials = computed(() => {
  const words = (props.user?.name ?? '').trim().split(/\s+/).filter(Boolean)
  const first = words[0]
  if (!first) return ''
  const last = words.length > 1 ? words[words.length - 1] : undefined
  return [first, last]
    .filter((word): word is string => Boolean(word))
    .map((word) => Array.from(word)[0]?.toLocaleUpperCase() ?? '')
    .join('')
})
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
            <template v-if="initials">{{ initials }}</template>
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
        <LogOutIcon class="rtl:rotate-180" aria-hidden="true" />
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
