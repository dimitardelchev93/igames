import { errors, type Page } from '@playwright/test'

/**
 * React marks each element that it has hydrated with an own property whose
 * name starts with this prefix. It is an internal name of React, so
 * tests/e2e/hydration.spec.ts fails when a React update changes it.
 */
export const reactElementKeyPrefix = '__reactFiber$'

const defaultHydrationTimeoutMs = 10_000

/**
 * Whether React has marked the root element. React marks it last, after it
 * has checked each element inside it, or when it commits a fresh render.
 */
export async function isHydrated(page: Page): Promise<boolean> {
  return page.evaluate(
    (prefix) => Object.keys(document.documentElement).some((key) => key.startsWith(prefix)),
    reactElementKeyPrefix,
  )
}

/**
 * Waits until React has hydrated the whole page. Call it before a test adds a
 * node to the page: during hydration React renders again a part that holds a
 * node the server did not send, and the added node disappears. The load event
 * does not mean hydration has ended, because React schedules its work later.
 */
export async function waitForHydration(
  page: Page,
  { timeout = defaultHydrationTimeoutMs }: { timeout?: number } = {},
): Promise<void> {
  try {
    await page.waitForFunction(
      (prefix) => Object.keys(document.documentElement).some((key) => key.startsWith(prefix)),
      reactElementKeyPrefix,
      { timeout },
    )
  } catch (error) {
    if (error instanceof errors.TimeoutError) {
      throw new Error(
        `The page did not hydrate within ${timeout} ms, or React changed its internal key "${reactElementKeyPrefix}" on the root element.`,
        { cause: error },
      )
    }
    throw error
  }
}
