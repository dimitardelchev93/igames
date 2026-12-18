import { readFileSync } from 'node:fs'
import path from 'node:path'

import { render, screen, within } from '@testing-library/react'

import { promotionIds, promotionsEntry } from '@/content/entries/promotions'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { languages, type Language } from '@/i18n/languages'

import { PromotionsRail } from '../PromotionsRail'

async function showRail(language: Language) {
  render(await PromotionsRail({ language }))
  return screen.getByRole('list', { name: getDictionary(language).promotions.listLabel })
}

/** The width and height that a WebP file states in its header: extended or simple lossy. */
function webpSize(file: string): [number, number] {
  const bytes = readFileSync(path.join(process.cwd(), 'src/content/assets/promotions', file))
  if (bytes.toString('ascii', 12, 16) === 'VP8X') {
    return [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1]
  }
  return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff]
}

describe('the promotions entry', () => {
  it('holds four panels in the order of the reference: three text panels, then a spotlight', () => {
    const { panels } = promotionsEntry.shared

    expect(panels.map(({ id }) => id)).toEqual([...promotionIds])
    expect(panels.map(({ kind }) => kind)).toEqual(['text', 'text', 'text', 'spotlight'])
  })

  it.each(languages)('gives each panel its text in %s', (language) => {
    const text = promotionsEntry.localized[language].panelText
    const { panels } = promotionsEntry.shared
    const textPanels = panels.filter((panel) => panel.kind === 'text')
    const targetIds = textPanels.filter(({ target }) => target).map(({ id }) => id)

    for (const { id } of panels)
      expect([text[id].eyebrow, text[id].title]).toEqual([expect.any(String), expect.any(String)])
    for (const id of targetIds) expect(text[id].actionName).toBeTruthy()
  })

  it('keeps each art file at one and two times the size of the panel art box', () => {
    expect(webpSize('promotion-catalogue-art-478.webp')).toEqual([478, 183])
    expect(webpSize('promotion-catalogue-art-955.webp')).toEqual([955, 366])
    expect(webpSize('promotion-push-pots-art-481.webp')).toEqual([481, 193])
    expect(webpSize('promotion-push-pots-art-962.webp')).toEqual([962, 385])
  })
})

describe('the promotion rail', () => {
  it.each(languages)('shows the four panels in %s as items of one named list', async (language) => {
    const list = await showRail(language)

    expect(within(list).getAllByRole('listitem')).toHaveLength(4)
  })

  it('shows the label, the title with its full stop and the body text of a panel', async () => {
    const [first] = within(await showRail('en')).getAllByRole('listitem')

    expect(first).toHaveTextContent('Game catalogue')
    expect(first).toHaveTextContent('Casino.')
    expect(first).toHaveTextContent(
      'See available, pending, active and paid rewards clearly separated.',
    )
    expect(within(first as HTMLElement).queryByRole('link')).toBeNull()
  })

  it('gives each arrow a name and the address of its catalogue filter', async () => {
    const list = await showRail('en')

    expect(within(list).getByRole('link', { name: 'Show the jackpot games' })).toHaveAttribute(
      'href',
      '/casino?category=jackpots',
    )
    expect(
      within(list).getByRole('link', { name: 'Show the Pragmatic Play games' }),
    ).toHaveAttribute('href', '/casino?suppliers=pragmatic-play')
  })

  it('leads the arrows to the Finnish Games page in Finnish', async () => {
    const links = within(await showRail('fi')).getAllByRole('link')

    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/fi/casino?category=jackpots',
      '/fi/casino?suppliers=pragmatic-play',
      '/fi/promotions/push-pots',
    ])
  })

  it('makes the spotlight panel one link named by its label and title', async () => {
    const [, , , spotlight] = within(await showRail('en')).getAllByRole('listitem')
    const link = within(spotlight as HTMLElement).getByRole('link')

    expect(link).toHaveAccessibleName(/^Game spotlight 3 Rich Oinks ?\.$/)
    expect(link).toHaveAttribute('href', '/promotions/push-pots')
    expect(within(link).queryAllByRole('img')).toEqual([])
    expect(link).toHaveTextContent(/^Game spotlight3 Rich Oinks\.$/)
  })

  it('hides the art of each panel: the text of the panel says what it shows', async () => {
    const list = await showRail('en')

    expect(within(list).queryAllByRole('img')).toEqual([])
  })

  it('reserves the space of each picture with its width and height', async () => {
    const list = await showRail('en')

    for (const image of within(list).getAllByRole('presentation')) {
      expect(Number(image.getAttribute('width'))).toBeGreaterThan(0)
      expect(Number(image.getAttribute('height'))).toBeGreaterThan(0)
    }
  })
})
