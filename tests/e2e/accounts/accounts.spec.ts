import { createHash } from 'node:crypto'

import {
  expect,
  test as base,
  type Browser,
  type BrowserContextOptions,
  type Locator,
  type Page,
  type TestInfo,
} from '@playwright/test'

import { englishDictionary } from '../../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../../src/i18n/dictionaries/fi'
import {
  isPhoneProject as isPhone,
  openAccountPanel,
  pressSignInAction,
} from '../../helpers/accountPanel'
import { accountsTestDemo } from '../../helpers/accountsServer'
import { waitForHydration } from '../../helpers/hydration'
import { setWindowSize } from '../../helpers/layout'
import { emulateSlowConnection, measureLayoutShift } from '../../helpers/layout-shift'
import { gamesPagePath } from '../../helpers/routes'
import { chromiumOnlyTag, ownViewportTag } from '../../helpers/tags'
import { setRootFontSize } from '../../helpers/text-size'

const text = englishDictionary.account
const header = englishDictionary.header
const PASSWORD = 'e2e-synthetic-password'

/**
 * The accounts test server limits registrations and failed sign-ins for each
 * address. Each test sends its own documentation address in
 * `X-Forwarded-For`, so the tests never share a limit.
 */
function testAddress(testInfo: TestInfo): string {
  const digest = createHash('sha256')
    .update(`${testInfo.project.name} ${testInfo.testId}`)
    .digest('hex')
  return `2001:db8::${digest.slice(0, 4)}:${digest.slice(4, 8)}`
}

/** A new alias for each test and project, inside the alias rules. */
function newAlias(testInfo: TestInfo): string {
  const digest = createHash('sha256')
    .update(`${testInfo.project.name} ${testInfo.testId} ${Date.now()}`)
    .digest('hex')
  return `e2e-${digest.slice(0, 12)}`
}

type StorageState = Exclude<BrowserContextOptions['storageState'], string | undefined>

/**
 * One account for each worker, made once through the API, for the tests that
 * need a signed-in visitor but do not test the sign-in: a hash costs most of
 * a second on a runner.
 */
const test = base.extend<object, { signedInState: StorageState }>({
  signedInState: [
    async ({ browser }, use, workerInfo) => {
      const baseURL = String(workerInfo.project.use.baseURL)
      const digest = createHash('sha256')
        .update(`${workerInfo.project.name} ${workerInfo.workerIndex} ${Date.now()}`)
        .digest('hex')
      const context = await browser.newContext({
        baseURL,
        extraHTTPHeaders: {
          'X-Forwarded-For': `2001:db8:1::${digest.slice(0, 4)}:${digest.slice(4, 8)}`,
          'X-IGames-Request': '1',
          Origin: baseURL,
        },
      })
      const answer = await context.request.post('/api/account/register', {
        data: { alias: `e2e-w${digest.slice(0, 12)}`, password: PASSWORD },
      })
      expect(answer.status()).toBe(201)
      const state = await context.storageState()
      await context.close()
      await use(state)
    },
    { scope: 'worker' },
  ],
})

test.beforeEach(async ({ context }, testInfo) => {
  await context.setExtraHTTPHeaders({ 'X-Forwarded-For': testAddress(testInfo) })
})

function accountDialog(page: Page, name: string): Locator {
  return page.getByRole('dialog', { name, exact: true })
}

async function fillCredentials(
  dialog: Locator,
  alias: string,
  password: string,
  labels: { alias: string; password: string } = text,
) {
  await dialog.getByLabel(labels.alias, { exact: true }).fill(alias)
  await dialog.getByLabel(labels.password, { exact: true }).fill(password)
}

/**
 * Sends focus to the page until a session check has shown the guest: a focus
 * check runs at most every two seconds, so the test sends focus until one
 * runs. A guest has no level strip.
 */
async function expectGuestAfterChecks(page: Page) {
  await expect(async () => {
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expect(levelProgress(page)).toHaveCount(0, { timeout: 500 })
  }).toPass({ timeout: 10_000 })
}

/**
 * Expects the controls of a visitor with no account: Log in and Create
 * account in the header row on a desktop, or at the top of the phone menu,
 * and no account button and no level strip. A phone menu that is open stays
 * checked there and closes.
 */
