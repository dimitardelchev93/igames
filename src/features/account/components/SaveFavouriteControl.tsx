import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { ReferenceIcon } from '@/components/ui/ReferenceIcon'

import type { AccountText } from '../credentialsRules'
import styles from './SaveFavouriteControl.module.scss'

/**
 * The state of the save action of one game:
 * - checking: the account state is not known yet; the button keeps its size.
 * - ready: "Save to favourites".
 * - saving: the request runs; a second press does nothing.
 * - saved: the server confirmed that the game is in the favourites.
 * - failed: the request failed; the visitor stays signed in and can retry.
 */
export type SaveFavouriteState = 'checking' | 'ready' | 'saving' | 'saved' | 'failed'

type SaveFavouriteControlProps = Readonly<{
  state: SaveFavouriteState
  text: AccountText
  onSave: () => void
}>

/**
 * The save action of the game details. "Saved to favourites" shows only
 * after the server confirmed the save, and it is a status, not a button, so
 * a press can never remove the game again.
 */
export function SaveFavouriteControl({ state, text, onSave }: SaveFavouriteControlProps) {
  return (
    <div className={styles.control}>
      <div className={styles.message} role="status">
        {state === 'saved' ? (
          <p className={styles.saved}>
            <span className={styles.icon} aria-hidden="true">
              <ReferenceIcon name="check" />
            </span>
            {text.savedToFavourites}
          </p>
        ) : null}
        {state === 'saving' ? <span className={styles.hidden}>{text.saving}</span> : null}
      </div>
      {state === 'failed' ? <Notice tone="error">{text.saveFailed}</Notice> : null}
      {state === 'saved' ? null : (
        <Button
          variant="primary"
          pending={state === 'checking' || state === 'saving'}
          onClick={onSave}
        >
          {state === 'failed' ? text.retry : text.saveToFavourites}
        </Button>
      )}
    </div>
  )
}
