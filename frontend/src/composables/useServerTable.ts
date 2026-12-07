import { computed, onScopeDispose, ref, shallowRef, watch, type ComputedRef, type Ref } from 'vue'
import { useRoute, useRouter, type LocationQuery, type LocationQueryRaw } from 'vue-router'

import type { Paginated, PaginationMeta } from '@/types/api'

/**
 * Server-driven table state (search, sort, page, per page, filters) kept in the
 * URL query, plus the request lifecycle (debounced search, cancellation,
 * loading / error). Feature-agnostic: the page maps `ServerTableQuery` to its
 * API params in `fetcher`.
 */

export type SortDirection = 'asc' | 'desc'

export interface SortState<C extends string = string> {
  column: C
  direction: SortDirection
}

/** How one filter is read from and written to the URL. */
export interface FilterDefinition<V> {
  /** Value meaning "no filter"; it is never written to the URL. */
  default: V
  /** Returns `undefined` for an invalid raw value, which falls back to `default`. */
  parse: (raw: string) => V | undefined
  serialize: (value: V) => string
}

export type FilterDefinitions<F> = { [K in keyof F]: FilterDefinition<F[K]> }

/** What the fetcher receives. `sort` is `null` when the server default applies. */
export interface ServerTableQuery<C extends string, F> {
  search: string
  page: number
  perPage: number
  sort: SortState<C> | null
  filters: F
}

export type ServerTableFetcher<T, C extends string, F> = (
  query: ServerTableQuery<C, F>,
  signal: AbortSignal,
) => Promise<Paginated<T>>

export interface UseServerTableOptions<T, C extends string, F> {
  fetcher: ServerTableFetcher<T, C, F>
  /** Columns the server accepts in `sort`; anything else in the URL is ignored. */
  sortColumns: readonly C[]
  /** What the server sorts by when no `sort` is sent (shown as the active sort). */
  defaultSort?: SortState<C> | null
  perPageOptions?: readonly number[]
  defaultPerPage?: number
  filters?: FilterDefinitions<F>
  /** Search debounce in ms. */
  debounce?: number
}

/** URL query parameter names. Filters use their own key (`?role=admin`). */
export const QUERY_KEYS = {
  search: 'search',
  page: 'page',
  perPage: 'per_page',
  sort: 'sort',
} as const

export const DEFAULT_PER_PAGE_OPTIONS = [10, 15, 25, 50] as const

/** A filter restricted to a fixed set of string values; `null` means "all". */
export function enumFilter<V extends string>(values: readonly V[]): FilterDefinition<V | null> {
  return {
    default: null,
    parse: (raw) => ((values as readonly string[]).includes(raw) ? (raw as V) : undefined),
    serialize: (value) => String(value),
  }
}

/** A yes/no filter written as `true` / `false`; `null` means "all". */
export function booleanFilter(): FilterDefinition<boolean | null> {
  return {
    default: null,
    parse: (raw) => (raw === 'true' ? true : raw === 'false' ? false : undefined),
    serialize: (value) => String(value),
  }
}

/** `{ column: 'name', direction: 'desc' }` → `'-name'`; `null` → `undefined`. */
export function toSortParam<C extends string>(sort: SortState<C> | null): C | `-${C}` | undefined {
  if (!sort) return undefined
  return sort.direction === 'desc' ? `-${sort.column}` : sort.column
}

function first(value: LocationQuery[string] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw : undefined
}

function sameSort<C extends string>(a: SortState<C> | null, b: SortState<C> | null): boolean {
  return a?.column === b?.column && a?.direction === b?.direction
}

export function useServerTable<
  T,
  C extends string = string,
  F extends object = Record<string, never>,
