import { fireEvent, render, screen, within } from '@testing-library/react'

import { fixtureLanguageOptions } from '../../fixtures/footerFixtures'
import { LanguageChoice } from '../LanguageChoice'

describe('LanguageChoice', () => {
  it('is a navigation region named by its heading, Suomi first', () => {
    render(<LanguageChoice heading="Language" options={fixtureLanguageOptions('en')} />)

    const region = screen.getByRole('navigation', { name: 'Language' })
    expect(within(region).getByRole('heading', { level: 2, name: 'Language' })).toBeInTheDocument()
    expect(
      within(region)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Suomi', 'English'])
  })

  it('marks only the current language, with aria-current and the tick', () => {
    render(<LanguageChoice heading="Language" options={fixtureLanguageOptions('en')} />)

    const english = screen.getByRole('link', { name: 'English' })
    const suomi = screen.getByRole('link', { name: 'Suomi' })
    expect(english).toHaveAttribute('aria-current', 'true')
    expect(suomi).not.toHaveAttribute('aria-current')
    expect(within(english).getAllByRole('presentation')).toHaveLength(2)
    expect(within(suomi).getAllByRole('presentation')).toHaveLength(1)
  })

  it('gives each link hreflang, the Finnish name lang="fi", and decorative flags', () => {
    render(<LanguageChoice heading="Kieli" options={fixtureLanguageOptions('fi')} />)

    const suomi = screen.getByRole('link', { name: 'Suomi' })
    expect(suomi).toHaveAttribute('hreflang', 'fi')
    expect(suomi).toHaveAttribute('href', '#language-fi')
    expect(within(suomi).getByText('Suomi')).toHaveAttribute('lang', 'fi')
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('hreflang', 'en')
    expect(screen.queryAllByRole('img')).toEqual([])
    expect(screen.getAllByRole('presentation')).toHaveLength(4)
  })

  it('reports the chosen language at the click', () => {
    const onChoose = jest.fn()
    render(
      <LanguageChoice
        heading="Language"
        options={fixtureLanguageOptions('en')}
        onChoose={onChoose}
      />,
    )

    fireEvent.click(screen.getByRole('link', { name: 'Suomi' }))

    expect(onChoose).toHaveBeenCalledWith('fi', expect.objectContaining({ type: 'click' }))
  })

  it('gives two choices on one page unique heading ids', () => {
    render(
      <>
        <LanguageChoice heading="Language" options={fixtureLanguageOptions('en')} />
        <LanguageChoice heading="Kieli" options={fixtureLanguageOptions('fi')} />
      </>,
    )

    expect(screen.getByRole('navigation', { name: 'Language' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Kieli' })).toBeInTheDocument()
  })

  it('takes a deeper heading level and a region suffix for a page with several copies', () => {
    render(
      <LanguageChoice
        heading="Language"
        options={fixtureLanguageOptions('en')}
        headingLevel={5}
        regionSuffix="English example"
      />,
    )

    const region = screen.getByRole('navigation', { name: 'Language (English example)' })
    expect(within(region).getByRole('heading', { level: 5, name: 'Language' })).toBeInTheDocument()
  })
})
