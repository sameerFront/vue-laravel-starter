import type { RoleName } from './permissions'

/** One day of the signups chart. */
export interface SignupsPerDay {
  /** `YYYY-MM-DD` in the app timezone. */
  date: string
  count: number
}

/** Payload of `GET /api/dashboard/stats` (cached for 5 minutes server-side). */
export interface DashboardStats {
  total_users: number
  new_this_week: number
  new_last_week: number
  /** Percentage change vs last week, 1 decimal; `null` when last week was 0. */
  new_users_change: number | null
  users_by_role: Record<RoleName, number>
  /** Exactly 30 entries, oldest first, ending today, zero-filled. */
  signups_per_day: SignupsPerDay[]
  generated_at: string
}
