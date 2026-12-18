import { expect, test, type Locator, type Page } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
import { waitForHydration } from '../helpers/hydration'
import { gamesPagePath } from '../helpers/routes'
import { chromiumOnlyTag, ownViewportTag } from '../helpers/tags'

const pages = [
  { language: 'en', path: gamesPagePath, text: englishDictionary.article },
  { language: 'fi', path: `/fi${gamesPagePath}`, text: finnishDictionary.article },
] as const

type ArticleText = (typeof pages)[number]['text']

/** A length that the engines round in different ways. */
const pixelTolerance = 1

function articleParts(page: Page, text: ArticleText) {
  const region = page.getByRole('region', { name: text.heading })
  const row = region.getByRole('list', { name: text.listLabel })
  return {
    row,
    cards: row.getByRole('article'),
    dotGroup: region.getByRole('group', { name: text.slidesLabel }),
    dots: region.getByRole('group', { name: text.slidesLabel }).getByRole('button'),
  }
}

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('The element has no box')
  return box
}

async function openArticlePage(page: Page, path: string, width: number) {
  await page.setViewportSize({ width, height: 900 })
  await page.goto(path)
  await waitForHydration(page)
}

/**
 * Moves the row by whole cards, as a swipe does: the browser scrolls the row,
 * snaps it to a card and reports the scroll end, which makes the card current.
 * A finger can swipe only a row on the screen, and Firefox runs no smooth
 * scroll for a row out of view, so the row comes into view first.
 */
async function scrollRowBy(row: Locator, cards: number) {
  await row.scrollIntoViewIfNeeded()
  await row.evaluate((element, step) => {
    element.scrollBy({ left: step * element.clientWidth, behavior: 'smooth' })
  }, cards)
}

const switchWays = {
  dots: async (parts: ReturnType<typeof articleParts>, _from: number, to: number) => {
    await parts.dots.nth(to).click()
  },
  'scrolling the row': async (parts: ReturnType<typeof articleParts>, from: number, to: number) => {
    await scrollRowBy(parts.row, to - from)
  },
} as const

/** Waits for two painted frames, so the browser has reported each shift of a change. */
async function nextFrames(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      }),
  )
}

async function waitForCurrent(parts: ReturnType<typeof articleParts>, index: number) {
  await expect(parts.dots.nth(index)).toHaveAttribute('aria-current', 'true')
  await expect
    .poll(async () => Math.round((await boxOf(parts.cards.nth(index))).x))
    .toBe(Math.round((await boxOf(parts.row)).x))
}

test.describe('Article height after a switch', { tag: [ownViewportTag] }, () => {
  for (const { language, path, text } of pages) {
    for (const width of [402, 1600]) {
      for (const [way, switchCard] of Object.entries(switchWays)) {
        test(`keeps card 1 at its own height by ${way} at ${width} px in ${language}`, async ({
          page,
        }) => {
          await openArticlePage(page, path, width)
          const parts = articleParts(page, text)
          const firstCard = parts.cards.nth(0)
          const before = await boxOf(firstCard)
          const dotsBefore = await boxOf(parts.dotGroup)
          const rowBefore = await boxOf(parts.row)

          await switchCard(parts, 0, 1)
          await waitForCurrent(parts, 1)
          const second = parts.cards.nth(1)
          await second.locator('summary').click()
          await expect(second.getByRole('heading', { level: 4 }).first()).toBeVisible()
          const openSecond = await boxOf(second)
          expect(openSecond.height).toBeGreaterThan(before.height)
          expect((await boxOf(parts.dotGroup)).y - (openSecond.y + openSecond.height)).toBeCloseTo(
            dotsBefore.y - (before.y + before.height),
            0,
          )

          await switchCard(parts, 1, 0)
          await waitForCurrent(parts, 0)

          const after = await boxOf(firstCard)
          const dotsAfter = await boxOf(parts.dotGroup)
          expect(Math.abs(after.height - before.height)).toBeLessThanOrEqual(pixelTolerance)
          expect(Math.abs((await boxOf(parts.row)).height - rowBefore.height)).toBeLessThan(
            pixelTolerance,
          )
          expect(
            Math.abs(
              dotsAfter.y - (after.y + after.height) - (dotsBefore.y - (before.y + before.height)),
            ),
          ).toBeLessThan(pixelTolerance)
          await expect(second.locator('details')).toHaveAttribute('open', '')
          await expect(firstCard.locator('details')).not.toHaveAttribute('open')
        })
      }
    }
  }
})

