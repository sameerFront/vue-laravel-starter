import { describe, expect, it, vi } from 'vitest'

import { setSystemDark } from '@/__tests__/setup'

import { initTheme, THEME_STORAGE_KEY, useThemeStore } from '../theme'

const root = () => document.documentElement

describe('theme store', () => {
  it('defaults to system mode and follows a light system preference', () => {
    const theme = useThemeStore()

    expect(theme.mode).toBe('system')
    expect(theme.resolved).toBe('light')
    expect(root().classList.contains('dark')).toBe(false)
    expect(root().style.colorScheme).toBe('light')
  })

  it('toggles the dark class and persists the chosen mode', () => {
    const theme = useThemeStore()

    theme.setMode('dark')
    expect(theme.resolved).toBe('dark')
    expect(root().classList.contains('dark')).toBe(true)
    expect(root().style.colorScheme).toBe('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')

    theme.setMode('light')
    expect(root().classList.contains('dark')).toBe(false)
    expect(root().style.colorScheme).toBe('light')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
  })

  it('restores the mode from localStorage on creation', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')

    const theme = initTheme()

    expect(theme.mode).toBe('dark')
    expect(root().classList.contains('dark')).toBe(true)
  })

  it('ignores invalid stored values', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'purple')

    expect(useThemeStore().mode).toBe('system')
  })

  it('follows the system preference, including change events', () => {
    setSystemDark(true)
    const theme = useThemeStore()

    expect(theme.resolved).toBe('dark')
    expect(root().classList.contains('dark')).toBe(true)

    setSystemDark(false)
    expect(theme.resolved).toBe('light')
    expect(root().classList.contains('dark')).toBe(false)
  })

  it('ignores system changes while an explicit mode is set', () => {
    const theme = useThemeStore()
    theme.setMode('light')

    setSystemDark(true)

    expect(theme.resolved).toBe('light')
    expect(root().classList.contains('dark')).toBe(false)
  })

  it('cycles light → dark → system', () => {
    const theme = useThemeStore()
    theme.setMode('light')

    theme.cycle()
    expect(theme.mode).toBe('dark')
    theme.cycle()
    expect(theme.mode).toBe('system')
    theme.cycle()
    expect(theme.mode).toBe('light')
  })

  it('still applies the theme when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })

    const theme = useThemeStore()
    expect(theme.mode).toBe('system')

    theme.setMode('dark')
    expect(root().classList.contains('dark')).toBe(true)
  })
})
