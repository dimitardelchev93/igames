import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { Chip } from '../Chip'
import { localizedRoute } from '@/i18n/languageAddress'

const gamesPageRoute = localizedRoute('/casino', 'en')

describe('Chip', () => {
  it('is a toggle button that reports its selected state', async () => {
    const user = userEvent.setup()
    const onClick = jest.fn()
    render(
      <>
        <Chip selected>All</Chip>
        <Chip onClick={onClick}>Slots</Chip>
      </>,
    )

    expect(screen.getByRole('button', { name: 'All', pressed: true })).toHaveAttribute(
      'type',
      'button',
    )
    const slots = screen.getByRole('button', { name: 'Slots', pressed: false })
    await user.click(slots)
    slots.focus()
    await user.keyboard(' ')
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it('is a link with aria-current when it has an address', () => {
    render(
      <Chip href={gamesPageRoute} selected icon={<svg data-testid="icon" />}>
        All
      </Chip>,
    )

    const link = screen.getByRole('link', { name: 'All' })
    expect(link).toHaveAttribute('aria-current', 'page')
    expect(link).not.toHaveAttribute('aria-pressed')
  })
})
