import { render, screen, within } from '@testing-library/react'

import { PageFrame } from '../PageFrame'

describe('PageFrame', () => {
  it('renders a simple page: banner, main with its content and content information', () => {
    render(
      <PageFrame header={<p>Site header</p>} footer={<p>Site footer</p>}>
        <p>Homepage</p>
      </PageFrame>,
    )

    expect(screen.getByRole('banner')).toContainElement(screen.getByText('Site header'))
    expect(screen.getByRole('main')).toContainElement(screen.getByText('Homepage'))
    expect(screen.getByRole('contentinfo')).toContainElement(screen.getByText('Site footer'))
  })

  it('renders an empty footer landmark with no footer area when no footer part is given', () => {
    render(<PageFrame>{null}</PageFrame>)

    const footer = screen.getByRole('contentinfo')
    expect(footer).toBeEmptyDOMElement()
    expect(footer).not.toHaveAttribute('class')
  })

  it('puts the lead part before the footer content and hides the backdrop from assistive technology', () => {
    render(
      <PageFrame
        footerLead={<p>Lead part</p>}
        footer={<p>Footer content</p>}
        footerBackdrop={<svg role="img" aria-label="Shape" />}
      >
        {null}
      </PageFrame>,
    )

    const footerParts = within(screen.getByRole('contentinfo')).getAllByText(
      /Lead part|Footer content/,
    )
    expect(footerParts.map((part) => part.textContent)).toEqual(['Lead part', 'Footer content'])
    expect(screen.queryByRole('img', { name: 'Shape' })).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Shape', hidden: true })).toBeInTheDocument()
  })

  it('centres the content of main only when the page asks for it', () => {
    const { rerender } = render(<PageFrame>{null}</PageFrame>)
    const plainClass = screen.getByRole('main').className

    rerender(<PageFrame centerContent>{null}</PageFrame>)

    expect(screen.getByRole('main').className).not.toBe(plainClass)
    expect(screen.getByRole('main').className).toContain(plainClass)
  })

  it('puts a centre slot after the centred content, with its own rows, even while the slot renders nothing', () => {
    const { rerender } = render(
      <PageFrame centerContent>
        <h1>Deposit</h1>
      </PageFrame>,
    )
    const centredClass = screen.getByRole('main').className

    rerender(
      <PageFrame centerContent centerSlot={<p>Log in to continue</p>}>
        <h1>Deposit</h1>
      </PageFrame>,
    )
    const main = screen.getByRole('main')
    expect(main.className).toContain(centredClass)
    expect(main.className).not.toBe(centredClass)
    expect(main).toHaveTextContent(/^DepositLog in to continue$/)

    rerender(
      <PageFrame centerContent centerSlot={null}>
        <h1>Deposit</h1>
      </PageFrame>,
    )
    expect(screen.getByRole('main').className).not.toBe(centredClass)
  })

  it('ignores a centre slot on a page that is not centred', () => {
    render(<PageFrame centerSlot={<p>Log in to continue</p>}>{null}</PageFrame>)

    expect(screen.queryByText('Log in to continue')).not.toBeInTheDocument()
  })
})
