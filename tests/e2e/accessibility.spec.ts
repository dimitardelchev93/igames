import { expect, test } from '@playwright/test'

import { findAccessibilityViolations } from '../helpers/accessibility'

test.describe('Accessibility', () => {
  for (const { path, heading } of [
    { path: '/', heading: 'Casino Games' },
    { path: '/missing-page', heading: 'Page not found' },
  ]) {
    test(`${path} passes the automated rules`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()

      expect(await findAccessibilityViolations(page)).toEqual([])
    })
  }

  test('the shell has the skip link, three landmarks and one level-one heading', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(page.locator('body')).toMatchAriaSnapshot(`
      - link "Skip to main content"
      - banner
      - main:
        - heading "Casino Games" [level=1]
      - contentinfo
    `)
  })
})
