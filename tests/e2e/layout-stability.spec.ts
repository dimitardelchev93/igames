import { expect, test } from '@playwright/test'

import { setWindowWidth } from '../helpers/layout'
import { measureLayoutShift } from '../helpers/layout-shift'
import { gamesPagePath } from '../helpers/routes'
import { chromiumOnlyTag, ownViewportTag } from '../helpers/tags'

const zoomFactors = [1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4] as const

test.describe('Layout stability', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
  for (const width of [402, 1600]) {
    test(`shifts no layout from load to idle at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })

      const layoutShift = await measureLayoutShift(page, gamesPagePath)

      expect(layoutShift.entries).toEqual([])
      expect(layoutShift.total).toBe(0)
    })
  }

  /**
   * Browser zoom at factor z shows a window of width / z CSS px, and each CSS
   * px covers z device px. The heading must grow on screen at each step.
   */
  for (const width of [1920, 2560]) {
    test(`enlarges the heading at each zoom step at ${width} px`, async ({ page }) => {
      await page.goto(gamesPagePath)
      const heading = page.getByRole('heading', { level: 1 })
      const screenSizes: number[] = []

      for (const zoom of zoomFactors) {
        await setWindowWidth(page, Math.round(width / zoom))
        const cssSize = await heading.evaluate((element) =>
          Number.parseFloat(getComputedStyle(element).fontSize),
        )
        screenSizes.push(Math.round(cssSize * zoom * 100) / 100)
      }

      const steps = screenSizes.slice(1).map((size, index) => size - (screenSizes[index] ?? 0))
      expect(
        steps.every((step) => step > 0),
        `heading sizes on screen: ${screenSizes.join(', ')}`,
      ).toBe(true)
      expect(screenSizes.at(-1)).toBeGreaterThanOrEqual(2 * (screenSizes[0] ?? 0))
    })
  }
})
