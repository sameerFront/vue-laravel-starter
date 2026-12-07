import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'

import { paginated } from '@/__tests__/fixtures/paginated'
import type { Paginated } from '@/types/api'

import {
  booleanFilter,
  enumFilter,
  toSortParam,
  useServerTable,
  type ServerTable,
  type ServerTableQuery,
} from '../useServerTable'

type Column = 'name' | 'created_at'
interface Filters {
  kind: 'a' | 'b' | null
  active: boolean | null
}
type Query = ServerTableQuery<Column, Filters>
type Fetcher = (query: Query, signal: AbortSignal) => Promise<Paginated<string>>

const Blank = defineComponent({ render: () => null })

function makeRouter(): Router {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/items', component: Blank },
      { path: '/other', component: Blank },
    ],
  })
}

async function setup(url = '/items', fetcher?: Fetcher) {
  const router = makeRouter()
  await router.push(url)
  await router.isReady()

  const fetch = vi.fn<Fetcher>(
    fetcher ?? (() => Promise.resolve(paginated(['row'], { total: 40 }))),
  )
  let table!: ServerTable<string, Column, Filters>

  const Host = defineComponent({
    setup() {
      table = useServerTable<string, Column, Filters>({
        fetcher: fetch,
        sortColumns: ['name', 'created_at'],
        defaultSort: { column: 'created_at', direction: 'desc' },
        filters: { kind: enumFilter(['a', 'b'] as const), active: booleanFilter() },
      })
      return () => null
    },
  })

  const wrapper = mount(Host, { global: { plugins: [router] } })
  await flushPromises()
  return { router, fetch, table, wrapper, lastQuery: () => fetch.mock.lastCall?.[0] }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('useServerTable', () => {
  it('fetches with defaults and keeps a clean URL', async () => {
    const { router, fetch, table } = await setup()

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch.mock.calls[0]?.[0]).toEqual({
      search: '',
      page: 1,
      perPage: 15,
      sort: null,
      filters: { kind: null, active: null },
    })
    expect(fetch.mock.calls[0]?.[1]).toBeInstanceOf(AbortSignal)
    expect(router.currentRoute.value.fullPath).toBe('/items')
    expect(table.rows.value).toEqual(['row'])
    expect(table.meta.value?.total).toBe(40)
    expect(table.loading.value).toBe(false)
    expect(table.activeSort.value).toEqual({ column: 'created_at', direction: 'desc' })
  })

  it('restores the state from the URL', async () => {
    const { fetch, table } = await setup(
      '/items?search=sara&sort=-name&page=2&per_page=25&kind=b&active=false',
    )

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch.mock.calls[0]?.[0]).toEqual({
      search: 'sara',
      page: 2,
      perPage: 25,
      sort: { column: 'name', direction: 'desc' },
      filters: { kind: 'b', active: false },
    })
    expect(table.searchInput.value).toBe('sara')
    expect(table.hasActiveFilters.value).toBe(true)
  })

  it('falls back to defaults for invalid URL values and cleans the URL', async () => {
    const { router, lastQuery } = await setup(
      '/items?sort=hack&page=-1&per_page=1000&kind=zzz&active=maybe&keep=me',
    )

    expect(lastQuery()).toEqual({
      search: '',
      page: 1,
      perPage: 15,
      sort: null,
      filters: { kind: null, active: null },
    })
    // Foreign query keys survive; invalid owned ones are dropped.
    expect(router.currentRoute.value.query).toEqual({ keep: 'me' })
  })

  it.each([['page=abc'], ['page=0'], ['page=1.5'], ['sort=-'], ['sort=-created_at']])(
    'treats %s as the default',
    async (query) => {
      const { lastQuery } = await setup(`/items?${query}`)
      expect(lastQuery()).toMatchObject({ page: 1, sort: null })
    },
  )

  it('cycles sort asc → desc → default and mirrors it in the URL', async () => {
    const { router, table, lastQuery } = await setup()

    table.setSort('name')
    await flushPromises()
    expect(router.currentRoute.value.query.sort).toBe('name')
    expect(lastQuery()?.sort).toEqual({ column: 'name', direction: 'asc' })

    table.setSort('name')
    await flushPromises()
    expect(router.currentRoute.value.query.sort).toBe('-name')

    table.setSort('name')
    await flushPromises()
    expect(router.currentRoute.value.query.sort).toBeUndefined()
    expect(lastQuery()?.sort).toBeNull()
  })

  it('toggles the default sort column between asc and the default', async () => {
    const { router, table } = await setup()

    table.setSort('created_at')
    await flushPromises()
    expect(router.currentRoute.value.query.sort).toBe('created_at')

    table.setSort('created_at')
    await flushPromises()
    expect(router.currentRoute.value.query.sort).toBeUndefined()
    expect(table.activeSort.value).toEqual({ column: 'created_at', direction: 'desc' })
  })

  it('debounces search, then fetches once from page 1', async () => {
    vi.useFakeTimers()
    const { router, fetch, table, lastQuery } = await setup('/items?page=3')
    fetch.mockClear()

    table.searchInput.value = 's'
    await nextTick()
    vi.advanceTimersByTime(100)
    table.searchInput.value = 'sa'
    await nextTick()
    vi.advanceTimersByTime(100)
    table.searchInput.value = ' sara '
    await nextTick()
    expect(fetch).not.toHaveBeenCalled()

    vi.advanceTimersByTime(300)
    await flushPromises()

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(lastQuery()).toMatchObject({ search: 'sara', page: 1 })
    expect(router.currentRoute.value.query).toEqual({ search: 'sara' })
  })

  it('does not refetch when the debounced search equals the current one', async () => {
    vi.useFakeTimers()
    const { fetch, table } = await setup('/items?search=sara')
    fetch.mockClear()

    table.searchInput.value = 'sara '
    await nextTick()
    vi.advanceTimersByTime(500)
    await flushPromises()

    expect(fetch).not.toHaveBeenCalled()
  })

  it('applies setSearch immediately and cancels a pending debounce', async () => {
    vi.useFakeTimers()
    const { fetch, table, lastQuery } = await setup()
    fetch.mockClear()

    table.searchInput.value = 'pending'
    await nextTick()
    table.setSearch('now')
    await flushPromises()
    vi.advanceTimersByTime(1000)
    await flushPromises()

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(lastQuery()?.search).toBe('now')
  })

  it('resets the page when a filter or the page size changes', async () => {
    const { router, table, lastQuery } = await setup('/items?page=2')

    table.setFilter('kind', 'a')
    await flushPromises()
    expect(lastQuery()).toMatchObject({ page: 1, filters: { kind: 'a', active: null } })
    expect(router.currentRoute.value.query).toEqual({ kind: 'a' })

    table.setPage(2)
    await flushPromises()
    table.setPerPage(50)
    await flushPromises()
    expect(lastQuery()).toMatchObject({ page: 1, perPage: 50 })
    expect(router.currentRoute.value.query).toEqual({ kind: 'a', per_page: '50' })
  })

  it('ignores unknown page sizes and clamps pages to the known range', async () => {
    const { fetch, table, lastQuery } = await setup()
    fetch.mockClear()

    table.setPerPage(7)
    await flushPromises()
    expect(fetch).not.toHaveBeenCalled()

    table.setPage(99)
    await flushPromises()
    expect(lastQuery()?.page).toBe(3) // total 40, 15 per page

    table.setPage(-4)
    await flushPromises()
    expect(lastQuery()?.page).toBe(1)
  })

  it('resetFilters clears search and filters but keeps sort and page size', async () => {
    const { router, table } = await setup(
      '/items?search=x&kind=a&active=true&sort=name&per_page=10',
    )

    table.resetFilters()
    await flushPromises()

    expect(table.searchInput.value).toBe('')
    expect(table.hasActiveFilters.value).toBe(false)
    expect(router.currentRoute.value.query).toEqual({ sort: 'name', per_page: '10' })
  })

  it('follows URL changes from navigation (back / forward)', async () => {
    const { router, table, lastQuery } = await setup()

    await router.push('/items?page=3&search=bob')
    await flushPromises()
    expect(lastQuery()).toMatchObject({ page: 3, search: 'bob' })
    expect(table.searchInput.value).toBe('bob')

    router.back()
    await vi.waitFor(() => expect(router.currentRoute.value.fullPath).toBe('/items'))
    await flushPromises()
    expect(lastQuery()).toMatchObject({ page: 1, search: '' })
    expect(table.searchInput.value).toBe('')
  })

  it('ignores query changes of other routes', async () => {
    const { router, fetch } = await setup()
    fetch.mockClear()

    await router.push('/other?page=4')
    await flushPromises()

    expect(fetch).not.toHaveBeenCalled()
  })

  it('aborts the in-flight request when a newer one starts', async () => {
    const pending: Array<(value: Paginated<string>) => void> = []
    const { fetch, table } = await setup(
      '/items',
      () => new Promise((resolve) => pending.push(resolve)),
    )

    table.setPage(2)
    await flushPromises()

    const [first, second] = fetch.mock.calls
    expect(first?.[1].aborted).toBe(true)
    expect(second?.[1].aborted).toBe(false)

    // A late answer of the aborted request is ignored.
    pending[0]?.(paginated(['stale']))
    await flushPromises()
    expect(table.rows.value).toEqual([])
    expect(table.loading.value).toBe(true)

    pending[1]?.(paginated(['fresh']))
    await flushPromises()
    expect(table.rows.value).toEqual(['fresh'])
    expect(table.loading.value).toBe(false)
  })

  it('exposes errors and recovers on refresh', async () => {
    let fail = true
    const { table } = await setup('/items', () =>
      fail ? Promise.reject(new Error('boom')) : Promise.resolve(paginated(['ok'])),
    )

    expect(table.error.value).toBeInstanceOf(Error)
    expect(table.loading.value).toBe(false)

    fail = false
    await table.refresh()

    expect(table.error.value).toBeNull()
    expect(table.rows.value).toEqual(['ok'])
  })

  it('swallows the rejection of an aborted request', async () => {
    const { fetch, table } = await setup('/items', (_query, signal) => {
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('canceled')))
      })
    })

    table.setPage(2)
    await flushPromises()

    expect(fetch).toHaveBeenCalledTimes(2)
    expect(table.error.value).toBeNull()
  })

  it('moves to the last page when the requested page is past the end', async () => {
    const { lastQuery } = await setup('/items?page=9', (query) =>
      Promise.resolve(
        query.page > 2
          ? paginated([], { total: 20, current_page: query.page, last_page: 2 })
          : paginated(['x'], { total: 20, current_page: query.page }),
      ),
    )

    expect(lastQuery()?.page).toBe(2)
  })

  it('aborts the request when the owner unmounts', async () => {
    const { fetch, table, wrapper } = await setup('/items', () => new Promise(() => {}))
    table.setPage(2)
    await flushPromises()

    wrapper.unmount()

    expect(fetch.mock.lastCall?.[1].aborted).toBe(true)
  })
})

describe('toSortParam', () => {
  it('prefixes descending sorts with a dash', () => {
    expect(toSortParam({ column: 'name', direction: 'asc' })).toBe('name')
    expect(toSortParam({ column: 'name', direction: 'desc' })).toBe('-name')
    expect(toSortParam(null)).toBeUndefined()
  })
})
