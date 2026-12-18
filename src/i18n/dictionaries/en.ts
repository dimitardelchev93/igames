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
    categoriesLabel: 'Game categories',
    previousCategories: 'Previous categories',
    nextCategories: 'Next categories',
    filters: 'Filters',
    /** The name of the Filters button: {count} is the number of checked suppliers. */
    activeFilterCount: '{count} active',
    closeFilters: 'Close filters',
    suppliers: 'Suppliers',
    sort: 'Sort',
    sortOrders: {
      recommended: 'Recommended',
      'a-z': 'A to Z',
      'z-a': 'Z to A',
      newest: 'Newest',
    },
    activeFilters: 'Active filters',
    /** The name of the remove button of a filter chip: {name} is the supplier. */
    removeFilter: 'Remove {name}',
    clearAll: 'Clear all',
    /** The primary action of the filter form, by the plural rules of the language. */
    showGames: { one: 'Show {count} game', other: 'Show {count} games' },
    resultCount: { one: '{count} Result', other: '{count} Results' },
    gamesLabel: 'Games',
    loadMore: 'Load More',
    /** Said after Load More: {shown} games of {total} now show. */
    shownOfTotal: '{shown} of {total} games shown',
    noResults: 'No games match these filters.',
    detailsSupplier: 'Supplier',
    detailsCategories: 'Categories',
    closeDetails: 'Close',
  },
  promotions: {
    regionLabel: 'Promotions',
    listLabel: 'Promotion panels',
    previous: 'Previous promotions',
    next: 'Next promotions',
    slidesLabel: 'Promotion slides',
    /** The name of one dot: {index} and {count} are numbers. */
    slideLabel: 'Promotion {index} of {count}',
  },
  article: {
    /** The heading of the article region; it is read, not shown. */
    heading: 'About the games',
    listLabel: 'Articles about the games',
    readMore: 'Read More',
    readLess: 'Read less',
    slidesLabel: 'Article slides',
    /** The name of one dot: {index} and {count} are numbers. */
    slideLabel: 'Article {index} of {count}',
  },
  account: {},
} as const
