import { render, screen } from '@testing-library/react'

import {
  FooterBackdrop,
  footerBrushShape,
  footerBrushStyle,
  footerInkBandStyle,
  footerInkStyle,
} from '../FooterBackdrop'

describe('FooterBackdrop', () => {
  it('keeps the size and offset of the reference brush at 1600 px', () => {
    expect(footerBrushShape).toEqual({
      referenceWidth: 1600,
      width: 2308,
      height: 874,
      left: -200,
      top: -117.8,
      firstSolidRow: 305,
    })
  })

  it('caps the brush at the reference size and scales it with a narrower window', () => {
    expect(footerBrushStyle()).toEqual({
      inlineSize: 'min(144.25%, 2308px)',
      insetInlineStart: 'calc(50% - min(62.5%, 1000px))',
      marginBlockStart: 'calc(-1 * min(7.3625%, 117.8px))',
    })
  })

  it('fades the ink surface out only outside the 1600 px frame', () => {
    expect(footerInkStyle().maskImage).toBe(
      'linear-gradient(to right, transparent 0, black max(0px, calc(50% - 800px)), black min(100%, calc(50% + 800px)), transparent 100%)',
    )
  })

  it('ends the ink band at the first solid row of the brush, at its scale', () => {
    expect(footerInkBandStyle()).toEqual({
      paddingBlockStart: 'max(0px, calc(min(19.0625%, 305px) - min(7.3625%, 117.8px)))',
    })
  })

  it('is a decoration with no text alternative', () => {
    render(<FooterBackdrop />)

    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByRole('presentation')).toHaveAttribute('alt', '')
  })
})
