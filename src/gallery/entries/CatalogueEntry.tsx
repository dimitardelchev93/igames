import type { ReactNode } from 'react'

import { getCatalogue } from '@/content/catalogueLoader'
import { CatalogueProvider } from '@/features/games/components/CatalogueProvider'
import { CatalogueSection } from '@/features/games/components/CatalogueSection'
import { CategoryStrip } from '@/features/games/components/CategoryStrip'
import type { CatalogueFilters } from '@/features/games/types/catalogue'
import { defaultCatalogueFilters } from '@/features/games/utils/catalogueFilters'
import { getDictionary } from '@/i18n/dictionaryLoader'
import type { Language } from '@/i18n/languages'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './CatalogueEntry.module.scss'

type CatalogueStageProps = Readonly<{
  language?: Language
  filters?: Partial<CatalogueFilters>
  children: ReactNode
}>

/**
 * One catalogue with the real data, in a state of its own: a specimen keeps
 * its state out of the gallery address.
 */
async function CatalogueStage({ language = 'en', filters = {}, children }: CatalogueStageProps) {
  const catalogue = await getCatalogue(language)
  return (
    <div className={styles.stage} lang={language}>
      <CatalogueProvider
        catalogue={catalogue}
        language={language}
        text={getDictionary(language).catalogue}
        initialState={{ filters: { ...defaultCatalogueFilters, ...filters }, openGameId: null }}
        syncsAddress={false}
      >
        {children}
      </CatalogueProvider>
    </div>
  )
}

function CatalogueExamples() {
  return (
    <>
      <SpecimenGroup title="category strip">
        <Specimen state="All chosen" wide>
          <CatalogueStage>
            <CategoryStrip />
          </CatalogueStage>
        </Specimen>
        <Specimen state="Jackpots chosen, Finnish" wide>
          <CatalogueStage language="fi" filters={{ category: 'jackpots' }}>
            <CategoryStrip />
          </CatalogueStage>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="catalogue">
        <Specimen state="Empty result: Jackpots and NetEnt">
          <CatalogueStage filters={{ category: 'jackpots', suppliers: ['netent'] }}>
            <CatalogueSection />
          </CatalogueStage>
        </Specimen>
      </SpecimenGroup>
    </>
  )
}

/**
 * The catalogue at each frame width, in Finnish: the filter form demo of the
 * Dialog entry keeps the only English filter sidebar of the gallery. Ten
 * games fill two rows at five columns and keep the gallery light.
 */
function CatalogueFrameExamples() {
  return (
    <CatalogueStage
      language="fi"
      filters={{ category: 'jackpots', suppliers: ['red-tiger', 'pragmatic-play'] }}
    >
      <CatalogueSection />
    </CatalogueStage>
  )
}

export const catalogueGalleryEntry: GalleryEntry = {
  id: 'catalogue',
  title: 'Games catalogue',
  summary:
    'The category strip and the catalogue of the Games page, with the real catalogue data. The strip is a Rail of link chips, one for each category. The catalogue holds one filter form in three presentations: a sheet on the narrowest windows, a drawer from the filters-drawer breakpoint and a sidebar from the filters-sidebar breakpoint of the content container. Where the sidebar is absent, the toolbar holds the Filters button with the count, the sort order and a chip for each checked supplier, with Clear suppliers from two. The results panel holds the result count, the game tiles in two to five columns and Load More, which adds 20 games. A tile opens the details dialog, which has a named slot for a save action. A specimen keeps its state out of the address; on the page the state is in the address. The width frames show the catalogue in Finnish: Jackpots with two suppliers, ten games.',
  placements: [
    { variant: 'category strip', uses: ['Games page: categories slot, above the catalogue'] },
    {
      variant: 'catalogue',
      uses: ['Games page: catalogue slot, the sidebar, toolbar, results and Load More slots'],
    },
  ],
  Examples: CatalogueExamples,
  FrameExamples: CatalogueFrameExamples,
}
