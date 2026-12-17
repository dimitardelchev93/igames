import { expect, test, type Page } from '@playwright/test'

import { contentContainerName } from '../../src/config/breakpoints'
import { scrollerAttribute } from '../../src/config/scrollers'
import { waitForHydration } from '../helpers/hydration'
import { findLayoutFaults, setWindowWidth, sweepWidths } from '../helpers/layout'
import { gamesPagePath, siteRoutes } from '../helpers/routes'
import { planSweep } from '../helpers/sweep-widths'
import { ownViewportTag } from '../helpers/tags'
import { setRootFontSize } from '../helpers/text-size'

async function measureContentColumn(page: Page) {
  return page.evaluate((name) => {
    const column = [...document.querySelectorAll('main > *')].find((element) => {
      const style = getComputedStyle(element)
      const isSizeContainer =
        style.containerType === 'inline-size' || style.containerType === 'size'
      return isSizeContainer && style.containerName.split(' ').includes(name)
    })
    const rect = column?.getBoundingClientRect()
    return rect ? { left: rect.left, width: rect.width } : null
  }, contentContainerName)
}

test.describe('Width sweep', { tag: [ownViewportTag] }, () => {
  for (const target of siteRoutes) {
    test(`${target.name} has no layout fault at each width`, async ({
      page,
      browserName,
    }, testInfo) => {
      await page.goto(target.path)
      const plan = await planSweep(page, browserName)
      for (const container of plan.containersNotOnPage) {
        testInfo.annotations.push({ type: 'container not on page', description: container })
      }

      const faults = await sweepWidths(page, testInfo, {
        name: target.name,
        rootSelector: target.rootSelector,
        widths: plan.widths,
      })

      expect(faults).toEqual([])
    })
  }

  test('keeps the content column at 1280 px from 1600 px and the gutter at 16 px at 402 px', async ({
    page,
  }) => {
    await page.goto(gamesPagePath)

    for (const width of [1600, 1920, 3840]) {
      await setWindowWidth(page, width)
      expect(await measureContentColumn(page)).toEqual({ left: (width - 1280) / 2, width: 1280 })
    }
    await setWindowWidth(page, 402)
    expect(await measureContentColumn(page)).toEqual({ left: 16, width: 370 })
  })

  test('lets a declared scroller run from the column start to the window edge', async ({
    page,
  }) => {
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    await page.evaluate((attribute) => {
      const rail = document.createElement('div')
      rail.id = 'test-rail'
      rail.setAttribute(attribute, '')
      rail.style.cssText =
        'grid-column: content-start / window-end; container: none; overflow-x: auto;'
      document.querySelector('main')?.prepend(rail)
      const track = document.createElement('div')
      track.style.cssText = 'width: 3000px; height: 40px;'
      rail.append(track)
    }, scrollerAttribute)
    const rail = page.locator('#test-rail')
    const railContainer = await rail.evaluate((element) => getComputedStyle(element).containerName)
    expect(railContainer).not.toContain(contentContainerName)

    for (const width of [402, 1600, 2560]) {
      await setWindowWidth(page, width)
      const column = await measureContentColumn(page)
      const edges = await rail.evaluate((element) => ({
        left: element.getBoundingClientRect().left,
        right: element.getBoundingClientRect().right,
        windowWidth: document.documentElement.clientWidth,
      }))

      expect(edges.left).toBe(column?.left)
      expect(edges.right).toBe(edges.windowWidth)
      expect(await findLayoutFaults(page, 'body')).toEqual([])
    }

    await rail.evaluate(
      (element, attribute) => element.removeAttribute(attribute),
      scrollerAttribute,
    )
    expect(await findLayoutFaults(page, 'body')).toEqual([
      expect.stringMatching(/^<div> spans x \d+ to 3\d{3} in a 2560 px window$/),
    ])
  })

  test('has no layout fault with the root font size at 200%', async ({ page }) => {
    await page.goto(gamesPagePath)
    await waitForHydration(page)
    await setRootFontSize(page, '200%')

    for (const width of [402, 1600]) {
      await setWindowWidth(page, width)
      expect(await findLayoutFaults(page, 'body')).toEqual([])
    }
  })
})
