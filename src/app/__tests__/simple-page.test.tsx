import { screen } from '@testing-library/react'

import SimplePageRoute, {
  dynamicParams,
  generateMetadata,
  generateStaticParams,
} from '../[lang]/[page]/page'

import { renderInLayout } from './layoutRender'
import { pageProps } from './pageProps'
import type * as SiteFooterStandIn from './SiteFooterStandIn'

jest.mock('@/features/footer/components/SiteFooter', () =>
  jest.requireActual<typeof SiteFooterStandIn>('./SiteFooterStandIn'),
)

jest.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
}))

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
    renderInLayout(await SimplePageRoute(pageProps({ lang: 'en', page: 'live-casino' })), 'en')

    const headings = screen.getAllByRole('heading', { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveTextContent('Live casino')
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(await generateMetadata(pageProps({ lang: 'en', page: 'live-casino' }))).toEqual({
      title: 'Live casino',
    })
  })

  it('gives the Finnish page its Finnish name', async () => {
    renderInLayout(await SimplePageRoute(pageProps({ lang: 'fi', page: 'live-casino' })), 'fi')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Live-kasino')
    expect(await generateMetadata(pageProps({ lang: 'fi', page: 'live-casino' }))).toEqual({
      title: 'Live-kasino',
    })
  })

  it('puts the site footer in the footer landmark', async () => {
    renderInLayout(await SimplePageRoute(pageProps({ lang: 'en', page: 'faq' })), 'en')

    expect(screen.getByRole('contentinfo')).toHaveTextContent('Site footer')
  })

  it('returns the not-found page for an address that is not a simple page', async () => {
    await expect(SimplePageRoute(pageProps({ lang: 'en', page: 'casino' }))).rejects.toThrow(
      'NEXT_NOT_FOUND',
    )
  })
})
