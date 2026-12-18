import { expect, test } from '@playwright/test'

import { decorationAttribute } from '../../src/config/layoutAttributes'
import { findLayoutFaults, setWindowWidth } from '../helpers/layout'
import { fullRunTag, ownViewportTag } from '../helpers/tags'

type DecorationFixture = Readonly<{
  hidden?: boolean
  text?: string
  inner?: string
  position?: string
  crop?: boolean
}>

/**
 * A page with one decoration over a box, whose picture is wider than the
 * window. Each option breaks one condition of a valid decoration.
 */
function decorationPage({
  hidden = true,
  text = '',
  inner = '',
  position = 'absolute',
  crop = true,
}: DecorationFixture): string {
  const ariaHidden = hidden ? ' aria-hidden="true"' : ''
  const overflow = crop ? 'overflow-x: clip;' : ''
  return `
    <body style="margin: 0">
      <main style="position: relative; block-size: 200px">
        <div ${decorationAttribute}${ariaHidden} style="position: ${position}; inset: 0; ${overflow}">
          <div style="inline-size: 3000px; block-size: 10px"></div>${text}${inner}
        </div>
      </main>
    </body>`
}

async function faultsOf(page: Parameters<typeof findLayoutFaults>[0], fixture: DecorationFixture) {
  await page.setContent(decorationPage(fixture))
  return findLayoutFaults(page, 'body')
}

test.describe('Layout fault finder and decorations', { tag: [ownViewportTag, fullRunTag] }, () => {
  test.beforeEach(async ({ page }) => {
    await setWindowWidth(page, 402)
  })

  test('accepts a valid decoration that crops a picture wider than the window', async ({
    page,
  }) => {
    expect(await faultsOf(page, {})).toEqual([])
  })

  test('reports a decoration that assistive technology can reach', async ({ page }) => {
    const faults = await faultsOf(page, { hidden: false })

    expect(faults).toHaveLength(1)
    expect(faults[0]).toContain('is not hidden with aria-hidden="true"')
  })

  test('reports a decoration that holds text', async ({ page }) => {
    const faults = await faultsOf(page, { text: 'Visible words' })

    expect(faults).toHaveLength(1)
    expect(faults[0]).toContain('holds text')
  })

  test('reports a decoration that holds a focusable element', async ({ page }) => {
    const faults = await faultsOf(page, { inner: '<span tabindex="0"></span>' })

    expect(faults).toHaveLength(1)
    expect(faults[0]).toContain('holds a focusable or interactive element')
  })

  test('reports a decoration that takes space in the layout', async ({ page }) => {
    const faults = await faultsOf(page, { position: 'relative' })

    expect(faults).toHaveLength(1)
    expect(faults[0]).toContain('has position: relative')
  })

  test('still reports a document wider than the window when a decoration does not crop', async ({
    page,
  }) => {
    const faults = await faultsOf(page, { crop: false })

    expect(faults.some((fault) => fault.startsWith('the document is'))).toBe(true)
  })
})
