import { describe, expect, it, vi } from 'vitest'

import { SIDEBAR_STORAGE_KEY, useLayoutStore } from '../layout'

describe('layout store', () => {
  it('starts expanded with the mobile nav closed', () => {
    const layout = useLayoutStore()

    expect(layout.sidebarCollapsed).toBe(false)
    expect(layout.mobileNavOpen).toBe(false)
  })

  it('persists the collapsed state when toggled', () => {
    const layout = useLayoutStore()

    layout.toggleSidebar()
    expect(layout.sidebarCollapsed).toBe(true)
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe('true')

    layout.toggleSidebar()
    expect(layout.sidebarCollapsed).toBe(false)
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe('false')
  })

  it('restores the collapsed state from localStorage', () => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, 'true')

    expect(useLayoutStore().sidebarCollapsed).toBe(true)
  })

  it('keeps working when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })

    const layout = useLayoutStore()
    expect(layout.sidebarCollapsed).toBe(false)

    expect(() => layout.toggleSidebar()).not.toThrow()
    expect(layout.sidebarCollapsed).toBe(true)
  })

  it('opens and closes the mobile nav without persisting it', () => {
    const layout = useLayoutStore()

    layout.setMobileNav(true)
    expect(layout.mobileNavOpen).toBe(true)
    layout.setMobileNav(false)
    expect(layout.mobileNavOpen).toBe(false)
    expect(localStorage.length).toBe(0)
  })
})
