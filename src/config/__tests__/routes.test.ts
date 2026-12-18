import { allSiteRoutes } from '../../../tests/helpers/routes'
import { promotionsEntry } from '@/content/entries/promotions'
import { englishDictionary } from '@/i18n/dictionaries/en'
import { finnishDictionary } from '@/i18n/dictionaries/fi'

import {
  gamesPagePath,
  homePagePath,
  pushPotsPagePath,
  simplePages,
  type SimplePageKey,
} from '../routes'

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

  it.each([
    ['en', '', englishDictionary],
    ['fi', '/fi', finnishDictionary],
  ] as const)(
    'matches the hand-written %s rows of the route table of the browser tests',
    (language, prefix, { common }) => {
      const pagesInTable = allSiteRoutes
        .filter((route) => route.status === 200 && route.language === language)
        .map(({ path, heading }) => ({ path, heading }))

      expect(pagesInTable).toEqual([
        { path: prefix || homePagePath, heading: common.pageNames.home },
        { path: `${prefix}${gamesPagePath}`, heading: common.pageNames.games },
        ...(Object.keys(simplePages) as SimplePageKey[]).map((key) => ({
          path: `${prefix}${simplePages[key].path}`,
          heading: common.pageNames[key],
        })),
        {
          path: `${prefix}${pushPotsPagePath}`,
          heading: promotionsEntry.localized[language].detailsText['push-pots'].heading,
        },
      ])
      expect(
        allSiteRoutes.find((route) => route.status === 404 && route.language === language),
      ).toMatchObject({ path: `${prefix}/missing-page`, heading: common.notFoundHeading })
    },
  )

  it('keeps the English page names as they were', () => {
    expect(englishDictionary.common.pageNames.home).toBe('Homepage')
    expect(englishDictionary.common.pageNames.games).toBe('Casino Games')
  })

  /**
   * One route of each template, the Push Pots page among them, and the
   * Finnish home page and Games page:
   * the language changes their document and their text. The Finnish simple
   * pages and the Finnish not-found page repeat a template.
   */
  it('keeps one route of each template in the critical set of the browser tests', () => {
    const criticalPaths = allSiteRoutes
      .filter(({ repeatsTemplate }) => !repeatsTemplate)
      .map(({ path }) => path)

    expect(criticalPaths).toEqual([
      homePagePath,
      gamesPagePath,
      '/sports',
      pushPotsPagePath,
      '/missing-page',
      '/fi',
      `/fi${gamesPagePath}`,
    ])
  })
})
