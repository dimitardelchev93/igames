import { getDictionary } from '@/i18n/dictionaryLoader'

import { guestAccountValues } from '../accountDisplay'
import { newAccountDisplay, wideAccountDisplay } from '../fixtures/accountDisplayFixtures'
import { describeLevel, describeNextReward, describeUnread, fillTemplate } from '../headerText'

const english = getDictionary('en').header
const finnish = getDictionary('fi').header

describe('fillTemplate', () => {
  it('replaces each named value and keeps a name without a value', () => {
    expect(fillTemplate('{label}, {count} new', { label: 'Rewards', count: 2 })).toBe(
      'Rewards, 2 new',
    )
    expect(fillTemplate('{label}, {count} new', { label: 'Rewards' })).toBe('Rewards, {count} new')
  })
})

describe('header names', () => {
  it('names a control with its count, and with no count at 0', () => {
    expect(describeUnread(english, english.rewards, 2)).toBe('Rewards, 2 new')
    expect(describeUnread(finnish, finnish.infoCentre, 2)).toBe('Infokeskus, 2 uutta')
    expect(describeUnread(english, english.rewards, 0)).toBe('Rewards')
    expect(describeUnread(english, english.rewards, 120)).toBe('Rewards, 99+ new')
  })

  it('names the level link with the level and the progress', () => {
    expect(describeLevel(english, guestAccountValues)).toBe(
      'Rewards, level 7, 82% to the next level',
    )
  })

  it('gives the next reward in each language, and null with no reward', () => {
    expect(describeNextReward(english, guestAccountValues)).toBe('10 FS')
    expect(describeNextReward(finnish, guestAccountValues)).toBe('10 IK')
    if (newAccountDisplay.status !== 'account' || wideAccountDisplay.status !== 'account') {
      throw new Error('The fixtures are accounts')
    }
    expect(describeNextReward(english, newAccountDisplay.values)).toBeNull()
    expect(describeNextReward(english, wideAccountDisplay.values)).toBe('250 FS')
  })
})
