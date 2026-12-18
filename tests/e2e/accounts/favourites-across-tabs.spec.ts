import { createHash, randomBytes } from 'node:crypto'

import { expect, test, type BrowserContext, type Page, type TestInfo } from '@playwright/test'

import { englishDictionary } from '../../../src/i18n/dictionaries/en'
import { openAccountPanel } from '../../helpers/accountPanel'
import { gamesPagePath } from '../../helpers/routes'

const text = englishDictionary.account
const removeName = (game: string) => text.removeFavourite.replace('{game}', game)

/**
 * Two tabs of one browser with one throwaway local account, never the
 * seeded demo account. Each test sends its own documentation address, so
 * the registration limit of one test never meets another.
 */
function testAddress(testInfo: TestInfo, salt = ''): string {
  const digest = createHash('sha256')
    .update(`${testInfo.project.name} ${testInfo.testId} ${salt}`)
    .digest('hex')
  return `2001:db8:2::${digest.slice(0, 4)}:${digest.slice(4, 8)}`
}

async function registerThrowawayAccount(context: BrowserContext, testInfo: TestInfo) {
  const baseURL = String(testInfo.project.use.baseURL)
  const alias = `e2e-t${randomBytes(6).toString('hex')}`
  const password = randomBytes(12).toString('base64url')
  const answer = await context.request.post('/api/account/register', {
    data: { alias, password },
    headers: { 'X-IGames-Request': '1', Origin: baseURL },
  })
  expect(answer.status()).toBe(201)
  return { alias, password }
}

async function openTwoTabs(
  context: BrowserContext,
  testInfo: TestInfo,
  { withoutBroadcastChannel = false } = {},
) {
  await context.setExtraHTTPHeaders({ 'X-Forwarded-For': testAddress(testInfo) })
  if (withoutBroadcastChannel) {
    await context.addInitScript(() => {
      Reflect.deleteProperty(window, 'BroadcastChannel')
    })
  }
  const account = await registerThrowawayAccount(context, testInfo)
  const first = await context.newPage()
  const second = await context.newPage()
  return { account, first, second }
}

async function openDetails(page: Page, gameId: string, name: string) {
  await page.goto(`${gamesPagePath}?game=${gameId}`)
  const details = page.getByRole('dialog', { name, exact: true })
  await expect(details.getByRole('button', { name: text.saveToFavourites })).toBeVisible()
  return details
}

async function openFavouritesWith(page: Page, testInfo: TestInfo, game: string) {
  await page.goto(gamesPagePath)
  const panel = await openAccountPanel(page, testInfo)
  await panel.getByRole('button', { name: text.favourites, exact: true }).click()
  const favourites = page.getByRole('dialog', { name: text.favourites, exact: true })
  await expect(favourites).toContainText(game)
  return favourites
}

async function openFavourites(page: Page, testInfo: TestInfo) {
  await page.goto(gamesPagePath)
  const panel = await openAccountPanel(page, testInfo)
  await panel.getByRole('button', { name: text.favourites, exact: true }).click()
  const favourites = page.getByRole('dialog', { name: text.favourites, exact: true })
  await expect(favourites.getByText(text.favouritesEmpty)).toBeVisible()
  return favourites
}

/**
 * Holds the answer of the first favourites read of a page, fetched when the
 * read started, until the test releases it: an older answer that arrives
 * after a newer one.
 */
async function holdFirstFavouritesRead(page: Page): Promise<() => void> {
  let held = false
  let release: () => void = () => undefined
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/account/favourites', async (route) => {
    if (held) {
      await route.continue()
      return
    }
    held = true
    const olderAnswer = await route.fetch()
    await released
    await route.fulfill({ response: olderAnswer })
  })
  return release
}

/** Logs out in the header and creates a new throwaway account there. */
async function switchAccountInPage(page: Page, testInfo: TestInfo) {
  const panel = await openAccountPanel(page, testInfo)
  await panel.getByRole('button', { name: text.logOut }).click()
  await expect(page.getByText(text.loggedOut)).toBeAttached()
  await expect(panel).toHaveAccessibleName(text.guestPreview)
  await panel.getByRole('button', { name: text.createAccount, exact: true }).click()
  const dialog = page.getByRole('dialog', { name: text.createAccount, exact: true })
  await dialog
    .getByLabel(text.alias, { exact: true })
    .fill(`e2e-s${randomBytes(6).toString('hex')}`)
  await dialog
    .getByLabel(text.password, { exact: true })
    .fill(randomBytes(12).toString('base64url'))
  await dialog.getByRole('button', { name: text.createAccount, exact: true }).click()
  await page
    .getByRole('dialog', { name: text.createdTitle, exact: true })
    .getByRole('button', { name: text.continue })
    .click()
}

