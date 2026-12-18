import { expect, test } from '@playwright/test'

import { pageRegionNames } from '../../../src/config/layoutSlots'
import { findLayoutFaults, readClientWidth, setWindowWidth } from '../../helpers/layout'
import {
  findOrderFaults,
  findPageEndFault,
  openPageLayoutDemo,
  readSlotBoxes,
} from '../../helpers/page-layout'
import { chromiumClassicScrollbarOptions } from '../../helpers/scrollbars'
import { chromiumOnlyTag } from '../../helpers/tags'

/**
 * Chromium hides scrollbars in automation by default, which gives an overlay
 * scrollbar. Here a classic scrollbar takes space, so the page is narrower
 * than the window.
 */
test.use({ launchOptions: chromiumClassicScrollbarOptions })

test.describe('Page layout with a classic scrollbar', { tag: [chromiumOnlyTag] }, () => {
  test('keeps the order, the centred column and no horizontal scroll', async ({ page }) => {
    await openPageLayoutDemo(page)
    const faults: string[] = []

    for (const width of [280, 402, 768, 1100, 1600, 1920]) {
      await setWindowWidth(page, width)
      const clientWidth = await readClientWidth(page)
      expect(clientWidth, `scrollbar at ${width}`).toBeLessThan(width)
      const boxes = await readSlotBoxes(page)
      for (const fault of [
        ...findOrderFaults(boxes, pageRegionNames, clientWidth),
        ...(await findLayoutFaults(page, 'body')),
        ...[await findPageEndFault(page)].filter((fault) => fault !== null),
      ]) {
        faults.push(`${width}: ${fault}`)
      }
      const catalogue = boxes.catalogue
      const leftMargin = catalogue?.x ?? 0
      const rightMargin = clientWidth - leftMargin - (catalogue?.width ?? 0)
      expect(Math.abs(leftMargin - rightMargin), `centred at ${width}`).toBeLessThanOrEqual(0.5)
    }

    expect(faults).toEqual([])
  })
})
