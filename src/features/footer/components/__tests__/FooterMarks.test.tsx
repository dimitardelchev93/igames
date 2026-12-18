import { render, screen, within } from '@testing-library/react'

import { footerEntry, type FooterMark } from '@/content/entries/footer'

import { FooterMarks } from '../FooterMarks'

const testImage = { src: '/mark.png', width: 96, height: 54 }

describe('FooterMarks', () => {
  it('gives each mark of either kind exactly one accessible name', () => {
    const marks: FooterMark[] = [
      { kind: 'image', name: 'Image mark', image: testImage, width: 48, height: 27.2 },
      { kind: 'text', name: 'Text mark' },
    ]
    render(<FooterMarks label="Demo marks" marks={marks} />)

    const list = within(screen.getByRole('list', { name: 'Demo marks' }))
    expect(list.getAllByRole('listitem').map((mark) => mark.textContent)).toEqual(['', 'Text mark'])
    expect(list.getAllByRole('img').map((image) => image.getAttribute('alt'))).toEqual([
      'Image mark',
    ])
  })

  it('reserves the display size of an image mark and keeps its aspect ratio', () => {
    render(
      <FooterMarks
        label="Demo marks"
        marks={[{ kind: 'image', name: 'GCB', image: testImage, width: 48, height: 27.2 }]}
      />,
    )

    const image = screen.getByRole('img', { name: 'GCB' })
    expect(image).toHaveAttribute('width', '48')
    expect(image).toHaveAttribute('height', '27')
    expect(image).toHaveStyle({ inlineSize: '48px', blockSize: '27.2px' })
  })

  it('holds the three marks of the reference in order: GCB and 18+ as images, Peluuri.fi as text', () => {
    expect(footerEntry.shared.marks.map(({ kind, name }) => [kind, name])).toEqual([
      ['image', 'GCB'],
      ['image', '18+'],
      ['text', 'Peluuri.fi'],
    ])
    const ageLimit = footerEntry.shared.marks[1]
    expect(ageLimit).toMatchObject({ width: 36, height: 36 })
  })
})
