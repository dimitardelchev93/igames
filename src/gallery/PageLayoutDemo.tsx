import type { CSSProperties } from 'react'

import { CatalogueFrame } from '@/features/games/components/CatalogueFrame'
import { GamesHeading } from '@/features/games/components/GamesHeading'
import { GamesPageShell } from '@/features/games/components/GamesPageShell'
import { articleHeadingId, providersHeadingId } from '@/config/landmarks'

import { galleryMarker } from './utils/galleryContent'
import { LayoutPlaceholder } from './LayoutPlaceholder'
import styles from './PageLayoutDemo.module.scss'
import { footerBackdropShape, placeholderBlockSizes as sizes } from './utils/pageLayoutPlaceholders'

const backdropStyle = {
  insetInlineStart: `${footerBackdropShape.left}px`,
  insetBlockStart: `${footerBackdropShape.top}px`,
  inlineSize: `${footerBackdropShape.width}px`,
  blockSize: `${footerBackdropShape.height}px`,
} satisfies CSSProperties

/**
 * The real page frame of the Games page with a labelled placeholder block in
 * each slot. Each block has the height of its region in the 1600 px
 * reference, so the browser tests can measure the position of each region.
 */
export function PageLayoutDemo() {
  return (
    <GamesPageShell
      header={
        <div data-gallery={galleryMarker}>
          <LayoutPlaceholder label="Header" blockSize={sizes.header} inset="column">
            <p>Header, inner column</p>
          </LayoutPlaceholder>
        </div>
      }
      promotions={{
        label: 'Promotions',
        content: (
          <LayoutPlaceholder label="Promotions" blockSize={sizes.promotions} inset="column-start">
            <p>Promotions, rail to the window end</p>
          </LayoutPlaceholder>
        ),
      }}
      categories={{
        label: 'Game categories',
        content: <LayoutPlaceholder label="Categories" blockSize={sizes.categories} />,
      }}
      catalogue={
        <CatalogueFrame
          heading={
            <LayoutPlaceholder label="Heading" blockSize={sizes.catalogueHeading}>
              <GamesHeading>Casino Games</GamesHeading>
            </LayoutPlaceholder>
          }
          sidebar={
            <LayoutPlaceholder
              label="Filters sidebar"
              blockSize={sizes.catalogueSidebar}
              presence="with-sidebar"
            />
          }
          toolbar={
            <LayoutPlaceholder
              label="Toolbar"
              blockSize={sizes.catalogueToolbar}
              presence="without-sidebar"
            />
          }
          results={<LayoutPlaceholder label="Results" blockSize={sizes.catalogueResults} />}
          loadMore={<LayoutPlaceholder label="Load More" blockSize={sizes.catalogueLoadMore} />}
        />
      }
      article={
        <LayoutPlaceholder label="Article" blockSize={sizes.article} inset="column">
          <h2 id={articleHeadingId}>Article</h2>
        </LayoutPlaceholder>
      }
      providers={
        <LayoutPlaceholder label="Providers" blockSize={sizes.providers}>
          <h2 id={providersHeadingId}>Providers</h2>
        </LayoutPlaceholder>
      }
      footer={
        <LayoutPlaceholder label="Footer" blockSize={sizes.footer} inset="column">
          <h2>Footer</h2>
        </LayoutPlaceholder>
      }
      footerBackdrop={<div className={styles.backdropShape} style={backdropStyle} />}
    />
  )
}
