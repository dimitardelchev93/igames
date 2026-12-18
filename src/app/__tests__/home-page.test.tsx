import { render, screen } from '@testing-library/react'

import HomeRoute, { generateMetadata } from '../[lang]/page'

jest.mock('@/features/footer/components/SiteFooter', () => ({
  SiteFooter: () => <p>Site footer</p>,
}))

function paramsFor(lang: string) {
  return { params: Promise.resolve({ lang }) } as PageProps<'/[lang]'>
}

describe('Home page route', () => {
  it('shows Homepage as the only level-one heading inside main', async () => {
    render(await HomeRoute(paramsFor('en')))

    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent('Homepage')
    expect(screen.getByRole('main')).toContainElement(headings[0] ?? null)
    expect(await generateMetadata(paramsFor('en'))).toEqual({ title: 'Homepage' })
  })

  it('links to the Games page with the words Casino Games', async () => {
    render(await HomeRoute(paramsFor('en')))

    expect(screen.getByRole('link', { name: 'Casino Games' })).toHaveAttribute('href', '/casino')
  })

  it('gives the Finnish page Finnish names and Finnish addresses', async () => {
    render(await HomeRoute(paramsFor('fi')))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Etusivu')
    expect(screen.getByRole('link', { name: 'Kasinopelit' })).toHaveAttribute('href', '/fi/casino')
  })

  it('puts the site footer in the footer landmark', async () => {
    render(await HomeRoute(paramsFor('en')))

    expect(screen.getByRole('contentinfo')).toHaveTextContent('Site footer')
  })

  it('refuses a segment that is not a language', async () => {
    await expect(HomeRoute(paramsFor('de'))).rejects.toThrow()
  })
})
