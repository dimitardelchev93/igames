import { expect, test, type Page } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
import { readContainerBreakpoints } from '../helpers/breakpoints'
import {
  type FilterFormParts,
  openFilterForm,
  readFilterPresentation,
} from '../helpers/filter-presentation'
import { measureGrid } from '../helpers/grid'
import { waitForHydration } from '../helpers/hydration'
import { findLayoutFaults, setWindowSize, setWindowWidth } from '../helpers/layout'
import { measureLayoutShift } from '../helpers/layout-shift'
import { gamesPagePath } from '../helpers/routes'
import { chromiumOnlyTag, ownViewportTag } from '../helpers/tags'
import { setRootFontSize } from '../helpers/text-size'

const text = englishDictionary.catalogue
const gridSelector = `ul[aria-label="${text.gamesLabel}"]`
const resultsSlot = '[data-layout-slot="results"]'
const totalGames = 73

const filterForm: FilterFormParts = {
  dialogName: text.filters,
  sidebarName: text.filters,
  opener: (page) => page.locator('[data-filter-control="filters-button"]'),
}

const gridBreakpoints = readContainerBreakpoints().filter(
  ({ container }) => container === 'game-grid',
)
const sidebarBreakpoint = readContainerBreakpoints().find(({ name }) => name === 'filters-sidebar')

/**
 * A window width below the sidebar. The results slot grows with the window
 * only up to the sidebar breakpoint: the sidebar then takes part of it.
 */
const windowBelowSidebar = 1100

/**
 * The column count that the grid breakpoints give for a width of the
 * results slot.
 */
function expectedColumns(slotWidth: number): number {
  const columns: Record<string, number> = {
    'grid-3-columns': 3,
    'grid-4-columns': 4,
    'grid-5-columns': 5,
  }
  return gridBreakpoints
    .filter(({ width }) => slotWidth >= width)
    .reduce((count, { name }) => Math.max(count, columns[name] ?? count), 2)
}

async function openGamesPage(page: Page, search = '', language: 'en' | 'fi' = 'en') {
  const prefix = language === 'fi' ? '/fi' : ''
  await page.goto(`${prefix}${gamesPagePath}${search}`)
  await waitForHydration(page)
}

async function readWidth(page: Page, selector: string): Promise<number> {
  return page
    .locator(selector)
    .first()
    .evaluate((element) => element.clientWidth)
}

/**
 * The width of the content container around the catalogue, which chooses the
 * presentation of the filter form.
 */
async function readContentWidth(page: Page): Promise<number> {
  return page.locator(resultsSlot).evaluate((slot) => {
    for (let element = slot.parentElement; element; element = element.parentElement) {
      if (getComputedStyle(element).containerName.split(' ').includes('content')) {
        return element.getBoundingClientRect().width
      }
    }
    return 0
  })
}

/**
 * The smallest window width at which `measure` reaches `target`, found by a
 * search between two window widths. `measure` must grow with the window in
 * that range, so the search ends at the crossing.
 */
async function findCrossing(
  page: Page,
  measure: () => Promise<number>,
  target: number,
  [low, high]: readonly [number, number],
): Promise<number> {
  let below = low
  let atOrAbove = high
  while (atOrAbove - below > 1) {
    const middle = Math.floor((below + atOrAbove) / 2)
    await setWindowWidth(page, middle)
    if ((await measure()) >= target) atOrAbove = middle
    else below = middle
  }
  return atOrAbove
}

async function tileCount(page: Page): Promise<number> {
  return page.locator(`${resultsSlot} [data-game-id]`).count()
}

async function loadMore(page: Page) {
  const before = await tileCount(page)
  await page.getByRole('button', { name: text.loadMore }).click()
  await expect.poll(() => tileCount(page)).toBeGreaterThan(before)
}

