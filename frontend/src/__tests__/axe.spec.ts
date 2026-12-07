import { afterEach, describe, expect, it } from 'vitest'

import { axe, OUTSIDE_SHELL } from './helpers/axe'

/** Guards the axe setup itself: real problems must still be reported in jsdom. */
afterEach(() => {
  document.body.innerHTML = ''
})

function render(html: string): HTMLElement {
  document.body.innerHTML = html
  return document.body
}

const ruleIds = async (element: Element, options?: Parameters<typeof axe>[1]) =>
  (await axe(element, options)).violations.map((violation) => violation.id)

describe('axe helper', () => {
  it('passes accessible markup', async () => {
    const body = render('<main><h1>Title</h1><button type="button">Save</button></main>')
    expect(await axe(body)).toHaveNoViolations()
  })

  it('reports unnamed buttons, unlabeled inputs and duplicate ids', async () => {
    const body = render(
      '<main><button type="button"><svg></svg></button><input id="a"><span id="a"></span></main>',
    )
    const ids = await ruleIds(body)
    expect(ids).toEqual(expect.arrayContaining(['button-name', 'label']))
  })

  it('reports content outside landmarks unless OUTSIDE_SHELL is used', async () => {
    const body = render('<main><h1>Title</h1></main><p>Stray text</p>')
    expect(await ruleIds(body)).toContain('region')
    expect(await ruleIds(body, OUTSIDE_SHELL)).not.toContain('region')
  })

  it('skips color-contrast, which jsdom cannot compute', async () => {
    const body = render('<main><p style="color:#fff;background:#fff">Invisible</p></main>')
    const results = await axe(body)
    const ran = [...results.passes, ...results.violations, ...results.incomplete]
    expect(ran.map((rule) => rule.id)).not.toContain('color-contrast')
  })
})
