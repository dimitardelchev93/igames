import type { Dictionary } from '../dictionary'

/**
 * The Finnish text of the site. Written for the demo; a native speaker has
 * not checked it.
 */
export const finnishDictionary: Dictionary = {
  common: {
    siteTitle: 'Pelit',
    siteDescription: 'Selaa pelivalikoimaa.',
    skipToContent: 'Siirry pääsisältöön',
    notFoundHeading: 'Sivua ei löytynyt',
    notFoundBackLink: 'Takaisin kasinopeleihin',
    pageNames: {
      home: 'Etusivu',
      games: 'Kasinopelit',
      sports: 'Urheilu',
      liveCasino: 'Live-kasino',
      rewards: 'Palkinnot',
      infoCentre: 'Infokeskus',
      deposit: 'Talletus',
      banking: 'Pankkiasiat',
      profile: 'Profiili',
      faq: 'Usein kysytyt kysymykset',
      responsibleGaming: 'Vastuullinen pelaaminen',
      terms: 'Käyttöehdot',
      customerSupport: 'Asiakastuki',
    },
  },
  footer: {
    casinoHeading: 'Kasino',
    supportHeading: 'Tuki',
    languageHeading: 'Kieli',
    rewards: 'Palkinnot',
    games: 'Pelit',
    banking: 'Pankkiasiat',
    profile: 'Profiili',
    faq: 'Usein kysytyt kysymykset',
    responsibleGaming: 'Vastuullinen pelaaminen',
    terms: 'Käyttöehdot',
    customerSupport: 'Asiakastuki',
    marksLabel: 'Esittelymerkit',
  },
  providers: {
    opensInNewTab: '{name} (avautuu uuteen välilehteen)',
    previous: 'Edelliset pelintarjoajat',
    next: 'Seuraavat pelintarjoajat',
  },
  header: {
    homeLink: '{brand}, etusivu',
    primaryNavigation: 'Päävalikko',
    casino: 'Kasino',
    menu: 'Valikko',
    closeMenu: 'Sulje valikko',
    backToMenu: 'Takaisin valikkoon',
    actionsLabel: 'Tilin toiminnot',
    wheel: 'Onnenpyörä',
    rewards: 'Palkinnot',
    infoCentre: 'Infokeskus',
    unreadCount: '{label}, {count} uutta',
    myAccount: 'Oma tili',
    levelLink: 'Palkinnot, taso {level}, {percent} % seuraavaan tasoon',
    level: 'Taso',
    progressLabel: 'Eteneminen seuraavaan tasoon',
    percent: '{percent} %',
    nextReward: 'Seuraava',
    freeSpins: '{count} IK',
    noReward: 'Ei palkintoa vielä',
    loading: 'Tiliä tarkistetaan',
    wheelTitle: 'Päivän onnenpyörä',
    wheelPreview:
      'Onnenpyörä on esikatselu. Se ei anna palkintoja eikä ota rahaa. Pyöräytys tulee myöhemmässä versiossa.',
    rewardsTitle: 'Palkinnot',
    rewardsEmpty: 'Ei palkintoja vielä.',
    openRewards: 'Avaa Palkinnot',
    infoCentreTitle: 'Infokeskus',
    infoCentreEmpty: 'Ei uusia viestejä.',
    openInfoCentre: 'Avaa Infokeskus',
    items: {
      'welcome-free-spins': {
        title: 'Tervetuloa-ilmaiskierrokset',
        body: '10 ilmaiskierrosta viikon peliin. Vain esimerkki, ilman oikeaa arvoa.',
      },
      'level-up-bonus': {
        title: 'Tasobonus',
        body: 'Bonus, kun saavutat seuraavan tason. Vain esimerkki, ilman oikeaa arvoa.',
      },
      'new-games': {
        title: 'Uusia pelejä',
        body: 'Valikoimassa on uusia pelejä. Löydät ne kohdasta Suositellut.',
      },
      'favourites-tip': {
        title: 'Suosikit',
        body: 'Pian voit tallentaa pitämäsi pelit suosikkeihin.',
      },
    },
  },
  catalogue: {
    heading: 'Kasinopelit',
  },
  promotions: {},
  account: {
    guestPreview: 'Vierasesikatselu',
    title: 'Oma tili',
    previewNote:
      'Tämä on esikatselu. Esimerkkitasolla, -edistymisellä ja -palkinnoilla ei ole oikeaa arvoa. Tilillä voit tallentaa pelejä suosikkeihin.',
    profile: 'Profiili',
    nextRewardLabel: 'Seuraava palkinto',
  },
}
