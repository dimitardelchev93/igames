'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { PopoverPanel, usePopover } from '@/components/ui/Popover'
import { ReferenceIcon } from '@/components/ui/ReferenceIcon'
import { accountTriggerAttribute } from '@/config/accountAttributes'

import { readAccountValues, type AccountDisplay } from '../accountDisplay'
import type { HeaderAddresses, NavigationLink } from '../headerNavigation'
import { describeUnread, type AccountText, type HeaderText } from '../headerText'
import { useAccountDisplay, type AccountItemList } from '../hooks/useAccountDisplay'
import styles from './HeaderControls.module.scss'
import {
  AccountPanelContent,
  accountPanelTitle,
  ItemListPanelContent,
  WheelPanelContent,
} from './HeaderPanels'
import { PhoneMenu, type PhoneMenuView } from './PhoneMenu'

export type HeaderControlsProps = Readonly<{
  /** What the header shows when no account provider is above it. */
  account: AccountDisplay
  text: HeaderText
  accountText: AccountText
  links: readonly NavigationLink[]
  addresses: HeaderAddresses
  /** The name of the Deposit page in the language of the page. */
  depositLabel: string
  /** The slot for the sign-in actions of the account panel. */
  accountActions?: ReactNode
}>

/** One read state for each visitor: a sign-in or a sign-out starts a new one. */
function visitorKey(account: AccountDisplay): string {
  return account.status === 'account' ? `account:${account.alias}` : account.status
}

/**
 * The counts of unread rewards and notifications. Opening a list marks its
 * items as read. For a signed-in account the page stores the marks through
 * `onListOpened`, and the counts of the display are the only truth: a mark
 * that the server does not confirm counts again, and the next opening tries
 * it again. For a guest, and with no page to store the marks, the read state
 * lives in the header until the page reloads.
 */
function useUnreadCounts(
  account: AccountDisplay,
  onListOpened: ((list: AccountItemList) => void) | undefined,
) {
  const values = readAccountValues(account)
  const key = visitorKey(account)
  const [read, setRead] = useState({ key, rewards: false, notifications: false })
  const current = read.key === key ? read : { key, rewards: false, notifications: false }
  const pageStoresMarks = account.status === 'account' && onListOpened !== undefined
  const readInHeader = (list: AccountItemList) => !pageStoresMarks && current[list]
  return {
    rewards: values === null || readInHeader('rewards') ? 0 : values.unreadRewards,
    notifications:
      values === null || readInHeader('notifications') ? 0 : values.unreadNotifications,
    markRead: (list: AccountItemList) => {
      if (pageStoresMarks) {
        onListOpened(list)
        return
      }
      if (current[list]) {
        return
      }
      setRead({ ...current, [list]: true })
      onListOpened?.(list)
    },
  }
}

/**
 * The controls at the end of the navigation row. From the full header they
 * are the wheel, rewards and info centre panels, Deposit and the account
 * panel. Below it the menu button shows, and the panels are views of the
 * phone menu; from the compact actions width Deposit and the account button
 * stay in the row. The hidden panels and the menu come after the visible
 * controls in the HTML: the visible row stays short, so a slow parse never
 * paints a part of it and moves the rest later.
 */
