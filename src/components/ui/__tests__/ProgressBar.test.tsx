import { render, screen } from '@testing-library/react'

import { clampProgress, ProgressBar } from '../ProgressBar'

describe('ProgressBar', () => {
  it('is a named native progress bar with its value and value text', () => {
    render(<ProgressBar value={82} label="Experience to level 8" valueText="82%" />)

    const bar = screen.getByRole('progressbar', { name: 'Experience to level 8' })
    expect(bar.tagName).toBe('PROGRESS')
    expect(bar).toHaveAttribute('value', '82')
    expect(bar).toHaveAttribute('max', '100')
    expect(bar).toHaveAttribute('aria-valuetext', '82%')
  })

  it('keeps values inside 0 to 100', () => {
    expect(clampProgress(-5)).toBe(0)
    expect(clampProgress(140)).toBe(100)
    expect(clampProgress(Number.NaN)).toBe(0)
    expect(clampProgress(0)).toBe(0)
  })
})
