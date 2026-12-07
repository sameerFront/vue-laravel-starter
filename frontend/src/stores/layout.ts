import { defineStore } from 'pinia'
import { ref } from 'vue'

export const SIDEBAR_STORAGE_KEY = 'sidebar-collapsed'

function readStoredCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function writeStoredCollapsed(collapsed: boolean): void {
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed))
  } catch {
    // Storage may be unavailable; the sidebar state still applies for this session.
  }
}

export const useLayoutStore = defineStore('layout', () => {
  /** Desktop sidebar shows icons only when collapsed. Persisted across visits. */
  const sidebarCollapsed = ref(readStoredCollapsed())
  /** Mobile navigation sheet; deliberately not persisted. */
  const mobileNavOpen = ref(false)

  function setSidebarCollapsed(collapsed: boolean): void {
    sidebarCollapsed.value = collapsed
    writeStoredCollapsed(collapsed)
  }

  function toggleSidebar(): void {
    setSidebarCollapsed(!sidebarCollapsed.value)
  }

  function setMobileNav(open: boolean): void {
    mobileNavOpen.value = open
  }

  return { sidebarCollapsed, mobileNavOpen, setSidebarCollapsed, toggleSidebar, setMobileNav }
})
