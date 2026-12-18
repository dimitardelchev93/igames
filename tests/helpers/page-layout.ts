import { expect, type Page } from '@playwright/test'

import { layoutSlotAttribute } from '../../src/config/layoutSlots'
import { galleryPageLayoutPath } from '../../src/gallery/galleryContent'

export type SlotBox = Readonly<{ x: number; y: number; width: number; height: number }>

/**
 * The page regions and catalogue slots that the layout tests measure, in the
 * order of the page.
 */
export const measuredRegions = [
  'header',
  'promotions',
  'categories',
  'catalogue',
  'article',
  'providers',
  'footer',
] as const

export type MeasuredSlot =
  (typeof measuredRegions)[number] | 'heading' | 'sidebar' | 'toolbar' | 'results' | 'loadMore'

/**
 * Opens the page layout demo of the gallery.
 */
export async function openPageLayoutDemo(page: Page): Promise<void> {
  await page.goto(galleryPageLayoutPath)
  await expect(page.getByRole('heading', { level: 1, name: 'Casino Games' })).toBeVisible()
}

/**
 * The box of each layout slot on the page, in document coordinates. A slot
 * whose content is hidden at this width has no entry.
 */
export async function readSlotBoxes(page: Page): Promise<Partial<Record<MeasuredSlot, SlotBox>>> {
  return page.evaluate((attribute) => {
    const boxes: Record<string, SlotBox> = {}
    for (const element of document.querySelectorAll(`[${attribute}]`)) {
      const rect = element.getBoundingClientRect()
      if (rect.height === 0) {
        continue
      }
      boxes[element.getAttribute(attribute) ?? ''] = {
        x: rect.x + window.scrollX,
        y: rect.y + window.scrollY,
        width: rect.width,
        height: rect.height,
      }
    }
    return boxes
  }, layoutSlotAttribute)
}

/**
 * The inner column of a window-wide placeholder, such as the header column.
 */
export async function readInnerColumn(page: Page, slot: MeasuredSlot): Promise<SlotBox> {
  const inner = page.locator(`[${layoutSlotAttribute}="${slot}"] [data-placeholder-inner]`)
  return inner.evaluate((element) => {
    const style = getComputedStyle(element)
    const rect = element.getBoundingClientRect()
    const start = Number.parseFloat(style.paddingInlineStart)
    const end = Number.parseFloat(style.paddingInlineEnd)
    return { x: rect.x + start, y: rect.y, width: rect.width - start - end, height: rect.height }
  })
}

/**
 * A fault when the document is taller than the bottom of the footer landmark,
 * for example because a decoration below the footer adds height. The page
 * must end where its footer ends.
 */
export async function findPageEndFault(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const footer = document.querySelector('footer')
    if (!footer) {
      return 'the page has no footer'
    }
    const footerEnd = footer.getBoundingClientRect().bottom + window.scrollY
    const documentHeight = document.documentElement.scrollHeight
    return documentHeight > Math.ceil(footerEnd)
      ? `the document is ${documentHeight} px high, but the footer ends at ${footerEnd}`
      : null
  })
}

export async function readClientWidth(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.clientWidth)
}

/**
 * The faults of the region order at the current width: a region that starts
 * above the end of the region before it, or that leaves the window.
 */
export function findOrderFaults(
  boxes: Partial<Record<MeasuredSlot, SlotBox>>,
  order: readonly MeasuredSlot[],
  clientWidth: number,
): string[] {
  const faults: string[] = []
  let previous: { name: string; bottom: number } | undefined
  for (const name of order) {
    const box = boxes[name]
    if (!box) {
      faults.push(`${name} is missing`)
      continue
    }
    if (previous && box.y < previous.bottom - 0.5) {
      faults.push(
        `${name} starts at ${box.y}, above the end of ${previous.name} at ${previous.bottom}`,
      )
    }
    if (box.x < -0.5 || box.x + box.width > clientWidth + 0.5) {
      faults.push(`${name} spans x ${box.x} to ${box.x + box.width} in a ${clientWidth} px window`)
    }
    previous = { name, bottom: box.y + box.height }
  }
  return faults
}
