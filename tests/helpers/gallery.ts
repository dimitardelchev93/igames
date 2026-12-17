import { expect, type Locator, type Page } from '@playwright/test'

import { waitForHydration } from './hydration'

export const galleryPath = '/gallery'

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
 * The gallery section of one component, found by its heading.
 */
export function gallerySection(page: Page, title: string): Locator {
  return page.getByRole('region', { name: title, exact: true })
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
