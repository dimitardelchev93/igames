import { expect, test, type Locator, type Page } from '@playwright/test'

import { simplePages } from '../../src/config/routes'
import { englishDictionary } from '../../src/i18n/dictionaries/en'
import type { Dictionary } from '../../src/i18n/dictionary'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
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

function escapeForPattern(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * The accessible name of each mark link, in order: the visible label first,
 * and for another site the new-tab words of the dictionary at the end. The
 * unit tests hold the exact names that the owner approved.
 */
function markNamePatterns(dictionary: Dictionary): readonly RegExp[] {
  const newTab = escapeForPattern(dictionary.providers.opensInNewTab.replace('{name} ', ''))
  return [
    new RegExp(`^GCB – .+ ${newTab}$`),
    new RegExp(`^${escapeForPattern(`18+ – ${dictionary.footer.responsibleGaming}`)}$`),
    new RegExp(`^Peluuri\\.fi – .+ ${newTab}$`),
  ]
}

const markPages = [
  {
    language: 'English',
    path: gamesPagePath,
    dictionary: englishDictionary,
    responsibleGamingPath: simplePages.responsibleGaming.path,
    peluuri: 'https://www.peluuri.fi/en',
  },
  {
    language: 'Finnish',
    path: `/fi${gamesPagePath}`,
    dictionary: finnishDictionary,
    responsibleGamingPath: `/fi${simplePages.responsibleGaming.path}`,
    peluuri: 'https://www.peluuri.fi/',
  },
] as const

/**
 * The space from the bottom border of the providers panel to the top of the
 * footer intro, with the expected value at each width: 24 px margin and 24 px
 * padding up to 402 px, fluid to 48.4 px and 56 px at 1600 px, and the 18.4 px
 * brand offset only where the footer has two or four columns (from 500 px).
 */
const providersGaps = [
  { width: 280, gap: 48 },
  { width: 402, gap: 48 },
  { width: 438, gap: 49.7 },
  { width: 499, gap: 52.6 },
  { width: 500, gap: 71.0 },
  { width: 768, gap: 83.6 },
  { width: 1158, gap: 102.0 },
  { width: 1159, gap: 102.0 },
  { width: 1600, gap: 122.8 },
] as const

async function readProvidersGap(page: Page): Promise<number> {
  return page.locator('[data-layout-slot="footer"]').evaluate((slot) => {
    const panel = slot.previousElementSibling
    const intro = slot.querySelector('p')
    if (!panel || !intro) throw new Error('The footer has no providers panel or intro')
    return intro.getBoundingClientRect().top - panel.getBoundingClientRect().bottom
  })
}

async function readIntroOffset(page: Page): Promise<number> {
  return page.locator('[data-layout-slot="footer"]').evaluate((slot) => {
    const intro = slot.querySelector('p')
    if (!intro) throw new Error('The footer has no intro')
    return intro.getBoundingClientRect().top - slot.getBoundingClientRect().top
  })
}

async function readBoxes(links: Locator): Promise<string> {
  return JSON.stringify(
    await links.evaluateAll((elements) =>
      elements.map((element) => {
        const box = element.getBoundingClientRect()
        return [box.x, box.y, box.width, box.height]
      }),
    ),
  )
}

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

test.describe('Footer marks', () => {
  for (const { language, path, dictionary, responsibleGamingPath, peluuri } of markPages) {
    test(`makes each mark one named link with its destination in ${language}`, async ({ page }) => {
      await page.goto(path)
      const marks = page.getByRole('list', { name: dictionary.footer.marksLabel })
      const newTab = ['_blank', 'noopener noreferrer']
      const sameTab = [null, null]
      const names = markNamePatterns(dictionary)
      const destinations = [
        { href: 'https://www.cga.cw/', targetAndRel: newTab },
        { href: responsibleGamingPath, targetAndRel: sameTab },
        { href: peluuri, targetAndRel: newTab },
      ]

      await expect(marks.getByRole('link')).toHaveCount(3)
      for (const [index, { href, targetAndRel }] of destinations.entries()) {
        const link = marks.getByRole('link').nth(index)
        await expect(link).toHaveAccessibleName(names[index] ?? /^$/)
        await expect(link).toHaveAttribute('href', href)
        expect(
          await link.evaluate((element) => [
            element.getAttribute('target'),
            element.getAttribute('rel'),
          ]),
        ).toEqual(targetAndRel)
      }
    })
  }

  test('opens the Responsible gaming page in the same tab by keyboard', async ({ page }) => {
    await page.goto(`/fi${gamesPagePath}`)
    await waitForHydration(page)
    const marks = page.getByRole('list', { name: finnishDictionary.footer.marksLabel })
    const ageLimit = marks.getByRole('link', { name: /^18\+ / })

    await ageLimit.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(`/fi${simplePages.responsibleGaming.path}`)
    expect(page.context().pages()).toHaveLength(1)
  })

  test('keeps each mark in place at rest, on hover and on keyboard focus', async ({ page }) => {
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    const links = page
      .getByRole('list', { name: englishDictionary.footer.marksLabel })
      .getByRole('link')
    await links.first().scrollIntoViewIfNeeded()
    const atRest = await readBoxes(links)

    for (const index of [0, 1, 2]) {
      const link = links.nth(index)
      await link.hover()
      expect(await readBoxes(links)).toBe(atRest)
      await expect(link).toHaveCSS('cursor', 'pointer')
    }
    await page.mouse.move(0, 0)
    await links.first().focus()
    for (const index of [0, 1, 2]) {
      await expect(links.nth(index)).toBeFocused()
      await expect(links.nth(index)).not.toHaveCSS('outline-style', 'none')
      expect(await readBoxes(links)).toBe(atRest)
      await page.keyboard.press('Tab')
    }
  })
})

test.describe('Footer below the providers panel', { tag: [ownViewportTag] }, () => {
  test('starts the intro at the planned gap below the panel at each width', async ({ page }) => {
    for (const { width, gap } of providersGaps) {
      await openFooterAt(page, gamesPagePath, width)
      expect(await readProvidersGap(page), `${width} px`).toBeCloseTo(gap, 0)
    }
  })

  test('keeps the spacing of a footer with no providers panel', async ({ page }) => {
    for (const { width, offset } of [
      { width: 402, offset: 58.4 },
      { width: 1600, offset: 74.4 },
    ]) {
      await openFooterAt(page, simplePages.responsibleGaming.path, width)
      expect(await readIntroOffset(page), `${width} px`).toBeCloseTo(offset, 0)
    }
  })
})
