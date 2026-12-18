import type { Locator, Page, TestInfo } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import type { Dictionary } from '../../src/i18n/dictionary'

export function isPhoneProject(testInfo: TestInfo): boolean {
  return testInfo.project.name.endsWith('-phone')
}

/**
 * Opens the account panel of a signed-in account on a desktop, or the
 * account view of the phone menu, and gives the dialog that holds it.
 */
export async function openAccountPanel(
  page: Page,
  testInfo: TestInfo,
  { header, account }: Dictionary = englishDictionary,
): Promise<Locator> {
  const banner = page.getByRole('banner')
  if (isPhoneProject(testInfo)) {
    await banner.getByRole('button', { name: header.menu, exact: true }).click()
    await page
      .getByRole('dialog', { name: header.menu, exact: true })
      .getByRole('button', { name: header.myAccount })
      .click()
  } else {
    await banner.getByRole('button', { name: header.myAccount, exact: true }).click()
  }
  return page.getByRole('dialog', { name: account.title, exact: true })
}

/**
 * Presses Log in or Create account of a visitor with no account: in the
 * header row on a desktop, or at the top of the phone menu, which it opens
 * when it is closed. After a log out in the phone menu the menu stays open.
 */
export async function pressSignInAction(
  page: Page,
  testInfo: TestInfo,
  name: string,
  { header }: Dictionary = englishDictionary,
): Promise<void> {
  const banner = page.getByRole('banner')
  if (isPhoneProject(testInfo)) {
    const menu = page.getByRole('dialog', { name: header.menu, exact: true })
    if (!(await menu.isVisible())) {
      await banner.getByRole('button', { name: header.menu, exact: true }).click()
    }
    await menu.getByRole('button', { name, exact: true }).click()
  } else {
    await banner.getByRole('button', { name, exact: true }).click()
  }
}
