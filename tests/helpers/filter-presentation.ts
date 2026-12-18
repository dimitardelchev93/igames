import { expect, type Locator, type Page } from '@playwright/test'

import { scrollLockAttribute } from '../../src/components/ui/scrollLock'
import { readClientWidth, setWindowSize } from './layout'
import { readFocusedControl, readPageScroll } from './resize-state'

/**
 * The parts of a filter form that has three presentations: a dialog that
 * fills the usable screen (sheet), a dialog at one side (drawer), and a
 * sidebar in the page. `opener` finds the button that opens the dialog.
 */
export type FilterFormParts = Readonly<{
  dialogName: string
  sidebarName: string
  opener: (page: Page) => Locator
}>

export type FilterPresentation = 'sheet' | 'drawer' | 'sidebar' | 'closed'

/**
 * What a test checks after each step: the presentation, whether the page
 * scroll is locked, the page scroll position and the control with focus.
 */
export type FilterFormState = Readonly<{
  presentation: FilterPresentation
  scrollLocked: boolean
  scroll: unknown
  focus: unknown
}>

/**
 * Whether a dialog takes the whole width that the page content can use. A
 * side drawer leaves part of that width free.
 */
export async function fillsUsableWidth(page: Page, dialog: Locator): Promise<boolean> {
  const box = await dialog.boundingBox()
  const usableWidth = await readClientWidth(page)
  return box !== null && box.width >= usableWidth - 0.5
}

export async function readFilterPresentation(
  page: Page,
  { dialogName, sidebarName }: FilterFormParts,
): Promise<FilterPresentation> {
  if (await page.getByRole('complementary', { name: sidebarName }).isVisible()) {
    return 'sidebar'
  }
  const dialog = page.getByRole('dialog', { name: dialogName })
  if (!(await dialog.isVisible())) {
    return 'closed'
  }
  return (await fillsUsableWidth(page, dialog)) ? 'sheet' : 'drawer'
}

export async function readFilterFormState(
  page: Page,
  parts: FilterFormParts,
): Promise<FilterFormState> {
  return {
    presentation: await readFilterPresentation(page, parts),
    scrollLocked: await page
      .locator('html')
      .evaluate((root, attribute) => root.hasAttribute(attribute), scrollLockAttribute),
    scroll: await readPageScroll(page),
    focus: await readFocusedControl(page),
  }
}

/**
 * Opens the dialog with its button and waits until it shows.
 */
export async function openFilterForm(page: Page, parts: FilterFormParts): Promise<FilterFormState> {
  await parts.opener(page).click()
  await expect(page.getByRole('dialog', { name: parts.dialogName })).toBeVisible()
  return readFilterFormState(page, parts)
}

/**
 * Closes the dialog with Escape and waits until it is gone.
 */
export async function closeFilterForm(
  page: Page,
  parts: FilterFormParts,
): Promise<FilterFormState> {
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: parts.dialogName })).toBeHidden()
  return readFilterFormState(page, parts)
}

/**
 * Resizes the window while the form is in any presentation and reads the
 * state after the layout has settled.
 */
export async function resizeFilterForm(
  page: Page,
  parts: FilterFormParts,
  size: Readonly<{ width: number; height: number }>,
): Promise<FilterFormState> {
  await setWindowSize(page, size.width, size.height)
  return readFilterFormState(page, parts)
}
