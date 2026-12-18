import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect, useRef, useState } from 'react'

import { useFocusFallback } from '../useFocusFallback'

function Panel({ active = true }: Readonly<{ active?: boolean }>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const [loading, setLoading] = useState(false)
  useFocusFallback(containerRef, titleRef, active)
  return (
    <>
      <div ref={containerRef}>
        <h2 ref={titleRef} tabIndex={-1}>
          Panel title
        </h2>
        {loading ? (
          <p>Loading</p>
        ) : (
          <button type="button" onClick={() => setLoading(true)}>
            Retry
          </button>
        )}
        <button type="button">Stays</button>
      </div>
      <button type="button" onClick={() => setLoading(true)}>
        Outside
      </button>
    </>
  )
}

describe('useFocusFallback', () => {
  it('moves focus to the fallback when the view removes the focused control', async () => {
    const user = userEvent.setup()
    render(<Panel />)

    await user.click(screen.getByRole('button', { name: 'Retry' }))

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Panel title' })).toHaveFocus())
  })

  it('leaves focus that the visitor moved out of the container', async () => {
    const user = userEvent.setup()
    render(<Panel />)
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await user.click(screen.getByRole('button', { name: 'Stays' }))

    await user.click(screen.getByRole('button', { name: 'Outside' }))

    expect(screen.getByRole('button', { name: 'Outside' })).toHaveFocus()
  })

  it('does nothing while the container is not active', async () => {
    const user = userEvent.setup()
    render(<Panel active={false} />)

    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(screen.getByRole('heading', { name: 'Panel title' })).not.toHaveFocus()
  })

  it('lets a feature that moves focus in the next frame win, and never focuses the title first', async () => {
    const user = userEvent.setup()
    render(<ClearingPanel strategy="frame" />)
    const title = screen.getByRole('heading', { name: 'Filters' })
    const titleFocus = jest.fn()
    title.addEventListener('focus', titleFocus)

    await user.click(screen.getByRole('button', { name: 'Clear all filters' }))

    await waitFor(() => expect(screen.getByRole('button', { name: 'Show results' })).toHaveFocus())
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.getByRole('button', { name: 'Show results' })).toHaveFocus()
    expect(titleFocus).not.toHaveBeenCalled()
  })

  it('lets a feature effect that checks for lost focus still find it lost', async () => {
    const user = userEvent.setup()
    render(<ClearingPanel strategy="effect-if-lost" />)
    const title = screen.getByRole('heading', { name: 'Filters' })
    const titleFocus = jest.fn()
    title.addEventListener('focus', titleFocus)

    await user.click(screen.getByRole('button', { name: 'Clear all filters' }))

    await waitFor(() => expect(screen.getByRole('button', { name: 'Show results' })).toHaveFocus())
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(titleFocus).not.toHaveBeenCalled()
  })
})

/**
 * A panel whose "Clear all filters" button goes away when pressed, as in
 * the filter form, with a feature rule that moves focus by itself: in the
 * next frame, or in an effect that runs only when focus was lost.
 */
function ClearingPanel({ strategy }: Readonly<{ strategy: 'frame' | 'effect-if-lost' }>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const targetRef = useRef<HTMLButtonElement>(null)
  const titleTookFocus = useRef(false)
  const [cleared, setCleared] = useState(false)
  useFocusFallback(containerRef, titleRef, true)

  useEffect(() => {
    if (strategy === 'effect-if-lost' && cleared && !titleTookFocus.current) {
      targetRef.current?.focus()
    }
  }, [cleared, strategy])

  return (
    <div ref={containerRef}>
      <h2
        ref={titleRef}
        tabIndex={-1}
        onFocus={() => {
          titleTookFocus.current = true
        }}
      >
        Filters
      </h2>
      {cleared ? null : (
        <button
          type="button"
          onClick={() => {
            setCleared(true)
            if (strategy === 'frame') {
              requestAnimationFrame(() => targetRef.current?.focus())
            }
          }}
        >
          Clear all filters
        </button>
      )}
      <button type="button" ref={targetRef}>
        Show results
      </button>
    </div>
  )
}
