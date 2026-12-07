import { describe, expect, it } from 'vitest'

import { useLocaleStore } from '@/stores/locale'

import { useFormat } from '../useFormat'

describe('useFormat', () => {
  it('formats numbers for English', () => {
    expect(useFormat().number(1234.5)).toBe('1,234.5')
  })

  it('formats numbers with Arabic digits and separators for Arabic', async () => {
    await useLocaleStore().setLocale('ar')
    expect(useFormat().number(1234.5)).toBe('١٬٢٣٤٫٥')
  })

  it('follows locale changes after creation', async () => {
    const format = useFormat()
    expect(format.number(7)).toBe('7')

    await useLocaleStore().setLocale('ar')
    expect(format.number(7)).toBe('٧')
  })

  it('formats percentages', () => {
    expect(useFormat().percent(0.256)).toBe('25.6%')
  })

  it('formats dates per locale', async () => {
    const format = useFormat()
    const value = '2026-03-05T10:30:00Z'

    expect(
      format.date(value, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }),
    ).toBe('March 5, 2026')
    expect(format.dateTime(new Date(value))).toContain('2026')

    await useLocaleStore().setLocale('ar')
    expect(format.date(value, { month: 'long', timeZone: 'UTC' })).toBe('مارس')
  })
})
