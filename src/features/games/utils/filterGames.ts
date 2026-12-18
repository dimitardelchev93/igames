import type { Catalogue, CatalogueFilters, Game } from '@/features/games/types/catalogue'

/**
 * The category selects a subset, and the checked suppliers form a union
 * inside it. An unknown category selects each game, an unknown supplier ID is
 * ignored, and no known supplier means each supplier.
 */
export function filterGames(
  catalogue: Catalogue,
  { category, suppliers }: Pick<CatalogueFilters, 'category' | 'suppliers'>,
): readonly Game[] {
  const selectedCategory = catalogue.categories.find(({ id }) => id === category)
  const checkedSuppliers = new Set(
    suppliers.filter((id) => catalogue.suppliers.some((supplier) => supplier.id === id)),
  )

  return catalogue.games.filter(
    (game) =>
      (!selectedCategory ||
        selectedCategory.includesEveryGame ||
        game.categoryIds.includes(selectedCategory.id)) &&
      (checkedSuppliers.size === 0 || checkedSuppliers.has(game.supplierId)),
  )
}
