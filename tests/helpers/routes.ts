import { englishDictionary } from '../../src/i18n/dictionaries/en'
import { finnishDictionary } from '../../src/i18n/dictionaries/fi'

import { scope } from './scope'

/**
 * The address of the Games page (the catalogue). A test that opens the
 * catalogue uses this constant, never a literal path, so a route change is
 * one edit here.
 */
export const gamesPagePath = '/casino'

/**
 * The release checks read the server HTML of this address and look for the
 * words in `releaseCheckedText` (infra/verify-site.sh). The shell test keeps
 * the same check, so a change that breaks the release fails a test first.
 * The home page holds these words in its link to the Games page.
 */
export const releaseCheckedPath = '/'
export const releaseCheckedText = 'Casino Games'

/**
 * The landmarks at the top level of a page, in document order. The regions
 * inside main and the heading levels belong to the page layout task, and its
 * tests hold that table.
 */
export type TopLevelLandmark = 'banner' | 'main' | 'contentinfo'

/**
 * A component that a route must show, and the query container that it uses.
 * `component` is a CSS selector of the component element. The width sweep
 * fails when the component or its container is not on the page, and it
 * probes each breakpoint of that container from this component.
 */
export type RequiredContainer = Readonly<{ container: string; component: string }>

export type SiteRoute = Readonly<{
  /** The name of the page in test titles. */
  name: string
  path: string
  /** The HTTP status of the server response. */
  status: number
  /** The text of the one level-one heading. */
  heading: string
  /** The width sweep checks this element and each element below it. */
  rootSelector: string
  landmarks: readonly TopLevelLandmark[]
  /**
   * The level-one heading names a region of main and sits in it, as the
   * heading of the Games catalogue does. Otherwise it is a child of main.
   */
  headingInRegion: boolean
  /**
   * The containers that must be on the page. A section task adds its
   * container here when its component is built; a breakpoint whose
   * container is not listed is an annotation of the sweep.
   */
  requiredContainers: readonly RequiredContainer[]
  /**
   * The route repeats the template of an earlier row. The critical set of
   * `tests/helpers/scope.ts` leaves it out, and the full run tests it.
   */
  repeatsTemplate: boolean
  /** The language of the page: the `lang` of its root element. */
  language: 'en' | 'fi'
  /** The name of the skip link, from the dictionary of the language. */
  skipLinkName: string
}>

type SiteRouteInput = Readonly<{ path: string; heading: string }> &
  Partial<Omit<SiteRoute, 'path' | 'heading' | 'skipLinkName'>>

const skipLinkNames = {
  en: englishDictionary.common.skipToContent,
  fi: finnishDictionary.common.skipToContent,
} as const

const frameLandmarks: readonly TopLevelLandmark[] = ['banner', 'main', 'contentinfo']

/**
 * The query containers of the Games page: the results slot holds the game
 * grid, the content column chooses the presentation of the filter form,
 * each item of the promotion rail chooses the layout of its panel, and the
 * footer content chooses the layout of its columns.
 */
const gamesCatalogueContainers: readonly RequiredContainer[] = [
  { container: 'game-grid', component: '[data-layout-slot="results"] > *' },
  { container: 'content', component: '[data-layout-slot="results"]' },
  { container: 'promotion-panel', component: '[data-layout-slot="promotions"] li > *' },
  { container: 'footer', component: '[data-layout-slot="footer"] > * > :first-child' },
]

/**
 * A row of the route table. A simple page needs only its path and heading:
 * it is then a 200 page in the frame, and the width sweep checks the whole
 * body.
 */
function siteRoute({ path, heading, language = 'en', ...rest }: SiteRouteInput): SiteRoute {
  return {
    name: heading,
    path,
    status: 200,
    heading,
    rootSelector: 'body',
    landmarks: frameLandmarks,
    headingInRegion: false,
    requiredContainers: [],
    repeatsTemplate: false,
    language,
    skipLinkName: skipLinkNames[language],
    ...rest,
  }
}

/**
 * A Finnish row: the same page under `/fi`. A Finnish simple page repeats
 * the template of the English one.
 */
function finnishRoute(input: SiteRouteInput): SiteRoute {
  return siteRoute({ language: 'fi', ...input })
}

