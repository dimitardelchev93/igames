'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'

import styles from './NoticeDemo.module.scss'

/**
 * A notice that appears in a container that is already on the page, as a
 * screen reader needs for a status message.
 */
export function NoticeDemo() {
  const [shown, setShown] = useState(false)
  return (
    <div className={styles.demo}>
      <Button variant="secondary" onClick={() => setShown(true)}>
        Open Live casino
      </Button>
      <div className={styles.slot}>
        {shown ? (
          <Notice tone="info" title="Not available yet">
            Live casino opens later. The Games page has every game today.
          </Notice>
        ) : null}
      </div>
    </div>
  )
}
