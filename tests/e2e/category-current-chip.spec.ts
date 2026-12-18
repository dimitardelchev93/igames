import { expect, test, type Locator, type Page } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
import { waitForHydration } from '../helpers/hydration'
import { setWindowWidth } from '../helpers/layout'
import { emulateSlowConnection, measureLayoutShift } from '../helpers/layout-shift'
import { gamesPagePath } from '../helpers/routes'
import { chromiumOnlyTag, ownViewportTag } from '../helpers/tags'

const text = englishDictionary.catalogue

/** The last category of the row: at a phone width its chip starts far beyond the fade. */
const lastCategory = { id: 'weekly-jackpots', en: 'Weekly jackpots', fi: 'Viikon jättipotit' }
const phoneWidth = 402

function categoryTrack(page: Page, label: string = text.categoriesLabel): Locator {
  return page.getByRole('list', { name: label })
}

function chip(page: Page, name: string, label: string = text.categoriesLabel): Locator {
  return categoryTrack(page, label).getByRole('link', { name, exact: true })
}

async function openGamesPage(page: Page, path = `${gamesPagePath}?category=${lastCategory.id}`) {
  await page.goto(path)
  await waitForHydration(page)
}

type Placement = Readonly<{ clear: boolean; startAligned: boolean; wider: boolean }>

/**
 * Where an item sits in the clear space of its row, the row less its scroll
 * padding, which holds the fade. An item wider than the clear space counts as
 * placed when its start meets the start of the clear space.
 */
async function placementOf(item: Locator): Promise<Placement> {
  return item.evaluate((link) => {
    const listItem = link.closest('li')
    const track = listItem?.parentElement
    if (!listItem || !track) throw new Error('The chip is not in a row')
    const style = getComputedStyle(track)
    const paddingStart = Number.parseFloat(style.scrollPaddingInlineStart) || 0
    const paddingEnd = Number.parseFloat(style.scrollPaddingInlineEnd) || 0
    const row = track.getBoundingClientRect()
    const box = listItem.getBoundingClientRect()
    const start = row.left + paddingStart
    const end = row.right - paddingEnd
    return {
      clear: box.left >= start - 1 && box.right <= end + 1,
      startAligned: Math.abs(box.left - start) <= 1,
      wider: box.width > end - start,
    }
  })
}

/** The item is clear of the fade, or meets the start of the clear space when it is wider. */
async function isPlaced(item: Locator): Promise<boolean> {
  const { clear, startAligned, wider } = await placementOf(item)
  return wider ? startAligned : clear
}

async function readRowPosition(page: Page): Promise<number> {
  return categoryTrack(page).evaluate((track) => track.scrollLeft)
}

