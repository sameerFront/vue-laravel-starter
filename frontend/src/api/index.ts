import { http } from './http'
import { installInterceptors } from './interceptors'

installInterceptors(http)

export { http }
export { activityApi } from './activity'
export { authApi, type ResendVerificationResult } from './auth'
export { apiConfig, configureApi, resetApiConfig, type ApiConfig } from './config'
export { CSRF_COOKIE_URL, ensureCsrfCookie, resetCsrfCookie } from './csrf'
export { dashboardApi } from './dashboard'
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
export { profileApi } from './profile'
export { usersApi } from './users'
export type {
  ErrorBody,
  Paginated,
  PaginationLinks,
  PaginationMeta,
  ValidationErrorBody,
} from '@/types/api'
