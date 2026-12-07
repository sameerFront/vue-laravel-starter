import axios from 'axios'

/**
 * Shared axios instance for the Laravel API (same origin, Sanctum SPA cookie auth).
 * Interceptors are installed by `@/api`; import the client from there.
 */
export const http = axios.create({
  baseURL: '/api',
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})
