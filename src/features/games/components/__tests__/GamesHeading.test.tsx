import { render, screen } from '@testing-library/react'

import { GamesHeading } from '../GamesHeading'

describe('GamesHeading', () => {
  it('renders Casino Games as a level-one heading', () => {
    render(<GamesHeading>Casino Games</GamesHeading>)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Casino Games')
  })
})