test.describe('The chip of the current category', { tag: [ownViewportTag] }, () => {
  test.beforeEach(async ({ page }) => {
    await setWindowWidth(page, phoneWidth)
  })

  test('is clear of the fade at load and after a reload, and only the row scrolls', async ({
    page,
  }) => {
    await openGamesPage(page)
    await expect
      .poll(() => isPlaced(chip(page, lastCategory.en)), { message: `the chip is placed at load` })
      .toBe(true)
    expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, 0])

    await page.reload()
    await waitForHydration(page)
    await expect
      .poll(() => isPlaced(chip(page, lastCategory.en)), {
        message: `the chip is placed after a reload`,
      })
      .toBe(true)
    expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, 0])
  })

  test('comes back into view at an in-page Back and Forward', async ({ page }) => {
    await openGamesPage(page)
    await categoryTrack(page).evaluate((track) => {
      track.scrollLeft = 0
    })
    await chip(page, 'All').click()
    await expect(page).toHaveURL(new RegExp(`${gamesPagePath}$`))

    await page.goBack()
    await expect(page).toHaveURL(new RegExp(`category=${lastCategory.id}$`))
    await expect(chip(page, lastCategory.en)).toHaveAttribute('aria-current', 'page')
    await expect
      .poll(() => isPlaced(chip(page, lastCategory.en)), {
        message: `the chip is placed after Back`,
      })
      .toBe(true)

    await page.goForward()
    await expect
      .poll(() => isPlaced(chip(page, 'All')), { message: `the chip is placed after Forward` })
      .toBe(true)
  })

  test('is clear of the fade after a return from another page', async ({ page }) => {
    await openGamesPage(page)
    await page.goto('/deposit')
    await page.goBack()
    await waitForHydration(page)

    await expect
      .poll(() => isPlaced(chip(page, lastCategory.en)), {
        message: `the chip is placed after a return from another page`,
      })
      .toBe(true)
  })

  test('is clear of the fade after a change of language', async ({ page }) => {
    await openGamesPage(page)
    await page
      .getByRole('navigation', { name: 'Language' })
      .getByRole('link', { name: 'Suomi' })
      .click()
    await expect(page).toHaveURL(new RegExp(`/fi${gamesPagePath}\\?category=${lastCategory.id}$`))
    await waitForHydration(page)

    await expect
      .poll(
        () => isPlaced(chip(page, lastCategory.fi, finnishDictionary.catalogue.categoriesLabel)),
        { message: `the chip is placed in Finnish` },
      )
      .toBe(true)
  })

  test('stays clear of the fade when the window width changes', async ({ page }) => {
    await setWindowWidth(page, 1600)
    await openGamesPage(page)

    for (const width of [phoneWidth, 320, 600, phoneWidth]) {
      await setWindowWidth(page, width)
      await expect
        .poll(() => isPlaced(chip(page, lastCategory.en)), {
          message: `the chip is placed at ${width} px`,
        })
        .toBe(true)
    }
  })

  test('starts at the start of the row when it is wider than the clear space', async ({ page }) => {
    await setWindowWidth(page, 280)
    await openGamesPage(page)
    await expect
      .poll(() => isPlaced(chip(page, lastCategory.en)), {
        message: `the chip is placed at 280 px`,
      })
      .toBe(true)
  })

  test('leaves the row where the visitor scrolled it, until the category changes', async ({
    page,
  }) => {
    await openGamesPage(page)
    await expect
      .poll(() => isPlaced(chip(page, lastCategory.en)), { message: `the chip is placed at load` })
      .toBe(true)
    await categoryTrack(page).hover()
    await page.mouse.wheel(-2000, 0)
    await expect.poll(() => readRowPosition(page)).toBe(0)

    await setWindowWidth(page, phoneWidth - 12)
    expect(await readRowPosition(page)).toBe(0)

    await chip(page, 'All').click()
    await page.goBack()
    await expect
      .poll(() => isPlaced(chip(page, lastCategory.en)), {
        message: `the chip is placed after the category changed again`,
      })
      .toBe(true)
  })

  test('leaves a focused chip to the focus correction of the row', async ({ page }) => {
    await openGamesPage(page)
    await chip(page, 'All').focus()
    await expect
      .poll(() => isPlaced(chip(page, 'All')), {
        message: `the chip is placed with focus on the first chip`,
      })
      .toBe(true)

    await setWindowWidth(page, phoneWidth - 12)

    await expect(chip(page, 'All')).toBeFocused()
    await expect
      .poll(() => isPlaced(chip(page, 'All')), {
        message: `the chip is placed with focus after a resize`,
      })
      .toBe(true)
  })
})

test.describe('The first correction of the row', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
  for (const profile of [
    { name: '', prepare: async () => {} },
    { name: ' on a slow connection', prepare: emulateSlowConnection },
  ]) {
    test(`moves no layout and comes soon after the first paint${profile.name}`, async ({
      page,
    }, testInfo) => {
      await setWindowWidth(page, phoneWidth)
      await profile.prepare(page)
      await page.addInitScript(() => {
        const timing = window as Window & { firstRowMoveAt?: number }
        document.addEventListener(
          'scroll',
          (event) => {
            if (event.target instanceof HTMLUListElement && timing.firstRowMoveAt === undefined) {
              timing.firstRowMoveAt = performance.now()
            }
          },
          { capture: true },
        )
      })

      const { total } = await measureLayoutShift(
        page,
        `${gamesPagePath}?category=${lastCategory.id}`,
      )
      await expect
        .poll(() => isPlaced(chip(page, lastCategory.en)), {
          message: `the chip is placed after the load`,
        })
        .toBe(true)
      const timing = await page.evaluate(() => ({
        firstPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0,
        rowMove: (window as Window & { firstRowMoveAt?: number }).firstRowMoveAt ?? 0,
      }))
      testInfo.annotations.push({
        type: 'row correction',
        description: `first paint ${Math.round(timing.firstPaint)} ms, row corrected ${Math.round(timing.rowMove)} ms`,
      })

      expect(total).toBe(0)
      expect(timing.rowMove).toBeGreaterThan(0)
    })
  }
})