async function expectGuestControls(page: Page, testInfo: TestInfo) {
  const banner = page.getByRole('banner')
  await expect(levelProgress(page)).toHaveCount(0)
  if (isPhone(testInfo)) {
    const menu = accountDialog(page, header.menu)
    if (!(await menu.isVisible())) {
      await banner.getByRole('button', { name: header.menu, exact: true }).click()
    }
    await expect(menu.getByRole('button', { name: text.logIn, exact: true })).toBeVisible()
    await expect(menu.getByRole('button', { name: text.createAccount, exact: true })).toBeVisible()
    await expect(menu.getByRole('button', { name: header.myAccount })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    return
  }
  await expect(banner.getByRole('button', { name: text.logIn, exact: true })).toBeVisible()
  await expect(banner.getByRole('button', { name: text.createAccount, exact: true })).toBeVisible()
  await expect(banner.getByRole('button', { name: header.myAccount, exact: true })).toHaveCount(0)
}

async function openGame(page: Page, gameId: string, name: string): Promise<Locator> {
  await page.goto(`${gamesPagePath}?game=${gameId}`)
  const details = accountDialog(page, name)
  await expect(details).toBeVisible()
  return details
}

/** Creates a new account from the header and closes Account created. */
async function createAccountFromHeader(page: Page, testInfo: TestInfo): Promise<string> {
  const alias = newAlias(testInfo)
  await pressSignInAction(page, testInfo, text.createAccount)
  const dialog = accountDialog(page, text.createAccount)
  await fillCredentials(dialog, alias, PASSWORD)
  await dialog.getByRole('button', { name: text.createAccount, exact: true }).click()
  await accountDialog(page, text.createdTitle).getByRole('button', { name: text.continue }).click()
  await expect(accountDialog(page, text.createdTitle)).toBeHidden()
  return alias
}

/** The level of the header strip of a signed-in account; a guest has no strip. */
function levelProgress(page: Page): Locator {
  return page.getByRole('banner').getByRole('progressbar').first()
}

async function logInFromHeader(page: Page, testInfo: TestInfo, alias: string, password: string) {
  await pressSignInAction(page, testInfo, text.logIn)
  const dialog = accountDialog(page, text.logIn)
  await fillCredentials(dialog, alias, password)
  await dialog.getByRole('button', { name: text.logIn, exact: true }).click()
  await expect(dialog).toBeHidden()
}

/**
 * Whether the browser itself filled the field, which is outside the page
 * state. A fresh test context has no saved password, so a value without
 * this mark comes from the page.
 */
function isFilledByBrowser(field: Locator): Promise<boolean> {
  return field.evaluate((input) =>
    CSS.supports('selector(:autofill)')
      ? input.matches(':autofill')
      : input.matches(':-webkit-autofill'),
  )
}

/** Expects an alias field and a password field with nothing typed and nothing filled. */
async function expectEmptyCredentials(dialog: Locator) {
  for (const label of [text.alias, text.password]) {
    const field = dialog.getByLabel(label, { exact: true })
    await expect(field).toHaveValue('')
    expect(await isFilledByBrowser(field)).toBe(false)
  }
}

test.describe('Accounts on', () => {
  test('a guest creates an account, sees Account created, and the header shows Level 0', async ({
    page,
  }, testInfo) => {
    const alias = newAlias(testInfo)
    await page.goto(gamesPagePath)

    await pressSignInAction(page, testInfo, text.createAccount)
    const dialog = accountDialog(page, text.createAccount)
    await expect(dialog.getByLabel(text.alias, { exact: true })).toBeFocused()
    await fillCredentials(dialog, alias, PASSWORD)
    await dialog.getByRole('button', { name: text.createAccount, exact: true }).click()

    const created = accountDialog(page, text.createdTitle)
    await expect(created.getByText(text.signedInAs.replace('{alias}', alias))).toBeVisible()
    await created.getByRole('button', { name: text.continue }).click()
    await expect(created).toBeHidden()
    await expect(levelProgress(page)).toHaveAttribute('value', '0')
    await expect(
      page.getByRole('banner').getByRole('button', {
        name: isPhone(testInfo) ? header.menu : header.myAccount,
        exact: true,
      }),
    ).toBeFocused()
  })

  test('shows one message for a wrong password and keeps the typed alias', async ({
    page,
  }, testInfo) => {
    await page.goto(gamesPagePath)
    await pressSignInAction(page, testInfo, text.logIn)
    const dialog = accountDialog(page, text.logIn)

    await dialog.getByRole('button', { name: text.logIn, exact: true }).click()
    await expect(dialog.getByText(text.errors.aliasRequired)).toBeVisible()
    await expect(dialog.getByLabel(text.alias, { exact: true })).toBeFocused()

    await fillCredentials(dialog, accountsTestDemo.alias, 'not-the-right-password')
    await dialog.getByRole('button', { name: text.logIn, exact: true }).click()

    await expect(dialog.getByText(text.errors.invalidCredentials)).toBeVisible()
    await expect(dialog.getByLabel(text.alias, { exact: true })).toHaveValue(accountsTestDemo.alias)
  })

  test('a guest saves a game through Log in, and it stays saved after the browser reopens', async ({
    page,
    browser,
  }, testInfo) => {
    const details = await openGame(page, 'blue-diamond', 'Blue Diamond')
    await details.getByRole('button', { name: text.saveToFavourites }).click()

    const signIn = accountDialog(page, text.signInToSave.replace('{game}', 'Blue Diamond'))
    await fillCredentials(signIn, accountsTestDemo.alias, accountsTestDemo.syntheticPassword)
    await signIn.getByRole('button', { name: text.logIn, exact: true }).click()

    await expect(details.getByText(text.savedToFavourites)).toBeVisible()
    await expect(details).toHaveAccessibleName('Blue Diamond')

    const state = await page.context().storageState()
    const reopened = await browser.newContext({
      ...testInfo.project.use,
      storageState: state,
      extraHTTPHeaders: { 'X-Forwarded-For': testAddress(testInfo) },
    })
    const later = await reopened.newPage()
    const laterDetails = await openGame(later, 'blue-diamond', 'Blue Diamond')
    await expect(laterDetails.getByText(text.savedToFavourites)).toBeVisible()
    await reopened.close()
  })

  test('a guest saves a game through Create account in the same view', async ({
    page,
  }, testInfo) => {
    const details = await openGame(page, 'cash-volt', 'Cash Volt')
    await details.getByRole('button', { name: text.saveToFavourites }).click()
    const signIn = accountDialog(page, text.signInToSave.replace('{game}', 'Cash Volt'))
    await signIn.getByRole('button', { name: text.createAccount, exact: true }).click()
    await fillCredentials(signIn, newAlias(testInfo), PASSWORD)

    const saves = page.waitForRequest(
      (request) => request.method() === 'PUT' && request.url().endsWith('/favourites/cash-volt'),
    )
    await signIn.getByRole('button', { name: text.createAccount, exact: true }).dblclick()
    await saves

    await expect(details.getByText(text.savedToFavourites)).toBeVisible()
    const panel = await openAccountPanelAfterDetails(page, details, testInfo)
    await panel.getByRole('button', { name: text.favourites }).click()
    await expect(accountDialog(page, text.favourites).getByRole('listitem')).toHaveCount(1)
    await expect(accountDialog(page, text.favourites)).toContainText('Cash Volt')
  })

  test('Back and Escape return to the details and save nothing', async ({ page }, testInfo) => {
    const putRequests: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'PUT') putRequests.push(request.url())
    })
    const details = await openGame(page, 'reactoonz', 'Reactoonz')
    const signInName = text.signInToSave.replace('{game}', 'Reactoonz')

    await details.getByRole('button', { name: text.saveToFavourites }).click()
    await accountDialog(page, signInName)
      .getByRole('button', { name: text.backToGame.replace('{game}', 'Reactoonz') })
      .click()
    await expect(details).toHaveAccessibleName('Reactoonz')

    await details.getByRole('button', { name: text.saveToFavourites }).click()
    await expect(accountDialog(page, signInName)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(details).toHaveAccessibleName('Reactoonz')
    await expect(details).toBeVisible()

    await details.getByRole('button', { name: text.close }).click()
    await logInFromHeader(
      page,
      testInfo,
      accountsTestDemo.alias,
      accountsTestDemo.syntheticPassword,
    )
    expect(putRequests).toEqual([])
  })

  test('sign-out shows the guest at once, and another tab follows', async ({ page }, testInfo) => {
    await page.goto(gamesPagePath)
    await createAccountFromHeader(page, testInfo)
    const otherTab = await page.context().newPage()
    await otherTab.goto(gamesPagePath)
    await expect(levelProgress(otherTab)).toHaveAttribute('value', '0')

    const panel = await openAccountPanel(page, testInfo)
    await panel.getByRole('button', { name: text.logOut }).click()

    await expectGuestControls(page, testInfo)
    await expect(levelProgress(otherTab)).toHaveCount(0)
  })

  test('a sign-out and a closed dialog leave no alias and no password in the form', async ({
    page,
  }, testInfo) => {
    await page.goto(gamesPagePath)
    await createAccountFromHeader(page, testInfo)
    const panel = await openAccountPanel(page, testInfo)
    await panel.getByRole('button', { name: text.logOut }).click()
    await expectGuestControls(page, testInfo)

    await pressSignInAction(page, testInfo, text.createAccount)
    await expectEmptyCredentials(accountDialog(page, text.createAccount))

    await accountDialog(page, text.createAccount)
      .getByRole('button', { name: text.logIn, exact: true })
      .click()
    const logIn = accountDialog(page, text.logIn)
    await fillCredentials(logIn, accountsTestDemo.alias, 'not-the-right-password')
    await logIn.getByRole('button', { name: text.logIn, exact: true }).click()
    await expect(logIn.getByText(text.errors.invalidCredentials)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(logIn).toBeHidden()

    await pressSignInAction(page, testInfo, text.logIn)
    await expectEmptyCredentials(logIn)
    await expect(logIn.getByText(text.errors.invalidCredentials)).toBeHidden()
  })

  test('Escape back to the game details leaves no alias and no password for the next Save', async ({
    page,
  }) => {
    const details = await openGame(page, 'reactoonz', 'Reactoonz')
    const signIn = accountDialog(page, text.signInToSave.replace('{game}', 'Reactoonz'))

    await details.getByRole('button', { name: text.saveToFavourites }).click()
    await fillCredentials(signIn, 'typed-alias', PASSWORD)
    await page.keyboard.press('Escape')
    await expect(details).toHaveAccessibleName('Reactoonz')

    await details.getByRole('button', { name: text.saveToFavourites }).click()
    await expectEmptyCredentials(signIn)
  })

  test('an expired session shows the guest controls at the next check', async ({
    browser,
    signedInState,
  }, testInfo) => {
    const page = await signedInPage(browser, signedInState, testInfo)
    await page.goto(gamesPagePath)
    await expect(levelProgress(page)).toHaveAttribute('value', '0')
    await page.context().clearCookies()

    await expectGuestAfterChecks(page)
    await expectGuestControls(page, testInfo)
  })

  test('a slow first check shows neither the guest controls nor a value of another state', async ({
    browser,
    signedInState,
  }, testInfo) => {
    const page = await signedInPage(browser, signedInState, testInfo)
    let release: () => void = () => undefined
    const released = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route('**/api/account/session', async (route) => {
      await released
      await route.continue()
    })

    await page.goto(gamesPagePath)
    await expect(page.locator('html')).toHaveAttribute('data-account-checking', '')
    const banner = page.getByRole('banner')
    const visibleGuestActions = banner
      .getByRole('button', { name: new RegExp(`^(${text.logIn}|${text.createAccount})$`) })
      .filter({ visible: true })
    const visiblePercent = banner.getByText(/\d+%/).filter({ visible: true })
    await expect(visibleGuestActions).toHaveCount(0)
    await expect(visiblePercent).toHaveCount(0)

    release()
    await expect(page.locator('html')).not.toHaveAttribute('data-account-checking')
    await expect(levelProgress(page)).toHaveAttribute('value', '0')
    await expect(visibleGuestActions).toHaveCount(0)
  })

  test('Deposit asks a guest to log in one time and keeps one Log in button', async ({ page }) => {
    await page.goto('/deposit')
    const dialog = accountDialog(page, text.logIn)
    await expect(dialog).toBeVisible()
    await expect(page.getByRole('main').getByText(text.gateNotice)).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    const gateButton = page.getByRole('main').getByRole('button', { name: text.logIn, exact: true })
    await expect(gateButton).toBeFocused()

    await gateButton.click()
    await expect(dialog).toBeVisible()
  })

  test('Deposit shows a signed-in account no gate', async ({
    browser,
    signedInState,
  }, testInfo) => {
    const page = await signedInPage(browser, signedInState, testInfo)
    await page.goto('/deposit')
    const panel = await openAccountPanel(page, testInfo)
    await expect(panel.getByRole('button', { name: text.logOut })).toBeVisible()
    await expect(page.getByText(text.gateNotice)).toHaveCount(0)
    await expect(accountDialog(page, text.logIn)).toBeHidden()
  })
})

