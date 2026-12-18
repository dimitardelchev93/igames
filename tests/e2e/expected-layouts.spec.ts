import { expect, test } from '@playwright/test'

import { expectedLayouts, measureSamples } from '../helpers/expected-layouts'
import { ownViewportTag } from '../helpers/tags'

test.describe('Expected layouts at fixed widths', { tag: [ownViewportTag] }, () => {
  for (const expectation of expectedLayouts.filter(({ server }) => server === 'page')) {
    test(expectation.name, async ({ page }) => {
      await page.goto(expectation.path)

      const { measured, expected } = await measureSamples(page, expectation)

      expect(measured).toEqual(expected)
    })
  }
})
