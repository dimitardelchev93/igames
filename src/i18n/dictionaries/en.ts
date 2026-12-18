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
    skipToContent: 'Skip to main content',
    metadataTitle: 'Casino Games',
    metadataDescription: 'Browse the games catalogue.',
    notFoundHeading: 'Page not found',
    notFoundBackLink: 'Back to Casino Games',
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
  header: {},
  catalogue: {
    heading: 'Casino Games',
  },
  promotions: {},
  account: {},
} as const
