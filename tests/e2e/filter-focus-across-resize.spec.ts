import { expect, test, type Locator, type Page } from '@playwright/test'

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

type ScrollRun = Readonly<{
  startY: number
  endY: number
  requested: number
  movesBack: readonly number[]
  heightBackInMomentum: boolean
}>

/**
 * Scrolls the page one step of whole pixels in each animation frame, as a
 * finger drag and the momentum after it, while the test changes the window
 * height as a phone browser does when it hides or shows its bars. The drag
 * goes on until the height has changed and for some frames more, then the
 * page publishes `scrollPhase = 'momentum'`. The momentum keeps a speed
 * until the height is back, then slows to a stop. The run returns the
 * distance that the steps asked for and each move back that a step found.
 */
function startScrollWithMomentum(page: Page, direction: 1 | -1): Promise<ScrollRun> {
  return page.evaluate(
    (sign) =>
      new Promise<ScrollRun>((resolve) => {
        const dragSpeed = 12
        const momentumFloor = 6
        const framesAfterChange = 10
        const frameLimit = 900
        const startHeight = window.innerHeight
        const startY = Math.round(window.scrollY)
        const movesBack: number[] = []
        let lastY = startY
        let requested = 0
        let speed = dragSpeed
        let frame = 0
        let changedAtFrame = -1
        let inMomentum = false
        let heightBackInMomentum = false
        Object.assign(window, { scrollPhase: 'drag' })

        function step() {
          frame += 1
          const y = Math.round(window.scrollY)
          if ((y - lastY) * sign < 0) movesBack.push(y - lastY)
          const heightChanged = window.innerHeight !== startHeight
          if (!inMomentum) {
            if (heightChanged && changedAtFrame < 0) changedAtFrame = frame
            if (changedAtFrame > 0 && frame - changedAtFrame >= framesAfterChange) {
              inMomentum = true
              Object.assign(window, { scrollPhase: 'momentum' })
            }
          } else {
            if (!heightChanged) heightBackInMomentum = true
            const floor = heightBackInMomentum ? 0 : momentumFloor
            if (frame % 3 === 0) speed = Math.max(floor, speed - 1)
          }
          if (speed === 0 || frame >= frameLimit) {
            resolve({ startY, endY: y, requested, movesBack, heightBackInMomentum })
            return
          }
          window.scrollBy(0, sign * speed)
          requested += sign * speed
          lastY = Math.round(window.scrollY)
          requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      }),
    direction,
  )
}

/**
 * Holds back each resize event of the window while `holdResize` is true,
 * as WebKit does when it lays out the page at a new window height before it
 * sends the resize event. `releaseResize` sends the event that was held
 * back. Call it before the page loads, so its listener runs first.
 */
async function holdBackResizeEvents(page: Page) {
  await page.addInitScript(() => {
    window.addEventListener(
      'resize',
      (event) => {
        if (event.isTrusted && Reflect.get(window, 'holdResize') === true) {
          event.stopImmediatePropagation()
        }
      },
      { capture: true },
    )
  })
}

async function releaseResize(page: Page) {
  await page.evaluate(() => {
    Object.assign(window, { holdResize: false })
    window.dispatchEvent(new Event('resize'))
  })
}

async function waitForFrames(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      }),
  )
}

async function scrollTileNearTop(tile: Locator) {
  await tile.evaluate((element) =>
    window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - 50),
  )
}

async function waitForScrollPhase(page: Page, phase: 'drag' | 'momentum') {
  await page.waitForFunction((name) => Reflect.get(window, 'scrollPhase') === name, phase)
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

  test('a height change while the page scrolls and slows down never holds or moves it back', async ({
    page,
  }) => {
    await countScriptScrolls(page)
    await setWindowSize(page, 402, windowHeight)
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    const runs = [
      { name: 'down from the top', direction: 1, startY: 0, changedHeight: 780 },
      { name: 'up from the grid', direction: -1, startY: 2000, changedHeight: 960 },
    ] as const

    for (const { name, direction, startY, changedHeight } of runs) {
      await page.evaluate((top) => window.scrollTo(0, top), startY)
      await resetScriptScrolls(page)

      const run = startScrollWithMomentum(page, direction)
      await waitForScrollPhase(page, 'drag')
      await setWindowSize(page, 402, changedHeight)
      await waitForScrollPhase(page, 'momentum')
      await setWindowSize(page, 402, windowHeight)
      const { startY: fromY, endY, requested, movesBack, heightBackInMomentum } = await run

      expect(heightBackInMomentum, `${name}: the height came back during the momentum`).toBe(true)
      expect(movesBack, `${name}: moves back`).toEqual([])
      expect(endY - fromY, `${name}: the distance of the scroll`).toBe(requested)
      expect(await readScriptScrolls(page), `${name}: page scrolls by the page code`).toBe(0)
    }
  })

  test('a scroll that ends before a late height change keeps its place at a later width change', async ({
    page,
  }) => {
    await holdBackResizeEvents(page)
    await setWindowSize(page, 402, windowHeight)
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    const tiles = page.locator('[data-game-id]')
    await scrollTileNearTop(tiles.nth(3))
    await waitForFrames(page)

    await page.evaluate(() => Object.assign(window, { holdResize: true }))
    await setWindowSize(page, 402, 780)
    const endTile = tiles.nth(15)
    await scrollTileNearTop(endTile)
    await waitForFrames(page)
    await releaseResize(page)
    await waitForFrames(page)

    await setWindowSize(page, 780, 402)
    await expect(endTile, 'the tile at the end of the scroll after the rotation').toBeInViewport()
  })
})
