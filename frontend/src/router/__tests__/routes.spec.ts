import { describe, expect, it, vi } from 'vitest'
import type { RouteComponent, RouteRecordRaw } from 'vue-router'

import { routes } from '@/router/routes'
import { Permission } from '@/types/permissions'

// The dashboard pulls in ApexCharts through a lazy wrapper; keep it out of this test.
vi.mock('@/components/dashboard/LazyApexChart', () => ({ ApexChart: {} }))

interface FlatRoute {
  path: string
  name: string | undefined
  meta: Record<string, unknown>
  component: RouteRecordRaw['component']
}

/** Flattens nested records, joining paths and merging parent meta (as the router does). */
function flatten(records: RouteRecordRaw[], parentPath = '', parentMeta = {}): FlatRoute[] {
  return records.flatMap((record) => {
    const path = record.path.startsWith('/')
      ? record.path
      : `${parentPath.replace(/\/$/, '')}/${record.path}`.replace(/\/$/, '') || '/'
    const meta = { ...parentMeta, ...record.meta }
    const self: FlatRoute = {
      path,
      name: typeof record.name === 'string' ? record.name : undefined,
      meta,
      component: record.component,
    }
    return [self, ...flatten(record.children ?? [], path, meta)]
  })
}

const table = flatten(routes)
const byName = (name: string) => table.find((route) => route.name === name)

describe('route table', () => {
  it.each([
    [
      'dashboard',
      '/',
      {
        requiresAuth: true,
        requiresVerified: true,
        permission: Permission.DashboardView,
        titleKey: 'nav.dashboard',
      },
    ],
    [
      'users',
      '/users',
      {
        requiresAuth: true,
        requiresVerified: true,
        permission: Permission.UsersView,
        titleKey: 'nav.users',
      },
    ],
    [
      'activity',
      '/activity',
      {
        requiresAuth: true,
        requiresVerified: true,
        permission: Permission.ActivityView,
        titleKey: 'nav.activity',
      },
    ],
    [
      'profile',
      '/profile',
      { requiresAuth: true, requiresVerified: true, titleKey: 'nav.profile' },
    ],
    ['login', '/login', { guestOnly: true }],
    ['register', '/register', { guestOnly: true }],
    ['forgot-password', '/forgot-password', { guestOnly: true }],
    ['reset-password', '/reset-password', { guestOnly: true }],
    ['verify-email', '/verify-email', { requiresAuth: true }],
    ['verify-email-confirm', '/email/verify/:id/:hash', { requiresAuth: true }],
    ['forbidden', '/403', {}],
    ['not-found', '/:pathMatch(.*)*', {}],
  ])('%s is %s with the expected meta', (name, path, meta) => {
    const route = byName(name)
    expect(route?.path).toBe(path)
    expect(route?.meta).toEqual(meta)
  })

  it('names every page route uniquely', () => {
    const names = table.filter((route) => route.name).map((route) => route.name)
    expect(new Set(names).size).toBe(names.length)
    expect(names).toHaveLength(12)
  })

  it('keeps the catch-all route last', () => {
    expect(routes[routes.length - 1]?.name).toBe('not-found')
  })

  it('lazy-loads every component', async () => {
    const lazy = table.filter((route) => route.component)
    expect(lazy.length).toBeGreaterThan(12)

    for (const route of lazy) {
      expect(typeof route.component).toBe('function')
      const loaded = await (route.component as () => Promise<{ default: RouteComponent }>)()
      expect(loaded.default).toBeTruthy()
    }
  }, 60_000)
})
