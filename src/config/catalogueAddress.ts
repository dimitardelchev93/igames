/**
 * The address parameters that hold the state of the Games catalogue: the
 * category, the checked suppliers, the sort order, the loaded count and the
 * game of the open details dialog. The catalogue parser and the language
 * proxy both read this list, so an address with one of these names is always
 * rendered with its state on the server. This module imports nothing, because
 * it goes into the proxy bundle.
 */
export const catalogueAddressParameters = [
  'category',
  'suppliers',
  'sort',
  'shown',
  'game',
] as const

export type CatalogueAddressParameter = (typeof catalogueAddressParameters)[number]

/**
 * Whether a query holds at least one catalogue parameter, with any value.
 * An empty or broken value counts: the state route gives it the default.
 */
export function hasCatalogueParameter(query: Pick<URLSearchParams, 'has'>): boolean {
  return catalogueAddressParameters.some((name) => query.has(name))
}
