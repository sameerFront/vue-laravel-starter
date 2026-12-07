/** Logs written by the backend (App\Enums\ActivityLogName). */
export type ActivityLogName = 'auth' | 'users'

/** Model diff: `attributes` holds new values, `old` the previous ones (absent on create). */
export interface ActivityChanges {
  attributes?: Record<string, unknown>
  old?: Record<string, unknown>
}

/** One audit-log entry, as returned by Laravel's `ActivityResource`. */
export interface Activity {
  id: number
  log_name: ActivityLogName | string | null
  /** e.g. `created`, `updated`, `deleted`, `login`, `logout`, `login_failed`. */
  event: string | null
  description: string
  /** Model class basename, e.g. `User`. */
  subject_type: string | null
  subject_id: number | null
  causer: { id: number; name: string } | null
  properties: Record<string, unknown>
  changes: ActivityChanges
  created_at: string | null
}

export interface ActivityListParams {
  page?: number
  per_page?: number
  filter?: {
    causer_id?: number
    event?: string
    log_name?: ActivityLogName
  }
}
