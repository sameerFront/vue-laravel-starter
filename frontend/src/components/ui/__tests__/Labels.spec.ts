import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { Dialog, DialogContent, DialogScrollContent, DialogTitle } from '@/components/ui/dialog'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationFirst,
  PaginationLast,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'

/**
 * The vendored primitives stay generic (English defaults) but take their
 * screen-reader / button text as props, so the app can pass translations.
 */
afterEach(() => {
  document.body.innerHTML = ''
})

async function mountOverlay(render: () => ReturnType<typeof h>) {
  const wrapper = mount(defineComponent({ render }), { attachTo: document.body })
  await flushPromises()
  return wrapper
}

const closeButtonText = (slot: string) =>
  document.querySelector(`[data-slot="${slot}"]`)?.textContent?.trim()

describe('vendored close buttons', () => {
  it('DialogContent uses closeLabel', async () => {
    const wrapper = await mountOverlay(() =>
      h(Dialog, { open: true }, () =>
        h(DialogContent, { closeLabel: 'إغلاق', 'aria-describedby': undefined }, () =>
          h(DialogTitle, () => 'Title'),
        ),
      ),
    )
    expect(closeButtonText('dialog-close')).toBe('إغلاق')
    expect(document.querySelector('[closelabel]')).toBeNull()
    wrapper.unmount()
  })

  it('DialogScrollContent uses closeLabel', async () => {
    const wrapper = await mountOverlay(() =>
      h(Dialog, { open: true }, () =>
        h(DialogScrollContent, { closeLabel: 'إغلاق', 'aria-describedby': undefined }, () =>
          h(DialogTitle, () => 'Title'),
        ),
      ),
    )
    expect(document.querySelector('[role="dialog"] .sr-only')?.textContent).toBe('إغلاق')
    wrapper.unmount()
  })

  it('SheetContent uses closeLabel and keeps the English default', async () => {
    const wrapper = await mountOverlay(() =>
      h(Sheet, { open: true }, () =>
        h(SheetContent, { 'aria-describedby': undefined }, () => h(SheetTitle, () => 'Panel')),
      ),
    )
    expect(closeButtonText('sheet-close')).toBe('Close')
    wrapper.unmount()

    const translated = await mountOverlay(() =>
      h(Sheet, { open: true }, () =>
        h(SheetContent, { closeLabel: 'إغلاق', 'aria-describedby': undefined }, () =>
          h(SheetTitle, () => 'Panel'),
        ),
      ),
    )
    expect(closeButtonText('sheet-close')).toBe('إغلاق')
    translated.unmount()
  })
})

describe('vendored pagination labels', () => {
  it('renders the label props instead of the English defaults', () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(Pagination, { page: 5, total: 100, itemsPerPage: 10 }, () =>
            h(PaginationContent, () => [
              h(PaginationFirst, { label: 'الأولى' }),
              h(PaginationPrevious, { label: 'السابق' }),
              h(PaginationEllipsis, { label: 'صفحات أخرى' }),
              h(PaginationNext, { label: 'التالي' }),
              h(PaginationLast, { label: 'الأخيرة' }),
            ]),
          ),
      }),
    )

    const text = (slot: string) => wrapper.get(`[data-slot="${slot}"]`).text()
    expect(text('pagination-first')).toBe('الأولى')
    expect(text('pagination-previous')).toBe('السابق')
    expect(text('pagination-ellipsis')).toBe('صفحات أخرى')
    expect(text('pagination-next')).toBe('التالي')
    expect(text('pagination-last')).toBe('الأخيرة')
    // The text stays readable by screen readers on small screens.
    expect(wrapper.get('[data-slot="pagination-next"] span').classes()).toContain('sr-only')
  })
})
