import type { Page } from '@playwright/test'

/**
 * Sets the root font size, as a larger default font size in the browser
 * settings does. Sizes in rem follow it; sizes in px do not.
 */
export async function setRootFontSize(page: Page, size: `${number}%`): Promise<void> {
  await page.addStyleTag({ content: `html { font-size: ${size}; }` })
}
