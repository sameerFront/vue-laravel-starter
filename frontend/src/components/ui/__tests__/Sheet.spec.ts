import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'

import { Sheet, SheetContent, SheetTitle, type SheetSide } from '@/components/ui/sheet'

async function mountSheet(side?: SheetSide) {
  const Harness = defineComponent({
    render: () =>
      h(Sheet, { open: true }, () =>
        h(SheetContent, { side, 'aria-describedby': undefined }, () =>
          h(SheetTitle, () => 'Panel'),
        ),
      ),
  })

  const wrapper = mount(Harness, { attachTo: document.body })
  await flushPromises()
  return wrapper
}

const content = () => document.querySelector<HTMLElement>('[data-slot="sheet-content"]')

afterEach(() => {
  document.body.innerHTML = ''
})

describe('SheetContent', () => {
  it('anchors side="start" to the inline-start edge with a logical border', async () => {
    const wrapper = await mountSheet('start')

    const el = content()
    expect(el?.dataset.side).toBe('start')
    expect(el?.classList).toContain('start-0')
    expect(el?.classList).toContain('border-e')
    expect(el?.classList).toContain('ltr:data-[state=open]:slide-in-from-left-10')
    expect(el?.classList).toContain('rtl:data-[state=open]:slide-in-from-right-10')
    expect(el?.className).not.toMatch(/(^|\s)(left|right)-0(\s|$)/)

    wrapper.unmount()
  })

  it('anchors side="end" to the inline-end edge and is the default', async () => {
    for (const side of ['end', undefined] as const) {
      const wrapper = await mountSheet(side)

      const el = content()
      expect(el?.dataset.side).toBe('end')
      expect(el?.classList).toContain('end-0')
      expect(el?.classList).toContain('border-s')
      expect(el?.classList).not.toContain('start-0')

      wrapper.unmount()
    }
  })

  it('supports block-axis sides', async () => {
    const wrapper = await mountSheet('bottom')

    expect(content()?.classList).toContain('bottom-0')
    expect(content()?.classList).toContain('border-t')

    wrapper.unmount()
  })
})
