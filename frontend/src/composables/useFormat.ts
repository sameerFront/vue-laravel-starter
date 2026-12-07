import { storeToRefs } from 'pinia'
import { computed } from 'vue'

import { INTL_LOCALES } from '@/plugins/i18n'

import { useLocaleStore } from '@/stores/locale'

type DateInput = Date | string | number

/**
 * Locale-aware number and date formatting (Intl), following the active locale.
 * Arabic uses Arabic-Indic digits and separators (see INTL_LOCALES): 1,234.5 → ١٬٢٣٤٫٥.
 */
export function useFormat() {
  const { locale } = storeToRefs(useLocaleStore())
  const intlLocale = computed(() => INTL_LOCALES[locale.value])

  function number(value: number, options?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(intlLocale.value, options).format(value)
  }

  function percent(value: number, maximumFractionDigits = 1): string {
    return number(value, { style: 'percent', maximumFractionDigits })
  }

  function date(value: DateInput, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }) {
    return new Intl.DateTimeFormat(intlLocale.value, options).format(new Date(value))
  }

  function dateTime(value: DateInput): string {
    return date(value, { dateStyle: 'medium', timeStyle: 'short' })
  }

  return { number, percent, date, dateTime }
}
