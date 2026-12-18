/**
 * The English text of the site, grouped by feature. This object is the shape
 * of every dictionary: a key added here must be added to each language, or
 * TypeScript refuses the build. This is interface text only: headings, labels
 * and messages of the code. Editorial text (intros, legal lines, lists) is
 * content in `src/content/`. Product names, game names, supplier names and
 * the brand do not change with the language, so they are not here.
 */
export const englishDictionary = {
  common: {
    siteTitle: 'Games',
    siteDescription: 'Browse the games catalogue.',
    skipToContent: 'Skip to main content',
    notFoundHeading: 'Page not found',
    notFoundBackLink: 'Back to Casino Games',
    /** The name of each page: its level-one heading and its document title. */
    pageNames: {
      home: 'Homepage',
      games: 'Casino Games',
      sports: 'Sports',
      liveCasino: 'Live casino',
      rewards: 'Rewards',
      infoCentre: 'Info centre',
      deposit: 'Deposit',
      banking: 'Banking',
      profile: 'Profile',
      faq: 'FAQ',
      responsibleGaming: 'Responsible gaming',
      terms: 'Terms',
      customerSupport: 'Customer support',
    },
  },
  footer: {
    casinoHeading: 'Casino',
    supportHeading: 'Support',
    languageHeading: 'Language',
    rewards: 'Rewards',
    games: 'Games',
    banking: 'Banking',
    profile: 'Profile',
    faq: 'FAQ',
    responsibleGaming: 'Responsible gaming',
    terms: 'Terms',
    customerSupport: 'Customer support',
    marksLabel: 'Demo marks',
  },
  providers: {
    /** The name of a provider link: {name} is the provider. */
    opensInNewTab: '{name} (opens in a new tab)',
    previous: 'Previous providers',
    next: 'Next providers',
  },
  header: {},
  catalogue: {
    heading: 'Casino Games',
  },
  promotions: {},
  account: {},
} as const
