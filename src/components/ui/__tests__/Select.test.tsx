import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { Select } from '../Select'

describe('Select', () => {
  it('is a native select named by its visible label', async () => {
    const user = userEvent.setup()
    const onChange = jest.fn()
    render(
      <Select label="Sort" defaultValue="Recommended" onChange={onChange}>
        <option>Recommended</option>
        <option>Newest</option>
      </Select>,
    )

    const select = screen.getByRole('combobox', { name: 'Sort' })
    await user.selectOptions(select, 'Newest')

    expect(select).toHaveValue('Newest')
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})
