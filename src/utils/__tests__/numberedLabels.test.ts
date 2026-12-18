import { numberedLabels } from '../numberedLabels'

describe('numberedLabels', () => {
  it('fills the index from 1 and the count in each label', () => {
    expect(numberedLabels('Promotion {index} of {count}', 3)).toEqual([
      'Promotion 1 of 3',
      'Promotion 2 of 3',
      'Promotion 3 of 3',
    ])
  })

  it('keeps a template with the numbers in another order', () => {
    expect(numberedLabels('Kampanja {index}/{count}', 2)).toEqual(['Kampanja 1/2', 'Kampanja 2/2'])
  })

  it('gives no label for no item', () => {
    expect(numberedLabels('Slide {index} of {count}', 0)).toEqual([])
  })
})
