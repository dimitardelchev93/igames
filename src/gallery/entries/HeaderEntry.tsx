import { SiteNavigation } from '@/features/header/components/SiteNavigation'
import { LevelProgressStrip } from '@/features/header/components/LevelProgressStrip'
import {
  AccountPanelContent,
  accountPanelTitle,
  ItemListPanelContent,
  WheelPanelContent,
} from '@/features/header/components/HeaderPanels'
import { Button } from '@/components/ui/Button'
import { guestAccountDisplay, type AccountDisplay } from '@/features/header/accountDisplay'
import {
  accountsOffDisplay,
  checkingAccountDisplay,
  newAccountDisplay,
  referenceAccountValues,
  seededAccountDisplay,
  unavailableAccountDisplay,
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

const englishAccount = englishDictionary.account

/**
 * The sign-in actions of the row as the gallery shows them: the page fills
 * the slot with the actions of the accounts feature, which need its state.
 */
const exampleSignInActions = (
  <>
    <Button variant="primary">{englishAccount.logIn}</Button>
    <Button variant="secondary">{englishAccount.createAccount}</Button>
  </>
)

const rowCases: readonly (readonly [string, AccountDisplay])[] = [
  ['Signed out: Log in and Create account, no avatar and no counts', guestAccountDisplay],
  ['Signed in: the avatar of the seeded demo account and its counts', seededAccountDisplay],
  ['Session check: the avatar keeps its size and shows no initials', checkingAccountDisplay],
  ['Outage: a short note and Retry in the place of Log in', unavailableAccountDisplay],
]

const stripCases: readonly (readonly [string, AccountDisplay, 'en' | 'fi'])[] = [
  ['Seeded demo account: the reference values', seededAccountDisplay, 'en'],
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
        {rowCases.map(([state, account], index) => (
          <Specimen
            key={state}
            state={`${state}. Full row from 1100 px; Deposit and the account part with the menu from 600 px; wordmark and menu below`}
            wide
          >
            <div className={styles.row}>
              <SiteNavigation
                language="en"
                pagePath="/casino"
                account={account}
                signInActions={
                  account.status === 'unavailable' ? (
                    <>
                      <p>{englishAccount.unavailableShort}</p>
                      <Button variant="secondary">{englishAccount.retry}</Button>
                    </>
                  ) : (
                    exampleSignInActions
                  )
                }
                navigationLabel={`Primary, gallery example ${index + 1}`}
              />
            </div>
          </Specimen>
        ))}
        <Specimen state="Accounts off: no account part" wide>
          <div className={styles.row}>
            <SiteNavigation
              language="en"
              pagePath="/casino"
              account={accountsOffDisplay}
              navigationLabel="Primary, gallery example with accounts off"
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
              items={referenceAccountValues.rewardItems}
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
            <PanelSurface title={accountPanelTitle(englishAccount)}>
              <AccountPanelContent
                account={account}
                text={english}
                accountText={englishAccount}
                profileHref={englishAddresses.profile}
                accountActions={
                  <>
                    <Button variant="secondary">{englishAccount.favourites}</Button>
                    <Button variant="primary">{englishAccount.logOut}</Button>
                  </>
                }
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
    'The navigation row of each page and the level strip of the Games page. One account state drives both: a visitor with no account gets Log in and Create account and no strip; a signed-in account gets its avatar, its counts and its strip; during the session check each part keeps its size. From 1100 px the row holds the links, the wheel, rewards and info centre panels, Deposit and the account part; below, the menu button opens the phone menu, where each panel is a view of the same drawer. Opening a list sets its count to 0 for the page.',
  placements: [
    { variant: 'navigation row', uses: ['Each page'] },
    { variant: 'navigation row and level strip', uses: ['Games page'] },
  ],
  Examples: HeaderExamples,
}