test.describe('Article row at rest', { tag: [ownViewportTag] }, () => {
  const restingHeights = [
    { width: 402, firstCard: 318 },
    { width: 1600, firstCard: 255.8 },
  ]

  for (const { width, firstCard } of restingHeights) {
    test(`shows only the current card and takes its height at ${width} px`, async ({ page }) => {
      await openArticlePage(page, gamesPagePath, width)
      const parts = articleParts(page, englishDictionary.article)
      const restingCards: { index: number; height: number }[] = []

      for (const index of [0, 1, 2, 3, 0]) {
        await parts.dots.nth(index).click()
        await waitForCurrent(parts, index)
        const rest = await parts.row.evaluate((row) => {
          const rowBox = row.getBoundingClientRect()
          const items = [...row.children]
          const current = items.find((item) => item.hasAttribute('data-current-slide'))
          const card = current?.querySelector('article')?.getBoundingClientRect()
          const shownOthers = items
            .filter((item) => item !== current)
            .flatMap((item) => [item, ...item.querySelectorAll('*')])
            .map((element) => element.getBoundingClientRect())
            .filter(
              (box) =>
                box.width > 0 &&
                box.right > rowBox.left + 0.5 &&
                box.left < rowBox.right - 0.5 &&
                box.bottom > rowBox.top + 0.5 &&
                box.top < rowBox.bottom - 0.5,
            ).length
          return {
            shownOthers,
            cardHeight: card?.height ?? 0,
            roomBelow: rowBox.bottom - (card?.bottom ?? 0),
            paddingBelow: parseFloat(getComputedStyle(row).paddingBlockEnd),
          }
        })
        expect(rest.shownOthers).toBe(0)
        expect(Math.abs(rest.roomBelow - rest.paddingBelow)).toBeLessThan(pixelTolerance)
        restingCards.push({ index, height: rest.cardHeight })
      }
      const firstCardHeights = restingCards
        .filter((card) => card.index === 0)
        .map((card) => card.height)
      expect(firstCardHeights).toHaveLength(2)
      for (const height of firstCardHeights) expect(height).toBeCloseTo(firstCard, 0)
    })
  }
})

test.describe('Article open text', { tag: [ownViewportTag] }, () => {
  for (const { language, path, text } of pages) {
    for (const width of [280, 402, 1600]) {
      test(`starts each text block at the title edge and ends with Read less at ${width} px in ${language}`, async ({
        page,
      }) => {
        await openArticlePage(page, path, width)
        const parts = articleParts(page, text)

        for (let index = 0; index < 4; index++) {
          await parts.dots.nth(index).click()
          await waitForCurrent(parts, index)
          const card = parts.cards.nth(index)
          const summary = card.locator('summary')
          const closedSummary = await boxOf(summary)
          await summary.click()
          await expect.poll(() => summary.innerText()).toBe(text.readLess)
          await expect(summary).toBeFocused()

          const blocks = card.locator('h3, p, h4')
          const starts = await blocks.evaluateAll((elements) =>
            elements.map((element) => element.getBoundingClientRect().left),
          )
          const titleStart = starts[0] ?? 0
          for (const start of starts) expect(Math.abs(start - titleStart)).toBeLessThan(0.5)
          const widths = await blocks.evaluateAll((elements) =>
            elements.map((element) => element.getBoundingClientRect().width),
          )
          for (const blockWidth of widths) expect(blockWidth).toBeLessThanOrEqual(720.5)

          const lastBlock = await boxOf(card.locator('details p').last())
          const openSummary = await boxOf(summary)
          expect(openSummary.y).toBeGreaterThan(lastBlock.y + lastBlock.height)
          expect(openSummary.x + openSummary.width / 2).toBeCloseTo(
            closedSummary.x + closedSummary.width / 2,
            0,
          )

          const [titleSize, subheadingSize] = await Promise.all([
            card
              .locator('h3')
              .evaluate((element) => parseFloat(getComputedStyle(element).fontSize)),
            card
              .locator('h4')
              .first()
              .evaluate((element) => parseFloat(getComputedStyle(element).fontSize)),
          ])
          expect(subheadingSize).toBeLessThan(titleSize)
        }
      })
    }
  }
})

