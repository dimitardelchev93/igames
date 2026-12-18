'use client'

import type { Route } from 'next'
import Link from 'next/link'

import { ProgressBar } from '@/components/ui/ProgressBar'
import { ReferenceIcon } from '@/components/ui/ReferenceIcon'
import { joinClassNames } from '@/utils/classNames'

import { readAccountValues, type AccountDisplay, type AccountValues } from '../accountDisplay'
import { fillTemplate } from '@/utils/textTemplate'

import { describeLevel, describeNextReward, type HeaderText } from '../headerText'
import { useAccountDisplay } from '../hooks/useAccountDisplay'
import styles from './LevelProgressStrip.module.scss'

export type LevelProgressStripProps = Readonly<{
  /** What the strip shows when no account provider is above it. */
  account: AccountDisplay
  text: HeaderText
  /** The address of the Rewards page in the language of the page. */
  rewardsHref: Route
}>

/**
 * The values that keep the size of each part while a session check runs.
 * They are never visible.
 */
const placeholderValues: AccountValues = {
  initials: '',
  level: 0,
  progressPercent: 0,
  nextRewardFreeSpins: null,
  unreadRewards: 0,
  unreadNotifications: 0,
  rewardItems: [],
  notificationItems: [],
}

/**
 * The level strip of the Games page, below the navigation row: the level,
 * the progress to the next level and the next reward of a signed-in
 * account. The level and the progress are one link to the Rewards page.
 * While a session check runs, each part keeps its size and shows no value,
 * so nothing moves when the values come. A visitor with no account has no
 * strip and no space for it. The server HTML holds the hidden strip with no
 * value; before the first paint of a visitor with the session hint, the root
 * attribute shows it in the checking state.
 */
export function LevelProgressStrip({
  account: accountFallback,
  text,
  rewardsHref,
}: LevelProgressStripProps) {
  const { display: account } = useAccountDisplay(accountFallback)
  const values = readAccountValues(account)
  const showsStrip = account.status === 'account' || account.status === 'checking'
  const shown = values ?? placeholderValues
  const percent = fillTemplate(text.percent, { percent: shown.progressPercent })
  const reward = describeNextReward(text, shown)

  const levelParts = (
    <>
      <span className={styles.level}>
        <span className={styles.levelWord}>{text.level}</span>{' '}
        <span className={styles.levelValue}>{shown.level}</span>
      </span>{' '}
      <ProgressBar
        value={shown.progressPercent}
        label={text.progressLabel}
        valueText={percent}
        className={styles.track}
      />{' '}
      <span className={styles.percent}>{percent}</span>
    </>
  )

  return (
    <div className={styles.band} hidden={!showsStrip}>
      <div
        className={joinClassNames(styles.strip, values === null && styles.checking)}
        aria-busy={values === null ? true : undefined}
      >
        <div className={styles.row}>
          {values === null ? (
            <span className={styles.levelLink}>
              <span className={styles.status}>{text.loading}</span>
              <span className={styles.levelParts} aria-hidden="true">
                {levelParts}
              </span>
            </span>
          ) : (
            <Link
              href={rewardsHref}
              className={styles.levelLink}
              aria-label={describeLevel(text, values)}
            >
              <span className={styles.levelParts}>{levelParts}</span>
            </Link>
          )}
          <p className={styles.reward} aria-hidden={values === null ? true : undefined}>
            <span className={styles.fullIcon} aria-hidden="true">
              <ReferenceIcon name="rewardTarget" />
            </span>
            <span className={styles.compactIcon} aria-hidden="true">
              <ReferenceIcon name="rewardTargetPhone" />
            </span>
            <span className={styles.rewardText}>
              <span className={styles.rewardLabel}>{text.nextReward}</span>{' '}
              {reward === null ? (
                <span className={styles.rewardValue}>
                  <span aria-hidden="true">–</span>
                  <span className={styles.status}>{text.noReward}</span>
                </span>
              ) : (
                <span className={styles.rewardValue}>{reward}</span>
              )}
            </span>
          </p>
        </div>
      </div>
    </div>
  )
}
