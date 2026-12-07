import { storeToRefs } from 'pinia'
import { computed, getCurrentScope, onScopeDispose, ref } from 'vue'

import { INTL_LOCALES } from '@/plugins/i18n'

import { useLocaleStore } from '@/stores/locale'

type DateInput = Date | string | number

const SECOND = 1
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY
const MONTH = 30.4375 * DAY
const YEAR = 365.25 * DAY

/**
 * Units from smallest to largest, with the rounded amount at which the next unit
 * takes over (60 s → 1 minute, 24 h → 1 day, 7 d → 1 week, 5 w → 1 month ...).
 */
const UNITS: ReadonlyArray<{ unit: Intl.RelativeTimeFormatUnit; seconds: number; max: number }> = [
  { unit: 'second', seconds: SECOND, max: 60 },
  { unit: 'minute', seconds: MINUTE, max: 60 },
  { unit: 'hour', seconds: HOUR, max: 24 },
  { unit: 'day', seconds: DAY, max: 7 },
  { unit: 'week', seconds: WEEK, max: 5 },
  { unit: 'month', seconds: MONTH, max: 12 },
  { unit: 'year', seconds: YEAR, max: Number.POSITIVE_INFINITY },
]

/** Best-fitting unit and signed amount for a distance in seconds (negative = past). */
export function relativeTimeParts(diffSeconds: number): {
  value: number
  unit: Intl.RelativeTimeFormatUnit
} {
  const distance = Math.abs(diffSeconds)
  const sign = diffSeconds < 0 ? -1 : 1

  for (const { unit, seconds, max } of UNITS) {
    const amount = Math.round(distance / seconds)
    if (amount < max) return { value: amount === 0 ? 0 : sign * amount, unit }
  }

  /* v8 ignore next -- the last unit has no upper bound */
  return { value: 0, unit: 'second' }
}

/**
 * Formats `value` relative to `now` ("5 minutes ago", "yesterday", "قبل ٥ دقائق").
 * `numeric: 'auto'` gives natural phrases (yesterday / now) where the locale has them.
 */
export function formatRelativeTime(value: DateInput, now: DateInput, intlLocale: string): string {
  const diffSeconds = (new Date(value).getTime() - new Date(now).getTime()) / 1000
  const { value: amount, unit } = relativeTimeParts(diffSeconds)
  return new Intl.RelativeTimeFormat(intlLocale, { numeric: 'auto' }).format(amount, unit)
}

/**
 * Locale-aware relative time that follows the active locale and, inside a
 * component or effect scope, refreshes on an interval (cleared on unmount).
 */
export function useRelativeTime(options: { refreshMs?: number | false } = {}) {
  const { refreshMs = 60_000 } = options
  const { locale } = storeToRefs(useLocaleStore())
  const intlLocale = computed(() => INTL_LOCALES[locale.value])
  const now = ref(Date.now())

  if (refreshMs && getCurrentScope()) {
    const timer = setInterval(() => {
      now.value = Date.now()
    }, refreshMs)
    onScopeDispose(() => clearInterval(timer))
  }

  function relative(value: DateInput): string {
    return formatRelativeTime(value, now.value, intlLocale.value)
  }

  return { now, relative }
}
