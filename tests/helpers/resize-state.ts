import type { Locator, Page } from '@playwright/test'

import { setWindowSize } from './layout'

/**
 * Reads one named part of the page state, for example the selected filters
 * or the element with focus. A reader returns plain data, so two readings
 * compare with toEqual.
 */
export type StateReader = (page: Page) => Promise<unknown>

/**
 * The values of the visible checked checkboxes and radio buttons inside
 * `scope`. A control in a closed dialog or a hidden sidebar is not visible,
 * so the same form in another presentation reads the same.
 */
export function readCheckedValues(scope = 'body'): StateReader {
  return (page) =>
    page.evaluate(
      (selector) =>
        [...document.querySelectorAll<HTMLInputElement>(`${selector} input:checked`)]
          .filter((input) => input.getClientRects().length > 0)
          .map((input) => input.value),
      scope,
    )
}

/**
 * The value of each visible select inside `scope`, in document order.
 */
export function readSelectValues(scope = 'body'): StateReader {
  return (page) =>
    page.evaluate(
      (selector) =>
        [...document.querySelectorAll<HTMLSelectElement>(`${selector} select`)]
          .filter((select) => select.getClientRects().length > 0)
          .map((select) => select.value),
      scope,
    )
}

/**
 * The number of visible elements that match `selector`, for example the
 * loaded results.
 */
export function readCount(selector: string): StateReader {
  return (page) =>
    page.evaluate(
      (target) =>
        [...document.querySelectorAll(target)].filter(
          (element) => element.getClientRects().length > 0,
        ).length,
      selector,
    )
}

/**
 * The element with focus, described by its kind and its label, so the same
 * control in another presentation of one form reads the same.
 */
/**
 * The text of the first visible element that `find` returns, with its
 * white space joined, for example a line that sums up the active filters.
 * Null when no such element shows; the reader does not wait for one.
 */
export function readText(find: (page: Page) => Locator): StateReader {
  return async (page) => {
    const visible = find(page).filter({ visible: true })
    if ((await visible.count()) === 0) {
      return null
    }
    const text = await visible.first().textContent()
    return (text ?? '').trim().replace(/\s+/g, ' ')
  }
}

export const readFocusedControl: StateReader = (page) =>
  page.evaluate(() => {
    const active = document.activeElement
    if (!active || active === document.body) {
      return null
    }
    const kind =
      active instanceof HTMLInputElement ? `input ${active.type}` : active.tagName.toLowerCase()
    const labelled =
      active.getAttribute('aria-label') ??
      (active instanceof HTMLInputElement || active instanceof HTMLSelectElement
        ? active.labels?.[0]?.textContent
        : active.textContent)
    return { kind, label: (labelled ?? '').trim().replace(/\s+/g, ' ') }
  })

export const readPageScroll: StateReader = (page) =>
  page.evaluate(() => ({ x: Math.round(window.scrollX), y: Math.round(window.scrollY) }))

export type StateAcrossResize = Readonly<{
  before: Record<string, unknown>
  across: Record<string, unknown>
  back: Record<string, unknown>
}>

async function readAll(page: Page, readers: Readonly<Record<string, StateReader>>) {
  const state: Record<string, unknown> = {}
  for (const [name, read] of Object.entries(readers)) {
    state[name] = await read(page)
  }
  return state
}

/**
 * Reads the named state, resizes across a crossing to `across`, reads again,
 * resizes back to `from` and reads a third time. A test expects the three
 * readings to be equal.
 */
export async function readStateAcrossResize(
  page: Page,
  readers: Readonly<Record<string, StateReader>>,
  {
    from,
    across,
  }: Readonly<{
    from: Readonly<{ width: number; height: number }>
    across: Readonly<{ width: number; height: number }>
  }>,
): Promise<StateAcrossResize> {
  await setWindowSize(page, from.width, from.height)
  const before = await readAll(page, readers)
  await setWindowSize(page, across.width, across.height)
  const acrossState = await readAll(page, readers)
  await setWindowSize(page, from.width, from.height)
  const back = await readAll(page, readers)
  return { before, across: acrossState, back }
}
