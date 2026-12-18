import { expect, test, type Locator, type Page } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
import { waitForHydration } from '../helpers/hydration'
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
