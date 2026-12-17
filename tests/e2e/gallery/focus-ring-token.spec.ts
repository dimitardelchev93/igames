import { expect, test } from '@playwright/test'

import { openGallery, readFocusRing } from '../../helpers/gallery'

test.describe('Focus ring token demonstration', () => {
  test('one token change updates two different controls and the default returns', async ({
    page,
  }) => {
    await openGallery(page)
    const demo = page.getByRole('region', { name: 'One token, every component' })
    const deposit = demo.getByRole('button', { name: 'Deposit' })
    const rewards = demo.getByRole('button', { name: 'Rewards, 2 new' })

    const tabToDeposit = async () => {
      await demo.getByRole('radio', { checked: true }).focus()
      await page.keyboard.press('Tab')
      await expect(deposit).toBeFocused()
    }

    await tabToDeposit()
    const defaultRing = await readFocusRing(deposit)
    await demo.getByRole('radio', { name: 'Cyan' }).check()
    await tabToDeposit()
    const depositRing = await readFocusRing(deposit)
    await page.keyboard.press('Tab')
    await expect(rewards).toBeFocused()
    const rewardsRing = await readFocusRing(rewards)

    expect(depositRing.color).toBe('rgb(0, 229, 255)')
    expect(rewardsRing.color).toBe('rgb(0, 229, 255)')
    expect(depositRing.color).not.toBe(defaultRing.color)

    await demo.getByRole('button', { name: 'Restore default' }).click()
    await tabToDeposit()
    expect(await readFocusRing(deposit)).toEqual(defaultRing)
    await expect(demo.getByRole('radio', { name: /Brand pink/ })).toBeChecked()
  })
})
