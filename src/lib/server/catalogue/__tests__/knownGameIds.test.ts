/**
 * @jest-environment node
 */
import { DEMO_ACCOUNT_FAVOURITE_GAME_IDS } from '../../accounts/displayProfiles'
import { isKnownCatalogueGameId } from '../knownGameIds'

describe('isKnownCatalogueGameId', () => {
  it('knows each favourite game of the seeded demo account', async () => {
    for (const gameId of DEMO_ACCOUNT_FAVOURITE_GAME_IDS) {
      expect(await isKnownCatalogueGameId(gameId)).toBe(true)
    }
  })

  it.each([
    ['an ID that is not in the catalogue', 'no-such-game'],
    ['an empty ID', ''],
    ['a very long ID', 'x'.repeat(101)],
    ['an ID of another letter case', '10-001-NIGHTS'],
  ])('refuses %s', async (_case, gameId) => {
    expect(await isKnownCatalogueGameId(gameId)).toBe(false)
  })
})
