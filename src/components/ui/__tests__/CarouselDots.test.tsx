import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { CarouselDots } from '../CarouselDots'

function slideLabel(index: number, count: number) {
  return `Slide ${index + 1} of ${count}`
}

describe('CarouselDots', () => {
  it('renders a named group with one named button for each slide', () => {
    render(
      <CarouselDots
        label="Promotion slides"
        tone="subtle"
        count={4}
        current={0}
        onSelect={jest.fn()}
        getDotLabel={slideLabel}
      />,
    )

    const group = screen.getByRole('group', { name: 'Promotion slides' })
    expect(within(group).getAllByRole('button')).toHaveLength(4)
    expect(within(group).getByRole('button', { name: 'Slide 3 of 4' })).toBeInTheDocument()
  })

  it('marks only the current dot', () => {
    render(
      <CarouselDots
        label="Article slides"
        tone="muted"
        count={4}
        current={2}
        onSelect={jest.fn()}
        getDotLabel={slideLabel}
      />,
    )

    const current = screen
      .getAllByRole('button')
      .filter((dot) => dot.getAttribute('aria-current') === 'true')
    expect(current).toEqual([screen.getByRole('button', { name: 'Slide 3 of 4' })])
  })

  it('selects a slide with a click and with the keyboard', async () => {
    const user = userEvent.setup()
    const onSelect = jest.fn()
    render(
      <CarouselDots
        label="Article slides"
        tone="muted"
        count={4}
        current={0}
        onSelect={onSelect}
        getDotLabel={slideLabel}
      />,
    )

    await user.tab()
    await user.tab()
    await user.keyboard('{Enter}')
    await user.keyboard(' ')
    await user.click(screen.getByRole('button', { name: 'Slide 4 of 4' }))

    expect(onSelect.mock.calls).toEqual([[1], [1], [3]])
  })
})
