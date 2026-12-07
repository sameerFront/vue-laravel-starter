/**
 * Numbers the UI mentions in copy that mirror backend rules. Messages take them
 * as parameters (formatted per locale) instead of hard-coding the digits.
 */

/** Laravel's `Password::defaults()` minimum (register, reset, profile, user admin). */
export const PASSWORD_MIN_LENGTH = 8

/** Days covered by the dashboard's `signups_per_day` series (DashboardStats::SIGNUP_DAYS). */
export const SIGNUPS_WINDOW_DAYS = 30
