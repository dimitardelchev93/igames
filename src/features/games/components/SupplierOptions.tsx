'use client'

import { Checkbox } from '@/components/ui/Checkbox'
import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import { withSupplierToggled } from '@/features/games/utils/catalogueFilterChanges'
import { getFilterFormSuppliers } from '@/features/games/utils/filterFormSuppliers'
import { joinClassNames } from '@/utils/classNames'

import { filterControlAttribute } from '@/features/games/utils/filterControls'
import styles from './SupplierOptions.module.scss'

type SupplierOptionsProps = Readonly<{
  /**
   * The sidebar list keeps the reference height and scrolls inside itself;
   * the list of the dialog grows and the dialog view scrolls.
   */
  presentation: 'sidebar' | 'dialog'
}>

/**
 * The supplier checkboxes of the filter form, one row for each supplier of
 * the form, in list order. A change applies at once.
 */
export function SupplierOptions({ presentation }: SupplierOptionsProps) {
  const { catalogue, filters, text, changeFilters } = useCatalogue()
  return (
    <fieldset className={styles.options}>
      <legend className={styles.legend}>{text.suppliers}</legend>
      <ul
        className={joinClassNames(styles.list, presentation === 'sidebar' && styles.scrollingList)}
      >
        {getFilterFormSuppliers(catalogue).map((supplier) => (
          <li key={supplier.id}>
            <Checkbox
              name="suppliers"
              value={supplier.id}
              checked={filters.suppliers.includes(supplier.id)}
              onChange={() =>
                changeFilters((current) => withSupplierToggled(current, supplier.id, catalogue))
              }
              {...{ [filterControlAttribute]: supplier.id }}
            >
              {supplier.name}
            </Checkbox>
          </li>
        ))}
      </ul>
    </fieldset>
  )
}
