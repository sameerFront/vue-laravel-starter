import { createI18n } from 'vue-i18n'

import en, { type MessageSchema } from '@/locales/en'

export const SUPPORTED_LOCALES = ['en', 'ar'] as const
export type Locale = (typeof SUPPORTED_LOCALES)[number]
export type Direction = 'ltr' | 'rtl'

export const DEFAULT_LOCALE: Locale = 'en'

const RTL_LOCALES: ReadonlySet<Locale> = new Set(['ar'])

/**
 * BCP 47 tags used for Intl number/date formatting. Arabic pins Arabic-Indic
 * digits (٠١٢٣) explicitly: recent CLDR versions default plain "ar" to Latin
 * digits. Change to 'ar' (or 'ar-u-nu-latn') to use 0123 instead.
 */
export const INTL_LOCALES: Record<Locale, string> = {
  en: 'en',
  ar: 'ar-u-nu-arab',
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value)
}

export function directionOf(locale: Locale): Direction {
  return RTL_LOCALES.has(locale) ? 'rtl' : 'ltr'
}

export const i18n = createI18n<[MessageSchema], Locale, false>({
  legacy: false,
  locale: DEFAULT_LOCALE,
  fallbackLocale: DEFAULT_LOCALE,
  messages: { en } as Record<Locale, MessageSchema>,
})

// English ships in the main bundle; other locales are code-split and loaded on demand.
const loaders: Record<Locale, () => Promise<{ default: MessageSchema }>> = {
  en: () => Promise.resolve({ default: en }),
  ar: () => import('@/locales/ar'),
}

export async function loadLocaleMessages(locale: Locale): Promise<void> {
  if (i18n.global.availableLocales.includes(locale)) return

  const messages = await loaders[locale]()
  i18n.global.setLocaleMessage(locale, messages.default)
}
