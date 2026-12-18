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
}>

type SiteRouteInput = Readonly<{ path: string; heading: string }> &
  Partial<Omit<SiteRoute, 'path' | 'heading'>>

const frameLandmarks: readonly TopLevelLandmark[] = ['banner', 'main', 'contentinfo']

/**
 * A row of the route table. A simple page needs only its path and heading:
 * it is then a 200 page in the frame, and the width sweep checks the whole
 * body.
 */
function siteRoute({ path, heading, ...rest }: SiteRouteInput): SiteRoute {
  return {
    name: heading,
    path,
    status: 200,
    heading,
    rootSelector: 'body',
    landmarks: frameLandmarks,
    requiredContainers: [],
    repeatsTemplate: false,
    ...rest,
  }
}

/**
 * Each route of the site. A new route is a new row and no new test code.
 * The simple pages share one template, so each one after the first repeats
 * it.
 */
export const allSiteRoutes: readonly SiteRoute[] = [
  siteRoute({ name: 'Home page', path: '/', heading: 'Homepage' }),
  siteRoute({ name: 'Games page', path: gamesPagePath, heading: 'Casino Games' }),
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
    name: 'Not found page',
    path: '/missing-page',
    heading: 'Page not found',
    status: 404,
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
