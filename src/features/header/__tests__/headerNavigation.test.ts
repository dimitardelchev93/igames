import { headerAddresses, primaryNavigationLinks } from '../headerNavigation'

describe('primaryNavigationLinks', () => {
  it('gives the four links in the reference order, with the current page', () => {
    const links = primaryNavigationLinks('en', '/casino')

    expect(links.map(({ label, href, current }) => [label, href, current])).toEqual([
      ['Casino', '/casino', true],
      ['Sports', '/sports', false],
      ['Live casino', '/live-casino', false],
      ['Rewards', '/rewards', false],
    ])
  })

  it('gives Finnish names and addresses, and no current link on another page', () => {
    const links = primaryNavigationLinks('fi', '/')

    expect(links.map(({ label, href }) => [label, href])).toEqual([
      ['Kasino', '/fi/casino'],
      ['Urheilu', '/fi/sports'],
      ['Live-kasino', '/fi/live-casino'],
      ['Palkinnot', '/fi/rewards'],
    ])
    expect(links.some((link) => link.current)).toBe(false)
  })
})

describe('headerAddresses', () => {
  it('gives each header address in the language of the page', () => {
    expect(headerAddresses('en')).toEqual({
      home: '/',
      deposit: '/deposit',
      rewards: '/rewards',
      infoCentre: '/info',
      profile: '/profile',
    })
    expect(headerAddresses('fi').infoCentre).toBe('/fi/info')
    expect(headerAddresses('fi').home).toBe('/fi')
  })
})
