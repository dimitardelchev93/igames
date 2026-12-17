import { expect, test } from '@playwright/test'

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
      const consoleErrors: string[] = []
      page.on('console', (message) => {
        const isOwnStatus =
          route.status >= 400 &&
          message.location().url === new URL(route.path, page.url()).href &&
          message.text().includes(`status of ${route.status}`)
        if (message.type() === 'error' && !isOwnStatus) {
          consoleErrors.push(message.text())
        }
      })
      page.on('pageerror', (error) => {
        consoleErrors.push(error.message)
      })

      const response = await page.goto(route.path)
      expect(response?.status()).toBe(route.status)

      await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible()
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        )
        .toBe(0)

      expect(consoleErrors).toEqual([])
    })

    test(`moves focus to main from the skip link on ${route.name}`, async ({ page }) => {
      await page.goto(route.path)
      await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible()

      await page.keyboard.press('Tab')
      const skipLink = page.getByRole('link', { name: 'Skip to main content' })
      await expect(skipLink).toBeFocused()
      await expect(skipLink).toBeInViewport()

      await page.keyboard.press('Enter')
      await expect(page.getByRole('main')).toBeFocused()
    })
  }
})
