import { http } from './http'
import { installInterceptors } from './interceptors'

installInterceptors(http)

export { http }
export { authApi, type ResendVerificationResult } from './auth'
export { apiConfig, configureApi, resetApiConfig, type ApiConfig } from './config'
export { CSRF_COOKIE_URL, ensureCsrfCookie, resetCsrfCookie } from './csrf'
export {
  ApiError,
  type ApiErrorOptions,
  ForbiddenError,
  NetworkError,
  normalizeError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from './errors'
export type {
  ErrorBody,
  Paginated,
  PaginationLinks,
  PaginationMeta,
  ValidationErrorBody,
} from '@/types/api'
