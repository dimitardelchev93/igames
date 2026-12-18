import { render, screen, within } from '@testing-library/react'

import { resolveEntry } from '@/content/contentEntry'
import {
  footerEntry,
  type FooterMark,
  type FooterMarkId,
  type FooterMarkLink,
} from '@/content/entries/footer'
import { languages } from '@/i18n/languages'

import { fixtureFooterAddresses } from '../../fixtures/footerFixtures'
import { FooterMarks } from '../FooterMarks'

const testImage = { src: '/mark.png', width: 96, height: 54 }

const testLinks: Readonly<Record<FooterMarkId, FooterMarkLink>> = {
  gcb: {
    destination: { kind: 'external', href: 'https://example.com/' },
    description: 'image site (opens in a new tab)',
  },
  ageLimit: {
    destination: { kind: 'footerPage', page: 'responsibleGaming' },
    description: 'a footer page',
  },
  peluuri: {
    destination: { kind: 'external', href: 'https://example.org/' },
    description: 'text site (opens in a new tab)',
  },
}

function showMarks(marks: readonly FooterMark[], links = testLinks) {
  render(
    <FooterMarks
      label="Demo marks"
      marks={marks}
      links={links}
      addresses={fixtureFooterAddresses}
    />,
  )
}

const expectedNames = {
  en: [
    "GCB – the regulator's homepage, Curaçao (opens in a new tab)",
    '18+ – Responsible gaming',
    'Peluuri.fi – gambling help service (opens in a new tab)',
  ],
  fi: [
    'GCB – sääntelijän kotisivu, Curaçao (avautuu uuteen välilehteen)',
    '18+ – Vastuullinen pelaaminen',
    'Peluuri.fi – rahapelihaittojen apupalvelu (avautuu uuteen välilehteen)',
  ],
} as const

describe('FooterMarks', () => {
  it('makes each mark of either kind one link with one accessible name that starts with its label', () => {
    showMarks([
      { id: 'gcb', kind: 'image', label: 'Image mark', image: testImage, width: 48, height: 27.2 },
      { id: 'peluuri', kind: 'text', label: 'Text mark' },
    ])
    const list = within(screen.getByRole('list', { name: 'Demo marks' }))

    expect(list.getAllByRole('listitem')).toHaveLength(2)
    expect(list.getAllByRole('link').map((link) => link.textContent)).toEqual([
      '',
      'Text mark – text site (opens in a new tab)',
    ])
    expect(
      list.getByRole('link', { name: 'Image mark – image site (opens in a new tab)' }),
    ).toBeInTheDocument()
    expect(
      list.getByRole('link', { name: 'Text mark – text site (opens in a new tab)' }),
    ).toBeInTheDocument()
    expect(list.queryByRole('img', { name: /./ })).toHaveAttribute(
      'alt',
      'Image mark – image site (opens in a new tab)',
    )
    for (const link of list.getAllByRole('link')) expect(link).not.toHaveAttribute('aria-label')
  })

  it('opens another site in a new tab with no opener and no referrer', () => {
    showMarks([{ id: 'peluuri', kind: 'text', label: 'Text mark' }])
    const list = within(screen.getByRole('list', { name: 'Demo marks' }))

    const link = list.getByRole('link')
    expect(link).toHaveAttribute('href', 'https://example.org/')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('opens a footer page in the same tab at the address from its props', () => {
    showMarks([
      { id: 'ageLimit', kind: 'image', label: '18+', image: testImage, width: 36, height: 36 },
    ])
    const list = within(screen.getByRole('list', { name: 'Demo marks' }))

    const link = list.getByRole('link', { name: '18+ – a footer page' })
    expect(link).toHaveAttribute('href', '#responsible-gaming')
    expect(link).not.toHaveAttribute('target')
    expect(link).not.toHaveAttribute('rel')
  })

  it('reserves the display size of an image mark and keeps its aspect ratio', () => {
    showMarks([
      { id: 'gcb', kind: 'image', label: 'GCB', image: testImage, width: 48, height: 27.2 },
    ])
    const list = within(screen.getByRole('list', { name: 'Demo marks' }))

    const image = list.getByRole('img')
    expect(image).toHaveAttribute('width', '48')
    expect(image).toHaveAttribute('height', '27')
    expect(image).toHaveStyle({ inlineSize: '48px', blockSize: '27.2px' })
  })

  it('holds the three marks of the reference in order: GCB and 18+ as images, Peluuri.fi as text', () => {
    expect(footerEntry.shared.marks.map(({ id, kind, label }) => [id, kind, label])).toEqual([
      ['gcb', 'image', 'GCB'],
      ['ageLimit', 'image', '18+'],
      ['peluuri', 'text', 'Peluuri.fi'],
    ])
    expect(footerEntry.shared.marks[0]).toMatchObject({ width: 48, height: 27.2 })
    expect(footerEntry.shared.marks[1]).toMatchObject({ width: 36, height: 36 })
  })

  it.each(languages)('gives the marks of the content their approved names in %s', (language) => {
    const content = resolveEntry(footerEntry, language)
    showMarks(content.marks, content.markLinks)
    const list = within(screen.getByRole('list', { name: 'Demo marks' }))

    expect(list.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      'https://www.cga.cw/',
      '#responsible-gaming',
      language === 'fi' ? 'https://www.peluuri.fi/' : 'https://www.peluuri.fi/en',
    ])
    for (const name of expectedNames[language]) {
      expect(list.getByRole('link', { name })).toBeInTheDocument()
    }
  })

  it.each(languages)(
    'says in %s that each external mark opens a new tab and never claims a licence check',
    (language) => {
      const { markLinks } = resolveEntry(footerEntry, language)
      const newTab = language === 'fi' ? '(avautuu uuteen välilehteen)' : '(opens in a new tab)'

      for (const link of Object.values(markLinks)) {
        expect(link.description.endsWith(newTab)).toBe(link.destination.kind === 'external')
        expect(link.description).not.toMatch(/licen[cs]|verif|lupa|tarkist/i)
      }
    },
  )
})
