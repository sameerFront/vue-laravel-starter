import type { Paginated } from '@/types/api'

/** Wraps rows in a Laravel paginator payload (`data`, `links`, `meta`). */
export function paginated<T>(data: T[], meta: Partial<Paginated<T>['meta']> = {}): Paginated<T> {
  const perPage = meta.per_page ?? 15
  const currentPage = meta.current_page ?? 1
  const total = meta.total ?? data.length
  const lastPage = meta.last_page ?? Math.max(1, Math.ceil(total / perPage))
  const from = data.length ? (currentPage - 1) * perPage + 1 : null
  return {
    data,
    links: { first: null, last: null, prev: null, next: null },
    meta: {
      current_page: currentPage,
      from,
      last_page: lastPage,
      per_page: perPage,
      to: from === null ? null : from + data.length - 1,
      total,
      path: '/api',
      ...meta,
    },
  }
}
