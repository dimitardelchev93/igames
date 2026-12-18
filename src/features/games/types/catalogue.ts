/**
 * An ID is a short lowercase slug that never changes, such as
 * `sweet-bonanza-1000`. A name can change; an ID cannot. The guards of
 * `utils/catalogueIds.ts` check an ID against a loaded catalogue.
 */
export type GameId = string
export type SupplierId = string
export type CategoryId = string
export type PictureId = string

export type RepeatNumber = 2 | 3 | 4

export type Game = Readonly<{
  id: GameId
  /** A product name, the same in each language. A repeat ends with its number: "Masquerade (2)". */
  name: string
  supplierId: SupplierId
  /** The categories that select this game. `all` is not listed: it selects each game. */
  categoryIds: readonly CategoryId[]
  /** A repeat shares the picture of its first record. */
  pictureId: PictureId
  /** The number that a repeat shows on its tile; null for the first record of a picture. */
  repeat: RepeatNumber | null
  /** A demo date, `YYYY-MM-DD`, for the Newest order. */
  publishedAt: string
  /** The place in the Recommended order, from 1. */
  order: number
}>

export type Supplier = Readonly<{
  id: SupplierId
  /** A product name, the same in each language. */
  name: string
  /**
   * False for a maker that has a provider mark but no row in the filter form.
   * Its ID still works in the filter and the address, and selects no game.
   */
  inFilterForm: boolean
}>

export type Category = Readonly<{
  id: CategoryId
  /** The name in the language that the catalogue was read in. */
  name: string
  /** True for the category that selects each game. */
  includesEveryGame: boolean
}>

export type PictureVariant = Readonly<{
  width: number
  /** A content-hashed URL that the browser can cache for a long time. */
  src: string
}>

export type Picture = Readonly<{
  id: PictureId
  /** The size of the largest variant. The page reserves this aspect ratio. */
  width: number
  height: number
  /** From the narrowest to the widest. */
  variants: readonly PictureVariant[]
}>

/**
 * The whole catalogue in one language, in the shape that `getCatalogue`
 * returns. Each relation is an ID, and the data access layer checks that each
 * one points to an entry.
 */
export type Catalogue = Readonly<{
  /** In the Recommended order. */
  games: readonly Game[]
  /** In the order of the supplier list; the suppliers that are not in the filter form come last. */
  suppliers: readonly Supplier[]
  /** In the order of the category strip. */
  categories: readonly Category[]
  pictures: Readonly<Record<PictureId, Picture>>
}>

export type SortOrder = 'recommended' | 'a-z' | 'z-a' | 'newest'

/**
 * The state of the catalogue controls that the address holds.
 */
export type CatalogueFilters = Readonly<{
  category: CategoryId
  /** No supplier means each supplier. */
  suppliers: readonly SupplierId[]
  sort: SortOrder
  /** The loaded count: from the page size up to the result count. */
  shown: number
}>

export type CatalogueResults = Readonly<{
  /** Each result, filtered and in the chosen order. */
  games: readonly Game[]
  total: number
  /** The first part of `games` that the page shows. */
  visible: readonly Game[]
  hasMore: boolean
  /** The loaded count after one more press of Load More. */
  nextShown: number
}>
