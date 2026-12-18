'use client'

import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import { withoutSuppliers } from '@/features/games/utils/catalogueFilterChanges'
import { countedText } from '@/features/games/utils/catalogueText'

import styles from './FilterDialog.module.scss'
import { SupplierOptions } from './SupplierOptions'

type FilterDialogProps = Readonly<{
  /** The element that gets focus after a close: see `useFilterPresentation`. */
  returnFocus: () => HTMLElement | null
}>

/**
 * The filter form where the sidebar is absent: the whole usable screen on
 * the narrowest windows and a drawer at the start side from the
 * filters-drawer breakpoint. It holds the suppliers; the sort order stays
 * above the grid. A change applies at once. "Show N games" closes the form;
 * "Clear suppliers" removes each supplier and leaves the form open.
 */
export function FilterDialog({ returnFocus }: FilterDialogProps) {
  const { filters, results, text, language, filterFormOpen, closeFilterForm, changeFilters } =
    useCatalogue()
  return (
    <Dialog
      open={filterFormOpen}
      onClose={closeFilterForm}
      title={text.filters}
      closeLabel={text.closeFilters}
      placement="screen-then-drawer"
      side="start"
      returnFocus={returnFocus}
      actions={
        <div className={styles.actions}>
          <Button
            variant="secondary"
            disabled={filters.suppliers.length === 0}
            onClick={() => changeFilters(withoutSuppliers)}
          >
            {text.clearSuppliers}
          </Button>
          <Button variant="primary" onClick={closeFilterForm}>
            {countedText(text.showGames, results.total, language)}
          </Button>
        </div>
      }
    >
      <SupplierOptions presentation="dialog" />
    </Dialog>
  )
}
