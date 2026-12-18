import { expect, test } from '@playwright/test'

import { decorationAttribute } from '../../../src/config/layoutAttributes'
import { layoutSlotAttribute } from '../../../src/config/layoutSlots'
import { findAccessibilityViolations } from '../../helpers/accessibility'
import { openGallery } from '../../helpers/gallery'
import { readContainerBreakpoints } from '../../helpers/breakpoints'
import { findContainerCrossings } from '../../helpers/container-probe'
import { findLayoutFaults, setWindowWidth } from '../../helpers/layout'
import {
  findOrderFaults,
  findPageEndFault,
  measuredRegions,
  type MeasuredSlot,
  openPageLayoutDemo,
  readClientWidth,
  readInnerColumn,
  readSlotBoxes,
  type SlotBox,
} from '../../helpers/page-layout'
import { supportedWidthRange, testWidths } from '../../helpers/widths'

/**
 * The boxes of the 1600 px reference frame, written by hand. The providers
 * panel uses the content column and starts where the footer area starts.
 */
const referenceBoxes: Readonly<Partial<Record<MeasuredSlot, Omit<SlotBox, 'height'>>>> = {
  header: { x: 0, y: 0, width: 1600 },
  promotions: { x: 0, y: 132.8, width: 1600 },
  categories: { x: 160, y: 420.09, width: 1280 },
  catalogue: { x: 160, y: 489.08, width: 1280 },
  heading: { x: 160, y: 513.08, width: 1280 },
  sidebar: { x: 160, y: 641.8, width: 271.21 },
  results: { x: 471.21, y: 641.8, width: 968.79 },
  loadMore: { x: 471.21, y: 1709.93, width: 968.79 },
  article: { x: 0, y: 1770.08, width: 1600 },
  providers: { x: 160, y: 2383.08, width: 1280 },
  footer: { x: 0, y: 2652.08, width: 1600 },
}

const catalogueOrder: readonly MeasuredSlot[] = ['heading', 'results', 'loadMore']

function findFiltersSidebar() {
  const breakpoint = readContainerBreakpoints().find(({ name }) => name === 'filters-sidebar')
  if (!breakpoint) {
    throw new Error('The breakpoint list has no filters-sidebar breakpoint')
  }
  return breakpoint
}

