/** Generic JSON error body returned by Laravel (e.g. 403, 404, 500). */
export interface ErrorBody {
  message?: string
}

/** Body of a Laravel 422 validation response. */
export interface ValidationErrorBody {
  message: string
  errors: Record<string, string[]>
}

export interface PaginationLinks {
  first: string | null
  last: string | null
  prev: string | null
  next: string | null
}

export interface PaginationMeta {
  current_page: number
  from: number | null
  last_page: number
  per_page: number
  to: number | null
  total: number
  path: string
}

/** A paginated Laravel API resource collection. */
export interface Paginated<T> {
  data: T[]
  links: PaginationLinks
  meta: PaginationMeta
}
