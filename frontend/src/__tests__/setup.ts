import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, vi } from 'vitest'

/**
 * jsdom has no `matchMedia`. Install a controllable stub: tests can flip the
 * dark preference with `setSystemDark(true)` which also fires `change`.
 */
type Listener = (event: MediaQueryListEvent) => void

const listeners = new Set<Listener>()
let prefersDark = false

export function setSystemDark(dark: boolean): void {
  prefersDark = dark
  for (const listener of listeners) {
    listener({ matches: dark, media: '(prefers-color-scheme: dark)' } as MediaQueryListEvent)
  }
}

function installMatchMedia(): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn<(query: string) => MediaQueryList>(
      (query: string) =>
        ({
          get matches() {
            return query.includes('dark') ? prefersDark : false
          },
          media: query,
          onchange: null,
          addEventListener: (_type: string, listener: Listener) => listeners.add(listener),
          removeEventListener: (_type: string, listener: Listener) => listeners.delete(listener),
          addListener: (listener: Listener) => listeners.add(listener),
          removeListener: (listener: Listener) => listeners.delete(listener),
          dispatchEvent: () => true,
        }) as unknown as MediaQueryList,
    ),
  })
}

beforeEach(() => {
  listeners.clear()
  prefersDark = false
  installMatchMedia()
  localStorage.clear()
  document.documentElement.className = ''
  document.documentElement.removeAttribute('style')
  setActivePinia(createPinia())
})
