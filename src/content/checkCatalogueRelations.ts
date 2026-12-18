import type { Game, Picture, Supplier } from '@/features/games/types/catalogue'
import { isIdForm } from '@/features/games/utils/catalogueIds'

import type { ContentEntry } from './contentEntry'
import type { CategoryShared, CategoryText } from './entries/catalogue/categories'

/**
 * The catalogue entries as the CMS sends them, before the check.
 */
export type CatalogueEntries = Readonly<{
  games: readonly Game[]
  suppliers: readonly Supplier[]
  categories: readonly ContentEntry<CategoryShared, CategoryText>[]
  pictures: readonly Picture[]
}>

function findRepeatedIds(ids: readonly string[]): readonly string[] {
  return ids.filter((id, index) => ids.indexOf(id) !== index)
}

/**
 * Each problem of the entries, as one line each: a broken ID, a repeated ID,
 * a link to an entry that does not exist, a repeat without its first record,
 * a filter row or a category that selects no game. An empty list means the
 * entries are whole.
 */
export function findCatalogueProblems(entries: CatalogueEntries): readonly string[] {
  const problems: string[] = []
  const supplierIds = entries.suppliers.map(({ id }) => id)
  const categoryIds = entries.categories.map(({ shared }) => shared.id)
  const pictureIds = entries.pictures.map(({ id }) => id)
  const gameIds = entries.games.map(({ id }) => id)
  const everyGameCategories = entries.categories.filter(({ shared }) => shared.includesEveryGame)

  for (const [kind, ids] of [
    ['game', gameIds],
    ['supplier', supplierIds],
    ['category', categoryIds],
    ['picture', pictureIds],
  ] as const) {
    for (const id of ids.filter((value): boolean => !isIdForm(value))) {
      problems.push(`The ${kind} ID "${id}" is not a slug.`)
    }
    for (const id of findRepeatedIds(ids)) problems.push(`The ${kind} ID "${id}" is repeated.`)
  }
  if (everyGameCategories.length !== 1) {
    problems.push('Exactly one category must select each game.')
  }

  entries.games.forEach((game, index) => {
    if (game.order !== index + 1) problems.push(`The game "${game.id}" is not at its order.`)
    if (!supplierIds.includes(game.supplierId)) {
      problems.push(`The game "${game.id}" links to the unknown supplier "${game.supplierId}".`)
    }
    for (const categoryId of game.categoryIds) {
      if (!categoryIds.includes(categoryId)) {
        problems.push(`The game "${game.id}" links to the unknown category "${categoryId}".`)
      }
    }
    if (!pictureIds.includes(game.pictureId)) {
      problems.push(`The game "${game.id}" links to the unknown picture "${game.pictureId}".`)
    }
    const first = entries.games.find(
      (other) => other.pictureId === game.pictureId && other.repeat === null,
    )
    if (game.repeat !== null && !first) {
      problems.push(`The repeat "${game.id}" has no first record.`)
    }
    if (
      game.repeat !== null &&
      first &&
      (game.id !== `${first.id}-${game.repeat}` || game.name !== `${first.name} (${game.repeat})`)
    ) {
      problems.push(`The repeat "${game.id}" does not carry the ID and name of its first record.`)
    }
  })

  for (const supplier of entries.suppliers) {
    if (supplier.inFilterForm && !entries.games.some((game) => game.supplierId === supplier.id)) {
      problems.push(`The supplier "${supplier.id}" has a filter row and no game.`)
    }
  }
  for (const { shared } of entries.categories) {
    if (
      !shared.includesEveryGame &&
      !entries.games.some((game) => game.categoryIds.includes(shared.id))
    ) {
      problems.push(`The category "${shared.id}" selects no game.`)
    }
  }
  return problems
}

/**
 * Stops the read, and so the build of a page, when an entry is broken. A
 * real CMS client calls it on each response.
 */
export function checkCatalogueRelations(entries: CatalogueEntries): CatalogueEntries {
  const problems = findCatalogueProblems(entries)
  if (problems.length > 0) {
    throw new Error(`The catalogue entries are broken:\n${problems.join('\n')}`)
  }
  return entries
}
