import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'
const MODES: readonly ThemeMode[] = ['light', 'dark', 'system']

function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === 'string' && (MODES as readonly string[]).includes(value)
}

function readStoredMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return isThemeMode(stored) ? stored : 'system'
  } catch {
    return 'system'
  }
}

function writeStoredMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    // Storage can be unavailable (private mode, quota); the theme still applies for this session.
  }
}

export const useThemeStore = defineStore('theme', () => {
  const media =
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(DARK_QUERY) : null

  const mode = ref<ThemeMode>(readStoredMode())
  const systemPrefersDark = ref(media?.matches ?? false)

  const resolved = computed<ResolvedTheme>(() =>
    mode.value === 'system' ? (systemPrefersDark.value ? 'dark' : 'light') : mode.value,
  )

  function apply(): void {
    const root = document.documentElement
    root.classList.toggle('dark', resolved.value === 'dark')
    root.style.colorScheme = resolved.value
  }

  function setMode(next: ThemeMode): void {
    mode.value = next
    writeStoredMode(next)
    apply()
  }

  /** Cycles light → dark → system → light. */
  function cycle(): void {
    const next = MODES[(MODES.indexOf(mode.value) + 1) % MODES.length] ?? 'system'
    setMode(next)
  }

  media?.addEventListener('change', (event: MediaQueryListEvent) => {
    systemPrefersDark.value = event.matches
    apply()
  })

  apply()

  return { mode, resolved, setMode, cycle }
})

/** Creates the theme store so the stored/system theme is applied before the app mounts. */
export function initTheme(): ReturnType<typeof useThemeStore> {
  return useThemeStore()
}
