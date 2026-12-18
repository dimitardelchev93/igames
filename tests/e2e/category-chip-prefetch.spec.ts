import { expect, test, type Page, type Request } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { waitForHydration } from '../helpers/hydration'
import { gamesPagePath } from '../helpers/routes'

const text = englishDictionary.catalogue

/** No request for this long counts as a quiet network. */
const quietTime = 600

function categoryStrip(page: Page) {
  return page.getByRole('navigation', { name: text.categoriesLabel })
}

function chip(page: Page, name: string) {
  return categoryStrip(page).getByRole('link', { name, exact: true })
}

function isRouterPrefetch(request: Request): boolean {
  return 'next-router-prefetch' in request.headers()
}

/** The address of a request without the router's cache key, as a chip `href` writes it. */
function addressOf(request: Request): string {
  const url = new URL(request.url())
  url.searchParams.delete('_rsc')
  return `${url.pathname}${url.search}`
}

async function openGamesPage(page: Page, search = '') {
  await page.goto(`${gamesPagePath}${search}`)
  await waitForHydration(page)
}

/** A marker that only a full page load removes, so a check can tell a local change from one. */
async function markDocument(page: Page) {
  await page.evaluate(() => {
    ;(window as Window & { documentMark?: boolean }).documentMark = true
  })
}

async function isSameDocument(page: Page): Promise<boolean> {
  return page.evaluate(() => (window as Window & { documentMark?: boolean }).documentMark === true)
}

test.describe('Category chips without prefetch', () => {
  test('no chip prefetches its address at load, at a scroll of the row or at a hover', async ({
    page,
  }) => {
    const prefetched: string[] = []
    let lastRequestAt = Date.now()
    page.on('request', (request) => {
      lastRequestAt = Date.now()
      if (isRouterPrefetch(request)) prefetched.push(addressOf(request))
    })
    await openGamesPage(page)
    const chips = categoryStrip(page).getByRole('link')
    const chipAddresses = await chips.evaluateAll((links) =>
      links.map((link) => link.getAttribute('href') ?? ''),
    )
    expect(chipAddresses).toHaveLength(await chips.count())
    const stripElement = await categoryStrip(page).elementHandle()
    const otherAddresses = await page
      .locator('a[href]')
      .evaluateAll(
        (links, strip) =>
          links
            .filter((link) => !strip?.contains(link))
            .map((link) => link.getAttribute('href') ?? ''),
        stripElement,
      )
    /**
     * The header's Games link shares the address of the All chip, and a
     * promotion arrow the address of the Jackpots chip; both still prefetch.
     */
    const chipOnlyAddresses = chipAddresses.filter((address) => !otherAddresses.includes(address))
    expect(chipOnlyAddresses.length).toBeGreaterThanOrEqual(chipAddresses.length - 2)

    await categoryStrip(page)
      .locator('ul')
      .evaluate((track) => {
        track.scrollLeft = track.scrollWidth
      })
    for (const address of chipAddresses) {
      const link = categoryStrip(page).locator(`a[href="${address}"]`)
      await link.scrollIntoViewIfNeeded()
      await link.hover()
    }
    await expect
      .poll(() => Date.now() - lastRequestAt, { timeout: 10_000 })
      .toBeGreaterThan(quietTime)

    expect(prefetched.length, 'the page still prefetches its other links').toBeGreaterThan(0)
    expect(prefetched.filter((address) => chipOnlyAddresses.includes(address))).toEqual([])
  })

  test('each chip keeps its address, and a direct link opens its category', async ({ page }) => {
    await openGamesPage(page)
    await expect(chip(page, 'All')).toHaveAttribute('href', gamesPagePath)
    await expect(chip(page, 'Jackpots')).toHaveAttribute(
      'href',
      `${gamesPagePath}?category=jackpots`,
    )

    await page.goto(`${gamesPagePath}?category=jackpots`)
    await waitForHydration(page)

    await expect(chip(page, 'Jackpots')).toHaveAttribute('aria-current', 'page')
    await expect(chip(page, 'Jackpots')).toBeVisible()
  })

  const newTabPresses: readonly (readonly [string, Parameters<Page['click']>[1]])[] = [
    ['a click with a modifier key', { modifiers: ['ControlOrMeta'] }],
    ['a middle click', { button: 'middle' }],
  ]
  for (const [name, press] of newTabPresses) {
    test(`${name} opens the address in a new tab and leaves the page as it is`, async ({
      page,
      context,
    }) => {
      await openGamesPage(page)
      await markDocument(page)

      const newTabEvent = context.waitForEvent('page')
      await chip(page, 'Jackpots').click(press)
      const newTab = await newTabEvent
      await expect(newTab).toHaveURL(new RegExp(`${gamesPagePath}\\?category=jackpots$`))
      await newTab.close()

      await expect(page).toHaveURL(new RegExp(`${gamesPagePath}$`))
      await expect(chip(page, 'All')).toHaveAttribute('aria-current', 'page')
      expect(await isSameDocument(page)).toBe(true)
    })
  }

  test('the keyboard chooses a category in place, and Back and Forward follow it', async ({
    page,
  }) => {
    await openGamesPage(page)
    await markDocument(page)

    await chip(page, 'Jackpots').focus()
    await page.keyboard.press('Enter')

    await expect(page).toHaveURL(new RegExp(`${gamesPagePath}\\?category=jackpots$`))
    await expect(chip(page, 'Jackpots')).toHaveAttribute('aria-current', 'page')
    await expect(chip(page, 'Jackpots')).toBeFocused()
    await expect(chip(page, 'Jackpots')).toBeVisible()
    expect(await isSameDocument(page)).toBe(true)

    await page.goBack()
    await expect(page).toHaveURL(new RegExp(`${gamesPagePath}$`))
    await expect(chip(page, 'All')).toHaveAttribute('aria-current', 'page')

    await page.goForward()
    await expect(page).toHaveURL(new RegExp(`${gamesPagePath}\\?category=jackpots$`))
    await expect(chip(page, 'Jackpots')).toHaveAttribute('aria-current', 'page')
    expect(await isSameDocument(page)).toBe(true)
  })
})
