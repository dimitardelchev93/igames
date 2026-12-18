import { expect, test, type Page } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { waitForHydration } from '../helpers/hydration'
import { setWindowSize } from '../helpers/layout'
import { readFocusedControl } from '../helpers/resize-state'
import { gamesPagePath } from '../helpers/routes'
import { ownViewportTag } from '../helpers/tags'

const text = englishDictionary.catalogue
const windowHeight = 900

/**
 * The window widths of the walk: the sidebar, the drawer, the sheet and the
 * sidebar again, so the filter presentation changes at each step.
 */
const walkWidths = [1024, 402, 1600] as const

async function openGamesPageWithSidebar(page: Page) {
  await setWindowSize(page, 1600, windowHeight)
  await page.goto(gamesPagePath)
  await waitForHydration(page)
}

async function scrollToFooter(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(page.getByRole('contentinfo')).toBeInViewport()
}

async function readPageScrollY(page: Page): Promise<number> {
  return page.evaluate(() => Math.round(window.scrollY))
}

/**
 * Counts the page scrolls that a script asks for, so a test can tell that
 * the page code moved nothing. Call it before the page loads.
 */
async function countScriptScrolls(page: Page) {
  await page.addInitScript(() => {
    const scrollTo = window.scrollTo.bind(window) as (...args: unknown[]) => void
    Object.assign(window, { scriptScrolls: 0 })
    window.scrollTo = (...args: unknown[]) => {
      Object.assign(window, { scriptScrolls: Number(Reflect.get(window, 'scriptScrolls')) + 1 })
      scrollTo(...args)
    }
  })
}

async function readScriptScrolls(page: Page): Promise<number> {
  return page.evaluate(() => Number(Reflect.get(window, 'scriptScrolls')))
}

async function resetScriptScrolls(page: Page) {
  await page.evaluate(() => Object.assign(window, { scriptScrolls: 0 }))
}

test.describe('Filter focus across a resize', { tag: [ownViewportTag] }, () => {
  test('a reader at the footer who never used a filter keeps focus and place', async ({ page }) => {
    await openGamesPageWithSidebar(page)
    await scrollToFooter(page)

    for (const width of walkWidths) {
      await setWindowSize(page, width, windowHeight)
      expect(await readFocusedControl(page), `focus after the resize to ${width} px`).toBeNull()
      await expect(page.getByRole('contentinfo'), `footer at ${width} px`).toBeInViewport()
    }
  })

  test('a filter that lost focus to a click on footer text takes no focus back', async ({
    page,
  }) => {
    await openGamesPageWithSidebar(page)
    await page
      .getByRole('complementary', { name: text.filters })
      .getByRole('checkbox')
      .first()
      .focus()
    await scrollToFooter(page)
    await page.getByRole('contentinfo').getByText('©').click()
    expect(await readFocusedControl(page)).toBeNull()

    await setWindowSize(page, 1024, windowHeight)

    expect(await readFocusedControl(page)).toBeNull()
    expect(await readPageScrollY(page)).toBeGreaterThan(0)
  })

  test('an open filter dialog closes at the sidebar width, and focus and place stay', async ({
    page,
  }) => {
    await setWindowSize(page, 402, windowHeight)
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    const opener = page.locator('[data-filter-control="filters-button"]')
    await opener.evaluate((button) => window.scrollTo(0, button.getBoundingClientRect().top - 100))
    await opener.click()
    const dialog = page.getByRole('dialog', { name: text.filters })
    await dialog.getByRole('checkbox', { name: 'Red Tiger' }).focus()

    await setWindowSize(page, 1600, windowHeight)

    await expect(dialog).toBeHidden()
    const sidebarControl = page
      .getByRole('complementary', { name: text.filters })
      .getByRole('checkbox', { name: 'Red Tiger' })
    await expect(sidebarControl).toBeFocused()
    await expect(sidebarControl).toBeInViewport()
  })

  test('a height change moves nothing, and a zoom step keeps the place', async ({ page }) => {
    await countScriptScrolls(page)
    await setWindowSize(page, 402, windowHeight)
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    const tile = page.locator('[data-game-id]').nth(9)
    await tile.evaluate((element) =>
      window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top + 1),
    )
    const scrollY = await readPageScrollY(page)
    await resetScriptScrolls(page)

    for (const height of [780, windowHeight]) {
      await setWindowSize(page, 402, height)
      expect(await readPageScrollY(page), `page scroll at a height of ${height} px`).toBe(scrollY)
    }
    expect(await readScriptScrolls(page)).toBe(0)

    await setWindowSize(page, 1600, windowHeight)
    await tile.evaluate((element) =>
      window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - 50),
    )
    for (const zoom of [1.5, 2]) {
      await setWindowSize(page, Math.round(1600 / zoom), Math.round(windowHeight / zoom))
      await expect(tile, `the tile at ${zoom * 100}% zoom`).toBeInViewport()
    }
  })
})
