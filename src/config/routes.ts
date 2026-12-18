/**
 * The addresses of the site. Each link takes its address from here, so a move
 * of a page is a change of one line.
 */
export const homePagePath = '/'

export const gamesPagePath = '/casino'

/**
 * The simple pages: the page frame and one level-one heading with the page
 * name. Each key names a destination of the header or the footer.
 */
export const simplePages = {
  sports: { path: '/sports', name: 'Sports' },
  liveCasino: { path: '/live-casino', name: 'Live casino' },
  rewards: { path: '/rewards', name: 'Rewards' },
  infoCentre: { path: '/info', name: 'Info centre' },
  deposit: { path: '/deposit', name: 'Deposit' },
  banking: { path: '/banking', name: 'Banking' },
  profile: { path: '/profile', name: 'Profile' },
  faq: { path: '/faq', name: 'FAQ' },
  responsibleGaming: { path: '/responsible-gaming', name: 'Responsible gaming' },
  terms: { path: '/terms', name: 'Terms' },
  customerSupport: { path: '/support', name: 'Customer support' },
} as const

export type SimplePage = (typeof simplePages)[keyof typeof simplePages]
