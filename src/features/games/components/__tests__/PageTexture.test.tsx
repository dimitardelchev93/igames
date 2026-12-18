import { render, screen } from '@testing-library/react'

import { PageTexture, pageTextureShape, pageTextureStyle } from '../PageTexture'

describe('PageTexture', () => {
  it('keeps the size and offsets of the reference texture at 1600 px', () => {
    expect(pageTextureShape).toEqual({
      referenceWidth: 1600,
      width: 2134.23,
      height: 1457.74,
      columnOffset: 621.75,
      top: 457.68,
    })
  })

  it('places the texture from the content column and the page top, capped at the reference size', () => {
    const style = pageTextureStyle()

    expect(style.inlineSize).toBe('min(133.3894%, 2134.23px)')
    expect(style.insetInlineStart).toBe(
      'calc(max(var(--layout-gutter), calc((100% - var(--layout-content-max-width)) / 2)) + min(38.8594%, 621.75px))',
    )
    expect(style.marginBlockStart).toBe('min(28.605%, 457.68px)')
  })

  it('is a decoration with no text alternative', () => {
    render(<PageTexture />)

    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByRole('presentation')).toHaveAttribute('alt', '')
  })
})
