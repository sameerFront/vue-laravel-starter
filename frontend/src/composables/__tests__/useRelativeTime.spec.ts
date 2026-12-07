import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import { useLocaleStore } from '@/stores/locale'

import { formatRelativeTime, relativeTimeParts, useRelativeTime } from '../useRelativeTime'

const NOW = new Date('2026-03-10T12:00:00Z')
const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000).toISOString()

describe('relativeTimeParts', () => {
  it.each([
    [-10, -10, 'second'],
    [-90, -2, 'minute'],
    [-5 * 60, -5, 'minute'],
    [-3 * 3600, -3, 'hour'],
    [-23 * 3600, -23, 'hour'],
    [-24 * 3600, -1, 'day'],
    [-6 * 86400, -6, 'day'],
    [-14 * 86400, -2, 'week'],
    [-45 * 86400, -1, 'month'],
    [-400 * 86400, -1, 'year'],
    [2 * 3600, 2, 'hour'],
    [0, 0, 'second'],
  ])('%i s → %i %s', (diff, value, unit) => {
    expect(relativeTimeParts(diff)).toEqual({ value, unit })
  })
})

describe('formatRelativeTime', () => {
  it('uses natural English phrases', () => {
    expect(formatRelativeTime(ago(5 * 60), NOW, 'en')).toBe('5 minutes ago')
    expect(formatRelativeTime(ago(26 * 3600), NOW, 'en')).toBe('yesterday')
    expect(formatRelativeTime(ago(2), NOW, 'en')).toBe('2 seconds ago')
  })
})

describe('useRelativeTime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('formats in English by default', () => {
    const { relative } = useRelativeTime({ refreshMs: false })

    expect(relative(ago(5 * 60))).toBe('5 minutes ago')
    expect(relative(ago(24 * 3600))).toBe('yesterday')
  })

  it('formats in Arabic with Arabic-Indic digits', async () => {
    const { relative } = useRelativeTime({ refreshMs: false })
    await useLocaleStore().setLocale('ar')

    expect(relative(ago(5 * 60))).toBe('قبل ٥ دقائق')
    expect(relative(ago(24 * 3600))).toBe('أمس')
  })

  it('refreshes every minute inside a component and stops on unmount', async () => {
    const clearSpy = vi.spyOn(globalThis, 'clearInterval')
    const Probe = defineComponent({
      setup() {
        const { relative } = useRelativeTime()
        const at = ago(0)
        return () => h('span', relative(at))
      },
    })

    const wrapper = mount(Probe)
    expect(wrapper.text()).toBe('now')

    await vi.advanceTimersByTimeAsync(60_000)
    expect(wrapper.text()).toBe('1 minute ago')

    wrapper.unmount()
    expect(clearSpy).toHaveBeenCalled()
  })
})