/** A page in a new context with the signed-in state of the worker. */
async function signedInPage(
  browser: Browser,
  storageState: StorageState,
  testInfo: TestInfo,
): Promise<Page> {
  const context = await browser.newContext({
    ...testInfo.project.use,
    storageState,
    extraHTTPHeaders: { 'X-Forwarded-For': testAddress(testInfo) },
  })
  return context.newPage()
}

/**
 * The details dialog is modal, so the header is out of reach while it is
 * open: the test closes it first.
 */
async function openAccountPanelAfterDetails(page: Page, details: Locator, testInfo: TestInfo) {
  await details.getByRole('button', { name: text.close }).click()
  await expect(details).toBeHidden()
  return openAccountPanel(page, testInfo)
}

/**
 * The account panel and the account button of the full row, for a signed-in
 * account: a visitor with no account has neither.
 */
test.describe('The account panel in the full row', { tag: [ownViewportTag] }, () => {
  const fullRowSize = { width: 1300, height: 900 } as const

  test('stays inside a short window with 200% text and scrolls inside itself', async ({
    browser,
    signedInState,
  }, testInfo) => {
    const page = await signedInPage(browser, signedInState, testInfo)
    await setWindowSize(page, 1300, 420)
    await page.goto(gamesPagePath)
    await expect(levelProgress(page)).toHaveAttribute('value', '0')
    await setRootFontSize(page, '200%')
    await page
      .getByRole('banner')
      .getByRole('button', { name: header.myAccount, exact: true })
      .click()

    const panel = page.locator('header [role="dialog"]').and(accountDialog(page, text.title))
    await expect(panel).toBeVisible()
    await expect(panel.getByRole('button', { name: text.logOut })).toBeAttached()
    expect(
      await panel.evaluate((node) => {
        const box = node.getBoundingClientRect()
        return box.top >= 0 && box.bottom <= window.innerHeight && box.left >= 0
      }),
    ).toBe(true)
    expect(await panel.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true)
  })

  test('the account button grows with the avatar at 200% text, keeps 40 px and its focus ring', async ({
    browser,
    signedInState,
  }, testInfo) => {
    const page = await signedInPage(browser, signedInState, testInfo)
    await setWindowSize(page, fullRowSize.width, fullRowSize.height)
    await page.goto(gamesPagePath)
    await expect(levelProgress(page)).toHaveAttribute('value', '0')
    const banner = page.getByRole('banner')
    const button = banner.getByRole('button', { name: header.myAccount, exact: true })
    const measure = () =>
      button.evaluate((element) => {
        const avatar = element.firstElementChild
        if (!avatar) {
          throw new Error('No avatar in the account button')
        }
        return {
          button: element.getBoundingClientRect().width,
          avatar: avatar.getBoundingClientRect().width,
          textFits: avatar.scrollWidth <= avatar.clientWidth,
        }
      })

    expect(await measure()).toEqual({ button: 40, avatar: 40, textFits: true })
    expect(await button.evaluate((element) => getComputedStyle(element).minInlineSize)).toBe('40px')

    const readRing = (control: Locator) =>
      control.evaluate((element) => {
        const style = getComputedStyle(element)
        return [style.outlineStyle, style.outlineWidth, style.outlineColor, style.outlineOffset]
      })
    const wheel = banner.getByRole('button', { name: header.wheel, exact: true })
    await wheel.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    const wheelRing = await readRing(wheel)
    await banner.getByRole('link', { name: 'Deposit', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(button).toBeFocused()
    const accountRing = await readRing(button)
    expect(accountRing[0]).not.toBe('none')
    expect(accountRing).toEqual(wheelRing)

    await setRootFontSize(page, '200%')
    const large = await measure()
    expect(large.avatar).toBeGreaterThan(40)
    expect(large.button).toBe(large.avatar)
    expect(large.textFits).toBe(true)
  })
})

test.describe('Sessions across the server, tabs and history', () => {
  test('a session that the server ended while the cookie stays shows the guest, and a new log in works', async ({
    page,
    playwright,
  }, testInfo) => {
    await page.goto(gamesPagePath)
    const alias = await createAccountFromHeader(page, testInfo)
    const baseURL = String(testInfo.project.use.baseURL)
    const cookies = await page.context().cookies()
    const otherClient = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: {
        'X-Forwarded-For': testAddress(testInfo),
        'X-IGames-Request': '1',
        Origin: baseURL,
        Cookie: cookies.map(({ name, value }) => `${name}=${value}`).join('; '),
      },
    })
    expect((await otherClient.post('/api/account/sign-out')).status()).toBe(204)
    expect((await otherClient.get('/api/account/favourites')).status()).toBe(401)
    await otherClient.dispose()
    expect((await page.context().cookies()).map(({ name }) => name)).toContain('igames-session')

    await expectGuestAfterChecks(page)

    await logInFromHeader(page, testInfo, alias, PASSWORD)
    await expect(levelProgress(page)).toHaveAttribute('value', '0')
  })

  test('a tab with no broadcast channel shows the guest at its next focus after a sign-out in another tab', async ({
    page,
  }, testInfo) => {
    await page.goto(gamesPagePath)
    await createAccountFromHeader(page, testInfo)
    const quietTab = await page.context().newPage()
    await quietTab.addInitScript(() => {
      Reflect.deleteProperty(window, 'BroadcastChannel')
    })
    await quietTab.goto(gamesPagePath)
    await expect(levelProgress(quietTab)).toHaveAttribute('value', '0')
    expect(await quietTab.evaluate(() => 'BroadcastChannel' in window)).toBe(false)

    const panel = await openAccountPanel(page, testInfo)
    await panel.getByRole('button', { name: text.logOut }).click()
    await expect(page.getByText(text.loggedOut)).toBeAttached()

    await quietTab.bringToFront()
    await expectGuestAfterChecks(quietTab)
  })

  /**
   * Only Chromium lets a test freeze a page. The tab with no broadcast
   * channel covers the same return in each engine.
   */
  test(
    'a suspended tab shows the guest when it resumes after a sign-out in another tab',
    { tag: [chromiumOnlyTag] },
    async ({ page }, testInfo) => {
      await page.goto(gamesPagePath)
      await createAccountFromHeader(page, testInfo)
      const sleepingTab = await page.context().newPage()
      await sleepingTab.goto(gamesPagePath)
      await expect(levelProgress(sleepingTab)).toHaveAttribute('value', '0')
      const lifecycle = await page.context().newCDPSession(sleepingTab)
      await lifecycle.send('Page.setWebLifecycleState', { state: 'frozen' })

      const panel = await openAccountPanel(page, testInfo)
      await panel.getByRole('button', { name: text.logOut }).click()
      await expect(page.getByText(text.loggedOut)).toBeAttached()

      await lifecycle.send('Page.setWebLifecycleState', { state: 'active' })
      await expectGuestAfterChecks(sleepingTab)
    },
  )

  test('Back and Forward after a sign-out on another page show the guest and never the account', async ({
    page,
  }, testInfo) => {
    await page.context().addInitScript(() => {
      const record = () => {
        const bar = document.querySelector('header [role="progressbar"]')
        if (bar?.getAttribute('aria-valuenow') === '0') {
          sessionStorage.setItem('account-level-shown', location.pathname)
        }
      }
      new MutationObserver(record).observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
      })
    })
    await page.goto(gamesPagePath)
    await createAccountFromHeader(page, testInfo)
    await page.goto('/deposit')
    const panel = await openAccountPanel(page, testInfo)
    await panel.getByRole('button', { name: text.logOut }).click()
    await expect(page.getByRole('main').getByText(text.gateNotice)).toBeVisible()
    await page.evaluate(() => sessionStorage.removeItem('account-level-shown'))

    await page.goBack()
    await expect(page).toHaveURL(new RegExp(`${gamesPagePath}$`))
    await expectGuestControls(page, testInfo)
    await page.goForward()
    await expect(page.getByRole('main').getByText(text.gateNotice)).toBeVisible()

    expect(await page.evaluate(() => sessionStorage.getItem('account-level-shown'))).toBeNull()
  })
})

