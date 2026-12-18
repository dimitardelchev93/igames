import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { renderToString } from 'react-dom/server'

import { Rail, RailItem } from '../Rail'

const clientWidth = 400
const pitch = 120
const itemWidth = 100

/**
 * Gives the track and its items the boxes of a row at a scroll position:
 * items of 100 px with a pitch of 120 px, in a visible row of 400 px.
 */
function layOut(track: HTMLElement) {
  Object.defineProperty(track, 'clientWidth', { configurable: true, value: clientWidth })
  Object.defineProperty(track, 'clientLeft', { configurable: true, value: 0 })
  track.getBoundingClientRect = () => ({ left: 0, right: clientWidth }) as DOMRect
  within(track)
    .getAllByRole('listitem')
    .forEach((item, index) => {
      const box = () => {
        const left = index * pitch - track.scrollLeft
        return { left, right: left + itemWidth } as DOMRect
      }
      item.getBoundingClientRect = box
    })
}

function SampleRail({ count }: Readonly<{ count: number }>) {
  return (
    <Rail label="Sample" fade="overflow">
      {Array.from({ length: count }, (_, index) => (
        <RailItem key={index}>
          <a href={`#item-${index}`}>Item {index + 1}</a>
        </RailItem>
      ))}
    </Rail>
  )
}

/** Moves the track and lets the measurement of the next frame run. */
async function scrollTo(track: HTMLElement, position: number) {
  track.scrollLeft = position
  fireEvent.scroll(track)
  await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
}

beforeEach(() => {
  Reflect.deleteProperty(globalThis, 'ResizeObserver')
})

describe('a rail with overflow fades', () => {
  it('renders both fades and the end state in the server HTML', () => {
    const view = renderToString(<SampleRail count={6} />)

    expect(view).toContain('data-fade="overflow" data-overflow="end"')
    expect(view.match(/class="fade fade(Start|End)" aria-hidden="true"/g)).toHaveLength(2)
  })

  it('names the edges with an item beyond them as the row scrolls', async () => {
    const { rerender, container } = render(<SampleRail count={6} />)
    const track = screen.getByRole('list', { name: 'Sample' })
    layOut(track)

    await scrollTo(track, 0)
    expect(container.innerHTML).toContain('data-overflow="end"')
    await scrollTo(track, 150)
    expect(container.innerHTML).toContain('data-overflow="start end"')
    await scrollTo(track, 6 * pitch - pitch + itemWidth - clientWidth)
    expect(container.innerHTML).toContain('data-overflow="start"')

    rerender(<SampleRail count={6} />)
    expect(container.innerHTML).toContain('data-overflow="start"')
  })

  it('measures again when the items change, also after a render that keeps the rail', async () => {
    const { rerender, container } = render(<SampleRail count={6} />)
    const track = screen.getByRole('list', { name: 'Sample' })
    layOut(track)
    await scrollTo(track, 150)
    expect(container.innerHTML).toContain('data-overflow="start end"')

    track.scrollLeft = 0
    rerender(<SampleRail count={3} />)
    await act(() => Promise.resolve())

    expect(container.innerHTML).toContain('data-overflow=""')
  })
})
