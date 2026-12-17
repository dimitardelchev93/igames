import type { Page } from '@playwright/test'

/**
 * What a grid of cards shows at the current window size. Sizes are CSS px,
 * rounded to two decimals.
 *
 * - `columns`: cards in the first row.
 * - `panelWidth`: the content box of the grid element.
 * - `clipped`: cards that leave the grid sideways or hide part of their
 *   content.
 * - `overlapping`: pairs of cards whose boxes overlap.
 */
export type GridLayout = Readonly<{
  columns: number
  rows: number
  panelWidth: number
  cardWidth: number
  cardHeight: number
  columnGap: number | null
  rowGap: number | null
  clipped: string[]
  overlapping: string[]
}>

/**
 * Measures the grid whose element matches `gridSelector`. Each visible
 * child element is a card. Null when the page has no such grid or no card.
 */
export async function measureGrid(page: Page, gridSelector: string): Promise<GridLayout | null> {
  return page.evaluate((selector) => {
    const round = (value: number) => Math.round(value * 100) / 100
    const grid = document.querySelector(selector)
    if (!grid) {
      return null
    }
    const cards = [...grid.children].filter(
      (card) => card instanceof HTMLElement && card.getClientRects().length > 0,
    )
    const boxes = cards.map((card) => card.getBoundingClientRect())
    const first = boxes[0]
    if (!first) {
      return null
    }
    const style = getComputedStyle(grid)
    const gridBox = grid.getBoundingClientRect()
    const contentLeft =
      gridBox.left + Number.parseFloat(style.borderLeftWidth) + Number.parseFloat(style.paddingLeft)
    const contentRight =
      gridBox.right -
      Number.parseFloat(style.borderRightWidth) -
      Number.parseFloat(style.paddingRight)
    const columns = boxes.filter((box) => Math.abs(box.top - first.top) < 0.5).length
    const rowStarts = new Set(boxes.map((box) => Math.round(box.top * 2) / 2))
    const second = boxes[1]
    const nextRow = boxes[columns]

    const clipped = cards.flatMap((card, index) => {
      const box = boxes[index]
      const leaves = box && (box.left < contentLeft - 0.5 || box.right > contentRight + 0.5)
      const hides = card.scrollWidth > card.clientWidth + 1
      return leaves || hides ? [`card ${index + 1}`] : []
    })
    const overlapping: string[] = []
    boxes.forEach((box, index) => {
      boxes.slice(index + 1).forEach((other, offset) => {
        const width = Math.min(box.right, other.right) - Math.max(box.left, other.left)
        const height = Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top)
        if (width > 0.5 && height > 0.5) {
          overlapping.push(`card ${index + 1} and card ${index + offset + 2}`)
        }
      })
    })

    return {
      columns,
      rows: rowStarts.size,
      panelWidth: round(contentRight - contentLeft),
      cardWidth: round(first.width),
      cardHeight: round(first.height),
      columnGap: columns > 1 && second ? round(second.left - first.right) : null,
      rowGap: nextRow ? round(nextRow.top - first.bottom) : null,
      clipped,
      overlapping,
    }
  }, gridSelector)
}