test.describe('A guest save in Finnish', () => {
  const fi = finnishDictionary.account

  test('saves once through Create account, keeps the page state, and follows the server after a reload and a removal', async ({
    page,
  }, testInfo) => {
    const saves: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'PUT' && request.url().includes('/api/account/favourites/')) {
        saves.push(new URL(request.url()).pathname)
      }
    })
    await page.goto(`/fi${gamesPagePath}?sort=a-z`)
    await waitForHydration(page)
    const tiles = page.locator('main [data-game-id]')
    await expect(tiles).toHaveCount(20)
    await page.getByRole('button', { name: finnishDictionary.catalogue.loadMore }).click()
    await expect(tiles).toHaveCount(40)
    const pageAddress = page.url()
    const tile = tiles.nth(30)
    await tile.scrollIntoViewIfNeeded()
    const readTileTop = () => tile.evaluate((element) => element.getBoundingClientRect().top)
    const tileTopBefore = await readTileTop()
    const gameId = String(await tile.getAttribute('data-game-id'))
    const gameName = String(await tile.getByRole('img').getAttribute('alt'))

    await tile.click()
    const details = accountDialog(page, gameName)
    await expect(details).toBeVisible()
    const detailsAddress = page.url()
    await details.getByRole('button', { name: fi.saveToFavourites }).click()
    const signIn = accountDialog(page, fi.signInToSave.replace('{game}', gameName))
    await signIn.getByRole('button', { name: fi.createAccount, exact: true }).click()
    await fillCredentials(signIn, newAlias(testInfo), PASSWORD, fi)
    await signIn.getByRole('button', { name: fi.createAccount, exact: true }).dblclick()

    await expect(details.getByText(fi.savedToFavourites)).toBeVisible()
    await expect(details).toHaveAccessibleName(gameName)
    expect(page.url()).toBe(detailsAddress)
    expect(saves).toEqual([`/api/account/favourites/${gameId}`])

    await page.keyboard.press('Escape')
    await expect(details).toBeHidden()
    expect(page.url()).toBe(pageAddress)
    await expect(tiles).toHaveCount(40)
    /*
     * The level strip of the new account appears above the catalogue, so the
     * scroll offset grows by its height; the tile stays where it was.
     */
    expect(Math.abs((await readTileTop()) - tileTopBefore)).toBeLessThanOrEqual(1)

    await page.reload()
    await waitForHydration(page)
    await tiles.nth(30).click()
    await expect(accountDialog(page, gameName).getByText(fi.savedToFavourites)).toBeVisible()
    await page.keyboard.press('Escape')

    const panel = await openAccountPanel(page, testInfo, finnishDictionary)
    await panel.getByRole('button', { name: fi.favourites, exact: true }).click()
    const favourites = accountDialog(page, fi.favourites)
    await favourites
      .getByRole('button', { name: fi.removeFavourite.replace('{game}', gameName) })
      .click()
    await expect(favourites.getByText(fi.favouritesEmpty)).toBeVisible()
    await page.keyboard.press('Escape')

    await tiles.nth(30).click()
    await expect(
      accountDialog(page, gameName).getByRole('button', { name: fi.saveToFavourites }),
    ).toBeVisible()
    expect(saves).toHaveLength(1)
  })
})