/**
 * Each route of the site, in English and in Finnish. A new route is a new
 * row and no new test code. The simple pages share one template, so each one
 * after the first repeats it, and each Finnish simple page repeats it too.
 * The Finnish home page and Games page are in the critical set: the language
 * changes their document and their text.
 */
export const allSiteRoutes: readonly SiteRoute[] = [
  siteRoute({ name: 'Home page', path: '/', heading: 'Homepage' }),
  siteRoute({
    name: 'Games page',
    path: gamesPagePath,
    heading: 'Casino Games',
    headingInRegion: true,
    requiredContainers: gamesCatalogueContainers,
  }),
  siteRoute({ path: '/sports', heading: 'Sports' }),
  siteRoute({ path: '/live-casino', heading: 'Live casino', repeatsTemplate: true }),
  siteRoute({ path: '/rewards', heading: 'Rewards', repeatsTemplate: true }),
  siteRoute({ path: '/info', heading: 'Info centre', repeatsTemplate: true }),
  siteRoute({ path: '/deposit', heading: 'Deposit', repeatsTemplate: true }),
  siteRoute({ path: '/banking', heading: 'Banking', repeatsTemplate: true }),
  siteRoute({ path: '/profile', heading: 'Profile', repeatsTemplate: true }),
  siteRoute({ path: '/faq', heading: 'FAQ', repeatsTemplate: true }),
  siteRoute({ path: '/responsible-gaming', heading: 'Responsible gaming', repeatsTemplate: true }),
  siteRoute({ path: '/terms', heading: 'Terms', repeatsTemplate: true }),
  siteRoute({ path: '/support', heading: 'Customer support', repeatsTemplate: true }),
  siteRoute({
    name: 'Push Pots page',
    path: '/promotions/push-pots',
    heading: '3 Rich Oinks: Push Pots',
  }),
  siteRoute({
    name: 'Not found page',
    path: '/missing-page',
    heading: 'Page not found',
    status: 404,
  }),
  finnishRoute({ name: 'Finnish home page', path: '/fi', heading: 'Etusivu' }),
  finnishRoute({
    name: 'Finnish Games page',
    path: `/fi${gamesPagePath}`,
    heading: 'Kasinopelit',
    headingInRegion: true,
    requiredContainers: gamesCatalogueContainers,
  }),
  finnishRoute({ path: '/fi/sports', heading: 'Urheilu', repeatsTemplate: true }),
  finnishRoute({ path: '/fi/live-casino', heading: 'Live-kasino', repeatsTemplate: true }),
  finnishRoute({ path: '/fi/rewards', heading: 'Palkinnot', repeatsTemplate: true }),
  finnishRoute({ path: '/fi/info', heading: 'Infokeskus', repeatsTemplate: true }),
  finnishRoute({ path: '/fi/deposit', heading: 'Talletus', repeatsTemplate: true }),
  finnishRoute({ path: '/fi/banking', heading: 'Pankkiasiat', repeatsTemplate: true }),
  finnishRoute({ path: '/fi/profile', heading: 'Profiili', repeatsTemplate: true }),
  finnishRoute({ path: '/fi/faq', heading: 'Usein kysytyt kysymykset', repeatsTemplate: true }),
  finnishRoute({
    path: '/fi/responsible-gaming',
    heading: 'Vastuullinen pelaaminen',
    repeatsTemplate: true,
  }),
  finnishRoute({ path: '/fi/terms', heading: 'Käyttöehdot', repeatsTemplate: true }),
  finnishRoute({ path: '/fi/support', heading: 'Asiakastuki', repeatsTemplate: true }),
  finnishRoute({
    name: 'Finnish Push Pots page',
    path: '/fi/promotions/push-pots',
    heading: '3 Rich Oinks: Push Pots',
    repeatsTemplate: true,
  }),
  finnishRoute({
    name: 'Finnish not found page',
    path: '/fi/missing-page',
    heading: 'Sivua ei löytynyt',
    status: 404,
    repeatsTemplate: true,
  }),
]

/**
 * The routes that this run tests. The width sweep, the accessibility test
 * and the shell test cover each one.
 */
export const siteRoutes: readonly SiteRoute[] =
  scope === 'critical'
    ? allSiteRoutes.filter(({ repeatsTemplate }) => !repeatsTemplate)
    : allSiteRoutes
