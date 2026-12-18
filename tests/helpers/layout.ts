import { mkdir } from 'node:fs/promises'
import path from 'node:path'

import type { Page, TestInfo } from '@playwright/test'

import { decorationAttribute, scrollerAttribute } from '../../src/config/layoutAttributes'
import { sweepWindowHeight } from './widths'

export type WidthFault = Readonly<{ width: number; fault: string }>

/**
 * Finds the layout faults of the page at its current window width:
 * - the document is wider than the window;
 * - html or body clips sideways overflow, which hides such a fault;
 * - an element below `rootSelector` leaves the window and is not inside a
 *   declared scroller;
 * - an element that is not a declared scroller hides part of its content with
 *   overflow-x hidden or clip;
 * - a declared scroller does not scroll.
 * A declared decoration may crop its picture, and the content inside it is
 * not checked. The decoration itself must stay inside the window, and it is a
 * fault unless it is hidden from assistive technology, holds no text and no
 * focusable or interactive element, and is absolutely positioned, so it adds
 * no space to the layout.
 */
export async function findLayoutFaults(page: Page, rootSelector: string): Promise<string[]> {
  return page.evaluate(
    ({ rootSelector, scrollerAttribute, decorationAttribute }) => {
      const faults: string[] = []
      const documentElement = document.documentElement
      const windowWidth = documentElement.clientWidth
      const clips = (overflow: string) => overflow === 'hidden' || overflow === 'clip'
      const scrolls = (overflow: string) => overflow === 'auto' || overflow === 'scroll'
      const describeElement = (element: Element) => {
        const id = element.id ? `#${element.id}` : ''
        const classes = [...element.classList].map((name) => `.${name}`).join('')
        const text = (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)
        return `<${element.tagName.toLowerCase()}${id}${classes}>${text ? ` "${text}"` : ''}`
      }

      const interactiveSelector =
        'a[href], button, input, select, textarea, [tabindex], [contenteditable]'
      const findDecorationFaults = (element: Element, style: CSSStyleDeclaration) => {
        const name = describeElement(element)
        return [
          element.getAttribute('aria-hidden') === 'true'
            ? null
            : `decoration ${name} is not hidden with aria-hidden="true"`,
          (element.textContent ?? '').trim() === '' ? null : `decoration ${name} holds text`,
          element.matches(interactiveSelector) || element.querySelector(interactiveSelector)
            ? `decoration ${name} holds a focusable or interactive element`
            : null,
          style.position === 'absolute'
            ? null
            : `decoration ${name} has position: ${style.position}, so it takes space in the layout`,
        ].filter((fault): fault is string => fault !== null)
      }

      if (documentElement.scrollWidth > windowWidth) {
        faults.push(
          `the document is ${documentElement.scrollWidth} px wide in a ${windowWidth} px window`,
        )
      }
      for (const element of [documentElement, document.body]) {
        const overflowX = getComputedStyle(element).overflowX
        if (clips(overflowX)) {
          faults.push(
            `<${element.tagName.toLowerCase()}> has overflow-x: ${overflowX}, which hides content that leaves the window`,
          )
        }
      }

      const root = document.querySelector(rootSelector)
      if (!root) {
        faults.push(`no element matches ${rootSelector}`)
        return faults
      }
      for (const element of [root, ...root.querySelectorAll('*')]) {
        const style = getComputedStyle(element)
        if (style.display === 'none' || style.display === 'contents') {
          continue
        }
        const isScroller = element.hasAttribute(scrollerAttribute)
        if (isScroller && !scrolls(style.overflowX)) {
          faults.push(
            `${describeElement(element)} is a declared scroller but has overflow-x: ${style.overflowX}`,
          )
        }
        if (element.parentElement?.closest(`[${scrollerAttribute}]`)) {
          continue
        }
        const isDecoration = element.hasAttribute(decorationAttribute)
        if (isDecoration) {
          faults.push(...findDecorationFaults(element, style))
        }
        if (!isDecoration && element.parentElement?.closest(`[${decorationAttribute}]`)) {
          continue
        }
        const rect = element.getBoundingClientRect()
        const isVisuallyHiddenText = rect.width <= 1 && rect.height <= 1
        if (
          !isScroller &&
          !isDecoration &&
          !isVisuallyHiddenText &&
          clips(style.overflowX) &&
          element.scrollWidth > element.clientWidth + 1
        ) {
          faults.push(
            `${describeElement(element)} hides ${element.scrollWidth - element.clientWidth} px of its content with overflow-x: ${style.overflowX}`,
          )
        }
        if (!isVisuallyHiddenText && (rect.left < -0.5 || rect.right > windowWidth + 0.5)) {
          faults.push(
            `${describeElement(element)} spans x ${Math.round(rect.left)} to ${Math.round(rect.right)} in a ${windowWidth} px window`,
          )
        }
      }
      return faults
    },
    { rootSelector, scrollerAttribute, decorationAttribute },
  )
}

/**
 * Resizes the window and waits two frames, so that media and container
 * queries and the layout have settled.
 */
export async function setWindowSize(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height })
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      }),
  )
}

/**
 * Resizes the window to a width at the sweep height.
 */
export async function setWindowWidth(page: Page, width: number): Promise<void> {
  await setWindowSize(page, width, sweepWindowHeight)
}

function fileTimestamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('-')
}

/**
 * Checks the page at each width in one page load. With E2E_SWEEP_SCREENSHOTS
 * set to a folder, it also writes one full-page screenshot for each width
 * there. The default run writes none.
 */
export async function sweepWidths(
  page: Page,
  testInfo: TestInfo,
  { name, rootSelector, widths }: { name: string; rootSelector: string; widths: readonly number[] },
): Promise<WidthFault[]> {
  const screenshotFolder = process.env.E2E_SWEEP_SCREENSHOTS
  if (screenshotFolder) {
    await mkdir(screenshotFolder, { recursive: true })
  }
  const timestamp = fileTimestamp(new Date())
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const faults: WidthFault[] = []
  for (const width of widths) {
    await setWindowWidth(page, width)
    for (const fault of await findLayoutFaults(page, rootSelector)) {
      faults.push({ width, fault })
    }
    if (screenshotFolder) {
      await page.screenshot({
        fullPage: true,
        path: path.join(
          screenshotFolder,
          `${timestamp}-sweep-${testInfo.project.name}-${slug}-${width}.png`,
        ),
      })
    }
  }
  return faults
}

/**
 * The width of the window without a classic scrollbar: the width that the
 * page content can use.
 */
export async function readClientWidth(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.clientWidth)
}
