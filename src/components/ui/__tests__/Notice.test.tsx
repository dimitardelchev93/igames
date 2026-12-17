import { render, screen } from '@testing-library/react'

import { Notice } from '../Notice'

describe('Notice', () => {
  it('uses role status for info and role alert for an error', () => {
    render(
      <>
        <Notice tone="info" title="Saved">
          Demo game is in your favourites.
        </Notice>
        <Notice tone="error">The game could not be saved.</Notice>
      </>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('SavedDemo game is in your favourites.')
    expect(screen.getByRole('alert')).toHaveTextContent('The game could not be saved.')
  })
})
