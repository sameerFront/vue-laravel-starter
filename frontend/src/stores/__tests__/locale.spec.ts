import { afterEach, describe, expect, it, vi } from 'vitest'

import { i18n } from '@/plugins/i18n'

import { detectInitialLocale, initLocale, LOCALE_STORAGE_KEY, useLocaleStore } from '../locale'

function mockBrowserLanguages(languages: string[]) {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)
}

describe('useLocaleStore', () => {
  afterEach(() => vi.restoreAllMocks())

  it('switches document direction to rtl when locale is ar', async () => {
    const store = useLocaleStore()
    await store.setLocale('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
    expect(store.dir).toBe('rtl')
  })

  it('switches back to ltr for en', async () => {
    const store = useLocaleStore()
    await store.setLocale('ar')
    await store.setLocale('en')

    expect(document.documentElement.dir).toBe('ltr')
    expect(document.documentElement.lang).toBe('en')
  })

  it('loads Arabic messages on demand and updates i18n', async () => {
    const store = useLocaleStore()
    await store.setLocale('ar')

    expect(i18n.global.locale.value).toBe('ar')
    expect(i18n.global.t('health.title')).toBe('حالة الخادم')
  })

  it('persists the choice', async () => {
    await useLocaleStore().setLocale('ar')
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('ar')
  })

  it('toggles between the two locales', async () => {
    const store = useLocaleStore()
    expect(store.otherLocale).toBe('ar')

    await store.toggle()
    expect(store.locale).toBe('ar')
    expect(store.otherLocale).toBe('en')

    await store.toggle()
    expect(store.locale).toBe('en')
  })

  it('restores the persisted locale on init', async () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'ar')

    await initLocale()

    expect(useLocaleStore().locale).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
  })
})

describe('detectInitialLocale', () => {
  afterEach(() => vi.restoreAllMocks())

  it('prefers the stored locale', () => {
    mockBrowserLanguages(['en-US'])
    localStorage.setItem(LOCALE_STORAGE_KEY, 'ar')
    expect(detectInitialLocale()).toBe('ar')
  })

  it('ignores invalid stored values and uses the browser language', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'fr')
    mockBrowserLanguages(['fr-FR', 'ar-IQ', 'en'])
    expect(detectInitialLocale()).toBe('ar')
  })

  it('falls back to English', () => {
    mockBrowserLanguages(['de-DE'])
    expect(detectInitialLocale()).toBe('en')
  })

  it('survives blocked storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    mockBrowserLanguages([])
    expect(detectInitialLocale()).toBe('en')
  })
})
