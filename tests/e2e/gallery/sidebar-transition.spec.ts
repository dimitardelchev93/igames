import { expect, test, type Page } from '@playwright/test'
import { compileString } from 'sass'

import { layoutSlotAttribute } from '../../../src/config/layoutSlots'
import { defaultSassFolder } from '../../helpers/breakpoints'
import { measureGrid } from '../../helpers/grid'
import { setWindowWidth } from '../../helpers/layout'
import { openPageLayoutDemo, readSlotBoxes } from '../../helpers/page-layout'
import { checkWithEachScrollbar } from '../../helpers/scrollbars'
import { ownViewportTag } from '../../helpers/tags'

/**
 * The content column widths around the filters-sidebar breakpoint at 1044 px
 * and up to the full 1280 px column.
 */
const targetContentWidths = [1043, 1044, 1045, 1162, 1280] as const

const sidebarStart = { content: 1044, sidebar: 224, gap: 24 } as const
const sidebarEnd = { content: 1280, sidebar: 271.21, gap: 40 } as const

const tolerance = 0.5

/**
 * The largest change of the sidebar width for one px of window width. The
 * sidebar grows by about 0.2 px for each px of content, so a larger step is
 * a jump.
 */
const largestSidebarStep = 0.5

const resultsGridSelector = '[data-probe="results-grid"]'
const resultsCardCount = 10

/**
 * A grid of cards in the results slot with the real column breakpoints of
 * the game grid, until the catalogue task adds the real grid.
 */
const resultsGridCss = compileString(
  `@use 'breakpoints';
   [data-probe='results-grid'] {
     display: grid;
     grid-template-columns: repeat(2, minmax(0, 1fr));
     gap: 16px;
     @include breakpoints.container-up(grid-3-columns) {
       grid-template-columns: repeat(3, minmax(0, 1fr));
     }
     @include breakpoints.container-up(grid-4-columns) {
       grid-template-columns: repeat(4, minmax(0, 1fr));
     }
     @include breakpoints.container-up(grid-5-columns) {
       grid-template-columns: repeat(5, minmax(0, 1fr));
     }
   }
   [data-probe='results-card'] {
     aspect-ratio: 178.72 / 236.13;
   }`,
  { loadPaths: [defaultSassFolder], style: 'expanded' },
).css

async function openFrameWithResultsGrid(page: Page) {
  await openPageLayoutDemo(page)
  await page.evaluate(
    ({ css, attribute, cardCount }) => {
      const style = document.createElement('style')
      style.textContent = css
      document.head.append(style)
      const grid = document.createElement('div')
      grid.dataset.probe = 'results-grid'
      for (let index = 0; index < cardCount; index += 1) {
        const card = document.createElement('div')
        card.dataset.probe = 'results-card'
        grid.append(card)
      }
      document.querySelector(`[${attribute}="results"]`)?.prepend(grid)
    },
    { css: resultsGridCss, attribute: layoutSlotAttribute, cardCount: resultsCardCount },
  )
}

type FrameMeasure = Readonly<{
  windowWidth: number
  content: number
  sidebar: number | null
  gap: number | null
  results: number
  columns: number
}>

async function measureFrame(page: Page, windowWidth: number): Promise<FrameMeasure> {
  await setWindowWidth(page, windowWidth)
  const boxes = await readSlotBoxes(page)
  const content = boxes.catalogue?.width ?? Number.NaN
  const results = boxes.results
  const sidebar = boxes.sidebar
  return {
    windowWidth,
    content,
    sidebar: sidebar ? sidebar.width : null,
    gap: sidebar && results ? results.x - sidebar.x - sidebar.width : null,
    results: results?.width ?? Number.NaN,
    columns: (await measureGrid(page, resultsGridSelector))?.columns ?? 0,
  }
}

/**
 * The size between the sidebar start and end values, on a straight line of
 * the content width, as the reference gives it.
 */
