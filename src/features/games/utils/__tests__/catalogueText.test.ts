import { englishDictionary } from '@/i18n/dictionaries/en'
import { finnishDictionary } from '@/i18n/dictionaries/fi'

import { countedText, fillTemplate } from '../catalogueText'

describe('catalogue text', () => {
  it('fills each place and leaves a place with no value', () => {
    expect(fillTemplate('{shown} of {total}', { shown: 40, total: 73 })).toBe('40 of 73')
    expect(fillTemplate('Remove {name}', {})).toBe('Remove {name}')
  })

  it.each([
    [englishDictionary.catalogue.resultCount, 'en', 1, '1 Result'],
    [englishDictionary.catalogue.resultCount, 'en', 73, '73 Results'],
    [englishDictionary.catalogue.resultCount, 'en', 0, '0 Results'],
    [finnishDictionary.catalogue.resultCount, 'fi', 1, '1 tulos'],
    [finnishDictionary.catalogue.resultCount, 'fi', 12, '12 tulosta'],
    [finnishDictionary.catalogue.showGames, 'fi', 1, 'Näytä 1 peli'],
  ] as const)('gives %j in %s for %i', (forms, language, count, expected) => {
    expect(countedText(forms, count, language)).toBe(expected)
  })
})
