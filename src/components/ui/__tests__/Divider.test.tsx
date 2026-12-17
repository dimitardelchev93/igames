import { render, screen } from '@testing-library/react'

import { Divider } from '../Divider'

describe('Divider', () => {
  it('is a separator that a screen reader announces', () => {
    render(<Divider />)

    expect(screen.getByRole('separator')).toBeInstanceOf(HTMLHRElement)
  })

  it('uses the standard line unless the subtle tone is asked for', () => {
    render(
      <>
        <Divider data-testid="standard" />
        <Divider data-testid="subtle" tone="subtle" />
      </>,
    )

    expect(screen.getByTestId('standard')).toHaveClass('divider')
    expect(screen.getByTestId('standard')).not.toHaveClass('subtle')
    expect(screen.getByTestId('subtle')).toHaveClass('divider', 'subtle')
  })

  it('keeps the class of the caller and the attributes of an hr', () => {
    render(<Divider className="licenceLine" aria-hidden="false" id="footer-line" />)

    expect(screen.getByRole('separator')).toHaveClass('divider', 'licenceLine')
    expect(screen.getByRole('separator')).toHaveAttribute('id', 'footer-line')
  })
})
