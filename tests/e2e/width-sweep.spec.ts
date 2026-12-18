import { expect, test } from '@playwright/test'

import { scrollerAttribute } from '../../src/config/layoutAttributes'
import { readBreakpoints } from '../helpers/breakpoints'
import { measureContentColumn } from '../helpers/expected-layouts'
import { waitForHydration } from '../helpers/hydration'
import { findLayoutFaults, setWindowWidth, sweepWidths } from '../helpers/layout'
import { gamesPagePath, siteRoutes } from '../helpers/routes'
import { planSweep } from '../helpers/sweep-widths'
import { ownViewportTag } from '../helpers/tags'
import { findWindowShapeFaults } from '../helpers/window-shapes'

test.describe('Width sweep', { tag: [ownViewportTag] }, () => {
  for (const route of siteRoutes) {
    test(`${route.name} has no layout fault at each width, in both resize directions`, async ({
      page,
    }, testInfo) => {
      test.slow(
        route.requiredContainers.length > 0,
        'the sweep adds the widths around each container crossing of the route',
      )
      await page.goto(route.path)
      const plan = await planSweep(page, route)
      for (const breakpoint of plan.unlistedBreakpoints) {
        testInfo.annotations.push({ type: 'container not required here', description: breakpoint })
      }
      testInfo.annotations.push({
        type: 'sweep plan',
        description: `${plan.widths.length} widths up, ${plan.returnWidths.length} down: ${plan.widths.join(' ')}`,
      })
      for (const crossing of plan.crossings) {
        testInfo.annotations.push({
          type: 'container crossing',
          description: `${crossing.breakpoint} ${crossing.direction} at ${crossing.windowWidth} px (${crossing.component})`,
        })
      }
      expect(plan.missingComponents).toEqual([])

      const growing = await sweepWidths(page, testInfo, {
        name: route.name,
        rootSelector: route.rootSelector,
        widths: plan.widths,
      })
      const narrowing = await sweepWidths(page, testInfo, {
        name: `${route.name} narrowing`,
        rootSelector: route.rootSelector,
        widths: plan.returnWidths,
      })

      expect([...growing, ...narrowing]).toEqual([])
    })

    test(`${route.name} has no layout fault in each window shape`, async ({ page }) => {
      await page.goto(route.path)

      expect(await findWindowShapeFaults(page, route.rootSelector)).toEqual([])
    })
  }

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
    expect(railContainer).not.toContain(readBreakpoints().contentContainer)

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
})
