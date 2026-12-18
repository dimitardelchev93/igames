import { expect, test, type Locator, type Page } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
import { waitForHydration } from '../helpers/hydration'
import { boxOf, dragBy, restingScrollLeftOf, scrollLeftOf } from '../helpers/mouse-drag'
import { gamesPagePath } from '../helpers/routes'
import { chromiumOnlyTag, ownViewportTag } from '../helpers/tags'

const pages = [
  {
    language: 'en',
    path: gamesPagePath,
    text: englishDictionary.article,
    first: 'Casino games at Test',
  },
  {
    language: 'fi',
    path: `/fi${gamesPagePath}`,
    text: finnishDictionary.article,
    first: 'Testin kasinopelit',
  },
] as const

function articleOf(page: Page, heading: string, title: string): Locator {
  return page.getByRole('region', { name: heading }).getByRole('article', { name: title })
}

for (const { language, path, text, first } of pages) {
  test.describe(`Article in ${language}`, () => {
    test('names its region and lists four positions', async ({ page }) => {
      await page.goto(path)
      const region = page.getByRole('region', { name: text.heading })

      await expect(region.getByRole('heading', { level: 2 })).toHaveText(text.heading)
      await expect(
        region.getByRole('list', { name: text.listLabel }).getByRole('article'),
      ).toHaveCount(4)
    })

    test('opens and closes Read More from the keyboard and keeps the focus', async ({ page }) => {
      await page.goto(path)
      await waitForHydration(page)
      const card = articleOf(page, text.heading, first)
      const more = card.locator('summary')

      await expect.poll(() => more.innerText()).toBe(text.readMore)
      await expect(card.getByRole('heading', { level: 4 })).toBeHidden()
      await more.focus()
      await page.keyboard.press('Enter')
      await expect.poll(() => more.innerText()).toBe(text.readLess)
      await expect(card.getByRole('heading', { level: 4 })).toBeVisible()
      await expect(more).toBeFocused()

      await page.keyboard.press('Space')
      await expect.poll(() => more.innerText()).toBe(text.readMore)
    })
  })
}

test.describe('Article with no script', () => {
  test.use({ javaScriptEnabled: false })

  test('opens Read More as a native disclosure', async ({ page }) => {
    const { heading, readLess } = englishDictionary.article
    await page.goto(gamesPagePath)
    const card = articleOf(page, heading, 'Casino games at Test')

    await card.locator('summary').click()

    await expect.poll(() => card.locator('summary').innerText()).toBe(readLess)
    await expect(card.getByRole('heading', { level: 4 })).toBeVisible()
  })
})

test.describe('Article geometry', { tag: [chromiumOnlyTag, ownViewportTag] }, () => {
  test('matches the reference card at 1600 px', async ({ page }) => {
    const { heading } = englishDictionary.article
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto(gamesPagePath)
    const card = articleOf(page, heading, 'Casino games at Test')

    const box = await card.boundingBox()
    expect(box?.x).toBeCloseTo(160, 0)
    expect(box?.width).toBeCloseTo(1280, 0)
    expect(box?.height).toBeCloseTo(256, 0)
    const separator = await page
      .locator('[data-layout-slot="article"] [data-decoration]')
      .boundingBox()
    expect(separator?.width).toBeCloseTo(1600, 0)
  })
})

test.describe('Article dots', { tag: [ownViewportTag] }, () => {
  const { heading, listLabel, slidesLabel } = englishDictionary.article

  for (const width of [1600, 402]) {
    test(`brings each card to the start of the column and marks its dot at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(gamesPagePath)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: heading })
      const cards = region.getByRole('list', { name: listLabel }).getByRole('article')
      const dots = region.getByRole('group', { name: slidesLabel }).getByRole('button')
      const columnStart = (await cards.first().boundingBox())?.x ?? 0

      await expect(dots).toHaveCount(4)
      for (const index of [1, 2, 3, 0]) {
        await dots.nth(index).click()
        await expect(dots.nth(index)).toHaveAttribute('aria-current', 'true')
        await expect(dots.and(page.locator('[aria-current="true"]'))).toHaveCount(1)
        await expect
          .poll(async () => Math.round((await cards.nth(index).boundingBox())?.x ?? -1))
          .toBe(Math.round(columnStart))
      }
    })
  }
})

test.describe('Article mouse drag', { tag: [ownViewportTag] }, () => {
  const { heading, listLabel, slidesLabel } = englishDictionary.article

  async function openArticle(page: Page) {
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    const region = page.getByRole('region', { name: heading })
    const list = region.getByRole('list', { name: listLabel })
    const dots = region.getByRole('group', { name: slidesLabel }).getByRole('button')
    await list.scrollIntoViewIfNeeded()
    const box = await boxOf(list.getByRole('article').first())
    const cardStep = await list.evaluate((element) => {
      const [first, second] = Array.from(element.children)
      return (
        (second?.getBoundingClientRect().left ?? 0) - (first?.getBoundingClientRect().left ?? 0)
      )
    })
    return { list, dots, cardStep, emptyPart: { x: box.x + box.width - 80, y: box.y + 40 } }
  }

  test('moves one article for a drag past the middle and marks its dot', async ({ page }) => {
    const { list, dots, cardStep, emptyPart } = await openArticle(page)

    await dragBy(page, emptyPart, -(cardStep / 2 + 80), 'rest')

    expect(await restingScrollLeftOf(list)).toBe(Math.round(cardStep))
    await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true')
  })

  test('moves one article at most for a fast flick', async ({ page }) => {
    const { list, dots, cardStep, emptyPart } = await openArticle(page)

    await dragBy(page, emptyPart, -400, 'flick')

    expect(await restingScrollLeftOf(list)).toBe(Math.round(cardStep))
    await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true')
  })

  test('returns to the same article after a short slow drag', async ({ page }) => {
    const { list, dots, emptyPart } = await openArticle(page)

    await dragBy(page, emptyPart, -200, 'rest')

    expect(await restingScrollLeftOf(list)).toBe(0)
    await expect(dots.first()).toHaveAttribute('aria-current', 'true')
  })

  test('drags from the text, and a double click still selects a word', async ({ page }) => {
    const { list } = await openArticle(page)
    const intro = list.getByRole('article').first().getByRole('paragraph').first()
    const box = await boxOf(intro)

    await page.mouse.dblclick(box.x + 30, box.y + 8)
    expect(
      (await page.evaluate(() => String(window.getSelection())).then((text) => text.trim())).length,
    ).toBeGreaterThan(1)
    expect(await scrollLeftOf(list)).toBe(0)

    await dragBy(page, { x: box.x + 30, y: box.y + 8 }, -60, 'rest')
    expect(await page.evaluate(() => String(window.getSelection()))).toBe('')
  })
})
