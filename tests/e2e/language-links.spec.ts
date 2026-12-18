import { expect, test, type Page } from '@playwright/test'

import { isHydrated, waitForHydration } from '../helpers/hydration'
import { measureLayoutShift } from '../helpers/layout-shift'
import { gamesPagePath } from '../helpers/routes'
import { chromiumOnlyTag } from '../helpers/tags'

const catalogueSearch = '?category=blackjack&suppliers=3-oaks-gaming&sort=a-z'

const directions = [
  { from: '', to: '/fi', fromName: 'Language', linkName: 'Suomi', toName: 'Kieli' },
  { from: '/fi', to: '', fromName: 'Kieli', linkName: 'English', toName: 'Language' },
] as const

function languageLink(page: Page, regionName: string, linkName: string) {
  return page.getByRole('navigation', { name: regionName }).getByRole('link', { name: linkName })
}

async function openGamesPage(page: Page, address: string) {
  await page.goto(address)
  await waitForHydration(page)
}

test.describe('Language links that keep the address', () => {
  for (const { from, to, fromName, linkName, toName } of directions) {
    test(`${from || '/en'} to ${to || '/en'}: the href holds the parameters and the fragment, also after a change in the page`, async ({
      page,
      context,
    }) => {
      await openGamesPage(page, `${from}${gamesPagePath}${catalogueSearch}#games`)
      const link = languageLink(page, fromName, linkName)
      await expect(link).toHaveAttribute('href', `${to}${gamesPagePath}${catalogueSearch}#games`)

      await page
        .getByRole('list', { name: fromName === 'Kieli' ? 'Pelikategoriat' : 'Game categories' })
        .getByRole('link')
        .first()
        .click()
      const changedSearch = '?suppliers=3-oaks-gaming&sort=a-z'
      await expect(page).toHaveURL(`${from}${gamesPagePath}${changedSearch}#games`)
      const changedHref = `${to}${gamesPagePath}${changedSearch}#games`
      await expect(link).toHaveAttribute('href', changedHref)

      const copied = await context.newPage()
      await copied.goto(changedHref)
      await expect(copied).toHaveURL(changedHref)
      await expect(languageLink(copied, toName, linkName)).toHaveAttribute('aria-current', 'true')
      await copied.close()

      const newTabEvent = context.waitForEvent('page')
      await link.click({ modifiers: ['ControlOrMeta'] })
      const newTab = await newTabEvent
      await expect(newTab).toHaveURL(changedHref)
      await newTab.close()

      await link.click()
      await expect(page).toHaveURL(changedHref)
      await expect(page.getByRole('navigation', { name: toName })).toBeVisible()
    })
  }

  test.describe('without JavaScript', { tag: [chromiumOnlyTag] }, () => {
    test.use({ javaScriptEnabled: false })

    for (const { from, to, fromName, linkName } of directions) {
      test(`${from || '/en'} to ${to || '/en'}: the server HTML of a catalogue address holds its parameters`, async ({
        page,
      }) => {
        await page.goto(`${from}${gamesPagePath}${catalogueSearch}`)
        const link = languageLink(page, fromName, linkName)
        await expect(link).toHaveAttribute('href', `${to}${gamesPagePath}${catalogueSearch}`)

        await link.click()

        await expect(page).toHaveURL(`${to}${gamesPagePath}${catalogueSearch}`)
        await expect(page.locator('html')).toHaveAttribute('lang', to === '/fi' ? 'fi' : 'en')
      })
    }

    test('the prerendered Games page serves plain links', async ({ page }) => {
      await page.goto(gamesPagePath)

      await expect(languageLink(page, 'Language', 'Suomi')).toHaveAttribute(
        'href',
        `/fi${gamesPagePath}`,
      )
    })
  })

  test(
    'a press before hydration keeps the parameters',
    { tag: [chromiumOnlyTag] },
    async ({ page }) => {
      await page.route('**/_next/static/chunks/**', (route) =>
        route.request().resourceType() === 'script' ? route.abort() : route.continue(),
      )
      await page.goto(`${gamesPagePath}${catalogueSearch}`)
      const link = languageLink(page, 'Language', 'Suomi')
      await expect(link).toBeVisible()
      expect(await isHydrated(page)).toBe(false)
      await page.unrouteAll()

      await link.click()

      await expect(page).toHaveURL(`/fi${gamesPagePath}${catalogueSearch}`)
    },
  )

  test(
    'the links take the address with no layout shift',
    { tag: [chromiumOnlyTag] },
    async ({ page }) => {
      const layoutShift = await measureLayoutShift(page, `${gamesPagePath}${catalogueSearch}#games`)

      expect(layoutShift.entries).toEqual([])
      expect(layoutShift.total).toBe(0)
      await expect(languageLink(page, 'Language', 'Suomi')).toHaveAttribute(
        'href',
        `/fi${gamesPagePath}${catalogueSearch}#games`,
      )
    },
  )
})
