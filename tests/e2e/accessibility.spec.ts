import { expect, test } from '@playwright/test'

import { findAccessibilityViolations } from '../helpers/accessibility'
import { siteRoutes, type SiteRoute } from '../helpers/routes'

/**
 * The accessibility tree of the frame: the skip link, then the top-level
 * landmarks of the route in order, with the level-one heading in main.
 * Other content may sit between them; the page layout task checks it.
 */
function frameSnapshot({ landmarks, heading, skipLinkName }: SiteRoute): string {
  const lines = [`- link ${JSON.stringify(skipLinkName)}`]
  for (const landmark of landmarks) {
    lines.push(`- ${landmark}${landmark === 'main' ? ':' : ''}`)
    if (landmark === 'main') {
      lines.push(`  - heading ${JSON.stringify(heading)} [level=1]`)
    }
  }
  return lines.join('\n')
}

test.describe('Accessibility', () => {
  for (const route of siteRoutes) {
    test(`${route.name} passes the automated rules`, async ({ page }) => {
      await page.goto(route.path)
      await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible()

      expect(await findAccessibilityViolations(page)).toEqual([])
    })

    test(`${route.name} has the skip link, its landmarks and one level-one heading`, async ({
      page,
    }) => {
      await page.goto(route.path)

      await expect(page.locator('body')).toMatchAriaSnapshot(frameSnapshot(route))
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    })
  }
})
