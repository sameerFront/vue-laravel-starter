<script setup lang="ts">
import {
  BadgeCheckIcon,
  CircleDashedIcon,
  FilterXIcon,
  SearchIcon,
  SearchXIcon,
  UsersIcon,
  XIcon,
} from '@lucide/vue'
import { computed, useId } from 'vue'
import { useI18n } from 'vue-i18n'

import { usersApi } from '@/api'
import { DataTable, DataTablePagination, type DataTableColumn } from '@/components/data-table'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge, type BadgeVariants } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useFormat } from '@/composables/useFormat'
import {
  booleanFilter,
  enumFilter,
  toSortParam,
  useServerTable,
} from '@/composables/useServerTable'
import { Role, type RoleName } from '@/types/permissions'
import type { User, UserSortColumn } from '@/types/user'

import { initials } from './initials'

interface UserFilters {
  role: RoleName | null
  verified: boolean | null
}

const { t } = useI18n()
const { date, number } = useFormat()
const searchId = useId()

const ROLES = Object.values(Role)
/** Select value for "no filter" (reka-ui reserves the empty string). */
const ALL = 'all'

const {
  rows,
  meta,
  loading,
  error,
  searchInput,
  page,
  perPage,
  perPageOptions,
  activeSort,
  filters,
  hasActiveFilters,
  refresh,
  setSort,
  setSearch,
  setPage,
  setPerPage,
  setFilter,
  resetFilters,
} = useServerTable<User, UserSortColumn, UserFilters>({
  sortColumns: ['name', 'email', 'created_at'],
  defaultSort: { column: 'created_at', direction: 'desc' },
  filters: { role: enumFilter(ROLES), verified: booleanFilter() },
  fetcher: (query, signal) =>
    usersApi.list(
      {
        search: query.search || undefined,
        page: query.page,
        per_page: query.perPage,
        sort: toSortParam(query.sort),
        filter: {
          role: query.filters.role ?? undefined,
          verified: query.filters.verified ?? undefined,
        },
      },
      signal,
    ),
})

const columns = computed<DataTableColumn[]>(() => [
  {
    key: 'user',
    label: t('users.columns.user'),
    sortable: [
      { key: 'name', label: t('users.columns.name') },
      { key: 'email', label: t('users.columns.email') },
    ],
  },
  { key: 'roles', label: t('users.columns.roles') },
  { key: 'verified', label: t('users.columns.verified') },
  { key: 'created_at', label: t('users.columns.joined'), sortable: true },
  // Wave 5 adds row actions here: { key: 'actions', label, align: 'end', hideLabel: true }.
])

const roleModel = computed({
  get: () => filters.value.role ?? ALL,
  set: (value: string) => setFilter('role', value === ALL ? null : (value as RoleName)),
})

const verifiedModel = computed({
  get: () => (filters.value.verified === null ? ALL : String(filters.value.verified)),
  set: (value: string) => setFilter('verified', value === ALL ? null : value === 'true'),
})

const ROLE_VARIANTS: Record<RoleName, BadgeVariants['variant']> = {
  admin: 'default',
  manager: 'secondary',
  user: 'outline',
}

const total = computed(() => meta.value?.total ?? null)
const showPagination = computed(() => !error.value && (meta.value?.total ?? 0) > 0)
</script>

