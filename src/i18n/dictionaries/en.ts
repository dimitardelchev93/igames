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
  },
  header: {
    homeLink: '{brand}, home page',
    primaryNavigation: 'Primary',
    casino: 'Casino',
    menu: 'Menu',
    closeMenu: 'Close menu',
    backToMenu: 'Back to menu',
    actionsLabel: 'Account actions',
    wheel: 'Wheel',
    rewards: 'Rewards',
    infoCentre: 'Info centre',
    /** The name of a control with a count: {label} is its name, {count} the number. */
    unreadCount: '{label}, {count} new',
    myAccount: 'My account',
    /** The name of the level link: {level} is the level, {percent} the progress. */
    levelLink: 'Rewards, level {level}, {percent}% to the next level',
    level: 'Level',
    progressLabel: 'Progress to the next level',
    percent: '{percent}%',
    nextReward: 'Next',
    /** The next reward: {count} free spins. */
    freeSpins: '{count} FS',
    noReward: 'No reward yet',
    loading: 'Checking your account',
    wheelTitle: 'Daily wheel',
    wheelPreview:
      'The wheel is a preview. It gives no prizes and takes no money. A spin comes in a later version.',
    rewardsTitle: 'Rewards',
    rewardsEmpty: 'No rewards yet.',
    openRewards: 'Open Rewards',
    infoCentreTitle: 'Info centre',
    infoCentreEmpty: 'No new messages.',
    openInfoCentre: 'Open Info centre',
    items: {
      'welcome-free-spins': {
        title: 'Welcome free spins',
        body: '10 free spins on a game of the week. Sample only, with no real value.',
      },
      'level-up-bonus': {
        title: 'Level-up bonus',
        body: 'A bonus when you reach the next level. Sample only, with no real value.',
      },
      'new-games': {
        title: 'New games',
        body: 'New games are in the catalogue. Look for them under Recommended.',
      },
      'favourites-tip': {
        title: 'Favourites',
        body: 'Soon you can save the games that you like to your favourites.',
      },
    },
  },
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
    /** Removes each checked supplier and keeps the category. */
    clearSuppliers: 'Clear suppliers',
    /** Of an empty result: the category goes back to All and each supplier goes. */
    clearAllFilters: 'Clear all filters',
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
  account: {
    guestPreview: 'Guest preview',
    title: 'My account',
    previewNote:
      'This is a preview. The sample level, progress and rewards have no real value. With an account you can save games to your favourites.',
    profile: 'Profile',
    nextRewardLabel: 'Next reward',
    logIn: 'Log in',
    createAccount: 'Create account',
    logOut: 'Log out',
    favourites: 'Favourites',
    close: 'Close',
    intro:
      'Demo only. An account keeps an alias and your favourites, with no e-mail and no payment.',
    alias: 'Alias',
    aliasHint: '3 to 20 characters: letters, digits, - and _.',
    password: 'Password',
    passwordHint: 'At least 8 characters. Use a password that you use nowhere else.',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    noAccountYet: 'No account yet?',
    haveAccount: 'Already have an account?',
    errors: {
      aliasRequired: 'Enter your alias.',
      aliasLength: 'Use 3 to 20 characters.',
      aliasCharacters: 'Use only letters, digits, - and _.',
      aliasEmail: 'Use an alias, not an e-mail address.',
      passwordRequired: 'Enter your password.',
      passwordLength: 'Use 8 to 128 characters.',
      invalidCredentials: 'The alias or the password is not correct.',
      /** {count} is the number of minutes to wait. */
      rateLimited: {
        one: 'Too many attempts. Try again in {count} minute.',
        other: 'Too many attempts. Try again in {count} minutes.',
      },
      aliasTaken: 'This alias is taken. Choose another one.',
      registrationClosed: 'Registration is closed: the site has its maximum number of accounts.',
      serverBusy: 'The server is busy. Try again in a moment.',
      network: 'The server could not be reached. Check your connection and try again.',
      unexpected: 'Something went wrong. Try again.',
    },
    createdTitle: 'Account created',
    /** {alias} is the alias of the new account. */
    signedInAs: 'You are logged in as {alias}.',
    createdBody:
      'Your account starts at Level 0 with no favourites. An account with no log in for 30 days is deleted.',
    continue: 'Continue',
    /** {game} is the name of the game. */
    signInToSave: 'Sign in to save {game}',
    backToGame: 'Back to {game}',
    signInToSaveIntro: 'Log in or create an account. Then {game} goes to your favourites.',
    saveToFavourites: 'Save to favourites',
    saving: 'Saving to favourites',
    savedToFavourites: 'Saved to favourites',
    saveFailed: 'The game was not saved. You are still logged in.',
    retry: 'Retry',
    favouritesEmpty: 'No favourites yet. Open a game and choose Save to favourites.',
    favouritesLoading: 'Loading your favourites',
    removeFavourite: 'Remove {game} from favourites',
    sessionEnded: 'Your session ended. Log in again to see your favourites.',
    gateNotice: 'This page needs an account. Log in or create an account to see it.',
    unavailable: 'The account service cannot be reached. You can still browse the games.',
    loggedOut: 'You are logged out.',
    signOutUnconfirmedTitle: 'Log out not confirmed',
    signOutUnconfirmed:
      'The server did not confirm the log out, so this device can still be logged in. Check your connection and try again.',
    retryLogOut: 'Log out again',
    favouritesFailed: 'Your favourites could not be loaded.',
    rewardsFailed: 'Your rewards could not be loaded.',
    notificationsFailed: 'Your notifications could not be loaded.',
    listLoading: 'Loading',
  },
} as const
