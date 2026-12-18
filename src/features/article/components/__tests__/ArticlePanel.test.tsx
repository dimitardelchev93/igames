import { readFileSync } from 'node:fs'
import path from 'node:path'

import { fireEvent, render, screen, within } from '@testing-library/react'

import { articleHeadingId } from '@/config/landmarks'
import { articleEntry } from '@/content/entries/article'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { languages, type Language } from '@/i18n/languages'

import { ArticlePanel } from '../ArticlePanel'

async function showPanel(language: Language) {
  render(await ArticlePanel({ language }))
  return screen.getByRole('list', { name: getDictionary(language).article.listLabel })
}

describe('the article entry', () => {
  it.each(languages)(
    'holds four positions in %s, each with a title, an intro and more text',
    (language) => {
      const { positions } = articleEntry.localized[language]

      expect(positions).toHaveLength(4)
      for (const position of positions) {
        expect(position.title).toBeTruthy()
        expect(position.intro).toBeTruthy()
        expect(position.more.some(({ kind }) => kind === 'paragraph')).toBe(true)
      }
    },
  )

  it('keeps the reference text in position 1', () => {
    const [first] = articleEntry.localized.en.positions

    expect(first?.title).toBe('Casino games at Test')
    expect(first?.more.map(({ kind }) => kind)).toEqual(['paragraph', 'heading', 'paragraph'])
    expect(first?.more[1]?.text).toBe('A growing game catalogue')
  })
})

describe('the article panel', () => {
  it.each(languages)(
    'names the region with an h2 and lists the four positions in %s',
    async (language) => {
      const list = await showPanel(language)
      const heading = screen.getByRole('heading', { level: 2 })

      expect(heading).toHaveAttribute('id', articleHeadingId)
      expect(heading).toHaveTextContent(getDictionary(language).article.heading)
      expect(within(list).getAllByRole('article')).toHaveLength(4)
    },
  )

  it('names each card with its h3 title and keeps the more text under an h4', async () => {
    const list = await showPanel('en')
    const [first] = within(list).getAllByRole('article', { name: 'Casino games at Test' })

    expect(within(first as HTMLElement).getByRole('heading', { level: 3 })).toHaveTextContent(
      'Casino games at Test',
    )
    expect(
      within(first as HTMLElement).getByRole('heading', { level: 4, hidden: true }),
    ).toHaveTextContent('A growing game catalogue')
  })

  it('opens and closes Read More as a native disclosure', async () => {
    const [first] = within(await showPanel('en')).getAllByRole('article')
    const disclosure = within(first as HTMLElement).getByRole('group')

    expect(disclosure).not.toHaveAttribute('open')
    fireEvent.click(within(disclosure).getByText('Read More'))
    expect(disclosure).toHaveAttribute('open')
  })

  it('keeps the separator art at one and two times its reference size', () => {
    const folder = path.join(process.cwd(), 'src/features/article/art')
    for (const [file, width] of [
      ['article-separator-1829.webp', 1829],
      ['article-separator-3658.webp', 3658],
    ] as const) {
      const bytes = readFileSync(path.join(folder, file))
      expect(bytes.readUIntLE(24, 3) + 1).toBe(width)
    }
  })
})