export function HeaderControls({
  account: accountFallback,
  text,
  accountText,
  links,
  addresses,
  depositLabel,
  accountActions,
}: HeaderControlsProps) {
  const {
    display: account,
    onListOpened,
    onListRetry,
    accountDialogOpen = false,
  } = useAccountDisplay(accountFallback)
  const lists = account.status === 'account' ? account.lists : undefined
  const listFailedText = (failed: string) => ({
    loading: accountText.listLoading,
    failed,
    retry: accountText.retry,
  })
  const values = readAccountValues(account)
  const unread = useUnreadCounts(account, onListOpened)
  const [menuView, setMenuView] = useState<PhoneMenuView | null>(null)
  const [seenAccountDialogOpen, setSeenAccountDialogOpen] = useState(accountDialogOpen)
  if (accountDialogOpen !== seenAccountDialogOpen) {
    setSeenAccountDialogOpen(accountDialogOpen)
    if (accountDialogOpen) {
      setMenuView(null)
    }
  }
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const controlsRef = useRef<HTMLDivElement>(null)
  const focusMenuButton = useCallback(() => menuButtonRef.current, [])
  const focusFirstRowControl = useCallback(
    () =>
      [...(controlsRef.current?.querySelectorAll<HTMLElement>('a[href], button') ?? [])].find(
        (control) => control.getClientRects().length > 0,
      ) ?? null,
    [],
  )

  const accountPopover = usePopover({ returnFocus: focusMenuButton })
  const accountPanel = (
    <AccountPanelContent
      account={account}
      text={text}
      accountText={accountText}
      profileHref={addresses.profile}
      accountActions={accountActions}
    />
  )
  const rewardsPanel = (
    <ItemListPanelContent
      text={text}
      items={values?.rewardItems ?? []}
      status={lists?.rewards}
      readText={listFailedText(accountText.rewardsFailed)}
      onRetry={() => onListRetry?.('rewards')}
      emptyText={text.rewardsEmpty}
      linkText={text.openRewards}
      href={addresses.rewards}
    />
  )
  const infoCentrePanel = (
    <ItemListPanelContent
      text={text}
      items={values?.notificationItems ?? []}
      status={lists?.notifications}
      readText={listFailedText(accountText.notificationsFailed)}
      onRetry={() => onListRetry?.('notifications')}
      emptyText={text.infoCentreEmpty}
      linkText={text.openInfoCentre}
      href={addresses.infoCentre}
    />
  )

  const wheelPopover = usePopover({ returnFocus: focusMenuButton })
  const rewardsPopover = usePopover({
    returnFocus: focusMenuButton,
    onOpenChange: (open) => open && unread.markRead('rewards'),
  })
  const infoCentrePopover = usePopover({
    returnFocus: focusMenuButton,
    onOpenChange: (open) => open && unread.markRead('notifications'),
  })
  const closeAccountPanel = accountPopover.close

  /**
   * An account action opens a dialog of the account: the account panel
   * closes, so one layer is open. An engine with the popover API hides the
   * panel by itself when the dialog opens; this covers the other engines.
   */
  useEffect(() => {
    if (accountDialogOpen) {
      closeAccountPanel()
    }
  }, [accountDialogOpen, closeAccountPanel])

  const openMenuView = (view: PhoneMenuView) => {
    if (view === 'rewards') unread.markRead('rewards')
    if (view === 'infoCentre') unread.markRead('notifications')
    setMenuView(view)
  }

  return (
    <div ref={controlsRef} className={styles.controls}>
      <div className={styles.panelActions}>
        <IconButton {...wheelPopover.trigger} variant="quiet" label={text.wheel}>
          <ReferenceIcon name="wheel" />
        </IconButton>
        <IconButton
          {...rewardsPopover.trigger}
          variant="quiet"
          label={describeUnread(text, text.rewards, unread.rewards)}
          badge={unread.rewards}
        >
          <ReferenceIcon name="gift" />
        </IconButton>
        <IconButton
          {...infoCentrePopover.trigger}
          variant="quiet"
          label={describeUnread(text, text.infoCentre, unread.notifications)}
          badge={unread.notifications}
        >
          <ReferenceIcon name="bell" />
        </IconButton>
      </div>
      <div className={styles.accountActions}>
        <Button variant="primary" href={addresses.deposit} className={styles.deposit}>
          {depositLabel}
        </Button>
        <IconButton
          {...accountPopover.trigger}
          variant="plain"
          label={text.myAccount}
          className={styles.accountButton}
          {...{ [accountTriggerAttribute]: '' }}
          aria-busy={values === null ? true : undefined}
        >
          <Avatar initials={values?.initials} />
        </IconButton>
      </div>
      <IconButton
        ref={menuButtonRef}
        variant="plain"
        label={text.menu}
        className={styles.menuButton}
        {...{ [accountTriggerAttribute]: '' }}
        aria-haspopup="dialog"
        aria-expanded={menuView !== null}
        onClick={() => setMenuView('menu')}
      >
        <ReferenceIcon name="menu" />
      </IconButton>
      <PhoneMenu
        view={menuView}
        onViewChange={openMenuView}
        onClose={() => setMenuView(null)}
        menuButtonRef={menuButtonRef}
        fallbackFocus={focusFirstRowControl}
        account={account}
        text={text}
        accountText={accountText}
        links={links}
        addresses={addresses}
        depositLabel={depositLabel}
        unread={unread}
        panels={{
          wheel: <WheelPanelContent text={text} />,
          rewards: rewardsPanel,
          infoCentre: infoCentrePanel,
          account: accountPanel,
        }}
      />
      <PopoverPanel {...wheelPopover.panel} title={text.wheelTitle}>
        <WheelPanelContent text={text} />
      </PopoverPanel>
      <PopoverPanel {...rewardsPopover.panel} title={text.rewardsTitle}>
        {rewardsPanel}
      </PopoverPanel>
      <PopoverPanel {...infoCentrePopover.panel} title={text.infoCentreTitle}>
        {infoCentrePanel}
      </PopoverPanel>
      <PopoverPanel {...accountPopover.panel} title={accountPanelTitle(account, accountText)}>
        {accountPanel}
      </PopoverPanel>
    </div>
  )
}
