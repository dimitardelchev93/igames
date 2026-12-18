'use client'

import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'

import styles from './FocusRingTokenDemo.module.scss'
import { GalleryIcon } from './GalleryIcon'
import {
  focusRingChoices,
  focusRingColorToken,
  type FocusRingChoiceId,
} from './utils/galleryContent'

const defaultChoice: FocusRingChoiceId = 'brand-pink'

function applyFocusRingChoice(choiceId: FocusRingChoiceId) {
  const value = focusRingChoices.find(({ id }) => id === choiceId)?.value ?? null
  const rootStyle = document.documentElement.style
  if (value === null) {
    rootStyle.removeProperty(focusRingColorToken)
  } else {
    rootStyle.setProperty(focusRingColorToken, value)
  }
}

/**
 * Changes one token, the focus ring colour, on the root element. Every
 * component reads it, so the two different controls below change together.
 * One button restores the default, and leaving the gallery restores it too.
 */
export function FocusRingTokenDemo() {
  const [choice, setChoice] = useState<FocusRingChoiceId>(defaultChoice)

  useEffect(() => {
    applyFocusRingChoice(choice)
  }, [choice])

  useEffect(() => () => applyFocusRingChoice(defaultChoice), [])

  return (
    <section aria-labelledby="token-demo-title" className={styles.demo}>
      <h2 id="token-demo-title" className={styles.title}>
        One token, every component
      </h2>
      <ol className={styles.steps}>
        <li>
          Pick a colour for the token <code>{focusRingColorToken}</code>.
        </li>
        <li>Press Tab to reach the two controls. Both show the new ring.</li>
        <li>Restore the default with one button.</li>
      </ol>
      <fieldset className={styles.choices}>
        <legend>Focus ring colour</legend>
        {focusRingChoices.map(({ id, label }) => (
          <label key={id} className={styles.choice}>
            <input
              type="radio"
              name="focus-ring-colour"
              value={id}
              checked={choice === id}
              onChange={() => setChoice(id)}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <div className={styles.controls}>
        <Button variant="primary">Deposit</Button>
        <IconButton variant="quiet" label="Rewards, 2 new" badge={2}>
          <GalleryIcon name="gift" />
        </IconButton>
      </div>
      <Button variant="secondary" onClick={() => setChoice(defaultChoice)}>
        Restore default
      </Button>
    </section>
  )
}
