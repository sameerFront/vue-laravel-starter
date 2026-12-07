import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'

import { apiConfig } from './config'
import { ensureCsrfCookie, resetCsrfCookie } from './csrf'
import { ApiError, normalizeError, UnauthorizedError } from './errors'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Internal: set once a request has been retried after a 419 CSRF mismatch. */
    _csrfRetried?: boolean
  }
}

const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete'])
const CSRF_TOKEN_MISMATCH = 419

const installed = new WeakSet<AxiosInstance>()

export function isMutating(method: string | undefined): boolean {
  return MUTATING_METHODS.has((method ?? 'get').toLowerCase())
}

/** Registers CSRF, locale and error-normalizing interceptors (idempotent per instance). */
export function installInterceptors(instance: AxiosInstance): void {
  if (installed.has(instance)) return
  installed.add(instance)

  instance.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
    if (apiConfig.getLocale) {
      config.headers.set('Accept-Language', apiConfig.getLocale())
    }
    if (isMutating(config.method)) {
      await ensureCsrfCookie()
    }
    return config
  })

  instance.interceptors.response.use(undefined, async (error: unknown) => {
    // Cancellations pass through untouched; ApiErrors were already handled by a nested request.
    if (axios.isCancel(error) || error instanceof ApiError) throw error

    if (axios.isAxiosError(error) && error.config) {
      const { config } = error
      if (error.response?.status === CSRF_TOKEN_MISMATCH && !config._csrfRetried) {
        config._csrfRetried = true
        resetCsrfCookie()
        await ensureCsrfCookie()
        return instance.request(config)
      }
    }

    const apiError = normalizeError(error)
    if (apiError instanceof UnauthorizedError) {
      apiConfig.onUnauthorized?.()
    }
    throw apiError
  })
}
