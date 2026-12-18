import type { ReactNode } from 'react'

import { fillTemplate } from '@/utils/textTemplate'

import type { AccountText } from '../credentialsRules'
import styles from './SignInToSave.module.scss'

type SignInToSaveProps = Readonly<{
  gameName: string
  text: AccountText
  /** Goes back to the game details and discards the waiting save. */
  onBack: () => void
  /** The Log in or Create account form. */
  form: ReactNode
}>

/**
 * The "Sign in to save" view of the game details: a way back to the game,
 * one line on what happens next, and the form. The game waits in memory
 * only, for this one dialog.
 */
export function SignInToSave({ gameName, text, onBack, form }: SignInToSaveProps) {
  return (
    <div className={styles.view}>
      <button type="button" className={styles.back} onClick={onBack}>
        {fillTemplate(text.backToGame, { game: gameName })}
      </button>
      <p className={styles.intro}>{fillTemplate(text.signInToSaveIntro, { game: gameName })}</p>
      {form}
    </div>
  )
}