test.describe('the Games catalogue', () => {
  test.describe('columns and layout', { tag: [ownViewportTag] }, () => {
    for (const [width, columns, sidebar] of [
      [280, 2, false],
      [402, 2, false],
      [480, 2, false],
      [550, 3, false],
      [600, 4, false],
      [768, 4, false],
      [820, 4, false],
      [1024, 5, false],
      [1180, 5, true],
      [1600, 5, true],
    ] as const) {
      test(`shows ${columns} columns at ${width} px, ${sidebar ? 'with' : 'without'} the sidebar`, async ({
        page,
      }) => {
        await setWindowWidth(page, width)
        await openGamesPage(page)

        const grid = await measureGrid(page, gridSelector)
        expect(grid?.columns).toBe(columns)
        expect(grid?.clipped).toEqual([])
        expect(grid?.overlapping).toEqual([])
        await expect(page.getByRole('complementary', { name: text.filters })).toBeVisible({
          visible: sidebar,
        })
        expect(await findLayoutFaults(page, 'body')).toEqual([])
      })
    }

    test('changes the column count at one window width for each grid breakpoint, in both directions', async ({
      page,
    }) => {
      await setWindowWidth(page, 1024)
      await openGamesPage(page)
      const columns = async () => (await measureGrid(page, gridSelector))?.columns ?? 0
      let previousColumns = 2

      for (const breakpoint of gridBreakpoints) {
        const target = expectedColumns(breakpoint.width)
        const crossing = await findCrossing(page, columns, target, [280, windowBelowSidebar])
        const widthBelow = crossing - 1
        await setWindowWidth(page, crossing)
        expect(await readWidth(page, resultsSlot)).toBeGreaterThanOrEqual(breakpoint.width - 1)

        for (const [width, expected] of [
          [widthBelow, previousColumns],
          [crossing, target],
          [crossing + 1, target],
          [crossing, target],
          [widthBelow, previousColumns],
        ] as const) {
          await setWindowWidth(page, width)
          expect(await columns(), `${breakpoint.name} at ${width} px`).toBe(expected)
        }
        previousColumns = target
      }
    })

    test('shows the sidebar exactly from the filters-sidebar breakpoint, in both directions', async ({
      page,
    }) => {
      expect(sidebarBreakpoint).toBeDefined()
      const breakpoint = sidebarBreakpoint?.width ?? 0
      await setWindowWidth(page, 1600)
      await openGamesPage(page)
      const sidebar = page.getByRole('complementary', { name: text.filters })
      const filtersButton = filterForm.opener(page)

      const crossing = await findCrossing(
        page,
        () => readContentWidth(page),
        breakpoint,
        [900, 1400],
      )
      for (const width of [crossing - 1, crossing, crossing + 1, crossing, crossing - 1]) {
        await setWindowWidth(page, width)
        const shown = (await readContentWidth(page)) >= breakpoint
        await expect(sidebar, `sidebar at ${width} px`).toBeVisible({ visible: shown })
        await expect(filtersButton, `Filters button at ${width} px`).toBeVisible({
          visible: !shown,
        })
      }
    })

    test('keeps each part row whole after each Load More press', async ({ page }) => {
      await setWindowWidth(page, 820)
      await openGamesPage(page)

      async function expectWholeRows(shown: number) {
        expect(await tileCount(page)).toBe(shown)
        const grid = await measureGrid(page, gridSelector)
        expect(grid?.clipped).toEqual([])
        expect(grid?.overlapping).toEqual([])
      }

      for (const shown of [20, 40, 60]) {
        await expectWholeRows(shown)
        await loadMore(page)
      }
      await expectWholeRows(totalGames)
      await expect(page.getByRole('button', { name: text.loadMore })).toHaveCount(0)
    })

    test('reflows at 320 px and with 200% text', async ({ page }) => {
      await setWindowWidth(page, 320)
      await openGamesPage(page, '?suppliers=netent,red-tiger')
      expect(await findLayoutFaults(page, 'body')).toEqual([])

      await setWindowWidth(page, 1280)
      await setRootFontSize(page, '200%')
      expect(await findLayoutFaults(page, 'body')).toEqual([])
    })

    test('loads the default page with no layout shift', async ({ page }) => {
      await setWindowWidth(page, 1600)
      const shift = await measureLayoutShift(page, gamesPagePath)
      expect(shift.total).toBe(0)
    })
  })

  test.describe('the filter form', { tag: [ownViewportTag] }, () => {
    for (const [width, presentation] of [
      [402, 'sheet'],
      [768, 'drawer'],
    ] as const) {
      test(`opens as a ${presentation} at ${width} px and applies a change at once`, async ({
        page,
      }) => {
        await setWindowWidth(page, width)
        await openGamesPage(page)

        const state = await openFilterForm(page, filterForm)
        expect(state.presentation).toBe(presentation)
        const dialog = page.getByRole('dialog', { name: text.filters })
        await dialog.getByRole('checkbox', { name: 'NetEnt' }).check()

        await expect(page).toHaveURL(/\?suppliers=netent$/)
        await dialog.getByRole('button', { name: /^Show \d+ games?$/ }).click()
        await expect(dialog).toBeHidden()
        await expect(filterForm.opener(page)).toBeFocused()
        await expect(page.getByRole('button', { name: 'Remove NetEnt' })).toBeVisible()
      })
    }

    test('closes the dialog when the sidebar comes and keeps focus on the same control', async ({
      page,
    }) => {
      await setWindowWidth(page, 768)
      await openGamesPage(page)
      await openFilterForm(page, filterForm)
      await page
        .getByRole('dialog', { name: text.filters })
        .getByRole('checkbox', { name: 'Red Tiger' })
        .check()

      await setWindowSize(page, 1600, 900)

      expect(await readFilterPresentation(page, filterForm)).toBe('sidebar')
      await expect(
        page.getByRole('complementary', { name: text.filters }).getByRole('checkbox', {
          name: 'Red Tiger',
        }),
      ).toBeFocused()

      await setWindowSize(page, 768, 900)
      await expect(filterForm.opener(page)).toBeFocused()
      expect(await readFilterPresentation(page, filterForm)).toBe('closed')
    })
  })

  test.describe('address and history', { tag: [chromiumOnlyTag] }, () => {
    test('steps Back and Forward between filter changes, but not through Load More', async ({
      page,
    }) => {
      await openGamesPage(page)

      await page
        .getByRole('navigation', { name: text.categoriesLabel })
        .getByRole('link', { name: 'Jackpots', exact: true })
        .click()
      await expect(page).toHaveURL(/\?category=jackpots$/)
      await page.getByRole('button', { name: text.loadMore }).waitFor({ state: 'detached' })

      await page.goBack()
      await expect(page).toHaveURL(new RegExp(`${gamesPagePath}$`))
      expect(await tileCount(page)).toBe(20)
      await loadMore(page)
      await expect(page).toHaveURL(/\?shown=40$/)

      await page.goForward()
      await expect(page).toHaveURL(/\?category=jackpots$/)
      await expect(
        page.getByRole('link', { name: 'Jackpots', exact: true }).first(),
      ).toHaveAttribute('aria-current', 'page')
    })

    test('keeps the state after a reload', async ({ page }) => {
      await openGamesPage(page, '?suppliers=netent')
      await page
        .getByRole('navigation', { name: text.categoriesLabel })
        .getByRole('link', { name: 'Recommended', exact: true })
        .click()
      await expect(page).toHaveURL(/\?category=recommended&suppliers=netent$/)
      const address = page.url()
      const tilesBeforeReload = await tileCount(page)

      await page.reload()
      await waitForHydration(page)

      expect(page.url()).toBe(address)
      await expect(
        page
          .getByRole('navigation', { name: text.categoriesLabel })
          .getByRole('link', { name: 'Recommended', exact: true }),
      ).toHaveAttribute('aria-current', 'page')
      expect(await tileCount(page)).toBe(tilesBeforeReload)
    })

    test('keeps the filters when the language changes, in both directions', async ({ page }) => {
      await openGamesPage(page, '?category=jackpots&sort=a-z')

      await page
        .getByRole('navigation', { name: 'Language' })
        .getByRole('link', { name: /Suomi/ })
        .click()
      await expect(page).toHaveURL(/\/fi\/casino\?category=jackpots&sort=a-z$/)
      await waitForHydration(page)
      await expect(
        page.getByRole('combobox', { name: finnishDictionary.catalogue.sort }),
      ).toHaveValue('a-z')

      await page
        .getByRole('navigation', { name: 'Kieli' })
        .getByRole('link', { name: /English/ })
        .click()
      await expect(page).toHaveURL(/\/casino\?category=jackpots&sort=a-z$/)
    })

    test('opens the details of the game in the address and closes them', async ({ page }) => {
      await openGamesPage(page, '?game=blue-diamond')

      const dialog = page.getByRole('dialog', { name: 'Blue Diamond' })
      await expect(dialog).toBeVisible()
      await dialog.getByRole('button', { name: text.closeDetails }).click()
      await expect(dialog).toBeHidden()
      await expect(page).toHaveURL(new RegExp(`${gamesPagePath}$`))
    })
  })

  test.describe('with no script', { tag: [chromiumOnlyTag] }, () => {
    test.use({ javaScriptEnabled: false })

    test('serves the default page with the first 20 games', async ({ page }) => {
      await page.goto(gamesPagePath)

      expect(await tileCount(page)).toBe(20)
      await expect(page.getByText(`${totalGames} Results`).first()).toBeVisible()
    })

    for (const [language, path, count] of [
      ['en', `${gamesPagePath}?category=jackpots&sort=a-z`, '12 Results'],
      ['fi', `/fi${gamesPagePath}?category=jackpots&sort=a-z`, '12 tulosta'],
    ] as const) {
      test(`serves a deep link with filters in ${language}`, async ({ page }) => {
        await page.goto(path)

        expect(await tileCount(page)).toBe(12)
        await expect(page.getByText(count).first()).toBeVisible()
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
          'href',
          new RegExp(`${language === 'fi' ? '/fi' : ''}${gamesPagePath}$`),
        )
      })
    }

    test('links each category and each tile to an address of the Games page', async ({ page }) => {
      await page.goto(gamesPagePath)

      await page
        .getByRole('navigation', { name: text.categoriesLabel })
        .getByRole('link', { name: 'Jackpots', exact: true })
        .click()
      await expect(page).toHaveURL(/\?category=jackpots$/)
      expect(await tileCount(page)).toBe(12)
    })
  })

  test('keeps each focused category chip clear of the fade', async ({ page }) => {
    await setWindowWidth(page, 402)
    await openGamesPage(page)
    const strip = page.getByRole('navigation', { name: text.categoriesLabel })
    const chips = strip.getByRole('link')
    const count = await chips.count()

    /**
     * The rail corrects the position in the frame after the focus, so the
     * check waits for the settled state instead of reading at once. It reads
     * the end fade from the page, so a change of the fade width keeps the
     * check true to what a person sees.
     */
    async function expectClearOfFade(index: number) {
      const chip = chips.nth(index)
      await expect(chip).toBeFocused()
      await expect
        .poll(
          () =>
            chip.evaluate((element) => {
              const track = element.closest('ul')
              const fade = track?.parentElement?.querySelector(
                ':scope > span[aria-hidden="true"]:last-of-type',
              )
              if (!track || !fade) return false
              const box = element.getBoundingClientRect()
              return (
                box.left >= track.getBoundingClientRect().left - 0.5 &&
                box.right <= fade.getBoundingClientRect().left + 0.5
              )
            }),
          `chip ${index + 1} is clear of the fade`,
        )
        .toBe(true)
    }

    await chips.first().focus()
    await expectClearOfFade(0)
    for (let index = 1; index < count; index += 1) {
      await page.keyboard.press('Tab')
      await expectClearOfFade(index)
    }
  })
})