function expectedBetween(content: number, start: number, end: number): number {
  const share = (content - sidebarStart.content) / (sidebarEnd.content - sidebarStart.content)
  return start + (end - start) * Math.min(1, Math.max(0, share))
}

/**
 * The faults of one measure: the sidebar shows exactly from the breakpoint,
 * its width and gap grow on the reference line, the results take the rest of
 * the column, and the grid has five columns.
 */
function findFrameFaults(measure: FrameMeasure): string[] {
  const { windowWidth, content, sidebar, gap, results, columns } = measure
  const at = `window ${windowWidth}, content ${content.toFixed(2)}`
  const faults: string[] = []
  if (columns !== 5) {
    faults.push(`${at}: ${columns} columns`)
  }
  if (content < sidebarStart.content) {
    if (sidebar !== null) {
      faults.push(`${at}: a sidebar below the breakpoint`)
    }
    if (Math.abs(results - content) > tolerance) {
      faults.push(`${at}: results ${results} in a ${content} column without a sidebar`)
    }
    return faults
  }
  if (sidebar === null || gap === null) {
    return [...faults, `${at}: no sidebar from the breakpoint`]
  }
  const expectedSidebar = expectedBetween(content, sidebarStart.sidebar, sidebarEnd.sidebar)
  const expectedGap = expectedBetween(content, sidebarStart.gap, sidebarEnd.gap)
  if (Math.abs(sidebar - expectedSidebar) > tolerance) {
    faults.push(`${at}: sidebar ${sidebar}, expected ${expectedSidebar.toFixed(2)}`)
  }
  if (Math.abs(gap - expectedGap) > tolerance) {
    faults.push(`${at}: gap ${gap}, expected ${expectedGap.toFixed(2)}`)
  }
  if (Math.abs(results - (content - sidebar - gap)) > tolerance) {
    faults.push(`${at}: results ${results} do not fill the rest of the column`)
  }
  return faults
}

/**
 * The smallest window width whose content column is at least `content`
 * px wide. The column grows by a little less than one px for each px of
 * window width, so the result is less than one px wider.
 */
async function findWindowFor(page: Page, content: number, from: number): Promise<number> {
  let width = from
  while ((await measureFrame(page, width)).content >= content) {
    width -= 1
  }
  while ((await measureFrame(page, width)).content < content) {
    width += 1
  }
  return width
}

type Sweep = Readonly<{
  targets: FrameMeasure[]
  up: FrameMeasure[]
  down: FrameMeasure[]
}>

/**
 * Each window width in the first px after the 1043 px target, where the
 * sidebar shows, and then each fourth one up to the 1280 px target.
 */
const denseSteps = 8
const sparseStep = 4

/**
 * Measures the frame at each target content width, then at the sweep
 * widths from the 1043 px target to the 1280 px target, first while the
 * window grows and then while it shrinks.
 */
async function sweepTransition(page: Page): Promise<Sweep> {
  const scrollbar = await page.evaluate(
    () => window.innerWidth - document.documentElement.clientWidth,
  )
  const windows: number[] = []
  for (const content of targetContentWidths) {
    windows.push(await findWindowFor(page, content, content + 56 + scrollbar))
  }
  const first = windows[0] ?? 0
  const last = windows.at(-1) ?? 0
  const sweepWidths = [
    ...new Set([
      ...Array.from({ length: denseSteps }, (_, index) => first + index),
      ...Array.from(
        { length: Math.floor((last - first) / sparseStep) + 1 },
        (_, index) => first + index * sparseStep,
      ),
      ...windows,
    ]),
  ].sort((left, right) => left - right)

  const up: FrameMeasure[] = []
  for (const width of sweepWidths) {
    up.push(await measureFrame(page, width))
  }
  const down: FrameMeasure[] = []
  for (const width of [...sweepWidths].reverse()) {
    down.push(await measureFrame(page, width))
  }
  const targets: FrameMeasure[] = []
  for (const width of windows) {
    targets.push(await measureFrame(page, width))
  }
  return { targets, up, down }
}

