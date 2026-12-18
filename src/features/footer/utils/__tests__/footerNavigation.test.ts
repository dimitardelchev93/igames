import type { Route } from 'next'

import { footerAddresses, footerMarkTarget, languageOptions } from '../footerNavigation'

describe('footer navigation', () => {
  it('gives each footer link its English address', () => {
    expect(footerAddresses('en')).toEqual({
      rewards: '/rewards',
      games: '/casino',
      banking: '/banking',
      profile: '/profile',
      faq: '/faq',
      responsibleGaming: '/responsible-gaming',
      terms: '/terms',
      customerSupport: '/support',
    })
  })

  it('gives each footer link its Finnish address', () => {
    expect(footerAddresses('fi')).toEqual({
      rewards: '/fi/rewards',
      games: '/fi/casino',
      banking: '/fi/banking',
      profile: '/fi/profile',
      faq: '/fi/faq',
      responsibleGaming: '/fi/responsible-gaming',
      terms: '/fi/terms',
      customerSupport: '/fi/support',
    })
  })

  it('lists Suomi then English, marks the current language and asks for each address', () => {
    const addressOf = (language: string) => `#language-${language}` as Route

    expect(languageOptions('en', addressOf)).toEqual([
      { language: 'fi', name: 'Suomi', href: '#language-fi', current: false },
      { language: 'en', name: 'English', href: '#language-en', current: true },
    ])
    expect(languageOptions('fi', addressOf).map(({ current }) => current)).toEqual([true, false])
  })

  it('opens another site in a new tab and a footer page at its address in the page language', () => {
    expect(
      footerMarkTarget({ kind: 'external', href: 'https://example.com/' }, footerAddresses('fi')),
    ).toEqual({ href: 'https://example.com/', external: true })
    expect(
      footerMarkTarget({ kind: 'footerPage', page: 'responsibleGaming' }, footerAddresses('fi')),
    ).toEqual({ href: '/fi/responsible-gaming', external: false })
    expect(
      footerMarkTarget({ kind: 'footerPage', page: 'responsibleGaming' }, footerAddresses('en')),
    ).toEqual({ href: '/responsible-gaming', external: false })
  })
})
