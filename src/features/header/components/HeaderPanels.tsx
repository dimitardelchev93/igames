import type { Route } from 'next'
import type { ReactNode } from 'react'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Divider } from '@/components/ui/Divider'
import { Notice } from '@/components/ui/Notice'
import { hasSlotContent } from '@/components/layout/slots'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { fillTemplate } from '@/utils/textTemplate'

import type { AccountDisplay, AccountItemId, AccountListStatus } from '../accountDisplay'
import { describeNextReward, type AccountText, type HeaderText } from '../headerText'
import styles from './HeaderPanels.module.scss'

type WheelPanelContentProps = Readonly<{ text: HeaderText }>

/**
 * The wheel panel: a short note that the wheel is a preview with no prizes.
 */
export function WheelPanelContent({ text }: WheelPanelContentProps) {
  return <p className={styles.body}>{text.wheelPreview}</p>
}

/** The texts of a list read that has not ended or that failed. */
export type ItemListReadText = Readonly<{ loading: string; failed: string; retry: string }>

type ItemListPanelContentProps = Readonly<{
  text: HeaderText
  items: readonly AccountItemId[]
  emptyText: string
  linkText: string
  href: Route
  /** The read state of the list of an account; a guest list is always ready. */
  status?: AccountListStatus
  readText?: ItemListReadText
  onRetry?: () => void
}>

/**
 * The rewards or the info centre panel: the items of the list, or a short
 * message when the list is empty, and a link to the page of the list. While
 * the list of an account loads, the panel says so; a failed read is not an
 * empty list: the panel says that it failed and offers Retry.
 */
export function ItemListPanelContent({
  text,
  items,
  emptyText,
  linkText,
  href,
  status = 'ready',
  readText,
  onRetry,
}: ItemListPanelContentProps) {
  return (
    <div className={styles.stack}>
      {status === 'loading' && readText ? (
        <p className={styles.body} role="status">
          {readText.loading}
        </p>
      ) : status === 'failed' && readText ? (
        <>
          <Notice tone="error">{readText.failed}</Notice>
          <Button variant="secondary" onClick={onRetry} className={styles.retry}>
            {readText.retry}
          </Button>
        </>
      ) : items.length === 0 ? (
        <p className={styles.body}>{emptyText}</p>
      ) : (
        <ul className={styles.items}>
          {items.map((id) => (
            <li key={id} className={styles.item}>
              <p className={styles.itemTitle}>{text.items[id].title}</p>
              <p className={styles.body}>{text.items[id].body}</p>
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondary" href={href} className={styles.pageLink}>
        {linkText}
      </Button>
    </div>
  )
}

type AccountPanelContentProps = Readonly<{
  account: AccountDisplay
  text: HeaderText
  accountText: AccountText
  profileHref: Route
  /**
   * The slot for the sign-in actions. The accounts task fills it; the
   * header shows no sign-in action of its own.
   */
  accountActions?: ReactNode
}>

/**
 * The title of the account panel: the guest preview label for a guest.
 */
export function accountPanelTitle(account: AccountDisplay, accountText: AccountText): string {
  return account.status === 'guest' ? accountText.guestPreview : accountText.title
}

/**
 * The account panel: the initials, the level, the progress and the next
 * reward. A guest sees that the values are a sample with no real value. The
 * panel links to the Profile page.
 */
export function AccountPanelContent({
  account,
  text,
  accountText,
  profileHref,
  accountActions,
}: AccountPanelContentProps) {
  if (account.status === 'checking') {
    return (
      <p className={styles.body} role="status">
        {text.loading}
      </p>
    )
  }
  const { values } = account
  const percent = fillTemplate(text.percent, { percent: values.progressPercent })
  const reward = describeNextReward(text, values)
  return (
    <div className={styles.stack}>
      <div className={styles.summary}>
        <Avatar initials={values.initials} />
        <div className={styles.summaryText}>
          {account.status === 'account' ? (
            <p className={styles.itemTitle}>{account.alias}</p>
          ) : null}
          <p className={styles.body}>
            {text.level} {values.level}
          </p>
        </div>
      </div>
      <div className={styles.progress}>
        <ProgressBar
          value={values.progressPercent}
          label={text.progressLabel}
          valueText={percent}
        />
        <span className={styles.meter}>{percent}</span>
      </div>
      <p className={styles.body}>
        {accountText.nextRewardLabel}: {reward ?? text.noReward}
      </p>
      {account.status === 'guest' ? (
        <>
          <Divider tone="subtle" />
          <p className={styles.note}>{accountText.previewNote}</p>
        </>
      ) : null}
      {hasSlotContent(accountActions) ? (
        <div className={styles.actions}>{accountActions}</div>
      ) : null}
      <Button variant="secondary" href={profileHref} className={styles.pageLink}>
        {accountText.profile}
      </Button>
    </div>
  )
}