test.describe('Article Read less', { tag: [ownViewportTag] }, () => {
  const { heading, readLess, readMore } = englishDictionary.article

  const presses = {
    click: (summary: Locator) => summary.click(),
    Enter: (summary: Locator) => summary.press('Enter'),
  } as const

  for (const [key, press] of Object.entries(presses)) {
    test(`stays under the reader after a ${key} on a phone`, async ({ page }) => {
      await openArticlePage(page, gamesPagePath, 402)
      const card = page
        .getByRole('region', { name: heading })
        .getByRole('article', { name: 'Casino games at Test' })
      const summary = card.locator('summary')
      await summary.click()
      await expect.poll(() => summary.innerText()).toBe(readLess)
      await summary.evaluate((element) => element.scrollIntoView({ block: 'center' }))
      const pressedAt = (await boxOf(summary)).y

      await press(summary)

      await expect.poll(() => summary.innerText()).toBe(readMore)
      expect(Math.abs((await boxOf(summary)).y - pressedAt)).toBeLessThan(pixelTolerance)
      await expect(summary).toBeFocused()
      await expect(card.getByRole('heading', { level: 3 })).toBeInViewport()
    })
  }
})

test.describe('Article layout shift', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
  for (const width of [402, 1600]) {
    test(`opens and closes with no layout shift at ${width} px`, async ({ page }) => {
      const { heading, readLess, readMore } = englishDictionary.article
      await openArticlePage(page, gamesPagePath, width)
      await page.evaluate(() => {
        const shiftWindow = window as Window & { articleShifts?: number[] }
        shiftWindow.articleShifts = []
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as (PerformanceEntry & {
            value: number
            hadRecentInput: boolean
          })[]) {
            if (!entry.hadRecentInput) shiftWindow.articleShifts?.push(entry.value)
          }
        }).observe({ type: 'layout-shift' })
      })
      const summary = page
        .getByRole('region', { name: heading })
        .getByRole('article', { name: 'Casino games at Test' })
        .locator('summary')

      await summary.click()
      await expect.poll(() => summary.innerText()).toBe(readLess)
      await nextFrames(page)
      await summary.click()
      await expect.poll(() => summary.innerText()).toBe(readMore)
      await nextFrames(page)

      const shifts = await page.evaluate(
        () => (window as Window & { articleShifts?: number[] }).articleShifts ?? [],
      )
      expect(shifts.reduce((sum, value) => sum + value, 0)).toBe(0)
    })
  }
})

test.describe('Article with no script', { tag: [ownViewportTag] }, () => {
  test.use({ javaScriptEnabled: false })

  test('keeps each card at its own height', async ({ page }) => {
    const { heading, listLabel } = englishDictionary.article
    await page.setViewportSize({ width: 402, height: 900 })
    await page.goto(gamesPagePath)
    const cards = page
      .getByRole('region', { name: heading })
      .getByRole('list', { name: listLabel })
      .getByRole('article')

    for (let index = 0; index < 4; index++) {
      expect((await boxOf(cards.nth(index))).height).toBeGreaterThan(200)
    }
  })
})
