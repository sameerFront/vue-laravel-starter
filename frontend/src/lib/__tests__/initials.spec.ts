import { describe, expect, it } from 'vitest'

import { initials } from '../initials'

describe('initials', () => {
  it.each([
    ['Jane Q. Doe', 'JD'],
    ['jane doe', 'JD'],
    ['Omar', 'O'],
    ['omar', 'O'],
    ['سارة أحمد', 'سأ'],
    ['  سارة   محمد   أحمد ', 'سأ'],
    ['عمر', 'ع'],
    ['Sara أحمد', 'Sأ'],
    ['𝒜lice Smith', '𝒜S'],
    ['', ''],
    ['   ', ''],
  ])('%j → %j', (name, expected) => {
    expect(initials(name)).toBe(expected)
  })

  it('treats a missing name as empty', () => {
    expect(initials(null)).toBe('')
    expect(initials(undefined)).toBe('')
  })
})
