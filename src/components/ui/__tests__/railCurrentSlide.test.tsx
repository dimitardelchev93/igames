import { fireEvent, render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'

import { Rail, RailItem } from '../Rail'
import { currentSlideAttribute } from '../railAttributes'

const slideLabels = ['Article 1 of 3', 'Article 2 of 3', 'Article 3 of 3']

class TestResizeObserver {
  observe() {}
  disconnect() {}
}

function articleLikeRail(paginated = true) {
  return (
    <Rail
      label="Articles"
      snap="start"
      pagination={paginated ? { label: 'Article slides', slideLabels, tone: 'muted' } : undefined}
    >
      {slideLabels.map((name) => (
        <RailItem key={name}>{name}</RailItem>
      ))}
    </Rail>
  )
}

/** Three 400 px slides in a 400 px row, as the article rail on a phone. */
function shapeLikeArticles(list: HTMLElement) {
  Object.defineProperty(list, 'clientWidth', { configurable: true, value: 400 })
  Object.defineProperty(list, 'scrollWidth', { configurable: true, value: 1200 })
  list.getBoundingClientRect = () => ({ left: 0, right: 400 }) as DOMRect
  within(list)
    .getAllByRole('listitem')
    .forEach((item, index) => {
      item.getBoundingClientRect = () => ({ left: index * 400 - list.scrollLeft }) as DOMRect
    })
}

function markedItems(): string[] {
  return screen
    .getAllByRole('listitem')
    .filter((item) => item.hasAttribute(currentSlideAttribute))
    .map((item) => item.textContent ?? '')
}

beforeEach(() => {
  Reflect.deleteProperty(window, 'matchMedia')
  globalThis.ResizeObserver = TestResizeObserver as unknown as typeof ResizeObserver
})

describe('the current slide mark of a rail', () => {
  it('is absent from the server HTML', () => {
    expect(renderToString(articleLikeRail())).not.toContain(currentSlideAttribute)
  })

  it('marks the current item and moves the mark with the dots', () => {
    render(articleLikeRail())
    const list = screen.getByRole('list', { name: 'Articles' })
    list.scrollTo = jest.fn() as typeof list.scrollTo
    expect(markedItems()).toHaveLength(1)
    shapeLikeArticles(list)
    fireEvent(list, new Event('scrollend'))
    expect(markedItems()).toEqual(['Article 1 of 3'])

    fireEvent.click(screen.getByRole('button', { name: 'Article 3 of 3' }))
    expect(markedItems()).toEqual(['Article 3 of 3'])

    list.scrollLeft = 400
    fireEvent(list, new Event('scrollend'))
    expect(markedItems()).toEqual(['Article 2 of 3'])
  })

  it('leaves a rail with no dots unmarked', () => {
    render(articleLikeRail(false))

    expect(markedItems()).toEqual([])
  })
})
