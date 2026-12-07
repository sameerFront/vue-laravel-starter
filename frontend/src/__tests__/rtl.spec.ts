import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { findPhysicalClasses } from '../../scripts/rtl-guard'
import ActivityChanges from '@/components/activity/ActivityChanges.vue'
import StatCard from '@/components/dashboard/StatCard.vue'
import { DataTablePagination } from '@/components/data-table'
import { makeRouter, navItems, user } from '@/components/layout/__tests__/fixtures'
import SidebarNav from '@/components/layout/SidebarNav.vue'
import UserMenu from '@/components/layout/UserMenu.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { useLayoutStore } from '@/stores/layout'
import { useLocaleStore } from '@/stores/locale'

/**
 * Components mounted under Arabic. jsdom doesn't lay out or apply Tailwind, so
 * these tests check the contract instead: the document is `dir="rtl"`, layout
 * uses logical utilities only, directional icons carry the right `rtl:` flip
 * (rotate for chevrons/arrows, mirror for trends) and numbers use Arabic-Indic digits.
 */

/** Every class in the rendered DOM (portals included) that the RTL guard would reject. */
function physicalClasses(root: ParentNode = document.body): string[] {
  const classes = [root, ...root.querySelectorAll('[class]')]
    .map((el) => (el instanceof Element ? el.getAttribute('class') : null))
    .filter(Boolean)
    .join(' ')
  return findPhysicalClasses(classes).map((violation) => violation.className)
}

const ARABIC_DIGITS = /^[٠-٩٬٫٪؜\s+\-−–]+$/u

let wrapper: VueWrapper | undefined

