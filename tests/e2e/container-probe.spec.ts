import path from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import {
  readBreakpointList,
  readBreakpoints,
  type ContainerBreakpoint,
} from '../helpers/breakpoints'
import { findContainerCrossings, readQueryContainerWidth } from '../helpers/container-probe'
import { setWindowWidth } from '../helpers/layout'
import { projectSassFolder } from '../helpers/sass'
import { planSweep } from '../helpers/sweep-widths'
import { fullRunTag, ownViewportTag } from '../helpers/tags'

function containerBreakpoint(name: string, width: number, container: string): ContainerBreakpoint {
  return { name, width, query: 'container', container, provisional: false }
}

/**
 * A frame that opens a 400 px side panel when it reaches 900 px, and a
 * results column beside it. While the window grows, the results column
 * reaches 600 px at 600 px, gets narrower than 600 px at 900 px when the
 * panel opens, and reaches 600 px again at 1000 px.
 */
const sidePanelFixture = `
  <style>
    body { margin: 0; }
    .frame { container: frame / inline-size; }
    .layout { display: grid; grid-template-columns: minmax(0, 1fr); }
    .panel { display: none; }
    @container frame (width >= 900px) {
      .layout { grid-template-columns: 400px minmax(0, 1fr); }
      .panel { display: block; }
    }
    .results { container: results / inline-size; }
    .card { block-size: 10px; }
  </style>
  <div class="frame">
    <div class="layout"><aside class="panel"></aside><div class="results"><div class="card"></div></div></div>
  </div>`

const sidePanelProbes = [
  { breakpoint: containerBreakpoint('panel-open', 900, 'frame'), component: '.layout' },
  { breakpoint: containerBreakpoint('results-wide', 600, 'results'), component: '.card' },
]

async function readCustomProperty(page: Page, selector: string, property: string) {
  return page
    .locator(selector)
    .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name).trim(), property)
}

test.describe('Container probe', { tag: [ownViewportTag, fullRunTag] }, () => {
  test('finds each crossing of a container that gets narrower while the window grows', async ({
    page,
  }) => {
    await page.setContent(sidePanelFixture)

    const crossings = await findContainerCrossings(page, sidePanelProbes, {
      range: [280, 1400],
      mediaWidths: [],
    })

    expect(
      crossings.map(({ breakpoint, direction, windowWidth }) => ({
        breakpoint,
        direction,
        windowWidth,
      })),
    ).toEqual([
      { breakpoint: 'results-wide', direction: 'up', windowWidth: 600 },
      { breakpoint: 'panel-open', direction: 'up', windowWidth: 900 },
      { breakpoint: 'results-wide', direction: 'down', windowWidth: 900 },
      { breakpoint: 'results-wide', direction: 'up', windowWidth: 1000 },
    ])
  })

  test('measures the content box, the size that the container query compares', async ({ page }) => {
    await page.setContent(`
      <style>
        body { margin: 0; }
        .box { container: box / inline-size; margin: 0 20px; padding: 0 12px; border: 3px solid; }
        @container box (width >= 500px) { .item { --wide: yes; } }
      </style>
      <div class="box"><p class="item">Item</p></div>`)

    await setWindowWidth(page, 600)
    expect(await readQueryContainerWidth(page, '.item', 'box')).toMatchObject({
      state: 'found',
      width: 600 - 2 * 20 - 2 * 3 - 2 * 12,
    })
    const [crossing] = await findContainerCrossings(
      page,
      [{ breakpoint: containerBreakpoint('box-wide', 500, 'box'), component: '.item' }],
      { range: [280, 1400], mediaWidths: [] },
    )
    expect(crossing).toMatchObject({ direction: 'up', windowWidth: 570 })

    await setWindowWidth(page, 569)
    expect(await readCustomProperty(page, '.item', '--wide')).toBe('')
    await setWindowWidth(page, 570)
    expect(await readCustomProperty(page, '.item', '--wide')).toBe('yes')
  })

  test('measures the container of the named component when two containers share a name', async ({
    page,
  }) => {
    await page.setContent(`
      <style>
        body { margin: 0; }
        .row { display: flex; }
        .card { container: card / inline-size; }
        #narrow { inline-size: 30%; }
        #wide { inline-size: 60%; }
      </style>
      <div class="row">
        <div class="card" id="narrow"><p class="title">Narrow</p></div>
        <div class="card" id="wide"><p class="title">Wide</p></div>
      </div>`)
    const breakpoint = containerBreakpoint('card-wide', 450, 'card')

    await setWindowWidth(page, 1000)
    expect(await readQueryContainerWidth(page, '#narrow .title', 'card')).toMatchObject({
      width: 300,
    })
    expect(await readQueryContainerWidth(page, '#wide .title', 'card')).toMatchObject({
      width: 600,
    })
    const crossings = await findContainerCrossings(
      page,
      [
        { breakpoint, component: '#narrow .title' },
        { breakpoint, component: '#wide .title' },
      ],
      { range: [280, 2000], mediaWidths: [] },
    )
    expect(crossings.map(({ component, windowWidth }) => ({ component, windowWidth }))).toEqual([
      { component: '#wide .title', windowWidth: 750 },
      { component: '#narrow .title', windowWidth: 1500 },
    ])
  })

  test('reports a required component that is missing and annotates an unlisted container', async ({
    page,
  }) => {
    await page.setContent(sidePanelFixture)

    const plan = await planSweep(
      page,
      {
        requiredContainers: [
          { container: 'frame', component: '.layout' },
          { container: 'results', component: '.card' },
          { container: 'results', component: '.missing-card' },
          { container: 'results', component: '.panel' },
        ],
      },
      [
        { name: 'wide-window', width: 1200, query: 'media', provisional: false },
        ...sidePanelProbes.map(({ breakpoint }) => breakpoint),
        containerBreakpoint('sidebar-wide', 300, 'sidebar'),
      ],
    )

    expect(plan.missingComponents).toEqual([
      'component .missing-card is not on the page',
      'component .panel has no ancestor query container named results',
    ])
    expect(plan.unlistedBreakpoints).toEqual(['sidebar-wide (container sidebar)'])
    expect(plan.widths).toEqual(
      expect.arrayContaining([599, 600, 601, 899, 900, 901, 999, 1000, 1001]),
    )
    expect(plan.returnWidths).toEqual([...plan.returnWidths].sort((left, right) => right - left))
    expect(plan.returnWidths).toEqual(expect.arrayContaining([1199, 1200, 1201, 600]))
  })

  test('reads the same Sass list as the unit tests', () => {
    expect(projectSassFolder).toBe(path.resolve(__dirname, '../../src/sass'))
    expect(readBreakpoints()).toEqual(readBreakpointList(projectSassFolder))
  })
})
