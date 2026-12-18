import { expect, test, type Locator, type Page } from '@playwright/test'

import { gallerySection, openGallery } from '../../helpers/gallery'
import { setWindowSize } from '../../helpers/layout'
import { ownViewportTag } from '../../helpers/tags'
import { setRootFontSize } from '../../helpers/text-size'

type Box = Readonly<{ left: number; top: number; right: number; bottom: number }>

type PartMeasure = Readonly<{
  name: string
  box: Box
  text: Box | null
  childLeavesBox: boolean
}>

type RowMeasure = Readonly<{
  controls: readonly PartMeasure[]
  badges: readonly (PartMeasure & { owner: number })[]
}>

const rows = ['0 and AP', '2 and AP', '99 and WW', '99+ and MÄK'] as const

/**
 * Measures one header row: the box of each control and of each badge, the
 * box of the glyphs of its text, and whether a visible element inside it
 * leaves its box. Scroll sizes are no help here: Firefox counts the whole
 * height of the font, not the line, so a badge whose line fits reports more.
 */
async function measureRow(row: Locator): Promise<RowMeasure> {
  return row.evaluate((element) => {
    const toBox = (rect: DOMRect) => ({
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
    })
    const textBox = (part: Element) => {
      const text = [...part.querySelectorAll('*'), part]
        .flatMap((node) => [...node.childNodes])
        .find((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())
      if (!text || text.parentElement?.closest('[class*="label"]')) {
        return null
      }
      const range = document.createRange()
      range.selectNodeContents(text)
      return toBox(range.getBoundingClientRect())
    }
    const measure = (part: HTMLElement) => ({
      name:
        part.getAttribute('aria-label') ??
        part.querySelector('[class*="label"]')?.textContent ??
        part.textContent?.trim() ??
        '',
      box: toBox(part.getBoundingClientRect()),
      text: textBox(part),
      childLeavesBox: [...part.querySelectorAll('*')]
        .filter((child) => !child.closest('[class*="label"]'))
        .some((child) => {
          const outer = part.getBoundingClientRect()
          const inner = child.getBoundingClientRect()
          return (
            inner.left < outer.left - 0.5 ||
            inner.right > outer.right + 0.5 ||
            inner.top < outer.top - 0.5 ||
            inner.bottom > outer.bottom + 0.5
          )
        }),
    })
    const controls = [...element.children] as HTMLElement[]
    return {
      controls: controls.map((control) => ({
        ...measure(control),
        text: control.matches('[role="img"]') ? textBox(control) : null,
      })),
      badges: controls.flatMap((control, owner) => {
        const badge = control.querySelector<HTMLElement>('[class*="badge"]')
        return badge ? [{ ...measure(badge), owner }] : []
      }),
    }
  })
}

function contains(outer: Box, inner: Box): boolean {
  const tolerance = 0.5
  return (
    inner.left >= outer.left - tolerance &&
    inner.right <= outer.right + tolerance &&
    inner.top >= outer.top - tolerance &&
    inner.bottom <= outer.bottom + tolerance
  )
}

function containsInline(outer: Box, inner: Box): boolean {
  return inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5
}

function overlaps(first: Box, second: Box): boolean {
  return (
    first.left < second.right &&
    second.left < first.right &&
    first.top < second.bottom &&
    second.top < first.bottom
  )
}

function headerRow(page: Page, row: string): Locator {
  return gallerySection(page, 'IconButton').getByRole('group', {
    name: `Header actions with ${row}`,
  })
}

/**
 * The text of each badge and avatar stays in its own box, and each badge
 * keeps clear of each other control.
 */
function findRowFaults({ controls, badges }: RowMeasure): string[] {
  const faults: string[] = []
  for (const control of controls) {
    if (control.text && !contains(control.box, control.text)) {
      faults.push(`the text of ${control.name} leaves its box`)
    }
  }
  for (const badge of badges) {
    if (badge.text && !containsInline(badge.box, badge.text)) {
      faults.push(`the count ${badge.name} leaves its badge`)
    }
    if (badge.childLeavesBox) {
      faults.push(`the count ${badge.name} is taller or wider than its badge`)
    }
    for (const [index, control] of controls.entries()) {
      if (index !== badge.owner && overlaps(badge.box, control.box)) {
        faults.push(`the badge ${badge.name} covers ${control.name}`)
      }
    }
  }
  return faults
}

test.describe('Header counts and initials', { tag: [ownViewportTag] }, () => {
  for (const width of [1600, 402]) {
    for (const rootFontSize of ['100%', '200%'] as const) {
      test(`stay in their boxes and clear of the next control at ${width} px with the text at ${rootFontSize}`, async ({
        page,
      }) => {
        await setWindowSize(page, width, 900)
        await openGallery(page)
        await setRootFontSize(page, rootFontSize)
        const faults: string[] = []
        for (const row of rows) {
          for (const fault of findRowFaults(await measureRow(headerRow(page, row)))) {
            faults.push(`${row}: ${fault}`)
          }
        }
        expect(faults).toEqual([])
      })
    }
  }

  test('keep the reference look of AP and of the count 2 at the default text size', async ({
    page,
  }) => {
    await openGallery(page)
    const { controls, badges } = await measureRow(headerRow(page, '2 and AP'))
    const avatar = controls.at(-1)!
    expect(avatar.box.right - avatar.box.left).toBe(40)
    expect(avatar.box.bottom - avatar.box.top).toBe(40)
    const round = (value: number) => Math.round(value * 100) / 100
    for (const badge of badges) {
      const owner = controls[badge.owner]!.box
      expect({
        left: round(badge.box.left - owner.left),
        top: round(badge.box.top - owner.top),
        right: round(badge.box.right - owner.left),
        bottom: round(badge.box.bottom - owner.top),
      }).toEqual({ left: 26, top: -6, right: 44, bottom: 12 })
    }
  })

  test('show no badge at 0 and keep the count in the name of the control', async ({ page }) => {
    await openGallery(page)
    const zero = headerRow(page, '0 and AP')
    await expect(zero.getByRole('button', { name: 'Rewards, none new' })).toBeVisible()
    expect((await measureRow(zero)).badges).toEqual([])
    await expect(
      headerRow(page, '99+ and MÄK').getByRole('button', { name: 'Rewards, 99+ new' }),
    ).toBeVisible()
  })
})
