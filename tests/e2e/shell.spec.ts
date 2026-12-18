import { expect, test } from '@playwright/test'

import {
  findUnexpectedConsoleErrors,
  readConsoleEntry,
  type ConsoleEntry,
} from '../helpers/console-errors'
import { releaseCheckedPath, releaseCheckedText, siteRoutes } from '../helpers/routes'

test.describe('Page shell', () => {
  /**
   * The release checks (infra/verify-site.sh) fetch this address and need
   * these words in the server HTML. A route change that removes them fails
   * here before it fails a release.
   */
  test('serves the words that the release checks read', async ({ request }) => {
    const response = await request.get(releaseCheckedPath)

    expect(response.status()).toBe(200)
    expect(await response.text()).toContain(releaseCheckedText)
  })

  for (const route of siteRoutes) {
    test(`${route.name} loads with its heading, no console error and no horizontal scroll`, async ({
      page,
    }) => {
      const consoleEntries: ConsoleEntry[] = []
      const pageErrors: string[] = []
      page.on('console', (message) => consoleEntries.push(readConsoleEntry(message)))
      page.on('pageerror', (error) => pageErrors.push(error.message))

      const response = await page.goto(route.path)
      expect(response?.status()).toBe(route.status)
      await expect(page.locator('html')).toHaveAttribute('lang', route.language)

      await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible()
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        )
        .toBe(0)

      expect(findUnexpectedConsoleErrors(consoleEntries, route)).toEqual([])
      expect(pageErrors).toEqual([])
    })

    test(`moves focus to main from the skip link on ${route.name}`, async ({ page }) => {
      await page.goto(route.path)
      await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible()

      await page.keyboard.press('Tab')
      const skipLink = page.getByRole('link', { name: route.skipLinkName })
      await expect(skipLink).toBeFocused()
      await expect(skipLink).toBeInViewport()

      await page.keyboard.press('Enter')
      await expect(page.getByRole('main')).toBeFocused()
    })
  }
})
