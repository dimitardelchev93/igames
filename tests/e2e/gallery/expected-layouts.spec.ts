import { expect, test } from '@playwright/test'

import { expectedLayouts, measureSamples } from '../../helpers/expected-layouts'
import { openGallery } from '../../helpers/gallery'
import { ownViewportTag } from '../../helpers/tags'

test.describe('Expected gallery layouts at fixed widths', { tag: [ownViewportTag] }, () => {
  for (const expectation of expectedLayouts.filter(({ server }) => server === 'gallery')) {
    test(expectation.name, async ({ page }) => {
      await openGallery(page)

      const { measured, expected } = await measureSamples(page, expectation)

      expect(measured).toEqual(expected)
    })
  }
})
