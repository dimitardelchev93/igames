'use client'

import { Select } from '@/components/ui/Select'
import { useCatalogue } from '@/features/games/hooks/useCatalogue'
import { withSort } from '@/features/games/utils/catalogueFilterChanges'
import { isSortOrder, sortOrders } from '@/features/games/utils/catalogueIds'

import { filterControlAttribute, sortControlName } from '@/features/games/utils/filterControls'

type SortSelectProps = Readonly<{ className?: string }>

/**
 * The sort order: Recommended, A to Z, Z to A and Newest. A change applies at
 * once and starts again from the first page.
 */
export function SortSelect({ className }: SortSelectProps) {
  const { filters, text, changeFilters } = useCatalogue()
  return (
    <Select
      label={text.sort}
      name="sort"
      className={className}
      value={filters.sort}
      onChange={(event) => {
        const sort = event.target.value
        if (isSortOrder(sort)) changeFilters((current) => withSort(current, sort))
      }}
      {...{ [filterControlAttribute]: sortControlName }}
    >
      {sortOrders.map((order) => (
        <option key={order} value={order}>
          {text.sortOrders[order]}
        </option>
      ))}
    </Select>
  )
}
