import type { Page } from '@playwright/test'

import { waitForHydration } from './hydration'
import { findLayoutFaults, setWindowSize } from './layout'
import { setRootFontSize } from './text-size'

/**
 * A window that is not only a width: a height, and the text size that a
 * larger default font size in the browser settings gives.
 */
export type WindowShape = Readonly<{
  name: string
  width: number
  height: number
  rootFontSize?: '200%'
}>

/**
 * The window shapes beyond width. Reflow at 320 CSS px is a 1280 px window
 * at 400% zoom, so its height is 1024 / 4 px.
 */
export const windowShapes: readonly WindowShape[] = [
  { name: 'short phone window', width: 402, height: 400 },
  { name: 'phone in landscape', width: 874, height: 402 },
  { name: 'reflow at 320 CSS px', width: 320, height: 256 },
  { name: 'text at 200% on a phone', width: 402, height: 874, rootFontSize: '200%' },
  { name: 'text at 200% on a desktop', width: 1600, height: 900, rootFontSize: '200%' },
]

export type ShapeFault = Readonly<{ shape: string; fault: string }>

/**
 * Runs the layout fault check of a loaded page in each window shape. The
 * shapes with a larger text size come last, because the text size stays set
 * until the page loads again.
 */
export async function findWindowShapeFaults(
  page: Page,
  rootSelector: string,
  shapes: readonly WindowShape[] = windowShapes,
): Promise<ShapeFault[]> {
  const ordered = [
    ...shapes.filter(({ rootFontSize }) => !rootFontSize),
    ...shapes.filter(({ rootFontSize }) => rootFontSize),
  ]
  const faults: ShapeFault[] = []
  let textSizeSet = false
  for (const { name, width, height, rootFontSize } of ordered) {
    if (rootFontSize && !textSizeSet) {
      await waitForHydration(page)
      await setRootFontSize(page, rootFontSize)
      textSizeSet = true
    }
    await setWindowSize(page, width, height)
    for (const fault of await findLayoutFaults(page, rootSelector)) {
      faults.push({ shape: `${name} (${width} x ${height})`, fault })
    }
  }
  return faults
}
