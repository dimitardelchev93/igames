import type { Page } from '@playwright/test'

import { waitForHydration } from './hydration'
import type { RequiredContainer } from './routes'
import { compileSass } from './sass'

/**
 * The width and the height of a game card in the reference.
 */
const referenceCard = { width: 178.72, height: 236.13 } as const

/**
 * A catalogue-shaped fixture for the grid helpers, added to the main landmark
 * of a loaded page so it gets the real page grid and gutters. It uses the
 * real breakpoint mixins: a 224 px sidebar with a 24 px gap from the
 * `filters-sidebar` breakpoint, and two to five columns of cards with the
 * reference card proportions from `grid-3-columns`, `grid-4-columns` and
 * `grid-5-columns`. The catalogue task replaces it with the real grid.
 */
export const gridFixture = {
  frame: '[data-fixture="catalogue-frame"]',
  grid: '[data-fixture="game-grid"]',
  cardCount: 20,
  cardGap: 16,
  sidebarWidth: 224,
  sidebarGap: 24,
  cardRatio: referenceCard.width / referenceCard.height,
} as const

/**
 * The Sass of a game grid with the real column breakpoints: two columns,
 * then three, four and five from `grid-3-columns`, `grid-4-columns` and
 * `grid-5-columns`, with cards in the reference proportions.
 */
export function gameGridSass(gridSelector: string, cardSelector: string): string {
  return `${gridSelector} {
       display: grid;
       grid-template-columns: repeat(2, minmax(0, 1fr));
       gap: ${gridFixture.cardGap}px;
       @include breakpoints.container-up(grid-3-columns) {
         grid-template-columns: repeat(3, minmax(0, 1fr));
       }
       @include breakpoints.container-up(grid-4-columns) {
         grid-template-columns: repeat(4, minmax(0, 1fr));
       }
       @include breakpoints.container-up(grid-5-columns) {
         grid-template-columns: repeat(5, minmax(0, 1fr));
       }
     }
     ${cardSelector} {
       aspect-ratio: ${referenceCard.width} / ${referenceCard.height};
     }`
}

export const gridFixtureContainers: readonly RequiredContainer[] = [
  { container: 'content', component: gridFixture.frame },
  { container: 'game-grid', component: gridFixture.grid },
]

let compiledCss: string | undefined

function gridFixtureCss(): string {
  const { sidebarWidth, sidebarGap } = gridFixture
  compiledCss ??= compileSass(
    `@use 'breakpoints';
     [data-fixture='section'] {
       min-block-size: 150vh;
     }
     [data-fixture='catalogue-frame'] {
       display: grid;
       grid-template-columns: minmax(0, 1fr);
       gap: ${sidebarGap}px;
       @include breakpoints.container-up(filters-sidebar) {
         grid-template-columns: ${sidebarWidth}px minmax(0, 1fr);
       }
     }
     [data-fixture='sidebar'] {
       display: none;
       block-size: 400px;
       background: #2a1d38;
       @include breakpoints.container-up(filters-sidebar) {
         display: block;
       }
     }
     [data-fixture='results'] {
       @include breakpoints.query-container(game-grid);
     }
     ${gameGridSass("[data-fixture='game-grid']", "[data-fixture='card']")}
     [data-fixture='card'] {
       background: #3b2a4d;
     }`,
  )
  return compiledCss
}

/**
 * Waits for hydration, then adds the fixture as the last section of main.
 */
export async function addGridFixture(page: Page): Promise<void> {
  await waitForHydration(page)
  await page.evaluate(
    ({ css, cardCount }) => {
      const style = document.createElement('style')
      style.textContent = css
      document.head.append(style)
      const part = (tag: string, name: string, children: Element[] = []) => {
        const element = document.createElement(tag)
        element.dataset.fixture = name
        element.append(...children)
        return element
      }
      const cards = Array.from({ length: cardCount }, () => part('div', 'card'))
      const sidebar = part('aside', 'sidebar')
      sidebar.setAttribute('aria-label', 'Fixture filters')
      const section = document.createElement('section')
      section.dataset.fixture = 'section'
      section.setAttribute('aria-label', 'Grid fixture')
      section.append(
        part('div', 'catalogue-frame', [
          sidebar,
          part('div', 'results', [part('div', 'game-grid', cards)]),
        ]),
      )
      document.querySelector('main')?.append(section)
    },
    { css: gridFixtureCss(), cardCount: gridFixture.cardCount },
  )
}
