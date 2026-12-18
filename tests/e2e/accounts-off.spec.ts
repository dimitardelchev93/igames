import { expect, test } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { openAccountPanel } from '../helpers/accountPanel'
import { gamesPagePath } from '../helpers/routes'

const text = englishDictionary.account

/**
 * The default test server runs with accounts off, as production does: the
 * page shows the guest preview with no account action, no save control and
 * no account gate.
 */
test.describe('Accounts off', () => {
  test('the session read says off', async ({ request }) => {
    const answer = await request.get('/api/account/session')

    expect(await answer.json()).toEqual({ accounts: 'off', account: null })
    expect(answer.headers()['cache-control']).toBe('private, no-store')
  })

  test('the account panel is the guest preview with no account action', async ({
    page,
  }, testInfo) => {
    await page.goto(gamesPagePath)

    const panel = await openAccountPanel(page, testInfo)

    await expect(panel).toHaveAccessibleName(text.guestPreview)
    await expect(panel.getByRole('button', { name: text.logIn, exact: true })).toHaveCount(0)
    await expect(panel.getByRole('button', { name: text.createAccount, exact: true })).toHaveCount(
      0,
    )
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
