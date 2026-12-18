import { expect, test, type Page } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'
import { waitForHydration } from '../helpers/hydration'
import { setWindowSize } from '../helpers/layout'
import { gamesPagePath } from '../helpers/routes'
import { ownViewportTag } from '../helpers/tags'

/** Blackjack has no game of these two suppliers, so the result is empty. */
const emptySearch = '?category=blackjack&suppliers=3-oaks-gaming,big-time-gaming&sort=a-z'

const languages = [
  { prefix: '', text: englishDictionary.catalogue },
  { prefix: '/fi', text: finnishDictionary.catalogue },
] as const

async function openEmptyResult(page: Page, prefix: string, width: number) {
  await setWindowSize(page, width, 900)
  await page.goto(`${prefix}${gamesPagePath}${emptySearch}`)
  await waitForHydration(page)
}

test.describe('The clear actions of the filters', { tag: [ownViewportTag] }, () => {
  for (const { prefix, text } of languages) {
    test(`${prefix || '/en'}: Clear suppliers keeps the category, Clear all filters clears both`, async ({
      page,
    }) => {
      await openEmptyResult(page, prefix, 402)
      const filtersButton = page.locator('[data-filter-control="filters-button"]')

      await page.getByRole('button', { name: text.clearSuppliers, exact: true }).click()
      await expect(page).toHaveURL(`${prefix}${gamesPagePath}?category=blackjack&sort=a-z`)
      await expect(filtersButton).toBeFocused()

      await openEmptyResult(page, prefix, 402)
      await page.getByRole('button', { name: text.clearAllFilters, exact: true }).click()
      await expect(page).toHaveURL(`${prefix}${gamesPagePath}?sort=a-z`)
      await expect(filtersButton).toBeFocused()
    })
  }

  test('Clear all filters puts focus on the first sidebar control where the sidebar shows', async ({
    page,
  }) => {
    const text = englishDictionary.catalogue
    await openEmptyResult(page, '', 1600)

    await page.getByRole('button', { name: text.clearAllFilters, exact: true }).click()

    await expect(page).toHaveURL(`${gamesPagePath}?sort=a-z`)
    await expect(
      page.getByRole('complementary', { name: text.filters }).getByRole('checkbox').first(),
    ).toBeFocused()
  })
})
