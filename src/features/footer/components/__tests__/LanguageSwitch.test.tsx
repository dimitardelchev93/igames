import { fireEvent, render, screen } from '@testing-library/react'

import * as languageAddress from '@/i18n/languageAddress'

import { fixtureLanguageOptions } from '../../fixtures/footerFixtures'
import { LanguageSwitch } from '../LanguageSwitch'

const push = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}))

jest.mock('@/i18n/languageAddress', () => ({
  __esModule: true,
  ...jest.requireActual<Record<string, unknown>>('@/i18n/languageAddress'),
}))

function visit(address: string) {
  window.history.replaceState(null, '', `${window.location.origin}${address}`)
}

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
})
