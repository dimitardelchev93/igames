import type { Locator, Page, TestInfo } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import type { Dictionary } from '../../src/i18n/dictionary'

export function isPhoneProject(testInfo: TestInfo): boolean {
  return testInfo.project.name.endsWith('-phone')
}

/**
 * Opens the account panel of the header on a desktop, or the account view
 * of the phone menu, and gives the dialog that holds it.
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
  return page.getByRole('dialog', {
    name: new RegExp(`^(${account.guestPreview}|${account.title})$`),
  })
}
