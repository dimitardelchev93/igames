import { expect, test, type Page } from '@playwright/test'

import { waitForHydration } from '../helpers/hydration'
import { gamesPagePath } from '../helpers/routes'
import { ownViewportTag } from '../helpers/tags'

const pages = [
  {
    language: 'en',
    path: '/promotions/push-pots',
    games: gamesPagePath,
    eyebrow: 'Game spotlight',
    paragraphs: [
      'This game spotlight comes from the promotions on the Games page.',
      '3 Rich Oinks: Push Pots is not in the catalogue of this demo, so you cannot open or play it here.',
    ],
    backLink: 'Back to Games',
    description: 'A game spotlight from the promotions on the Games page.',
  },
  {
    language: 'fi',
    path: '/fi/promotions/push-pots',
    games: `/fi${gamesPagePath}`,
    eyebrow: 'Peliesittely',
    paragraphs: [
      'Tämä peliesittely kuuluu Pelit-sivun kampanjoihin.',
      '3 Rich Oinks: Push Pots ei ole tämän esittelysivuston pelivalikoimassa, joten sitä ei voi avata eikä pelata täällä.',
    ],
    backLink: 'Takaisin peleihin',
    description: 'Peliesittely Pelit-sivun kampanjoista.',
  },
] as const

const heading = '3 Rich Oinks: Push Pots'

function headingOf(page: Page) {
  return page.getByRole('heading', { level: 1, name: heading })
}

for (const text of pages) {
  test.describe(`Push Pots page in ${text.language}`, () => {
    test('is in the server HTML with its text, its metadata and no play control', async ({
      request,
    }) => {
      const response = await request.get(text.path)
      expect(response.status()).toBe(200)
      const html = await response.text()

      expect(html).toContain(`<html lang="${text.language}"`)
      expect(html).toContain(`<title>${heading}</title>`)
      expect(html).toContain(`<meta name="description" content="${text.description}"/>`)
      for (const words of [text.eyebrow, heading, ...text.paragraphs, text.backLink]) {
        expect(html).toContain(words)
      }
    })

    test('shows one heading, the text and a link back to the Games page', async ({ page }) => {
      await page.goto(text.path)

      await expect(headingOf(page)).toBeVisible()
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
      const main = page.getByRole('main')
      await expect(main.getByText(text.eyebrow, { exact: true })).toBeVisible()
      for (const paragraph of text.paragraphs) {
        await expect(main.getByText(paragraph, { exact: true })).toBeVisible()
      }
      await expect(main.getByRole('button')).toHaveCount(0)
      await expect(main.getByRole('link')).toHaveCount(1)
      await expect(main.getByRole('link', { name: text.backLink })).toHaveAttribute(
        'href',
        text.games,
      )
      await expect(page.getByRole('banner').locator('[aria-current="page"]')).toHaveCount(0)
    })

    test('goes to the Games page, and Back and a refresh show the page again', async ({ page }) => {
      await page.goto(text.path)
      await waitForHydration(page)

      await page.getByRole('main').getByRole('link', { name: text.backLink }).click()
      await expect(page).toHaveURL(new RegExp(`${text.games}$`))

      await page.goBack()
      await expect(page).toHaveURL(new RegExp(`${text.path}$`))
      await expect(headingOf(page)).toBeVisible()

      await page.reload()
      await expect(headingOf(page)).toBeVisible()
      await expect(page.getByRole('main').getByText(text.paragraphs[0])).toBeVisible()
    })
  })
}

test.describe('Push Pots page language', { tag: [ownViewportTag] }, () => {
  test.use({ viewport: { width: 1600, height: 900 } })

  test('the language switch keeps the Push Pots page', async ({ page }) => {
    await page.goto('/promotions/push-pots')
    await waitForHydration(page)

    await page
      .getByRole('navigation', { name: 'Language' })
      .getByRole('link', { name: 'Suomi' })
      .click()

    await expect(page).toHaveURL(/\/fi\/promotions\/push-pots$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'fi')
    await expect(page.getByRole('main').getByText('Peliesittely', { exact: true })).toBeVisible()
    await expect(
      page.getByRole('main').getByRole('link', { name: 'Takaisin peleihin' }),
    ).toBeVisible()
  })
})
