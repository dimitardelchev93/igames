import { act, fireEvent, render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'

import * as languageAddress from '@/i18n/languageAddress'

import { visit } from '../../../../../tests/helpers/documentAddress'

import { fixtureLanguageOptions } from '../../fixtures/footerFixtures'
import type { LanguageOption } from '../LanguageChoice'
import { LanguageSwitch } from '../LanguageSwitch'

const push = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}))

jest.mock('@/i18n/languageAddress', () => ({
  __esModule: true,
  ...jest.requireActual<Record<string, unknown>>('@/i18n/languageAddress'),
}))

/** The two options of the Games page, with the addresses that the server gives. */
const gamesPageOptions: LanguageOption[] = [
  {
    language: 'fi',
    name: 'Suomi',
    href: languageAddress.localizedRoute('/casino', 'fi'),
    current: false,
  },
  {
    language: 'en',
    name: 'English',
    href: languageAddress.localizedRoute('/casino', 'en'),
    current: true,
  },
]

describe('LanguageSwitch', () => {
  afterEach(() => {
    push.mockClear()
    jest.restoreAllMocks()
    visit('/')
  })

  it('loads the same address in the chosen language with the router, without a scroll', () => {
    visit('/faq?sort=new#top')
    render(<LanguageSwitch heading="Language" options={fixtureLanguageOptions('en')} />)

    const followedLink = fireEvent.click(screen.getByRole('link', { name: 'Suomi' }))

    expect(followedLink).toBe(false)
    expect(push).toHaveBeenCalledWith('/fi/faq?sort=new#top', { scroll: false })
  })

  it('never passes the router an address on another site', () => {
    jest.spyOn(languageAddress, 'routeInLanguage').mockReturnValue('//example.org' as never)
    render(<LanguageSwitch heading="Language" options={fixtureLanguageOptions('en')} />)

    const followedLink = fireEvent.click(screen.getByRole('link', { name: 'Suomi' }))

    expect(push).not.toHaveBeenCalled()
    expect(followedLink).toBe(true)
  })

  it('holds the query string and the fragment of the address in each link', () => {
    visit('/casino?category=blackjack&suppliers=a,b#games')
    render(<LanguageSwitch heading="Language" options={gamesPageOptions} />)

    expect(screen.getByRole('link', { name: 'Suomi' })).toHaveAttribute(
      'href',
      '/fi/casino?category=blackjack&suppliers=a,b#games',
    )
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute(
      'href',
      '/casino?category=blackjack&suppliers=a,b#games',
    )
  })

  it('follows a change of the fragment', () => {
    visit('/casino?sort=a-z')
    render(<LanguageSwitch heading="Language" options={gamesPageOptions} />)

    act(() => {
      visit('/casino?sort=a-z#games')
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    expect(screen.getByRole('link', { name: 'Suomi' })).toHaveAttribute(
      'href',
      '/fi/casino?sort=a-z#games',
    )
  })

  it('keeps the plain address of the page where the address would leave the site', () => {
    visit('/casino?sort=a-z')
    jest.spyOn(languageAddress, 'routeInLanguage').mockReturnValue('//example.org' as never)
    render(<LanguageSwitch heading="Language" options={gamesPageOptions} />)

    expect(screen.getByRole('link', { name: 'Suomi' })).toHaveAttribute('href', '/fi/casino')
  })

  it('keeps the plain address of the page with document navigation', () => {
    visit('/missing?sort=a-z#top')
    render(<LanguageSwitch heading="Language" options={gamesPageOptions} navigation="document" />)

    expect(screen.getByRole('link', { name: 'Suomi' })).toHaveAttribute('href', '/fi/casino')
  })

  it('holds the query string that the server rendered in the server HTML', () => {
    const view = renderToString(
      <LanguageSwitch
        heading="Language"
        options={gamesPageOptions}
        serverSearch="?category=blackjack&sort=a-z"
      />,
    )

    expect(view).toContain('href="/fi/casino?category=blackjack&amp;sort=a-z"')
    expect(view).toContain('href="/casino?category=blackjack&amp;sort=a-z"')
  })
})
