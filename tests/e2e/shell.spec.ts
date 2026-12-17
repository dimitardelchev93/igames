import { expect, test } from '@playwright/test'

test.describe('Games page shell', () => {
  test('loads with the heading, no console error and no horizontal scroll', async ({ page }) => {
    const consoleErrors: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error') {
        consoleErrors.push(message.text())
      }
    })
    page.on('pageerror', (error) => {
      consoleErrors.push(error.message)
    })

    const response = await page.goto('/')
    expect(response?.status()).toBe(200)

    await expect(page.getByRole('heading', { level: 1, name: 'Casino Games' })).toBeVisible()
    await expect(page.getByRole('banner')).toBeAttached()
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeAttached()

    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      )
      .toBe(0)

    expect(consoleErrors).toEqual([])
  })

  for (const { path, status, heading } of [
    { path: '/', status: 200, heading: 'Casino Games' },
    { path: '/missing-page', status: 404, heading: 'Page not found' },
  ]) {
    test(`moves focus to main from the skip link on ${path}`, async ({ page }) => {
      const response = await page.goto(path)
      expect(response?.status()).toBe(status)
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()

      await page.keyboard.press('Tab')
      const skipLink = page.getByRole('link', { name: 'Skip to main content' })
      await expect(skipLink).toBeFocused()
      await expect(skipLink).toBeInViewport()

      await page.keyboard.press('Enter')
      await expect(page.getByRole('main')).toBeFocused()
    })
  }
})
