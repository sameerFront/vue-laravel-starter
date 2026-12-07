export interface ApiConfig {
  /** Returns the active locale, sent as `Accept-Language`. */
  getLocale?: () => string
  /** Called whenever the API answers 401 (e.g. to clear the session and redirect). */
  onUnauthorized?: () => void
}

/** Module-level API configuration. Exported so tests can inspect/reset it. */
export const apiConfig: ApiConfig = {}

export function configureApi(options: ApiConfig): void {
  Object.assign(apiConfig, options)
}

export function resetApiConfig(): void {
  delete apiConfig.getLocale
  delete apiConfig.onUnauthorized
}
