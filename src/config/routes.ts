/**
 * The addresses of the site. Each link takes its address from here, so a move
 * of a page is a change of one line.
 */
export const homePagePath = '/'

export const gamesPagePath = '/casino'

/**
 * The internal route of the Games page for an address with catalogue
 * parameters. The default Games page is prerendered; the language proxy
 * serves an address with a parameter of `catalogueAddress.ts` from this
 * route, which renders that state on the server. A direct visit to it goes
 * back to the Games page, so this path never shows in the address bar.
 */
export const gamesStatePath = '/casino/state'

/**
 * The page of the Push Pots game spotlight, the fourth promotion panel. It
 * tells about a game that is not in the catalogue.
 */
export const pushPotsPagePath = '/promotions/push-pots'

/**
 * The local component gallery. It is a route only in the gallery build, and
 * the language proxy leaves its addresses as they are.
 */
export const galleryPath = '/gallery'

/**
 * The simple pages: the page frame and one level-one heading with the page
 * name. Each key names a destination of the header or the footer, and the
 * page name is the dictionary text `common.pageNames.<key>`. Each path is the
 * English address; `src/i18n/languageAddress.ts` gives it in a language.
 */
export const simplePages = {
  sports: { path: '/sports' },
  liveCasino: { path: '/live-casino' },
  rewards: { path: '/rewards' },
  infoCentre: { path: '/info' },
  deposit: { path: '/deposit' },
  banking: { path: '/banking' },
  profile: { path: '/profile' },
  faq: { path: '/faq' },
  responsibleGaming: { path: '/responsible-gaming' },
  terms: { path: '/terms' },
  customerSupport: { path: '/support' },
} as const

export type SimplePageKey = keyof typeof simplePages

export function findSimplePageKey(segment: string): SimplePageKey | undefined {
  return (Object.keys(simplePages) as SimplePageKey[]).find(
    (key) => simplePages[key].path === `/${segment}`,
  )
}