/**
 * Without BroadcastChannel no tab can tell another of a change: the tab
 * reads its list again when it gets focus, at most every two seconds.
 */
async function focusUntil(page: Page, check: () => Promise<void>) {
  await page.bringToFront()
  await expect(async () => {
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await check()
  }).toPass({ timeout: 10_000 })
}

test.describe('Favourites across tabs', () => {
  test('a save in one tab shows in the other, and a removal there shows back in the first, with no reload', async ({
    context,
  }, testInfo) => {
    const { first, second } = await openTwoTabs(context, testInfo)
    const details = await openDetails(first, 'blue-diamond', 'Blue Diamond')
    const favourites = await openFavourites(second, testInfo)
    const firstLoad = await first.evaluate(() => performance.timeOrigin)

    await details.getByRole('button', { name: text.saveToFavourites }).click()
    await expect(details.getByText(text.savedToFavourites)).toBeVisible()
    await expect(favourites.getByRole('listitem')).toHaveCount(1)
    await expect(favourites).toContainText('Blue Diamond')

    await favourites.getByRole('button', { name: removeName('Blue Diamond') }).click()
    await expect(favourites.getByText(text.favouritesEmpty)).toBeVisible()
    await expect(details.getByRole('button', { name: text.saveToFavourites })).toBeVisible()
    expect(await first.evaluate(() => performance.timeOrigin)).toBe(firstLoad)
  })

  test('the same works without BroadcastChannel, at the next focus of each tab', async ({
    context,
  }, testInfo) => {
    const { first, second } = await openTwoTabs(context, testInfo, {
      withoutBroadcastChannel: true,
    })
    expect(await first.evaluate(() => 'BroadcastChannel' in window)).toBe(false)
    const details = await openDetails(first, 'cash-volt', 'Cash Volt')
    const favourites = await openFavourites(second, testInfo)

    await first.bringToFront()
    await details.getByRole('button', { name: text.saveToFavourites }).click()
    await expect(details.getByText(text.savedToFavourites)).toBeVisible()
    await focusUntil(second, () => expect(favourites).toContainText('Cash Volt', { timeout: 500 }))

    await favourites.getByRole('button', { name: removeName('Cash Volt') }).click()
    await expect(favourites.getByText(text.favouritesEmpty)).toBeVisible()
    await focusUntil(first, () =>
      expect(details.getByRole('button', { name: text.saveToFavourites })).toBeVisible({
        timeout: 500,
      }),
    )
  })

  test('when two reads overlap, the answer of the newer read stays', async ({
    context,
  }, testInfo) => {
    const { first, second } = await openTwoTabs(context, testInfo)
    const favourites = await openFavourites(second, testInfo)
    const releaseOlderAnswer = await holdFirstFavouritesRead(second)

    const blueDiamond = await openDetails(first, 'blue-diamond', 'Blue Diamond')
    await blueDiamond.getByRole('button', { name: text.saveToFavourites }).click()
    await expect(blueDiamond.getByText(text.savedToFavourites)).toBeVisible()
    const cashVolt = await openDetails(first, 'cash-volt', 'Cash Volt')
    await cashVolt.getByRole('button', { name: text.saveToFavourites }).click()
    await expect(cashVolt.getByText(text.savedToFavourites)).toBeVisible()
    await expect(favourites.getByRole('listitem')).toHaveCount(2)

    releaseOlderAnswer()
    await second.waitForTimeout(500)
    await expect(favourites.getByRole('listitem')).toHaveCount(2)
  })

  test('after a sign-out and a switch to another account, no game of the first account shows', async ({
    context,
  }, testInfo) => {
    const { first, second } = await openTwoTabs(context, testInfo)
    const details = await openDetails(first, 'blue-diamond', 'Blue Diamond')
    await details.getByRole('button', { name: text.saveToFavourites }).click()
    await expect(details.getByText(text.savedToFavourites)).toBeVisible()
    await details.getByRole('button', { name: text.close }).click()
    const favourites = await openFavouritesWith(second, testInfo, 'Blue Diamond')
    await favourites.getByRole('button', { name: text.close }).click()

    await switchAccountInPage(first, testInfo)

    const panel = await openAccountPanel(second, testInfo)
    await panel.getByRole('button', { name: text.favourites, exact: true }).click()
    const otherFavourites = second.getByRole('dialog', { name: text.favourites, exact: true })
    await expect(otherFavourites.getByText(text.favouritesEmpty)).toBeVisible()
    await expect(otherFavourites).not.toContainText('Blue Diamond')
  })
})
