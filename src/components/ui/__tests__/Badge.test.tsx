import { isInaccessible, render, screen } from '@testing-library/react'

import { Badge, formatBadgeCount } from '../Badge'

describe('Badge', () => {
  it.each([0, -3, Number.NaN])('shows nothing for %p', (count) => {
    const { container } = render(<Badge count={count} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('shows the count and hides the number from screen readers', () => {
    render(<Badge count={2} />)

    expect(isInaccessible(screen.getByText('2'))).toBe(true)
  })

  it('names a badge that stands alone', () => {
    render(<Badge count={3} label="3 unread messages" />)

    expect(screen.getByText('3 unread messages')).toBeInTheDocument()
    expect(isInaccessible(screen.getByText('3'))).toBe(true)
  })

  it('shows 99+ above 99', () => {
    expect(formatBadgeCount(99)).toBe('99')
    expect(formatBadgeCount(100)).toBe('99+')
  })
})
