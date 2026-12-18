import { expect, test, type Page } from '@playwright/test'

import { isHydrated, waitForHydration } from '../helpers/hydration'
import { gamesPagePath } from '../helpers/routes'
import { fullRunTag, ownViewportTag } from '../helpers/tags'

const schedulerDelayMs = 1500

/**
 * Delays each MessagePort message, which React's scheduler uses for its
 * work, so hydration comes after the load event, as on a slow test runner.
 */
async function delayHydration(page: Page): Promise<void> {
  await page.addInitScript((delay) => {
    const postMessage = Object.getOwnPropertyDescriptor(MessagePort.prototype, 'postMessage')
      ?.value as (this: MessagePort, message: unknown) => void
    MessagePort.prototype.postMessage = function (this: MessagePort, message: unknown) {
      setTimeout(() => postMessage.call(this, message), delay)
    }
  }, schedulerDelayMs)
}

async function addNodeToMain(page: Page): Promise<void> {
  await page.evaluate(() => {
    const node = document.createElement('p')
    node.id = 'added-by-test'
    node.textContent = 'Added by a test'
    document.querySelector('main')?.append(node)
  })
}

test.describe('Hydration wait', { tag: [ownViewportTag, fullRunTag] }, () => {
  test('a node added after the wait stays when hydration comes after the load event', async ({
    page,
  }) => {
    await delayHydration(page)
    await page.goto(gamesPagePath)
    expect(await isHydrated(page)).toBe(false)

    await waitForHydration(page)
    await addNodeToMain(page)

    await expect(page.locator('#added-by-test')).toHaveCount(1)
    await page.evaluate(
      (delay) => new Promise((resolve) => setTimeout(resolve, delay)),
      schedulerDelayMs,
    )
    await expect(page.locator('#added-by-test')).toHaveCount(1)
  })

  test('a node added before hydration disappears, so a test must wait', async ({ page }) => {
    await delayHydration(page)
    await page.goto(gamesPagePath)
    expect(await isHydrated(page)).toBe(false)

    await addNodeToMain(page)
    await expect(page.locator('#added-by-test')).toHaveCount(1)
    await waitForHydration(page)

    await expect(page.locator('#added-by-test')).toHaveCount(0)
  })

  test('stops with a clear message when the page does not hydrate', async ({ page }) => {
    await page.setContent('<main><p>Static page</p></main>')

    await expect(waitForHydration(page, { timeout: 500 })).rejects.toThrow(
      'The page did not hydrate within 500 ms, or React changed its internal key "__reactFiber$" on the root element.',
    )
  })
})
