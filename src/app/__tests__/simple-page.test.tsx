import { render, screen } from '@testing-library/react'

import SimplePageRoute, {
  dynamicParams,
  generateMetadata,
  generateStaticParams,
} from '../[lang]/[page]/page'

jest.mock('@/features/footer/components/SiteFooter', () => ({
  SiteFooter: () => <p>Site footer</p>,
}))

jest.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

function paramsFor(page: string, lang = 'en') {
  return { params: Promise.resolve({ lang, page }) } as PageProps<'/[lang]/[page]'>
}

describe('Simple page route', () => {
  it('prerenders one page for each simple page and no other', () => {
    expect(dynamicParams).toBe(false)
    expect(generateStaticParams()).toEqual(
      [
        'sports',
        'live-casino',
        'rewards',
        'info',
        'deposit',
        'banking',
        'profile',
        'faq',
        'responsible-gaming',
        'terms',
        'support',
      ].map((page) => ({ page })),
    )
  })

  it('shows the page name as the only level-one heading and the document title', async () => {
    render(await SimplePageRoute(paramsFor('live-casino')))

    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent('Live casino')
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(await generateMetadata(paramsFor('live-casino'))).toEqual({ title: 'Live casino' })
  })

  it('gives the Finnish page its Finnish name', async () => {
    render(await SimplePageRoute(paramsFor('live-casino', 'fi')))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Live-kasino')
    expect(await generateMetadata(paramsFor('live-casino', 'fi'))).toEqual({
      title: 'Live-kasino',
    })
  })

  it('puts the site footer in the footer landmark', async () => {
    render(await SimplePageRoute(paramsFor('faq')))

    expect(screen.getByRole('contentinfo')).toHaveTextContent('Site footer')
  })

  it('returns the not-found page for an address that is not a simple page', async () => {
    await expect(SimplePageRoute(paramsFor('casino'))).rejects.toThrow('NEXT_NOT_FOUND')
  })
})
