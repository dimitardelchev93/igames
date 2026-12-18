import { expect, test, type Page } from '@playwright/test'

import { waitForHydration } from '../helpers/hydration'
import { setWindowWidth } from '../helpers/layout'
import { gamesPagePath } from '../helpers/routes'
import { ownViewportTag } from '../helpers/tags'

type Box = Readonly<{ left: number; top: number; width: number }>

type FooterLayout = Readonly<{
  /** The brand, Casino, Support and Language columns, in markup order. */
  columns: readonly Box[]
  /** The width of the list of language options. */
  optionsWidth: number
  /** The space from the bottom of the copyright line box to the bottom of the footer content. */
  spaceBelowCopyright: number
  /** Footer link, heading and option texts that take more than one line. */
  wrappedLabels: readonly string[]
}>

const pages = [
  { language: 'English', path: gamesPagePath },
  { language: 'Finnish', path: `/fi${gamesPagePath}` },
] as const

async function readFooterLayout(page: Page): Promise<FooterLayout> {
  return page.locator('[data-layout-slot="footer"] > *').evaluate((content) => {
    const columns = content.firstElementChild
    if (!columns) throw new Error('The footer content has no columns')
    const boxes = Array.from(columns.children).map((column) => {
      const box = column.getBoundingClientRect()
      return { left: box.left, top: box.top, width: box.width }
    })
    const options = columns.lastElementChild?.querySelector('ul')
    const copyright = Array.from(content.querySelectorAll('p')).at(-1)
    if (!options || !copyright) throw new Error('The footer has no language options or copyright')
    const lineCount = (element: Element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      const height = range.getBoundingClientRect().height
      return Math.round(height / Number.parseFloat(getComputedStyle(element).lineHeight))
    }
    const labels = Array.from(columns.querySelectorAll('h2, h3, a:not(:has(img)), [lang]'))
    return {
      columns: boxes,
      optionsWidth: options.getBoundingClientRect().width,
      spaceBelowCopyright:
        content.getBoundingClientRect().bottom - copyright.getBoundingClientRect().bottom,
      wrappedLabels: labels
        .filter((label) => lineCount(label) > 1)
        .map((label) => label.textContent?.trim() ?? ''),
    }
  })
}

async function openFooterAt(page: Page, path: string, width: number): Promise<FooterLayout> {
  await setWindowWidth(page, width)
  await page.goto(path)
  await waitForHydration(page)
  await page.evaluate(() => document.fonts.ready)
  return readFooterLayout(page)
}

test.describe('Footer layout', { tag: [ownViewportTag] }, () => {
  for (const { language, path } of pages) {
    test(`matches the reference at 1600 px in ${language}`, async ({ page }) => {
      const layout = await openFooterAt(page, path, 1600)

      expect(layout.columns.map((column) => Math.round(column.width))).toEqual([395, 247, 247, 247])
      const [brand, casino, support, choice] = layout.columns
      expect(new Set(layout.columns.map((column) => Math.round(column.top))).size).toBe(1)
      for (const [before, after] of [
        [brand, casino],
        [casino, support],
        [support, choice],
      ] as const) {
        expect((after?.left ?? 0) - ((before?.left ?? 0) + (before?.width ?? 0))).toBeCloseTo(48, 0)
      }
      expect(layout.optionsWidth).toBeCloseTo(247, 0)
      expect(layout.spaceBelowCopyright).toBeCloseTo(56, 0)
      expect(layout.wrappedLabels).toEqual([])
    })

    test(`keeps four balanced columns at 1240 px and from 1159 px in ${language}`, async ({
      page,
    }) => {
      for (const width of [1240, 1159]) {
        const layout = await openFooterAt(page, path, width)

        expect(new Set(layout.columns.map((column) => Math.round(column.top))).size).toBe(1)
        const [brand, ...others] = layout.columns.map((column) => column.width)
        for (const other of others) expect(brand).toBeCloseTo(1.6 * other, 0)
        expect(layout.wrappedLabels).toEqual([])
      }
    })

    test(`shows two by two in reading order from 500 to 1158 px in ${language}`, async ({
      page,
    }) => {
      for (const width of [1158, 768, 500]) {
        const layout = await openFooterAt(page, path, width)
        const [brand, casino, support, choice] = layout.columns

        expect(Math.round(brand?.top ?? 0)).toBe(Math.round(casino?.top ?? -1))
        expect(Math.round(support?.top ?? 0)).toBe(Math.round(choice?.top ?? -1))
        expect(support?.top ?? 0).toBeGreaterThan(brand?.top ?? 0)
        expect(casino?.left ?? 0).toBeGreaterThan(brand?.left ?? 0)
        expect(choice?.left ?? 0).toBeGreaterThan(support?.left ?? 0)
        expect(layout.optionsWidth).toBeLessThanOrEqual(247.5)
        expect(layout.wrappedLabels).toEqual([])
      }
    })

    test(`shows one column with full-width language options below 500 px in ${language}`, async ({
      page,
    }) => {
      for (const width of [499, 402, 280]) {
        const layout = await openFooterAt(page, path, width)
        const tops = layout.columns.map((column) => column.top)

        expect(tops).toEqual([...tops].sort((first, second) => first - second))
        expect(new Set(layout.columns.map((column) => Math.round(column.left))).size).toBe(1)
        expect(layout.optionsWidth).toBeCloseTo(layout.columns.at(-1)?.width ?? 0, 0)
      }
      expect((await openFooterAt(page, path, 402)).spaceBelowCopyright).toBeCloseTo(32, 0)
    })
  }
})
