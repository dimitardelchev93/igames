import { expect, test } from '@playwright/test'

import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { findAccessibilityViolations } from '../helpers/accessibility'
import { waitForHydration } from '../helpers/hydration'
import { findLayoutFaults } from '../helpers/layout'
import { measureLayoutShift } from '../helpers/layout-shift'
import { gamesPagePath } from '../helpers/routes'
import { chromiumOnlyTag, fullRunTag, ownViewportTag } from '../helpers/tags'

/**
 * Each check of the harness must fail when its fault is present. These tests
 * add the fault to the loaded page and expect the check to report it.
 */
test.describe('Test harness', { tag: [chromiumOnlyTag, ownViewportTag, fullRunTag] }, () => {
  test('the sweep reports an element wider than the window', async ({ page }) => {
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    await page.evaluate(() => {
      const wide = document.createElement('div')
      wide.style.cssText = 'width: 2000px; height: 10px;'
      document.querySelector('main')?.append(wide)
    })

    expect(await findLayoutFaults(page, 'body')).toEqual([
      'the document is 2160 px wide in a 1600 px window',
      '<div> spans x 160 to 2160 in a 1600 px window',
    ])
  })

  test('the sweep reports a wide scroller on its own, and accepts one inside a scroller', async ({
    page,
  }) => {
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    await page.evaluate(() => {
      const scroller = (width: string) => {
        const element = document.createElement('div')
        element.setAttribute('data-scroller', '')
        element.style.cssText = `width: ${width}; height: 10px; overflow-x: auto;`
        return element
      }
      const outer = scroller('100%')
      const inner = scroller('2000px')
      inner.id = 'nested'
      outer.append(inner)
      const alone = scroller('2000px')
      alone.id = 'alone'
      document.querySelector('main')?.append(outer, alone)
    })

    const faults = await findLayoutFaults(page, 'body')

    expect(faults).toContain('<div#alone> spans x 160 to 2160 in a 1600 px window')
    expect(faults.filter((fault) => fault.includes('#nested'))).toEqual([])
  })

  test('the sweep reports an overflow rule that hides the wide element', async ({ page }) => {
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    await page.evaluate(() => {
      document.body.style.overflowX = 'hidden'
      const wide = document.createElement('div')
      wide.style.cssText = 'width: 2000px; height: 10px;'
      document.querySelector('main')?.append(wide)
    })

    const faults = await findLayoutFaults(page, 'body')

    expect(faults).toContain(
      '<body> has overflow-x: hidden, which hides content that leaves the window',
    )
    expect(faults).toContain('<div> spans x 160 to 2160 in a 1600 px window')
  })

  test('the rule check reports a button with no name and unlisted low contrast', async ({
    page,
  }) => {
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    await page.evaluate(() => {
      const button = document.createElement('button')
      button.id = 'unnamed-button'
      const faint = document.createElement('p')
      faint.id = 'faint-text'
      faint.textContent = 'Faint text'
      faint.style.color = '#3a2a45'
      document.querySelector('main')?.append(button, faint)
    })

    expect(await findAccessibilityViolations(page, { include: 'main' })).toEqual([
      expect.stringMatching(/^button-name at #unnamed-button:/),
      expect.stringMatching(/^color-contrast at #faint-text:/),
    ])
  })

  test('the rule check accepts a listed contrast case', async ({ page }) => {
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    await page.evaluate(() => {
      const faint = document.createElement('p')
      faint.textContent = 'Faint text'
      faint.style.color = '#3a2a45'
      document.querySelector('main')?.append(faint)
    })
    const violations = await findAccessibilityViolations(page, { include: 'main', exceptions: [] })
    const [, foreground = '', ratio = ''] =
      /foreground (#[0-9a-f]{6}), ratio ([\d.]+)/.exec(violations.join(' ')) ?? []

    expect(violations).toHaveLength(1)
    expect(
      await findAccessibilityViolations(page, {
        include: 'main',
        exceptions: [{ name: 'test text', foreground, ratio: Number(ratio) }],
      }),
    ).toEqual([])
  })

  /**
   * The contrast measurement scrolls each measured element into view. It must
   * leave the window and each sideways rail as it found them, or the rail's
   * start control covers the next item in a later check.
   */
  test('the rule check leaves the window and the category row where they were', async ({
    page,
  }) => {
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    const categoryRow = page
      .getByRole('navigation', { name: englishDictionary.catalogue.categoriesLabel })
      .getByRole('list')
    async function readScrollPositions() {
      return {
        window: await page.evaluate(() => [window.scrollX, window.scrollY]),
        categoryRow: await categoryRow.evaluate((row) => [row.scrollLeft, row.scrollTop]),
      }
    }
    const before = await readScrollPositions()

    await findAccessibilityViolations(page, { include: 'main' })

    expect(await readScrollPositions()).toEqual(before)
  })

  test('the layout shift check reports a late block with no reserved space', async ({ page }) => {
    await page.addInitScript(() => {
      window.addEventListener('load', () => {
        setTimeout(() => {
          const late = document.createElement('div')
          late.style.cssText = 'height: 200px;'
          document.querySelector('main')?.prepend(late)
        }, 300)
      })
    })

    const layoutShift = await measureLayoutShift(page, gamesPagePath)

    expect(layoutShift.total).toBeGreaterThan(0)
  })
})