>(options: UseServerTableOptions<T, C, F>) {
  const router = useRouter()
  const route = useRoute()

  const perPageOptions = options.perPageOptions ?? DEFAULT_PER_PAGE_OPTIONS
  const defaultPerPage = options.defaultPerPage ?? 15
  const defaultSort = options.defaultSort ?? null
  const filterDefs = (options.filters ?? {}) as FilterDefinitions<F>
  const filterKeys = Object.keys(filterDefs) as (keyof F & string)[]
  const ownedKeys = new Set<string>([...Object.values(QUERY_KEYS), ...filterKeys])
  const ownPath = route.path

  function defaultFilters(): F {
    const result = {} as F
    for (const key of filterKeys) result[key] = filterDefs[key].default
    return result
  }

  // ---- URL <-> state -------------------------------------------------------

  function parseSort(raw: string | undefined): SortState<C> | null {
    if (!raw) return null
    const direction: SortDirection = raw.startsWith('-') ? 'desc' : 'asc'
    const column = raw.replace(/^-/, '')
    if (!(options.sortColumns as readonly string[]).includes(column)) return null
    const sort = { column: column as C, direction }
    return sameSort(sort, defaultSort) ? null : sort
  }

  function readQuery(query: LocationQuery): ServerTableQuery<C, F> {
    const rawPage = first(query[QUERY_KEYS.page]) ?? ''
    const page = /^\d+$/.test(rawPage) ? Number(rawPage) : 1
    const rawPerPage = Number(first(query[QUERY_KEYS.perPage]))

    const filters = defaultFilters()
    for (const key of filterKeys) {
      const raw = first(query[key])
      const parsed = raw === undefined ? undefined : filterDefs[key].parse(raw)
      if (parsed !== undefined) filters[key] = parsed
    }

    return {
      search: (first(query[QUERY_KEYS.search]) ?? '').trim(),
      page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
      perPage: perPageOptions.includes(rawPerPage) ? rawPerPage : defaultPerPage,
      sort: parseSort(first(query[QUERY_KEYS.sort])),
      filters,
    }
  }

  /** The non-default part of the state, in a stable key order. */
  function toQuery(state: ServerTableQuery<C, F>): Record<string, string> {
    const query: Record<string, string> = {}
    if (state.search) query[QUERY_KEYS.search] = state.search
    for (const key of filterKeys) {
      const value = state.filters[key]
      if (!Object.is(value, filterDefs[key].default)) {
        query[key] = filterDefs[key].serialize(value)
      }
    }
    const sort = toSortParam(state.sort)
    if (sort) query[QUERY_KEYS.sort] = sort
    if (state.perPage !== defaultPerPage) query[QUERY_KEYS.perPage] = String(state.perPage)
    if (state.page !== 1) query[QUERY_KEYS.page] = String(state.page)
    return query
  }

  const keyOf = (state: ServerTableQuery<C, F>) => JSON.stringify(toQuery(state))

  function ownPartOf(query: LocationQuery): string {
    const own: Record<string, string> = {}
    for (const [key, value] of Object.entries(query)) {
      if (ownedKeys.has(key)) own[key] = String(first(value) ?? '')
    }
    return JSON.stringify(Object.fromEntries(Object.entries(own).sort()))
  }

  const state = shallowRef<ServerTableQuery<C, F>>(readQuery(route.query))
  const searchInput = ref(state.value.search)

  /** Applies a change; anything but a page change goes back to page 1. */
  function update(patch: Partial<ServerTableQuery<C, F>>): void {
    const next = { ...state.value, ...patch }
    if (!('page' in patch)) next.page = 1
    if (keyOf(next) !== keyOf(state.value)) state.value = next
  }

  // URLs this composable wrote itself, so the route watcher doesn't echo them back.
  const ownWrites = new Set<string>()

  function syncUrl(): void {
    const own = toQuery(state.value)
    if (ownPartOf(route.query) === JSON.stringify(Object.fromEntries(Object.entries(own).sort()))) {
      return
    }
    const query: LocationQueryRaw = {}
    for (const [key, value] of Object.entries(route.query)) {
      if (!ownedKeys.has(key)) query[key] = value
    }
    Object.assign(query, own)
    const key = keyOf(state.value)
    ownWrites.add(key)
    void router.replace({ query, hash: route.hash }).then((failure) => {
      if (failure) ownWrites.delete(key)
    })
  }

  // Back / forward (or any external URL change on this page) restores the state.
  watch(
    () => route.query,
    (query) => {
      if (route.path !== ownPath) return
      const next = readQuery(query)
      const key = keyOf(next)
      if (ownWrites.delete(key)) return
      if (key === keyOf(state.value)) return
      cancelSearchDebounce()
      state.value = next
      searchInput.value = next.search
    },
  )

  // ---- debounced search ----------------------------------------------------

  let searchTimer: ReturnType<typeof setTimeout> | undefined

  function cancelSearchDebounce(): void {
    clearTimeout(searchTimer)
    searchTimer = undefined
  }

  watch(searchInput, (value) => {
    cancelSearchDebounce()
    if (value.trim() === state.value.search) return
    searchTimer = setTimeout(() => {
      searchTimer = undefined
      update({ search: value.trim() })
    }, options.debounce ?? 300)
  })

  // ---- fetching ------------------------------------------------------------

  const rows = shallowRef<T[]>([])
  const meta = shallowRef<PaginationMeta | null>(null)
  const loading = ref(false)
  const error = shallowRef<unknown>(null)
  let controller: AbortController | null = null

  async function load(): Promise<void> {
    controller?.abort()
    const current = new AbortController()
    controller = current
    loading.value = true
    error.value = null

    try {
      const result = await options.fetcher(state.value, current.signal)
      if (current !== controller) return
      rows.value = result.data
      meta.value = result.meta
      // A page past the end (e.g. after rows were deleted or an old link): go to the last page.
      if (
        !result.data.length &&
        result.meta.total > 0 &&
        state.value.page > result.meta.last_page
      ) {
        update({ page: result.meta.last_page })
      }
    } catch (caught) {
      if (current !== controller || current.signal.aborted) return
      error.value = caught
    } finally {
      if (current === controller) loading.value = false
    }
  }

  watch(
    () => keyOf(state.value),
    () => {
      syncUrl()
      void load()
    },
    { immediate: true },
  )

  onScopeDispose(() => {
    cancelSearchDebounce()
    controller?.abort()
    controller = null
  })

  // ---- public API ----------------------------------------------------------

  /** Sort cycle per column: ascending → descending → back to the default. */
  function setSort(column: C): void {
    const current = state.value.sort
    let next: SortState<C> | null
    if (current?.column !== column) next = { column, direction: 'asc' }
    else if (current.direction === 'asc') next = { column, direction: 'desc' }
    else next = null
    update({ sort: sameSort(next, defaultSort) ? null : next })
  }

  function setSearch(value: string): void {
    cancelSearchDebounce()
    searchInput.value = value
    update({ search: value.trim() })
  }

  function setPage(page: number): void {
    const lastPage = meta.value?.last_page ?? Number.POSITIVE_INFINITY
    update({ page: Math.min(Math.max(1, Math.trunc(page)), Math.max(1, lastPage)) })
  }

  function setPerPage(perPage: number): void {
    if (perPageOptions.includes(perPage)) update({ perPage })
  }

  function setFilter<K extends keyof F>(key: K, value: F[K]): void {
    update({ filters: { ...state.value.filters, [key]: value } })
  }

  /** Clears search and filters; keeps sort and page size. */
  function resetFilters(): void {
    cancelSearchDebounce()
    searchInput.value = ''
    update({ search: '', filters: defaultFilters() })
  }

  const filters = computed(() => state.value.filters) as ComputedRef<Readonly<F>>
  const hasActiveFilters = computed(
    () =>
      state.value.search !== '' ||
      filterKeys.some((key) => !Object.is(state.value.filters[key], filterDefs[key].default)),
  )

  return {
    rows: rows as Readonly<Ref<T[]>>,
    meta: meta as Readonly<Ref<PaginationMeta | null>>,
    loading: loading as Readonly<Ref<boolean>>,
    error: error as Readonly<Ref<unknown>>,
    /** Bound to the search box; applied after the debounce. */
    searchInput,
    search: computed(() => state.value.search),
    page: computed(() => state.value.page),
    perPage: computed(() => state.value.perPage),
    perPageOptions,
    /** The explicit sort, or `null` when the server default applies. */
    sort: computed(() => state.value.sort),
    /** The sort the rows are in: the explicit one or `defaultSort`. */
    activeSort: computed(() => state.value.sort ?? defaultSort),
    filters,
    hasActiveFilters,
    query: computed(() => state.value),
    refresh: load,
    setSort,
    setSearch,
    setPage,
    setPerPage,
    setFilter,
    resetFilters,
  }
}

export type ServerTable<T, C extends string, F extends object> = ReturnType<
  typeof useServerTable<T, C, F>
>
