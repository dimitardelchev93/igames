import type { Catalogue, Supplier } from '@/features/games/types/catalogue'

/**
 * The rows of the supplier filter form, in list order. `catalogue.suppliers`
 * holds each known supplier, also one with no row.
 */
export function getFilterFormSuppliers(catalogue: Catalogue): readonly Supplier[] {
  return catalogue.suppliers.filter((supplier) => supplier.inFilterForm)
}
