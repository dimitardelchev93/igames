import { expect, type Locator, type Page } from '@playwright/test'

import { galleryPath } from '../../src/config/routes'
import { waitForHydration } from './hydration'
import { setWindowSize } from './layout'

/**
 * Opens the component gallery with reduced motion, so a dialog is in its
 * final place as soon as it opens, and waits until React has hydrated it:
 * gallery tests add styles to the page and read values that the browser
 * fills in after hydration.
 */
export async function openGallery(page: Page): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(galleryPath)
  await expect(page.getByRole('heading', { level: 1, name: 'Component gallery' })).toBeVisible()
  await waitForHydration(page)
}

/**
 * Opens the component gallery in a window of the given size.
 */
export async function openGalleryAt(
  page: Page,
  { width, height }: Readonly<{ width: number; height: number }>,
): Promise<void> {
  await setWindowSize(page, width, height)
  await openGallery(page)
}

/**
 * The gallery section of one component, found by its heading.
 */
export function gallerySection(page: Page, title: string): Locator {
  return page.getByRole('region', { name: title, exact: true })
}

/**
 * The copy of a component in one container frame of the gallery. The test
 * writes the name itself, so a change of the frame names fails the tests.
 */
export function galleryFrame(page: Page, title: string, width: number): Locator {
  return page.getByRole('region', { name: `${title} in a ${width} px container`, exact: true })
}

/**
 * The name of the button that opens the filter form demo. It holds the
 * number of chosen filters, such as "Filters (1)".
 */
export const galleryFiltersButtonName = /^Filters \(\d+\)$/

/**
 * Opens a dialog of the gallery's Dialog section with the button of that
 * name, waits until the dialog shows and returns it.
 */
export async function openGalleryDialog(
  page: Page,
  buttonName: string | RegExp,
  dialogName: string,
): Promise<Locator> {
  await gallerySection(page, 'Dialog').getByRole('button', { name: buttonName }).click()
  const dialog = page.getByRole('dialog', { name: dialogName })
  await expect(dialog).toBeVisible()
  return dialog
}

/**
 * Sets the start of keyboard navigation at an element that is not focusable,
 * as a click on text does, so the next Tab moves to the control after it.
 */
export async function startKeyboardAt(target: Locator): Promise<void> {
  await target.click({ position: { x: 1, y: 1 } })
}

export type FocusRing = Readonly<{ color: string; style: string; width: string }>

/**
 * The focus outline that the browser draws for an element.
 */
export async function readFocusRing(target: Locator): Promise<FocusRing> {
  return target.evaluate((element) => {
    const style = getComputedStyle(element)
    return { color: style.outlineColor, style: style.outlineStyle, width: style.outlineWidth }
  })
}

/**
 * Whether the element that has focus is inside the given element.
 */
export async function hasFocusInside(container: Locator): Promise<boolean> {
  return container.evaluate((element) => element.contains(document.activeElement))
}
