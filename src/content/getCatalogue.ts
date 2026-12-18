import type { Catalogue, GameId } from '@/features/games/types/catalogue'
import type { Language } from '@/i18n/languages'

import { checkCatalogueRelations, type CatalogueEntries } from './checkCatalogueRelations'
import { resolveEntry } from './contentEntry'
import { categoryEntries } from './entries/catalogue/categories'
import { gameEntries } from './entries/catalogue/games'
import { pictureEntries } from './entries/catalogue/pictures'
import { supplierEntries } from './entries/catalogue/suppliers'

function readCatalogueEntries(): Promise<CatalogueEntries> {
  return Promise.resolve(
    checkCatalogueRelations({
      games: gameEntries,
      suppliers: supplierEntries,
      categories: categoryEntries,
      pictures: pictureEntries,
    }),
  )
}

/**
 * The data access layer of the catalogue. Call it on the server only, from a
 * Server Component, and pass a client component the catalogue as props. Today
 * it reads the mock entries of `entries/catalogue/`. A real CMS client
 * replaces the body of `readCatalogueEntries`: it fetches the entries, checks
 * the relations at this boundary and returns the same shape, so no component
 * changes.
 */
export async function getCatalogue(language: Language): Promise<Catalogue> {
  const entries = await readCatalogueEntries()
  return {
    games: entries.games,
    suppliers: entries.suppliers,
    categories: entries.categories.map((entry) => resolveEntry(entry, language)),
    pictures: Object.fromEntries(entries.pictures.map((picture) => [picture.id, picture])),
  }
}

/**
 * The ID of each game, the same in each language. A server handler checks a
 * game ID that it receives with it, for example a saved game.
 */
export async function getGameIds(): Promise<ReadonlySet<GameId>> {
  const { games } = await readCatalogueEntries()
  return new Set(games.map(({ id }) => id))
}
