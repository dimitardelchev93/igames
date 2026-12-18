import type {
  Catalogue,
  CategoryId,
  GameId,
  SortOrder,
  SupplierId,
} from '@/features/games/types/catalogue'

const idForm = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const sortOrders: readonly SortOrder[] = ['recommended', 'a-z', 'z-a', 'newest']

export function isIdForm(value: unknown): value is string {
  return typeof value === 'string' && idForm.test(value)
}

export function isGameId(catalogue: Pick<Catalogue, 'games'>, value: unknown): value is GameId {
  return isIdForm(value) && catalogue.games.some((game) => game.id === value)
}

export function isSupplierId(
  catalogue: Pick<Catalogue, 'suppliers'>,
  value: unknown,
): value is SupplierId {
  return isIdForm(value) && catalogue.suppliers.some((supplier) => supplier.id === value)
}

export function isCategoryId(
  catalogue: Pick<Catalogue, 'categories'>,
  value: unknown,
): value is CategoryId {
  return isIdForm(value) && catalogue.categories.some((category) => category.id === value)
}

export function isSortOrder(value: unknown): value is SortOrder {
  return typeof value === 'string' && (sortOrders as readonly string[]).includes(value)
}
