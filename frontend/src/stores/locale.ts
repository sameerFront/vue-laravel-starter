import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import {
  DEFAULT_LOCALE,
  directionOf,
  i18n,
  isLocale,
  loadLocaleMessages,
  type Locale,
  SUPPORTED_LOCALES,
} from '@/plugins/i18n'

export const LOCALE_STORAGE_KEY = 'locale'

function readStoredLocale(): Locale | null {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
    return isLocale(stored) ? stored : null
  } catch {
    return null
  }
}

function writeStoredLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // Storage may be unavailable; the locale still applies for this session.
  }
}

/** Stored choice first, then the browser's languages (`ar-IQ` → `ar`), then English. */
export function detectInitialLocale(): Locale {
  const stored = readStoredLocale()
  if (stored) return stored

  const preferred = typeof navigator === 'undefined' ? [] : navigator.languages
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLocale(base)) return base
  }

  return DEFAULT_LOCALE
}

export const useLocaleStore = defineStore('locale', () => {
  const locale = ref<Locale>(i18n.global.locale.value)
  const dir = computed(() => directionOf(locale.value))
  const otherLocale = computed<Locale>(
    () => SUPPORTED_LOCALES.find((candidate) => candidate !== locale.value) ?? DEFAULT_LOCALE,
  )

  async function setLocale(next: Locale): Promise<void> {
    await loadLocaleMessages(next)

    i18n.global.locale.value = next
    locale.value = next

    // Both attributes matter: Tailwind's rtl:/ltr: variants match on dir and on :lang().
    document.documentElement.lang = next
    document.documentElement.dir = directionOf(next)

    writeStoredLocale(next)
  }

  function toggle(): Promise<void> {
    return setLocale(otherLocale.value)
  }

  return { locale, dir, otherLocale, setLocale, toggle }
})

/** Applies the initial locale (loading its messages) before the app mounts. */
export function initLocale(): Promise<void> {
  return useLocaleStore().setLocale(detectInitialLocale())
}
