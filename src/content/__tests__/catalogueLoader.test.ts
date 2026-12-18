/** @jest-environment node */
import { getCatalogue, getGameIds } from '../catalogueLoader'

describe('getCatalogue', () => {
  it('resolves the category names in the language of the page', async () => {
    const english = await getCatalogue('en')
    const finnish = await getCatalogue('fi')

    expect(english.categories[2]).toEqual({
      id: 'most-played',
      name: 'Most played TEST',
      includesEveryGame: false,
    })
    expect(finnish.categories[2]).toEqual({
      id: 'most-played',
      name: 'Pelatuimmat TEST',
      includesEveryGame: false,
    })
  })

  it('gives the same games, suppliers and pictures in each language', async () => {
    const english = await getCatalogue('en')
    const finnish = await getCatalogue('fi')

    expect(finnish.games).toEqual(english.games)
    expect(finnish.suppliers).toEqual(english.suppliers)
    expect(finnish.pictures).toEqual(english.pictures)
  })

  it('gives each picture by its ID', async () => {
    const { games, pictures } = await getCatalogue('en')

    expect(Object.keys(pictures)).toHaveLength(21)
    for (const { pictureId } of games) expect(pictures[pictureId]?.id).toBe(pictureId)
    expect(pictures['golden-tsar']).toMatchObject({ width: 330, height: 440 })
  })

  it('gives the ID of each game with no language', async () => {
    const ids = await getGameIds()

    expect(ids.size).toBe(73)
    expect(ids.has('sweet-bonanza-1000')).toBe(true)
    expect(ids.has('masquerade-4')).toBe(false)
  })
})
