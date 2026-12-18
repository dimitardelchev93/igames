'use client'

import type { RefObject } from 'react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import { fillTemplate } from '@/features/games/utils/catalogueText'
import {
  filterControlAttribute,
  filtersButtonControlName,
} from '@/features/games/utils/filterControls'

import { ActiveFilterChips } from './ActiveFilterChips'
import { FilterDialog } from './FilterDialog'
import styles from './FilterToolbar.module.scss'
import { SortSelect } from './SortSelect'

type FilterToolbarProps = Readonly<{
  filtersButtonRef: RefObject<HTMLButtonElement | null>
  returnFocus: () => HTMLElement | null
}>

/**
 * Above the results where the sidebar is absent: the Filters button with the
 * count of checked suppliers, the sort order and a chip for each active
 * filter. The filter dialog sits outside the part that a container query
 * hides, so it can close itself when the sidebar comes.
 */
export function FilterToolbar({ filtersButtonRef, returnFocus }: FilterToolbarProps) {
  const { filters, text, openFilterForm } = useCatalogue()
  const activeCount = filters.suppliers.length
  return (
    <>
      <div className={styles.toolbar}>
        <div className={styles.row}>
          <Button
            variant="secondary"
            ref={filtersButtonRef}
            className={styles.filtersButton}
            aria-haspopup="dialog"
            onClick={openFilterForm}
            {...{ [filterControlAttribute]: filtersButtonControlName }}
          >
            {text.filters}{' '}
            <Badge
              count={activeCount}
              label={fillTemplate(text.activeFilterCount, { count: activeCount })}
            />
          </Button>
          <SortSelect className={styles.sort} />
        </div>
        <ActiveFilterChips getFallbackFocus={() => filtersButtonRef.current} />
      </div>
      <FilterDialog returnFocus={returnFocus} />
    </>
  )
}