function findSweepFaults({ targets, up, down }: Sweep): string[] {
  const faults = [...targets, ...up, ...down].flatMap(findFrameFaults)
  for (const [index, measure] of up.entries()) {
    const previous = up[index - 1]
    if (!previous || previous.sidebar === null || measure.sidebar === null) {
      continue
    }
    const step = (measure.sidebar - previous.sidebar) / (measure.windowWidth - previous.windowWidth)
    if (step < 0 || step > largestSidebarStep) {
      faults.push(
        `window ${measure.windowWidth}: the sidebar changes by ${step.toFixed(2)} px for each px`,
      )
    }
  }
  const upByWidth = new Map(up.map((measure) => [measure.windowWidth, measure]))
  for (const measure of down) {
    const grown = upByWidth.get(measure.windowWidth)
    if (grown && JSON.stringify(grown) !== JSON.stringify(measure)) {
      faults.push(`window ${measure.windowWidth}: the shrinking window gives another layout`)
    }
  }
  return faults
}

/**
 * The sizes at a reference content width. A window width is a whole px, so
 * the measured column can be up to one px wider than the reference width;
 * each size may differ by that part too.
 */
function expectReferenceSizes(
  measure: FrameMeasure | undefined,
  reference: Readonly<{ content: number; sidebar: number; gap: number }>,
  results: number,
) {
  const allowed = tolerance + Math.max(0, (measure?.content ?? 0) - reference.content)
  const name = `at content ${measure?.content}`
  expect(
    Math.abs((measure?.sidebar ?? 0) - reference.sidebar),
    `sidebar ${name}`,
  ).toBeLessThanOrEqual(allowed)
  expect(Math.abs((measure?.gap ?? 0) - reference.gap), `gap ${name}`).toBeLessThanOrEqual(allowed)
  expect(Math.abs((measure?.results ?? 0) - results), `results ${name}`).toBeLessThanOrEqual(
    allowed,
  )
}

test.describe('Filters sidebar transition', { tag: [ownViewportTag] }, () => {
  test('grows smoothly from 1043 to 1280 px of content with five columns, in both directions and with each scrollbar', async ({
    playwright,
    browserName,
    baseURL,
  }, testInfo) => {
    test.slow(true, 'It measures each window width twice, with each kind of scrollbar')
    const checks = await checkWithEachScrollbar(
      playwright[browserName],
      { baseURL: baseURL ?? '', width: 1100, height: 900 },
      sweepTransition,
      openFrameWithResultsGrid,
    )
    for (const { kind, shown, windowWidth, usableWidth } of checks) {
      testInfo.annotations.push({
        type: `${kind} scrollbar`,
        description: shown
          ? `shown: window ${windowWidth} px, usable ${usableWidth} px`
          : `${browserName} cannot show it`,
      })
    }

    const shownChecks = checks.filter(({ shown }) => shown)
    expect(shownChecks.length).toBeGreaterThan(0)
    for (const { kind, result } of shownChecks) {
      const sweep = result as Sweep
      expect(findSweepFaults(sweep), `faults with a ${kind} scrollbar`).toEqual([])
      expect(
        sweep.targets.map(({ content }) => Math.floor(content)),
        `content widths with a ${kind} scrollbar`,
      ).toEqual([...targetContentWidths])

      for (const measure of sweep.targets) {
        testInfo.annotations.push({
          type: `${kind} scrollbar, window ${measure.windowWidth}`,
          description: JSON.stringify(measure),
        })
      }
      const [, atStart, , , atEnd] = sweep.targets
      expectReferenceSizes(atStart, sidebarStart, 796)
      expectReferenceSizes(atEnd, sidebarEnd, 968.79)
    }
  })
})
