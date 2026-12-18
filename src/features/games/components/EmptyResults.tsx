'use client'

import { Button } from '@/components/ui/Button'
import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import { withoutFilters } from '@/features/games/utils/catalogueFilterChanges'

import styles from './EmptyResults.module.scss'

/**
 * The result of filters that select no game, at each width: a short message
 * and "Clear all", which sets the category to All and removes each supplier
 * but keeps the sort order.
 */
export function EmptyResults() {
  const { text, changeFilters } = useCatalogue()
  return (
    <div className={styles.empty}>
      <p className={styles.message}>{text.noResults}</p>
      <Button variant="secondary" onClick={() => changeFilters(withoutFilters)}>
        {text.clearAll}
      </Button>
    </div>
  )
}
