'use client'

import { Button } from '@/components/ui/Button'
import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import { withoutFilters } from '@/features/games/utils/catalogueFilterChanges'
import { filtersButtonControlName, findFilterControl } from '@/features/games/utils/filterControls'

import styles from './EmptyResults.module.scss'

function isShown(element: HTMLElement | null): element is HTMLElement {
  return element !== null && element.getClientRects().length > 0
}

/**
 * The control that takes focus after "Clear all filters", by the rule of the
 * other clear actions: the Filters button where it shows, else the first
 * control of the filter sidebar with the given name.
 */
function findFocusAfterClear(sidebarName: string): HTMLElement | null {
  const filtersButton = findFilterControl(document, filtersButtonControlName)
  if (isShown(filtersButton)) return filtersButton
  const sidebar = document.querySelector<HTMLElement>(`aside[aria-label="${sidebarName}"]`)
  return sidebar?.querySelector<HTMLElement>('input, select, button') ?? null
}

/**
 * The result of filters that select no game, at each width: a short message
 * and "Clear all filters", which sets the category to All and removes each
 * supplier but keeps the sort order. The button goes with the empty result,
 * so focus moves to the filter controls; the status line says the new count.
 */
export function EmptyResults() {
  const { text, changeFilters } = useCatalogue()

  function clearAllFilters() {
    changeFilters(withoutFilters)
    requestAnimationFrame(() => findFocusAfterClear(text.filters)?.focus())
  }

  return (
    <div className={styles.empty}>
      <p className={styles.message}>{text.noResults}</p>
      <Button variant="secondary" onClick={clearAllFilters}>
        {text.clearAllFilters}
      </Button>
    </div>
  )
}
