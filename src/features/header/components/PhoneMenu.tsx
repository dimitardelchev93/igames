'use client'

import { useEffect, type ReactNode, type RefObject } from 'react'

import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Dialog, dialogFocusAttribute } from '@/components/ui/Dialog'
import { NavLink } from '@/components/ui/NavLink'
import { ReferenceIcon } from '@/components/ui/ReferenceIcon'

import { readAccountValues, type AccountDisplay } from '../accountDisplay'
import type { HeaderAddresses, NavigationLink } from '../headerNavigation'
import { describeUnread, type AccountText, type HeaderText } from '../headerText'
import { accountPanelTitle } from './HeaderPanels'
import styles from './PhoneMenu.module.scss'

/**
 * The view of the phone menu: the menu itself, or one of the panels that
 * the header row shows as a popover.
 */
export type PhoneMenuView = 'menu' | 'wheel' | 'rewards' | 'infoCentre' | 'account'

type PanelView = Exclude<PhoneMenuView, 'menu'>

export type PhoneMenuProps = Readonly<{
  /** The open view, or null when the menu is closed. */
  view: PhoneMenuView | null
  onViewChange: (view: PhoneMenuView) => void
  onClose: () => void
  /** The menu button: when a resize hides it, the menu closes. */
  menuButtonRef: RefObject<HTMLButtonElement | null>
  /** The element that gets focus when the menu closes with its button hidden. */
  fallbackFocus: () => HTMLElement | null
  account: AccountDisplay
  text: HeaderText
  accountText: AccountText
  /** Log in and Create account, for a visitor with no account. */
  signInActions?: ReactNode
  links: readonly NavigationLink[]
  addresses: HeaderAddresses
  depositLabel: string
  unread: Readonly<{ rewards: number; notifications: number }>
  panels: Readonly<Record<PanelView, ReactNode>>
}>

function isRendered(element: HTMLElement | null): element is HTMLElement {
  return element !== null && element.getClientRects().length > 0
}

/**
 * The phone menu: a modal drawer at the end side. A visitor with no account
 * finds Log in and Create account at its top; then come the primary links,
 * the wheel, rewards and info centre actions with their counts, Deposit,
 * and, for a signed-in account, My account. An action shows its panel as a
 * view of the same drawer, so only one dialog is open. The menu closes when
 * a resize shows the full header row, and focus then goes to a control of
 * that row.
 */
export function PhoneMenu({
  view,
  onViewChange,
  onClose,
  menuButtonRef,
  fallbackFocus,
  account,
  text,
  accountText,
  signInActions,
  links,
  addresses,
  depositLabel,
  unread,
  panels,
}: PhoneMenuProps) {
  const isOpen = view !== null

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const closeWhenButtonHides = () => {
      if (!isRendered(menuButtonRef.current)) {
        onClose()
      }
    }
    window.addEventListener('resize', closeWhenButtonHides)
    return () => window.removeEventListener('resize', closeWhenButtonHides)
  }, [isOpen, menuButtonRef, onClose])

  const titles: Record<PhoneMenuView, string> = {
    menu: text.menu,
    wheel: text.wheelTitle,
    rewards: text.rewardsTitle,
    infoCentre: text.infoCentreTitle,
    account: accountPanelTitle(accountText),
  }
  const values = readAccountValues(account)
  const showsSignIn = account.status === 'guest' || account.status === 'unavailable'
  const showsAccount = account.status === 'account' || account.status === 'checking'

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={titles[view ?? 'menu']}
      closeLabel={text.closeMenu}
      placement="drawer"
      side="end"
      returnFocus={() =>
        isRendered(menuButtonRef.current) ? menuButtonRef.current : fallbackFocus()
      }
    >
      {view === null || view === 'menu' ? (
        <div className={styles.menu}>
          {showsSignIn ? <div className={styles.signIn}>{signInActions}</div> : null}
          <nav aria-label={text.primaryNavigation}>
            <ul className={styles.list}>
              {links.map((link) => (
                <li key={link.key}>
                  <NavLink
                    href={link.href}
                    placement="menu"
                    current={link.current}
                    onClick={onClose}
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <ul className={styles.list}>
            <li>
              <button type="button" className={styles.action} onClick={() => onViewChange('wheel')}>
                <span className={styles.actionIcon} aria-hidden="true">
                  <ReferenceIcon name="wheel" />
                </span>
                <span className={styles.actionLabel}>{text.wheel}</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={styles.action}
                aria-label={describeUnread(text, text.rewards, unread.rewards)}
                onClick={() => onViewChange('rewards')}
              >
                <span className={styles.actionIcon} aria-hidden="true">
                  <ReferenceIcon name="gift" />
                </span>
                <span className={styles.actionLabel}>{text.rewards}</span>
                <Badge count={unread.rewards} />
              </button>
            </li>
            <li>
              <button
                type="button"
                className={styles.action}
                aria-label={describeUnread(text, text.infoCentre, unread.notifications)}
                onClick={() => onViewChange('infoCentre')}
              >
                <span className={styles.actionIcon} aria-hidden="true">
                  <ReferenceIcon name="bell" />
                </span>
                <span className={styles.actionLabel}>{text.infoCentre}</span>
                <Badge count={unread.notifications} />
              </button>
            </li>
          </ul>
          <Button variant="primary" href={addresses.deposit} className={styles.deposit}>
            {depositLabel}
          </Button>
          {showsAccount ? (
            <button
              type="button"
              className={styles.action}
              aria-busy={values === null ? true : undefined}
              onClick={() => onViewChange('account')}
            >
              <Avatar initials={values?.initials} />
              <span className={styles.actionLabel}>{text.myAccount}</span>
            </button>
          ) : null}
        </div>
      ) : (
        <div className={styles.view}>
          <button
            type="button"
            className={styles.back}
            onClick={() => onViewChange('menu')}
            {...{ [dialogFocusAttribute]: '' }}
          >
            {text.backToMenu}
          </button>
          {panels[view]}
        </div>
      )}
    </Dialog>
  )
}
