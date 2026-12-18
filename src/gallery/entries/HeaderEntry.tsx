import { SiteNavigation } from '@/features/header/components/SiteNavigation'
import { LevelProgressStrip } from '@/features/header/components/LevelProgressStrip'
import {
  AccountPanelContent,
  accountPanelTitle,
  ItemListPanelContent,
  WheelPanelContent,
} from '@/features/header/components/HeaderPanels'
import { guestAccountDisplay, type AccountDisplay } from '@/features/header/accountDisplay'
import {
  checkingAccountDisplay,
  newAccountDisplay,
  seededAccountDisplay,
  wideAccountDisplay,
} from '@/features/header/fixtures/accountDisplayFixtures'
import { headerAddresses } from '@/features/header/headerNavigation'
import { englishDictionary } from '@/i18n/dictionaries/en'
import { finnishDictionary } from '@/i18n/dictionaries/fi'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './HeaderEntry.module.scss'

const english = englishDictionary.header
const englishAddresses = headerAddresses('en')

const stripCases: readonly (readonly [string, AccountDisplay, 'en' | 'fi'])[] = [
  ['Guest preview: the reference values', guestAccountDisplay, 'en'],
  ['Seeded demo account: the same values', seededAccountDisplay, 'en'],
  ['New account: level 0, no progress, no reward', newAccountDisplay, 'en'],
  ['Session check: each part keeps its size, no value', checkingAccountDisplay, 'en'],
  ['Widest values, Finnish', wideAccountDisplay, 'fi'],
]

/** The read texts of an account list panel, from the account dictionary. */
function accountListReadText(list: 'rewards' | 'notifications') {
  const { listLoading, retry, rewardsFailed, notificationsFailed } = englishDictionary.account
  return {
    loading: listLoading,
    failed: list === 'rewards' ? rewardsFailed : notificationsFailed,
    retry,
  }
}

const accountCases: readonly (readonly [string, AccountDisplay])[] = [
  ['Guest preview', guestAccountDisplay],
  ['Seeded demo account', seededAccountDisplay],
  ['New account', newAccountDisplay],
  ['Session check', checkingAccountDisplay],
]

/**
 * The panel content on the panel surface, at the width of a header panel.
 */
function PanelSurface({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <div className={styles.panel}>
      <p className={styles.panelTitle}>{title}</p>
      {children}
    </div>
  )
}

function HeaderExamples() {
  return (
    <>
      <SpecimenGroup title="navigation row: the layout follows the window width">
        <Specimen
          state="Full row from 1100 px; Deposit, account and menu from 600 px; wordmark and menu below"
          wide
        >
          <div className={styles.row}>
            <SiteNavigation
              language="en"
              pagePath="/casino"
              navigationLabel="Primary, gallery example"
            />
          </div>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="level strip of the Games page, in each account state">
        {stripCases.map(([state, account, language]) => {
          const dictionary = language === 'fi' ? finnishDictionary : englishDictionary
          return (
            <Specimen key={state} state={state} wide>
              <div className={styles.strip} lang={language === 'fi' ? 'fi' : undefined}>
                <LevelProgressStrip
                  account={account}
                  text={dictionary.header}
                  rewardsHref={headerAddresses(language).rewards}
                />
              </div>
            </Specimen>
          )
        })}
      </SpecimenGroup>
      <SpecimenGroup title="panels: the content of each popover and phone menu view">
        <Specimen state="Wheel: preview only">
          <PanelSurface title={english.wheelTitle}>
            <WheelPanelContent text={english} />
          </PanelSurface>
        </Specimen>
        <Specimen state="Rewards: two items">
          <PanelSurface title={english.rewardsTitle}>
            <ItemListPanelContent
              text={english}
              items={
                guestAccountDisplay.status === 'guest' ? guestAccountDisplay.values.rewardItems : []
              }
              emptyText={english.rewardsEmpty}
              linkText={english.openRewards}
              href={englishAddresses.rewards}
            />
          </PanelSurface>
        </Specimen>
        <Specimen state="Info centre: empty">
          <PanelSurface title={english.infoCentreTitle}>
            <ItemListPanelContent
              text={english}
              items={[]}
              emptyText={english.infoCentreEmpty}
              linkText={english.openInfoCentre}
              href={englishAddresses.infoCentre}
            />
          </PanelSurface>
        </Specimen>
        <Specimen state="Rewards of an account: loading">
          <PanelSurface title={english.rewardsTitle}>
            <ItemListPanelContent
              text={english}
              items={[]}
              emptyText={english.rewardsEmpty}
              linkText={english.openRewards}
              href={englishAddresses.rewards}
              status="loading"
              readText={accountListReadText('rewards')}
            />
          </PanelSurface>
        </Specimen>
        <Specimen state="Rewards of an account: the read failed, not an empty list; Retry reads it again on the page">
          <PanelSurface title={english.rewardsTitle}>
            <ItemListPanelContent
              text={english}
              items={[]}
              emptyText={english.rewardsEmpty}
              linkText={english.openRewards}
              href={englishAddresses.rewards}
              status="failed"
              readText={accountListReadText('rewards')}
            />
          </PanelSurface>
        </Specimen>
        <Specimen state="Info centre of an account: the read failed">
          <PanelSurface title={english.infoCentreTitle}>
            <ItemListPanelContent
              text={english}
              items={[]}
              emptyText={english.infoCentreEmpty}
              linkText={english.openInfoCentre}
              href={englishAddresses.infoCentre}
              status="failed"
              readText={accountListReadText('notifications')}
            />
          </PanelSurface>
        </Specimen>
        {accountCases.map(([state, account]) => (
          <Specimen key={state} state={`Account: ${state}`}>
            <PanelSurface title={accountPanelTitle(account, englishDictionary.account)}>
              <AccountPanelContent
                account={account}
                text={english}
                accountText={englishDictionary.account}
                profileHref={englishAddresses.profile}
              />
            </PanelSurface>
          </Specimen>
        ))}
      </SpecimenGroup>
    </>
  )
}

export const headerGalleryEntry: GalleryEntry = {
  id: 'header',
  title: 'Header',
  summary:
    'The navigation row of each page and the level strip of the Games page. One set of account values drives both: the guest preview, a signed-in account and the session check, where each part keeps its size. From 1100 px the row holds the links, the wheel, rewards and info centre panels, Deposit and the account panel; below, the menu button opens the phone menu, where each panel is a view of the same drawer. Opening a list sets its count to 0 for the page.',
  placements: [
    { variant: 'navigation row', uses: ['Each page'] },
    { variant: 'navigation row and level strip', uses: ['Games page'] },
  ],
  Examples: HeaderExamples,
}
