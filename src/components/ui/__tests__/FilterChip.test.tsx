import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { FilterChip } from '../FilterChip'

describe('FilterChip', () => {
  it('is a named group with one remove button that has its own name', async () => {
    const user = userEvent.setup()
    const onRemove = jest.fn()
    render(<FilterChip label="Slots" onRemove={onRemove} />)

    const group = screen.getByRole('group', { name: 'Slots' })
    const remove = within(group).getByRole('button', { name: 'Remove Slots' })
    expect(within(group).getAllByRole('button')).toHaveLength(1)

    remove.focus()
    await user.keyboard('{Enter}')
    await user.click(remove)
    expect(onRemove).toHaveBeenCalledTimes(2)
  })

  it('takes a translated remove name', () => {
    render(
      <FilterChip label="Kolikkopelit" removeLabel="Poista Kolikkopelit" onRemove={jest.fn()} />,
    )

    expect(screen.getByRole('button', { name: 'Poista Kolikkopelit' })).toBeInTheDocument()
  })
})
