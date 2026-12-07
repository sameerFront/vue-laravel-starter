import { http } from './http'

export const CSRF_COOKIE_URL = '/sanctum/csrf-cookie'

let pending: Promise<void> | null = null

/**
 * Fetches the Sanctum `XSRF-TOKEN` cookie once; concurrent and later callers share
 * the same promise. A failed fetch is not cached so the next call retries.
 */
export function ensureCsrfCookie(): Promise<void> {
  pending ??= http
    .get(CSRF_COOKIE_URL, { baseURL: '' })
    .then(() => undefined)
    .catch((error: unknown) => {
      pending = null
      throw error
    })
  return pending
}

/** Forgets the cached cookie so the next mutating request fetches a fresh one. */
export function resetCsrfCookie(): void {
  pending = null
}
