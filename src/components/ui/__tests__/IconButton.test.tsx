import { isInaccessible, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { IconButton } from '../IconButton'

function Icon() {
  return <svg data-testid="icon" />
}

describe('IconButton', () => {
  it('takes its accessible name from the label and hides the icon', () => {
    render(
      <IconButton variant="quiet" label="Wheel">
        <Icon />
      </IconButton>,
    )

    const button = screen.getByRole('button', { name: 'Wheel' })
    expect(button).toHaveAttribute('type', 'button')
    expect(isInaccessible(screen.getByTestId('icon'))).toBe(true)
  })

  it('shows a count badge that screen readers do not read twice', () => {
    render(
      <IconButton variant="quiet" label="Rewards, 2 new" badge={2}>
        <Icon />
      </IconButton>,
    )

    const button = screen.getByRole('button', { name: 'Rewards, 2 new' })
    expect(button).toHaveTextContent('2')
    expect(isInaccessible(screen.getByText('2'))).toBe(true)
  })

  it.each([0, -1, undefined])('shows no badge for %p', (badge) => {
    render(
      <IconButton variant="quiet" label="Info centre" badge={badge}>
        <Icon />
      </IconButton>,
    )

    expect(screen.getByRole('button', { name: 'Info centre' })).toHaveTextContent(/^Info centre$/)
  })

  it('passes native button attributes and events', async () => {
    const user = userEvent.setup()
    const onClick = jest.fn()
    render(
      <IconButton variant="plain" label="Open menu" aria-haspopup="dialog" onClick={onClick}>
        <Icon />
      </IconButton>,
    )

    const button = screen.getByRole('button', { name: 'Open menu' })
    await user.click(button)

    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
