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
import { checkWithEachScrollbar } from '../helpers/scrollbars'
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

/**
 * The Load More box: its offsets from the panel and from the first card, its
 * height, the room between its label and each outer edge, and whether its
 * label is cut.
 */
async function readLoadMoreBox(page: Page) {
  return page.locator('[data-layout-slot="loadMore"] button').evaluate((element) => {
    const panel = element.parentElement?.getBoundingClientRect()
    const firstCard = document.querySelector('[data-game-id]')?.getBoundingClientRect()
    const own = element.getBoundingClientRect()
    const label = document.createRange()
    label.selectNodeContents(element)
    const text = label.getBoundingClientRect()
    return {
      fromPanel: own.left - (panel?.left ?? 0),
      fromCard: own.left - (firstCard?.left ?? 0),
      height: own.height,
      labelRoom: [text.left - own.left, own.right - text.right],
      clipped: element.scrollWidth > element.clientWidth,
    }
  })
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

    for (const [index, breakpoint] of gridBreakpoints.entries()) {
      const previousBreakpoint = gridBreakpoints[index - 1]
      const previousColumns = previousBreakpoint ? expectedColumns(previousBreakpoint.width) : 2

      test(`changes the column count at one window width for the ${breakpoint.name} breakpoint, in both directions`, async ({
        page,
      }) => {
        await setWindowWidth(page, 1024)
        await openGamesPage(page)
        const columns = async () => (await measureGrid(page, gridSelector))?.columns ?? 0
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
      })
    }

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

  test.describe('details of the reference at 1600 px', { tag: [ownViewportTag] }, () => {
    test.beforeEach(async ({ page }) => {
      await setWindowWidth(page, 1600)
    })

    test('insets the tile art 2.23 px inside the 1 px border, with 12 px corners', async ({
      page,
    }) => {
      await openGamesPage(page)
      const tile = await page
        .locator(`${resultsSlot} [data-game-id]`)
        .first()
        .evaluate((element) => {
          const art = element.firstElementChild
          if (!(art instanceof HTMLElement)) return null
          const outer = element.getBoundingClientRect()
          const inner = art.getBoundingClientRect()
          return {
            inset: [inner.left - outer.left, inner.top - outer.top, outer.right - inner.right],
            size: [outer.width, outer.height],
            corner: getComputedStyle(art).borderTopLeftRadius,
            clips: getComputedStyle(art).overflow,
          }
        })
      expect(tile).not.toBeNull()
      for (const inset of tile?.inset ?? []) expect(inset).toBeCloseTo(3.23, 1)
      expect(tile?.size[0]).toBeCloseTo(178.72, 1)
      expect(tile?.size[1]).toBeCloseTo(236.13, 1)
      expect(tile?.corner).toBe('12px')
      expect(tile?.clips).toBe('hidden')
    })

    test('ends the category fade 2 px before the next control at the end of the row', async ({
      page,
    }) => {
      await openGamesPage(page)
      const rail = page
        .getByRole('navigation', { name: text.categoriesLabel })
        .locator('[data-fade]')
      await expect(rail.locator('button:not([hidden])')).toHaveCount(1)
      const parts = await rail.evaluate((element) => {
        const row = element.getBoundingClientRect()
        const fade = element.querySelector(':scope > span:last-of-type')
        const control = element.querySelector('button:not([hidden])')
        if (!fade || !control) return null
        const fadeBox = fade.getBoundingClientRect()
        const controlBox = control.getBoundingClientRect()
        return {
          fadeStart: fadeBox.left - row.left,
          fadeEnd: row.right - fadeBox.right,
          controlStart: controlBox.left - row.left,
          controlEnd: row.right - controlBox.right,
          layers: getComputedStyle(fade).backgroundImage.match(/linear-gradient/g)?.length ?? 0,
        }
      })
      expect(parts).not.toBeNull()
      expect(parts?.fadeStart).toBeCloseTo(1151, 0)
      expect(parts?.fadeEnd).toBeCloseTo(0, 0)
      expect(parts?.controlStart).toBeCloseTo(1244, 0)
      expect(parts?.controlEnd).toBeCloseTo(0, 0)
      expect(parts?.layers).toBe(2)
    })

    test('shows 12 of the 17 suppliers, hides the scrollbar at rest and reaches the last one by keyboard', async ({
      page,
    }) => {
      await openGamesPage(page)
      const list = page.getByRole('group', { name: text.suppliers }).getByRole('list')
      const options = list.getByRole('checkbox')
      await expect(options).toHaveCount(17)
      const visibleNames = await list.evaluate((element) => {
        const area = element.getBoundingClientRect()
        return [...element.querySelectorAll('label')].filter((label) => {
          const name = document.createRange()
          name.selectNodeContents(label)
          const box = name.getBoundingClientRect()
          return box.top >= area.top - 0.5 && box.bottom <= area.bottom + 0.5
        }).length
      })
      expect(visibleNames).toBe(12)
      expect(await list.evaluate((element) => getComputedStyle(element).maskImage)).toBe('none')

      await options.first().focus()
      for (let index = 1; index < 17; index += 1) await page.keyboard.press('Tab')
      await expect(options.last()).toBeFocused()
      await expect
        .poll(() =>
          options.last().evaluate((element) => {
            const area = element.closest('ul')?.getBoundingClientRect()
            const box = element.getBoundingClientRect()
            return area !== undefined && box.top >= area.top && box.bottom <= area.bottom
          }),
        )
        .toBe(true)
    })

    test('takes no width for a scrollbar in the supplier list with each kind of scrollbar', async ({
      playwright,
      browserName,
      baseURL,
    }, testInfo) => {
      const checks = await checkWithEachScrollbar(
        playwright[browserName],
        { baseURL: baseURL ?? '', width: 1600, height: 900 },
        (page) =>
          page
            .getByRole('group', { name: text.suppliers })
            .getByRole('list')
            .evaluate((element) =>
              element instanceof HTMLElement ? element.offsetWidth - element.clientWidth : -1,
            ),
        (page) => openGamesPage(page),
      )
      for (const { kind, shown } of checks) {
        testInfo.annotations.push({
          type: `${kind} scrollbar`,
          description: shown ? 'shown' : `${browserName} cannot show it`,
        })
      }
      const shownChecks = checks.filter(({ shown }) => shown)
      expect(shownChecks.length).toBeGreaterThan(0)
      expect(shownChecks.map(({ result }) => result)).toEqual(shownChecks.map(() => 0))
    })

    test('gives the sort order of the sidebar the 240 px reference width at its left edge', async ({
      page,
    }) => {
      await openGamesPage(page)
      const sidebar = page.getByRole('complementary', { name: text.filters })
      const [sort, suppliers] = await Promise.all([
        sidebar.getByRole('combobox', { name: text.sort }).boundingBox(),
        sidebar.getByRole('group', { name: text.suppliers }).boundingBox(),
      ])
      expect(sort?.width).toBeCloseTo(240, 1)
      expect(sort?.height).toBe(42)
      expect(sort?.x).toBeCloseTo(suppliers?.x ?? 0, 1)
    })

    test('draws the heading underline 4 px below the title, at its own size, as a decoration', async ({
      page,
    }) => {
      await openGamesPage(page)
      const heading = page.getByRole('heading', { level: 1 })
      const underline = page.locator('h1 + img')
      await expect(underline).toHaveAttribute('alt', '')
      await expect(underline).toHaveJSProperty('complete', true)
      const [title, stroke] = await Promise.all([heading.boundingBox(), underline.boundingBox()])
      expect(stroke?.width).toBeCloseTo(155, 1)
      expect(stroke?.height).toBeCloseTo(13, 1)
      expect(stroke?.x).toBeCloseTo(title?.x ?? 0, 1)
      expect((stroke?.y ?? 0) - ((title?.y ?? 0) + (title?.height ?? 0))).toBeCloseTo(4, 1)

      const [slot, results] = await Promise.all([
        page.locator('[data-layout-slot="heading"]').boundingBox(),
        page.locator(resultsSlot).boundingBox(),
      ])
      expect((title?.x ?? 0) - (slot?.x ?? 0)).toBeCloseTo(10, 1)
      expect((title?.y ?? 0) - (slot?.y ?? 0)).toBeCloseTo(10, 1)
      expect((results?.y ?? 0) - ((stroke?.y ?? 0) + (stroke?.height ?? 0))).toBeCloseTo(50, 0)
    })

    test('puts Load More on the left edge of the first card, with the reference padding', async ({
      page,
    }) => {
      await openGamesPage(page)
      const english = await readLoadMoreBox(page)
      await openGamesPage(page, '', 'fi')
      const finnish = await readLoadMoreBox(page)

      for (const box of [english, finnish]) {
        expect(box.fromPanel).toBeCloseTo(12, 1)
        expect(box.fromCard).toBeCloseTo(0, 1)
        expect(box.height).toBe(40)
        expect(box.clipped).toBe(false)
        for (const room of box.labelRoom) expect(room).toBeCloseTo(20, 0)
      }
    })
  })

  test('keeps the narrow category fade below the sidebar layout', async ({ page }) => {
    await setWindowWidth(page, 360)
    await openGamesPage(page)
    const strip = page.getByRole('navigation', { name: text.categoriesLabel })
    const chips = strip.getByRole('link')
    const count = await chips.count()
    const fadeWidth = await strip
      .locator('[data-fade] > span[aria-hidden="true"]:last-of-type')
      .evaluate((fade) => fade.getBoundingClientRect().width)
    expect(fadeWidth).toBeCloseTo(59, 1)

    /**
     * The scroll position is a whole pixel and a chip edge is not, so at the
     * end of the row the last chip can end up to 1 px past the fade start.
     */
    const roundingRoom = 1
    await chips.first().focus()
    for (let index = 1; index < count; index += 1) {
      await page.keyboard.press('Tab')
      const chip = chips.nth(index)
      await expect(chip).toBeFocused()
      await expect
        .poll(
          () =>
            chip.evaluate((element, room) => {
              const fade = element
                .closest('[data-fade]')
                ?.querySelector(':scope > span[aria-hidden="true"]:last-of-type')
              return fade
                ? element.getBoundingClientRect().right <= fade.getBoundingClientRect().left + room
                : false
            }, roundingRoom),
          `chip ${index + 1} ends before the fade`,
        )
        .toBe(true)
    }
  })

  test('starts the title on the edge of the content where the sidebar is absent', async ({
    page,
  }) => {
    for (const width of [402, 280]) {
      await setWindowWidth(page, width)
      await openGamesPage(page)
      const [title, stroke, filtersButton] = await Promise.all([
        page.getByRole('heading', { level: 1 }).boundingBox(),
        page.locator('h1 + img').boundingBox(),
        filterForm.opener(page).boundingBox(),
      ])
      expect(title?.x, `${width} px`).toBeCloseTo(filtersButton?.x ?? 0, 1)
      expect(stroke?.x, `${width} px`).toBeCloseTo(filtersButton?.x ?? 0, 1)
    }
  })

  test('gives the Filters and Sort controls of the toolbar the 42 px field height', async ({
    page,
  }) => {
    await setWindowWidth(page, 402)
    await openGamesPage(page)
    const filtersButton = filterForm.opener(page)
    const sort = page.getByRole('combobox', { name: text.sort })
    for (const control of [filtersButton, sort]) {
      expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(42)
    }
    await setRootFontSize(page, '200%')
    expect((await filtersButton.boundingBox())?.height).toBeGreaterThan(42)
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
