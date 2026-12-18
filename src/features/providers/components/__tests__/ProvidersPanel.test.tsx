import { readFileSync } from 'node:fs'
import path from 'node:path'

import { render, screen, within } from '@testing-library/react'

import { providersHeadingId } from '@/config/landmarks'
import { providersEntry } from '@/content/entries/providers'
import { supplierEntries } from '@/content/entries/catalogue/suppliers'
import { getCatalogue } from '@/content/catalogueLoader'
import { getSectionContent } from '@/content/sectionContent'
import { getDictionary } from '@/i18n/dictionaryLoader'
import { languages, type Language } from '@/i18n/languages'

import { ProvidersPanel } from '../ProvidersPanel'

const referenceOrder = [
  'Red Tiger',
  'NetEnt',
  'Evolution Gaming',
  'Spribe',
  "Play'n Go",
  'Relax Gaming',
  'Pragmatic Play',
  'Quickspin',
  'Habanero',
  'One Game',
  'Playtech',
  'Nolimit City',
  '3 Oaks Gaming',
  'Big Time Gaming',
  'Slotmill',
  'Spinomenal',
  'Novomatic',
  'Tom Horn',
]

async function showPanel(language: Language) {
  const { heading } = await getSectionContent('providers', language)
  render(await ProvidersPanel({ language }))
  return screen.getByRole('list', { name: heading })
}

describe('the providers entry', () => {
  const { providers } = providersEntry.shared

  it('holds the 18 providers in the order of the reference, each a supplier of the catalogue', () => {
    expect(providers.map(({ name }) => name)).toEqual(referenceOrder)
    const suppliers = new Map(supplierEntries.map(({ id, name }) => [id, name]))
    for (const { supplier, name } of providers) expect(suppliers.get(supplier)).toBe(name)
  })

  it('keeps each logo file at the 36 by 24 px of the reference artwork', () => {
    const logoFolder = path.join(process.cwd(), 'src/features/providers/logos')
    for (const { supplier } of providers) {
      const header = readFileSync(path.join(logoFolder, `${supplier}.png`))
      expect([header.readUInt32BE(16), header.readUInt32BE(20)]).toEqual([36, 24])
    }
  })

  it('gives each website as a plain https address', () => {
    const addresses = providers.flatMap(({ link }) =>
      link.kind === 'website' ? [link.address] : [],
    )

    expect(addresses).toHaveLength(17)
    for (const address of addresses) {
      const url = new URL(address)
      expect(url.protocol).toBe('https:')
      expect(url.username + url.password).toBe('')
    }
  })

  it('marks One Game, which has no known website, as the one catalogue placeholder', () => {
    expect(
      providers.filter(({ link }) => link.kind === 'catalogue-placeholder').map(({ name }) => name),
    ).toEqual(['One Game'])
  })
})

describe.each(languages)('ProvidersPanel in %s', (language) => {
  const text = getDictionary(language).providers

  it('names the region list by the h2 and shows the eyebrow', async () => {
    const content = await getSectionContent('providers', language)
    await showPanel(language)

    const heading = screen.getByRole('heading', { level: 2, name: content.heading })
    expect(heading).toHaveAttribute('id', providersHeadingId)
    expect(screen.getByText(content.eyebrow)).toBeInTheDocument()
  })

  it('opens each provider website in a new tab, with no opener, and says so in its name', async () => {
    const list = await showPanel(language)
    const links = within(list).getAllByRole('link')

    expect(links).toHaveLength(18)
    for (const provider of providersEntry.shared.providers) {
      if (provider.link.kind !== 'website') continue
      const link = within(list).getByRole('link', {
        name: text.opensInNewTab.replace('{name}', provider.name),
      })
      expect(link).toHaveAttribute('href', provider.link.address)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
  })

  it('sends the One Game placeholder to the catalogue filtered by One Game, in the same tab', async () => {
    const catalogue = await getCatalogue(language)
    const list = await showPanel(language)

    const link = within(list).getByRole('link', { name: 'One Game' })
    const prefix = language === 'en' ? '' : `/${language}`
    expect(link).toHaveAttribute('href', `${prefix}/casino?suppliers=one-game`)
    expect(link).not.toHaveAttribute('target')
    expect(catalogue.suppliers.some(({ id }) => id === 'one-game')).toBe(true)
  })

  it('has no step control, hidden or shown, so the links are the only controls', async () => {
    await showPanel(language)

    expect(screen.queryAllByRole('button', { hidden: true })).toEqual([])
  })

  it('gives each logo an empty text alternative, so the link name is read once', async () => {
    const list = await showPanel(language)

    expect(within(list).queryAllByRole('img')).toEqual([])
  })
})
