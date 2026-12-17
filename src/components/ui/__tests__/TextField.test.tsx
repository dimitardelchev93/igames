import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { TextField } from '../TextField'

describe('TextField', () => {
  it('is named by its label and described by its hint', () => {
    render(<TextField label="Alias" hint="3 to 20 letters or numbers." />)

    const input = screen.getByRole('textbox', { name: 'Alias' })
    expect(input).toHaveAccessibleDescription('3 to 20 letters or numbers.')
    expect(input).not.toHaveAttribute('aria-invalid')
  })

  it('marks an error and links the message', () => {
    render(<TextField label="Alias" hint="Help." error="Too short." />)

    const input = screen.getByRole('textbox', { name: 'Alias' })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Help. Too short.')
  })

  it('shows and hides a password with a named toggle', async () => {
    const user = userEvent.setup()
    render(<TextField label="Password" type="password" />)

    const input = screen.getByLabelText('Password', { selector: 'input' })
    const toggle = screen.getByRole('button', { name: 'Show password', pressed: false })
    expect(input).toHaveAttribute('type', 'password')

    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Hide password', pressed: true })).toBe(toggle)

    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'password')
  })
})