test.describe('Page layout', () => {
  test('places each region at its reference position at 1600 px', async ({ page }) => {
    await setWindowWidth(page, 1600)
    await openPageLayoutDemo(page)
    expect(await readClientWidth(page)).toBe(1600)
    const boxes = await readSlotBoxes(page)

    for (const [name, expected] of Object.entries(referenceBoxes)) {
      const box = boxes[name as MeasuredSlot]
      expect(box, name).toBeDefined()
      expect(Math.abs((box?.x ?? Number.NaN) - expected.x), `${name} x`).toBeLessThanOrEqual(0.5)
      expect(Math.abs((box?.y ?? Number.NaN) - expected.y), `${name} y`).toBeLessThanOrEqual(0.5)
      expect(
        Math.abs((box?.width ?? Number.NaN) - expected.width),
        `${name} width`,
      ).toBeLessThanOrEqual(0.5)
    }
    for (const slot of ['header', 'article', 'footer'] as const) {
      const column = await readInnerColumn(page, slot)
      expect(Math.abs(column.x - 160), `${slot} column x`).toBeLessThanOrEqual(0.5)
      expect(Math.abs(column.width - 1280), `${slot} column width`).toBeLessThanOrEqual(0.5)
    }
  })

  test('keeps the regions in order and inside the window from 280 px to 3840 px', async ({
    page,
  }) => {
    await openPageLayoutDemo(page)
    const faults: string[] = []

    for (const width of testWidths) {
      await setWindowWidth(page, width)
      const boxes = await readSlotBoxes(page)
      const clientWidth = await readClientWidth(page)
      for (const fault of [
        ...findOrderFaults(boxes, measuredRegions, clientWidth),
        ...findOrderFaults(boxes, catalogueOrder, clientWidth),
        ...(await findLayoutFaults(page, 'body')),
        ...[await findPageEndFault(page)].filter((fault) => fault !== null),
      ]) {
        faults.push(`${width}: ${fault}`)
      }
    }

    expect(faults).toEqual([])
  })

  test('shows the sidebar column exactly from the filters-sidebar breakpoint', async ({ page }) => {
    await openPageLayoutDemo(page)
    const crossings = await findContainerCrossings(
      page,
      [{ breakpoint: findFiltersSidebar(), component: `[${layoutSlotAttribute}="results"]` }],
      { range: supportedWidthRange, mediaWidths: [] },
    )
    expect(crossings.map(({ direction }) => direction)).toEqual(['up'])
    const at = crossings[0]?.windowWidth ?? 0
    const below = at - 1

    await setWindowWidth(page, below)
    const narrow = await readSlotBoxes(page)
    expect(narrow.sidebar).toBeUndefined()
    expect(narrow.results?.x).toBe(narrow.catalogue?.x)
    expect(narrow.results?.width).toBe(narrow.catalogue?.width)

    await setWindowWidth(page, at)
    const wide = await readSlotBoxes(page)
    expect(Math.abs((wide.sidebar?.width ?? 0) - 224)).toBeLessThanOrEqual(0.5)
    const sidebarEnd = (wide.sidebar?.x ?? 0) + (wide.sidebar?.width ?? 0)
    expect(Math.abs((wide.results?.x ?? 0) - sidebarEnd - 24)).toBeLessThanOrEqual(0.5)
    expect(Math.abs((wide.heading?.y ?? 0) - (narrow.heading?.y ?? 0))).toBeLessThanOrEqual(0.5)
    expect(Math.abs((wide.catalogue?.x ?? 0) - (narrow.catalogue?.x ?? 0))).toBeLessThanOrEqual(0.5)
  })

  test('keeps the content column at 1280 px and centred above 1600 px', async ({ page }) => {
    await openPageLayoutDemo(page)

    for (const width of [1920, 2560, 3840]) {
      await setWindowWidth(page, width)
      const clientWidth = await readClientWidth(page)
      const start = (clientWidth - 1280) / 2
      const boxes = await readSlotBoxes(page)
      for (const slot of ['categories', 'catalogue', 'providers'] as const) {
        expect(
          Math.abs((boxes[slot]?.x ?? 0) - start),
          `${slot} x at ${width}`,
        ).toBeLessThanOrEqual(0.5)
        expect(boxes[slot]?.width, `${slot} width at ${width}`).toBe(1280)
      }
      for (const slot of ['header', 'article', 'footer'] as const) {
        const column = await readInnerColumn(page, slot)
        expect(Math.abs(column.x - start), `${slot} column x at ${width}`).toBeLessThanOrEqual(0.5)
        expect(Math.abs(column.width - 1280), `${slot} column at ${width}`).toBeLessThanOrEqual(0.5)
      }
      const rail = await readInnerColumn(page, 'promotions')
      expect(Math.abs(rail.x - start), `promotions rail start at ${width}`).toBeLessThanOrEqual(0.5)
      expect(
        Math.abs(rail.x + rail.width - clientWidth),
        `rail end at ${width}`,
      ).toBeLessThanOrEqual(0.5)
    }
  })

  test('accepts the crop of the footer decoration and still finds a real fault beside it', async ({
    page,
  }) => {
    await setWindowWidth(page, 402)
    await openPageLayoutDemo(page)
    await page.waitForFunction(() => document.readyState === 'complete')
    expect(await findLayoutFaults(page, 'body')).toEqual([])

    await page.evaluate((attribute) => {
      const wide = document.createElement('div')
      wide.style.inlineSize = '3000px'
      wide.style.blockSize = '1px'
      document.querySelector(`[${attribute}]`)?.append(wide)
    }, decorationAttribute)
    expect(await findLayoutFaults(page, 'body')).toEqual([])

    await page.evaluate((attribute) => {
      const fault = document.createElement('div')
      fault.className = 'fault-beside-decoration'
      fault.style.inlineSize = '3000px'
      fault.style.blockSize = '1px'
      document.querySelector(`[${attribute}="footer"]`)?.append(fault)
    }, layoutSlotAttribute)
    const faults = await findLayoutFaults(page, 'body')
    expect(faults.some((fault) => fault.includes('.fault-beside-decoration'))).toBe(true)

    await page.evaluate((attribute) => {
      const decoration = document.querySelector<HTMLElement>(`[${attribute}]`)
      decoration?.style.setProperty('inset-inline-end', '-500px')
    }, decorationAttribute)
    const decorationFaults = await findLayoutFaults(page, 'body')
    expect(decorationFaults.some((fault) => fault.includes('spans x'))).toBe(true)
  })

  test('has the landmarks and headings of the page in the accessibility tree', async ({ page }) => {
    await setWindowWidth(page, 1600)
    await openPageLayoutDemo(page)

    await expect(page.locator('body')).toMatchAriaSnapshot(`
      - link "Skip to main content"
      - banner
      - main:
        - region "Promotions"
        - navigation "Game categories"
        - region "Casino Games":
          - heading "Casino Games" [level=1]
        - region "Article":
          - heading "Article" [level=2]
      - contentinfo:
        - region "Providers":
          - heading "Providers" [level=2]
        - heading "Footer" [level=2]
    `)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  })

  test('passes the automated rules', async ({ page }) => {
    await openPageLayoutDemo(page)

    expect(await findAccessibilityViolations(page)).toEqual([])
  })

  test('opens from the gallery index', async ({ page }) => {
    await openGallery(page)
    await page.getByRole('link', { name: 'Page layout', exact: true }).click()

    await expect(page.getByRole('heading', { level: 1, name: 'Casino Games' })).toBeVisible()
    expect(await readSlotBoxes(page)).toHaveProperty('catalogue')
  })
})
