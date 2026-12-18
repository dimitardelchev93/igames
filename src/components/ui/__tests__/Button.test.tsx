import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { Button } from '../Button'
import { localizedRoute } from '@/i18n/languageAddress'

const gamesPageRoute = localizedRoute('/casino', 'en')

describe('Button', () => {
  it('renders a native button of type button by default', () => {
    render(<Button variant="primary">Deposit</Button>)

    const button = screen.getByRole('button', { name: 'Deposit' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toBeEnabled()
  })

  it('runs its action on a click and on Enter and Space', async () => {
    const user = userEvent.setup()
    const onClick = jest.fn()
    render(
      <Button variant="secondary" onClick={onClick}>
        Load More
      </Button>,
    )

    await user.click(screen.getByRole('button', { name: 'Load More' }))
    await user.keyboard('{Enter}')
    await user.keyboard(' ')

    expect(onClick).toHaveBeenCalledTimes(3)
  })

  it('renders a link when it has an address', () => {
    render(
      <Button variant="primary" href={gamesPageRoute}>
        Games page
      </Button>,
    )

    expect(screen.getByRole('link', { name: 'Games page' })).toHaveAttribute('href', '/casino')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('keeps its name and ignores activation while pending', async () => {
    const user = userEvent.setup()
    const onClick = jest.fn()
    render(
      <form onSubmit={onClick}>
        <Button variant="primary" type="submit" pending onClick={onClick}>
          Read More
        </Button>
      </form>,
    )

    const button = screen.getByRole('button', { name: 'Read More' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveAttribute('type', 'button')
    await user.click(button)

    expect(onClick).not.toHaveBeenCalled()
  })

  it('is not focusable or active when disabled', async () => {
    const user = userEvent.setup()
    const onClick = jest.fn()
    render(
      <Button variant="primary" disabled onClick={onClick}>
        Deposit
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Deposit' })
    await user.tab()
    await user.click(button)

    expect(button).toBeDisabled()
    expect(button).not.toHaveFocus()
    expect(onClick).not.toHaveBeenCalled()
  })

  it('adds a layout class of its parent', () => {
    render(
      <Button variant="primary" className="grid-place">
        Deposit
      </Button>,
    )

    expect(screen.getByRole('button', { name: 'Deposit' })).toHaveClass('grid-place')
  })
})