/**
 * The guest and the signed-in states, from load to idle and on a slow
 * connection: the session check, the gate and the account values must move
 * nothing that is painted. The accounts-off pages have their own cases in
 * `layout-stability.spec.ts`.
 */
const connections = [
  { connection: 'load to idle', prepare: (): Promise<void> => Promise.resolve() },
  { connection: 'slow connection', prepare: emulateSlowConnection },
] as const

test.describe('Layout stability with accounts on', { tag: [chromiumOnlyTag] }, () => {
  for (const path of [gamesPagePath, '/deposit']) {
    for (const { connection, prepare } of connections) {
      test(`a guest sees no layout shift on ${path}, ${connection}`, async ({ page }) => {
        await prepare(page)

        const layoutShift = await measureLayoutShift(page, path)

        expect(layoutShift.entries).toEqual([])
        expect(layoutShift.total).toBe(0)
      })

      test(`a signed-in visitor sees no layout shift on ${path}, ${connection}`, async ({
        browser,
        signedInState,
      }, testInfo) => {
        const page = await signedInPage(browser, signedInState, testInfo)
        await prepare(page)

        const layoutShift = await measureLayoutShift(page, path)

        expect(layoutShift.entries).toEqual([])
        expect(layoutShift.total).toBe(0)
        const session = await page.request.get('/api/account/session')
        expect(await session.json()).toMatchObject({ account: { level: 0 } })
      })
    }
  }
})
