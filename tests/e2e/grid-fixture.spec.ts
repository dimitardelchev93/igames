import { expect, test, type Page } from '@playwright/test'

import { measureGrid } from '../helpers/grid'
import { addGridFixture, gridFixture, gridFixtureContainers } from '../helpers/grid-fixture'
import { setWindowWidth } from '../helpers/layout'
import { gamesPagePath } from '../helpers/routes'
import { checkWithEachScrollbar } from '../helpers/scrollbars'
import { planSweep } from '../helpers/sweep-widths'
import { fullRunTag, ownViewportTag } from '../helpers/tags'

async function readColumnsAndSidebar(page: Page) {
  const grid = await measureGrid(page, gridFixture.grid)
  const sidebarShown = await page
    .locator('[data-fixture="sidebar"]')
    .evaluate((element) => getComputedStyle(element).display !== 'none')
  return { columns: grid?.columns, sidebar: sidebarShown }
}

async function openFixture(page: Page) {
  await page.goto(gamesPagePath)
  await addGridFixture(page)
}

/**
 * The column counts that the owner approved for the catalogue, at fixed
 * window widths. They are true with each scrollbar type.
 */
const approvedColumns = [
  { width: 280, columns: 2, sidebar: false },
  { width: 402, columns: 2, sidebar: false },
  { width: 480, columns: 2, sidebar: false },
  { width: 550, columns: 3, sidebar: false },
  { width: 600, columns: 4, sidebar: false },
  { width: 768, columns: 4, sidebar: false },
  { width: 820, columns: 4, sidebar: false },
  { width: 1024, columns: 5, sidebar: false },
  { width: 1180, columns: 5, sidebar: true },
  { width: 1600, columns: 5, sidebar: true },
] as const

test.describe('Grid helpers on a catalogue fixture', { tag: [ownViewportTag, fullRunTag] }, () => {
  test('shows the approved column counts at fixed widths', async ({ page }) => {
    await openFixture(page)
    const measured = []

    for (const { width } of approvedColumns) {
      await setWindowWidth(page, width)
      measured.push({ width, ...(await readColumnsAndSidebar(page)) })
    }

    expect(measured).toEqual(approvedColumns)
  })

  test('measures card size, gaps, clipping and overlap', async ({ page }) => {
    await openFixture(page)
    const ratio = 236.13 / 178.72

    await setWindowWidth(page, 402)
    const phone = await measureGrid(page, gridFixture.grid)
    expect(phone).toMatchObject({
      columns: 2,
      rows: 10,
      panelWidth: 370,
      clipped: [],
      overlapping: [],
    })
    expect(phone?.columnGap).toBeCloseTo(16, 1)
    expect(phone?.rowGap).toBeCloseTo(16, 1)
    expect(phone?.cardWidth).toBeCloseTo(177, 1)
    expect(phone?.cardHeight).toBeCloseTo(177 * ratio, 0)

    await setWindowWidth(page, 1600)
    const desktop = await measureGrid(page, gridFixture.grid)
    expect(desktop).toMatchObject({
      columns: 5,
      rows: 4,
      panelWidth: 1032,
      clipped: [],
      overlapping: [],
    })
    expect(desktop?.columnGap).toBeCloseTo(16, 1)
    expect(desktop?.rowGap).toBeCloseTo(16, 1)
    expect(desktop?.cardWidth).toBeCloseTo(193.6, 1)
    expect(desktop?.cardHeight).toBeCloseTo(193.6 * ratio, 0)

    await setWindowWidth(page, 402)
    await page.locator(`${gridFixture.grid} > :nth-child(3)`).evaluate((card) => {
      ;(card as HTMLElement).style.inlineSize = '500px'
    })
    expect(await measureGrid(page, gridFixture.grid)).toMatchObject({
      clipped: ['card 3'],
      overlapping: ['card 3 and card 4'],
    })
  })

  /**
   * The window widths of the owner decision on the catalogue columns, with
   * an overlay scrollbar: 483, 578, 827 and 1100 px.
   */
  test('never shows fewer columns while the window grows', async ({ page }) => {
    await openFixture(page)
    const plan = await planSweep(page, { requiredContainers: gridFixtureContainers })
    expect(plan.missingComponents).toEqual([])
    expect(
      plan.crossings.map(({ breakpoint, direction, windowWidth }) => ({
        breakpoint,
        direction,
        windowWidth,
      })),
    ).toEqual([
      { breakpoint: 'grid-3-columns', direction: 'up', windowWidth: 483 },
      { breakpoint: 'grid-4-columns', direction: 'up', windowWidth: 578 },
      { breakpoint: 'grid-5-columns', direction: 'up', windowWidth: 827 },
      { breakpoint: 'filters-sidebar', direction: 'up', windowWidth: 1100 },
    ])
    const gridCrossings = plan.crossings.filter(({ container }) => container === 'game-grid')
    expect(gridCrossings.map(({ direction }) => direction)).toEqual(gridCrossings.map(() => 'up'))

    const counts: number[] = []
    for (const width of plan.widths) {
      await setWindowWidth(page, width)
      counts.push((await measureGrid(page, gridFixture.grid))?.columns ?? 0)
    }

    const decreases = counts.flatMap((count, index) =>
      index > 0 && count < (counts[index - 1] ?? 0) ? [plan.widths[index]] : [],
    )
    expect(decreases).toEqual([])
    expect(new Set(counts)).toEqual(new Set([2, 3, 4, 5]))
  })

  test('shows four columns at a 600 px window with a classic and an overlay scrollbar', async ({
    playwright,
    browserName,
    baseURL,
  }, testInfo) => {
    const checks = await checkWithEachScrollbar(
      playwright[browserName],
      { baseURL: baseURL ?? '', width: 600, height: 900 },
      async (page) => (await measureGrid(page, gridFixture.grid))?.columns,
      openFixture,
    )
    for (const { kind, shown, windowWidth, usableWidth } of checks) {
      testInfo.annotations.push({
        type: `${kind} scrollbar`,
        description: shown
          ? `window ${windowWidth} px, usable ${usableWidth} px`
          : `${browserName} cannot show it (window ${windowWidth} px, usable ${usableWidth} px)`,
      })
    }

    const shownChecks = checks.filter(({ shown }) => shown)
    expect(shownChecks.length).toBeGreaterThan(0)
    expect(shownChecks.map(({ result }) => result)).toEqual(shownChecks.map(() => 4))
  })
})