beforeEach(async () => {
  await useLocaleStore().setLocale('ar')
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

describe('RTL (Arabic)', () => {
  it('sets dir="rtl" and lang="ar" on <html>', () => {
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
  })

  describe('DashboardLayout', () => {
    async function mountLayout() {
      const router = await makeRouter('/users')
      wrapper = mount(DashboardLayout, {
        props: { items: navItems, user },
        slots: { default: '<p>محتوى</p>', title: '<h1>المستخدمون</h1>' },
        global: { plugins: [router] },
        attachTo: document.body,
      })
      await flushPromises()
      return wrapper
    }

    it('uses logical utilities only', async () => {
      await mountLayout()
      expect(physicalClasses()).toEqual([])
      expect(wrapper!.get('[data-test="app-sidebar"]').classes()).toContain('border-e')
    })

    it('opens the mobile sheet from the inline-start edge with an end border', async () => {
      useLayoutStore().setMobileNav(true)
      await mountLayout()

      const sheet = document.querySelector<HTMLElement>('[data-test="mobile-nav"]')
      expect(sheet?.dataset.side).toBe('start')
      expect(sheet?.classList).toContain('start-0')
      expect(sheet?.classList).toContain('border-e')
      expect(physicalClasses()).toEqual([])
    })

    it('flips the collapse chevron in both states', async () => {
      const layout = await mountLayout()
      const icon = () => layout.get('[data-test="sidebar-toggle"] svg')

      expect(icon().classes()).toContain('rtl:rotate-180')
      expect(layout.get('[data-test="sidebar-toggle"]').attributes('aria-label')).toBe(
        'طيّ الشريط الجانبي',
      )

      await layout.get('[data-test="sidebar-toggle"]').trigger('click')

      expect(icon().classes()).toContain('rtl:rotate-180')
      expect(layout.get('[data-test="sidebar-toggle"]').attributes('aria-label')).toBe(
        'توسيع الشريط الجانبي',
      )
    })
  })

  describe('SidebarNav', () => {
    it('renders Arabic labels with non-directional icons and logical spacing', async () => {
      const router = await makeRouter('/activity')
      wrapper = mount(SidebarNav, { props: { items: navItems }, global: { plugins: [router] } })

      expect(wrapper.get('nav').attributes('aria-label')).toBe('التنقل الرئيسي')
      expect(wrapper.findAll('a').map((link) => link.text())).toEqual([
        'لوحة التحكم',
        'المستخدمون',
        'النشاط',
      ])
      expect(wrapper.get('[data-test="nav-activity"]').attributes('aria-current')).toBe('page')
      // Nav icons have no direction, so they must not be flipped.
      for (const icon of wrapper.findAll('svg')) {
        expect(icon.classes().some((name) => name.startsWith('rtl:'))).toBe(false)
      }
      expect(physicalClasses(wrapper.element)).toEqual([])
    })
  })

  describe('UserMenu', () => {
    it('mirrors the sign-out door instead of turning it upside down', async () => {
      const router = await makeRouter()
      wrapper = mount(UserMenu, {
        props: { user: { name: 'سارة أحمد', email: 'sara@example.com' } },
        global: { plugins: [router] },
        attachTo: document.body,
      })
      expect(wrapper.get('[data-test="user-initials"]').text()).toBe('سأ')

      await wrapper.get('[data-test="user-menu-trigger"]').trigger('keydown', { key: 'Enter' })
      await flushPromises()

      const icon = document.querySelector('[data-test="user-menu-logout"] svg')
      expect(icon?.classList).toContain('rtl:-scale-x-100')
      expect(icon?.classList).not.toContain('rtl:rotate-180')
      expect(physicalClasses()).toEqual([])
    })
  })

  describe('StatCard', () => {
    it('mirrors (not rotates) the trend icon and shows Arabic-Indic digits', () => {
      wrapper = mount(StatCard, {
        props: { title: 'جدد هذا الأسبوع', value: 1234, delta: 12.5, deltaLabel: 'مقارنةً' },
      })

      expect(wrapper.get('[data-test="stat-value"]').text()).toBe('١٬٢٣٤')
      expect(wrapper.get('[data-test="stat-value"]').text()).toMatch(ARABIC_DIGITS)

      const icon = wrapper.get('[data-test="stat-delta-badge"] svg')
      expect(icon.attributes('data-icon')).toBe('up')
      expect(icon.classes()).toContain('rtl:-scale-x-100')
      expect(icon.classes()).not.toContain('rtl:rotate-180')

      const badge = wrapper.get('[data-test="stat-delta-badge"] bdi').text()
      expect(badge).toMatch(/١٢٫٥/u)
      expect(badge).toMatch(/٪/u)
      expect(badge).not.toMatch(/[0-9]/)
      // Intl adds an Arabic letter mark (U+061C) after the percent sign.
      expect(wrapper.get('[data-test="stat-delta-sr"]').text().replace('؜', '')).toBe(
        'ارتفاع بنسبة ١٢٫٥٪ مقارنةً',
      )
    })
  })

  describe('DataTablePagination', () => {
    it('flips the previous/next chevrons and formats the counts in Arabic', () => {
      wrapper = mount(DataTablePagination, {
        props: { page: 2, lastPage: 4, perPage: 15, total: 50, from: 16, to: 30 },
      })

      for (const control of ['prev', 'next']) {
        const icon = wrapper.get(`[data-test="${control}"] svg`)
        expect(icon.classes()).toContain('rtl:rotate-180')
      }
      expect(wrapper.get('[data-test="prev"]').attributes('aria-label')).toBe(
        'الانتقال إلى الصفحة السابقة',
      )
      expect(wrapper.get('[data-test="range"]').text()).toBe('١٦–٣٠ من ٥٠')
      expect(wrapper.get('[data-test="page-of"]').text()).toBe('الصفحة ٢ من ٤')
      expect(physicalClasses(wrapper.element)).toEqual([])
    })
  })

  describe('ActivityChanges', () => {
    it('flips the old → new arrow so it points from old to new in RTL', () => {
      wrapper = mount(ActivityChanges, {
        props: { changes: { attributes: { name: 'سارة' }, old: { name: 'Sara' } } },
      })

      const value = wrapper.get('[data-test="diff-value-name"]')
      const children = [...value.element.children].map((el) => el.tagName.toLowerCase())
      // DOM order is old, arrow, new; the inline direction puts "old" at the start (right).
      expect(children).toEqual(['del', 'svg', 'ins'])
      expect(value.get('svg').classes()).toContain('rtl:rotate-180')
      expect(value.get('[data-test="diff-old"]').text()).toContain('قبل:')
      expect(value.get('[data-test="diff-new"]').text()).toContain('بعد:')
      expect(wrapper.get('[data-test="diff-field-name"]').text()).toBe('الاسم')
    })
  })
})