<template>
  <div class="grid min-w-0 gap-6">
    <header class="flex flex-wrap items-end justify-between gap-2">
      <div class="grid gap-1">
        <h2 class="text-2xl font-semibold tracking-tight">{{ t('users.title') }}</h2>
        <p class="text-muted-foreground min-h-5 text-sm" data-test="users-count">
          <template v-if="total !== null">
            {{ t('users.count', { count: number(total) }, total) }}
          </template>
        </p>
      </div>
      <!-- Wave 5: the "Add user" button goes here. -->
    </header>

    <div role="search" class="flex flex-col gap-3 md:flex-row md:items-center">
      <div class="relative w-full md:max-w-xs">
        <label :for="searchId" class="sr-only">{{ t('users.search.label') }}</label>
        <SearchIcon
          class="text-muted-foreground pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2"
          aria-hidden="true"
        />
        <Input
          :id="searchId"
          v-model="searchInput"
          type="search"
          autocomplete="off"
          :placeholder="t('users.search.placeholder')"
          class="h-9 ps-8 pe-9 [&::-webkit-search-cancel-button]:appearance-none"
          data-test="search"
        />
        <Button
          v-if="searchInput"
          variant="ghost"
          size="icon-xs"
          class="absolute end-1.5 top-1/2 -translate-y-1/2"
          :aria-label="t('users.search.clear')"
          data-test="clear-search"
          @click="setSearch('')"
        >
          <XIcon aria-hidden="true" />
        </Button>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <Select v-model="roleModel">
          <SelectTrigger
            class="min-w-36 data-[size=default]:h-9"
            :aria-label="t('users.filters.role')"
            data-test="role-filter"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="ALL">{{ t('users.filters.allRoles') }}</SelectItem>
            <SelectItem v-for="role in ROLES" :key="role" :value="role">
              {{ t(`roles.${role}`) }}
            </SelectItem>
          </SelectContent>
        </Select>

        <Select v-model="verifiedModel">
          <SelectTrigger
            class="min-w-36 data-[size=default]:h-9"
            :aria-label="t('users.filters.verified')"
            data-test="verified-filter"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="ALL">{{ t('users.filters.allStatuses') }}</SelectItem>
            <SelectItem value="true">{{ t('users.status.verified') }}</SelectItem>
            <SelectItem value="false">{{ t('users.status.unverified') }}</SelectItem>
          </SelectContent>
        </Select>

        <Button
          v-if="hasActiveFilters"
          variant="ghost"
          class="h-9"
          data-test="reset-filters"
          @click="resetFilters()"
        >
          <FilterXIcon data-icon="inline-start" aria-hidden="true" />
          {{ t('users.filters.reset') }}
        </Button>
      </div>
    </div>

    <DataTable
      :columns="columns"
      :rows="rows"
      :row-key="(user: User) => user.id"
      :sort="activeSort"
      :loading="loading"
      :error="error !== null"
      :caption="t('users.caption')"
      table-class="min-w-[44rem]"
      @sort="setSort($event as UserSortColumn)"
      @retry="refresh()"
    >
      <template #cell-user="{ row }">
        <div class="flex min-w-0 items-center gap-3">
          <Avatar>
            <AvatarImage v-if="row.avatar_url" :src="row.avatar_url" alt="" />
            <AvatarFallback class="text-xs font-medium">{{ initials(row.name) }}</AvatarFallback>
          </Avatar>
          <div class="grid min-w-0">
            <span class="truncate font-medium" data-test="user-name">{{ row.name }}</span>
            <span class="text-muted-foreground truncate text-xs">
              <bdi>{{ row.email }}</bdi>
            </span>
          </div>
        </div>
      </template>

      <template #cell-roles="{ row }">
        <div class="flex flex-wrap gap-1">
          <Badge
            v-for="role in row.roles"
            :key="role"
            :variant="ROLE_VARIANTS[role] ?? 'outline'"
            data-test="role-badge"
          >
            {{ t(`roles.${role}`) }}
          </Badge>
          <span v-if="!row.roles.length" class="text-muted-foreground text-xs">
            {{ t('users.noRoles') }}
          </span>
        </div>
      </template>

      <template #cell-verified="{ row }">
        <Badge
          v-if="row.email_verified_at"
          variant="outline"
          class="border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          data-test="status-verified"
        >
          <BadgeCheckIcon aria-hidden="true" />
          {{ t('users.status.verified') }}
        </Badge>
        <Badge v-else variant="outline" class="text-muted-foreground" data-test="status-unverified">
          <CircleDashedIcon aria-hidden="true" />
          {{ t('users.status.unverified') }}
        </Badge>
      </template>

      <template #cell-created_at="{ row }">
        <time v-if="row.created_at" :datetime="row.created_at" class="text-muted-foreground">
          {{ date(row.created_at) }}
        </time>
        <span v-else class="text-muted-foreground" aria-hidden="true">—</span>
      </template>

      <template #empty>
        <div
          v-if="hasActiveFilters"
          class="flex flex-col items-center gap-2 text-center"
          data-test="filtered-empty"
        >
          <SearchXIcon class="text-muted-foreground mb-1 size-8" aria-hidden="true" />
          <p class="font-medium">{{ t('users.filteredEmpty.title') }}</p>
          <p class="text-muted-foreground text-sm">{{ t('users.filteredEmpty.description') }}</p>
          <Button
            variant="outline"
            size="sm"
            class="mt-2"
            data-test="empty-reset"
            @click="resetFilters()"
          >
            <FilterXIcon data-icon="inline-start" aria-hidden="true" />
            {{ t('users.filters.reset') }}
          </Button>
        </div>
        <div v-else class="flex flex-col items-center gap-2 text-center" data-test="empty">
          <UsersIcon class="text-muted-foreground mb-1 size-8" aria-hidden="true" />
          <p class="font-medium">{{ t('users.empty.title') }}</p>
          <p class="text-muted-foreground text-sm">{{ t('users.empty.description') }}</p>
        </div>
      </template>
    </DataTable>

    <DataTablePagination
      v-if="showPagination && meta"
      :page="page"
      :last-page="meta.last_page"
      :per-page="perPage"
      :total="meta.total"
      :from="meta.from"
      :to="meta.to"
      :per-page-options="perPageOptions"
      @update:page="setPage"
      @update:per-page="setPerPage"
    />
  </div>
</template>
