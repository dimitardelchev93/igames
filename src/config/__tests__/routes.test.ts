import { allSiteRoutes } from '../../../tests/helpers/routes'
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

  it('matches the hand-written route table of the browser tests', () => {
    const pagesInTable = allSiteRoutes
      .filter(({ status }) => status === 200)
      .map(({ path, heading }) => ({ path, heading }))

    expect(pagesInTable).toEqual([
      { path: homePagePath, heading: 'Homepage' },
      { path: gamesPagePath, heading: 'Casino Games' },
      ...Object.values(simplePages).map(({ path, name }) => ({ path, heading: name })),
    ])
  })

  it('keeps one route of each template in the critical set of the browser tests', () => {
    const criticalPaths = allSiteRoutes
      .filter(({ repeatsTemplate }) => !repeatsTemplate)
      .map(({ path }) => path)

    expect(criticalPaths).toEqual([homePagePath, gamesPagePath, '/sports', '/missing-page'])
  })
})
