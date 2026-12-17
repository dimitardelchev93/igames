import { gamesPagePath, homePagePath, simplePages } from '../routes'

describe('site routes', () => {
  const simplePagePaths = Object.values(simplePages).map(({ path }) => path)

  it('puts the home page at / and the Games page at /casino', () => {
    expect(homePagePath).toBe('/')
    expect(gamesPagePath).toBe('/casino')
  })

  it('gives each simple page its own one-segment address', () => {
    expect(simplePagePaths).toEqual([
      '/sports',
      '/live-casino',
      '/rewards',
      '/info',
      '/deposit',
      '/banking',
      '/profile',
      '/faq',
      '/responsible-gaming',
      '/terms',
      '/support',
    ])
    expect(new Set([homePagePath, gamesPagePath, ...simplePagePaths]).size).toBe(13)
  })

  it('keeps the simple pages away from the reserved addresses', () => {
    for (const reserved of ['/api', '/gallery', '/fi', '/casino']) {
      expect(simplePagePaths).not.toContain(reserved)
    }
  })
})
