import { render, screen, within } from '@testing-library/react'

import { resolveEntry } from '@/content/contentEntry'
import { footerEntry } from '@/content/entries/footer'
import { englishDictionary } from '@/i18n/dictionaries/en'
import type { Dictionary } from '@/i18n/dictionary'
import { finnishDictionary } from '@/i18n/dictionaries/fi'

import { fixtureFooterAddresses } from '../../fixtures/footerFixtures'
import { FooterContent } from '../FooterContent'

const englishContent = resolveEntry(footerEntry, 'en')
const finnishContent = resolveEntry(footerEntry, 'fi')

function renderFooter(
  text: Dictionary['footer'] = englishDictionary.footer,
  content = englishContent,
) {
  return render(
    <FooterContent
      content={content}
      text={text}
      addresses={fixtureFooterAddresses}
      languageChoice={<p>language column</p>}
    />,
  )
}

describe('FooterContent', () => {
  it('renders no footer landmark of its own', () => {
    renderFooter()

    expect(screen.queryByRole('contentinfo')).toBeNull()
  })

  it('names a navigation region for each link group, with a heading and a list', () => {
    renderFooter()

    const casino = screen.getByRole('navigation', { name: 'Casino' })
    expect(within(casino).getByRole('heading', { level: 2, name: 'Casino' })).toBeInTheDocument()
    expect(
      within(within(casino).getByRole('list'))
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Rewards', 'Games', 'Banking', 'Profile'])

    const support = screen.getByRole('navigation', { name: 'Support' })
    expect(
      within(support)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['FAQ', 'Responsible gaming', 'Terms', 'Customer support'])
  })

  it('takes each link address from its props', () => {
    renderFooter()

    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('href', '#games')
    expect(screen.getByRole('link', { name: 'Customer support' })).toHaveAttribute(
      'href',
      '#customer-support',
    )
  })

  it('takes the editorial text from the content and the labels from the dictionary', () => {
    renderFooter(englishDictionary.footer, {
      ...englishContent,
      intro: 'Edited intro',
      marks: [{ id: 'peluuri', kind: 'text', label: 'One mark' }],
      linkGroups: [{ group: 'support', links: ['terms'] }],
    })

    expect(screen.getByText('Edited intro')).toBeInTheDocument()
    expect(
      within(screen.getByRole('list', { name: 'Demo marks' }))
        .getAllByRole('link')
        .map((mark) => mark.textContent),
    ).toEqual([`One mark – ${englishContent.markLinks.peluuri.description}`])
    expect(screen.queryByRole('navigation', { name: 'Casino' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '#terms')
  })

  it('shows the intro, the marks in reference order as links and the language slot', () => {
    renderFooter()

    expect(screen.getByText(englishContent.intro)).toBeInTheDocument()
    const marks = within(screen.getByRole('list', { name: 'Demo marks' }))
    expect(marks.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      'https://www.cga.cw/',
      fixtureFooterAddresses.responsibleGaming,
      'https://www.peluuri.fi/en',
    ])
    expect(marks.getAllByRole('img').map((image) => image.getAttribute('alt'))).toEqual([
      "GCB – the regulator's homepage, Curaçao (opens in a new tab)",
      '18+ – Responsible gaming',
    ])
    expect(marks.queryByRole('button')).toBeNull()
    expect(screen.getByText('language column')).toBeInTheDocument()
  })

  it('keeps the demo licence line in each language', () => {
    renderFooter(finnishDictionary.footer, finnishContent)

    expect(screen.getByText(finnishContent.legal)).toBeInTheDocument()
    expect(finnishContent.legal).toContain('ei ole rahapelilupaa')
    expect(englishContent.legal).toContain('This demo has no gambling licence')
  })

  it('separates the licence line and the copyright line with two dividers', () => {
    renderFooter()

    expect(screen.getAllByRole('separator')).toHaveLength(2)
    expect(screen.getByText(englishContent.legal)).toBeInTheDocument()
    expect(screen.getByText('© 2026 Test · All rights reserved')).toBeInTheDocument()
  })

  it('makes no claim of a licence', () => {
    renderFooter()

    expect(document.body.textContent).not.toMatch(/operates under|licensed by|Curaçao licence/i)
  })

  it('shows the Finnish text from the Finnish dictionary', () => {
    renderFooter(finnishDictionary.footer, finnishContent)

    expect(screen.getByRole('navigation', { name: 'Kasino' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Tuki' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Vastuullinen pelaaminen' })).toBeInTheDocument()
    expect(screen.getByText('© 2026 Test · Kaikki oikeudet pidätetään')).toBeInTheDocument()
    expect(screen.queryByText('Rewards')).toBeNull()
  })

  it('passes the heading level and the region suffix to each link group', () => {
    render(
      <FooterContent
        content={englishContent}
        text={englishDictionary.footer}
        addresses={fixtureFooterAddresses}
        languageChoice={null}
        headingLevel={4}
        regionSuffix="frame"
      />,
    )

    const casino = screen.getByRole('navigation', { name: 'Casino (frame)' })
    expect(within(casino).getByRole('heading', { level: 4, name: 'Casino' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Support (frame)' })).toBeInTheDocument()
  })
})
