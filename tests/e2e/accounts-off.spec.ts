import { expect, test, type Page, type TestInfo } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { isPhoneProject } from '../helpers/accountPanel'
import { gamesPagePath } from '../helpers/routes'

const text = englishDictionary.account
const header = englishDictionary.header

/**
 * The default test server runs with accounts off, a fallback state that the
 * live site does not have: the header shows no account control and no level
 * strip, and the page has no save control and no account gate.
 */
/** Opens the phone menu on a phone, where the account part of the row is. */
async function openPhoneMenu(page: Page, testInfo: TestInfo) {
  if (isPhoneProject(testInfo)) {
    await page.getByRole('banner').getByRole('button', { name: header.menu, exact: true }).click()
  }
}

test.describe('Accounts off', () => {
  test('the session read says off', async ({ request }) => {
    const answer = await request.get('/api/account/session')

    expect(await answer.json()).toEqual({ accounts: 'off', account: null })
    expect(answer.headers()['cache-control']).toBe('private, no-store')
  })

  test('the header shows no account control and no level strip', async ({ page }, testInfo) => {
    const sessionRead = page.waitForResponse('**/api/account/session')
    await page.goto(gamesPagePath)
    await sessionRead

    const banner = page.getByRole('banner')
    await expect(banner.getByRole('button', { name: header.myAccount })).toHaveCount(0)
    await expect(banner.getByRole('progressbar')).toHaveCount(0)
    await expect(banner.getByText(header.level, { exact: true })).toBeHidden()
    await openPhoneMenu(page, testInfo)
    for (const name of [text.logIn, text.createAccount, text.logOut]) {
      await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0)
    }
  })

  test('the game details have no save control', async ({ page }) => {
    const sessionRead = page.waitForResponse('**/api/account/session')
    await page.goto(`${gamesPagePath}?game=blue-diamond`)
    await sessionRead

    const details = page.getByRole('dialog', { name: 'Blue Diamond', exact: true })
    await expect(details).toBeVisible()
    await expect(details.getByRole('button', { name: text.saveToFavourites })).toHaveCount(0)
  })

  for (const path of ['/deposit', '/banking', '/profile']) {
    test(`${path} has no account gate`, async ({ page }) => {
      const sessionRead = page.waitForResponse('**/api/account/session')
      await page.goto(path)
      await sessionRead

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.getByText(text.gateNotice)).toHaveCount(0)
      await expect(page.getByRole('dialog', { name: text.logIn, exact: true })).toHaveCount(0)
    })
  }
})
