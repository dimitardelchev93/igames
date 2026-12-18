import { getSectionContent } from '@/content/sectionContent'
import { ArticleCard } from '@/features/article/components/ArticleCard'
import { ArticlePanel } from '@/features/article/components/ArticlePanel'
import { getDictionary } from '@/i18n/dictionaryLoader'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './ArticleEntry.module.scss'

async function ArticleSpecimens() {
  const [english, finnish] = await Promise.all([
    getSectionContent('article', 'en'),
    getSectionContent('article', 'fi'),
  ])
  const en = getDictionary('en').article
  const fi = getDictionary('fi').article
  const [first] = english.positions
  const [firstFinnish] = finnish.positions
  if (!first || !firstFinnish) return null
  return (
    <>
      <SpecimenGroup title="card">
        <Specimen state="Read More closed" wide>
          <div className={styles.card}>
            <ArticleCard
              position={first}
              titleId="article-gallery-closed"
              readMore={en.readMore}
              readLess={en.readLess}
            />
          </div>
        </Specimen>
        <Specimen state="Read More open" wide>
          <div className={styles.card}>
            <ArticleCard
              position={first}
              titleId="article-gallery-open"
              readMore={en.readMore}
              readLess={en.readLess}
              initiallyOpen
            />
          </div>
        </Specimen>
        <Specimen state="Finnish, open" wide>
          <div className={styles.card} lang="fi">
            <ArticleCard
              position={firstFinnish}
              titleId="article-gallery-finnish"
              readMore={fi.readMore}
              readLess={fi.readLess}
              initiallyOpen
            />
          </div>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="panel">
        <Specimen state="separator, divider gap and the rail of four positions" wide>
          <div className={styles.panel}>
            <ArticlePanel language="en" headingId="article-heading-gallery" />
          </div>
        </Specimen>
      </SpecimenGroup>
    </>
  )
}

function ArticleExamples() {
  return <ArticleSpecimens />
}

function ArticleFrameExamples({ frameWidth }: Readonly<{ frameWidth: number }>) {
  return (
    <div className={styles.panel} lang="fi">
      <ArticlePanel language="fi" headingId={`article-heading-frame-${frameWidth}`} />
    </div>
  )
}

export const articleGalleryEntry: GalleryEntry = {
  id: 'article',
  title: 'Article panel and card',
  summary:
    'The article below the catalogue: the painted separator across the window, an h2 that names the region for assistive technology, and a Rail of four cards. A card has a violet rule along part of its top edge and a hard violet shadow, which gives the asymmetric border of the reference. Its h3 title and intro show at once; Read More is a native disclosure that works with no script; open, its text continues the intro at the same left edge and Read less follows the last paragraph. The row is as tall as the current card. Position 1 is the reference text; positions 2 to 4 are original text about the catalogue.',
  placements: [
    { variant: 'card', uses: ['Games page: article slot, one for each position'] },
    { variant: 'panel', uses: ['Games page: article slot'] },
  ],
  Examples: ArticleExamples,
  FrameExamples: ArticleFrameExamples,
}
