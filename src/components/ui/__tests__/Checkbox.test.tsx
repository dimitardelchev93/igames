import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { Checkbox } from '../Checkbox'

describe('Checkbox', () => {
  it('is a native checkbox named by its label that toggles from the label and Space', async () => {
    const user = userEvent.setup()
    render(<Checkbox name="supplier">Demo supplier 1</Checkbox>)

    const box = screen.getByRole('checkbox', { name: 'Demo supplier 1' })
    await user.click(screen.getByText('Demo supplier 1'))
    expect(box).toBeChecked()
    await user.keyboard(' ')
    expect(box).not.toBeChecked()
  })

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup()
    render(
      <Checkbox name="supplier" disabled>
        Demo supplier 3
      </Checkbox>,
    )

    await user.click(screen.getByText('Demo supplier 3'))
    expect(screen.getByRole('checkbox', { name: 'Demo supplier 3' })).not.toBeChecked()
  })
})
