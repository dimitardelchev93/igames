import { PromotionDetails } from '@/features/promotions/components/PromotionDetails'
import { PromotionPanel } from '@/features/promotions/components/PromotionPanel'
import { PromotionsRail } from '@/features/promotions/components/PromotionsRail'
import { readPromotionDetails } from '@/features/promotions/utils/promotionDetails'
import { getPromotionPanels } from '@/features/promotions/utils/promotionPanels'

import type { GalleryEntry } from '../galleryEntry'
import { Specimen, SpecimenGroup } from '../Specimen'
import styles from './PromotionsEntry.module.scss'

async function PromotionsSpecimens() {
  const [english, finnish, details] = await Promise.all([
    getPromotionPanels('en'),
    getPromotionPanels('fi'),
    readPromotionDetails('push-pots', 'en'),
  ])
  return (
    <>
      <SpecimenGroup title="panels at the full width (narrower in a narrow window)">
        {english.map(({ id, panel }) => (
          <Specimen key={id} state={`${id} (${panel.kind})`} wide>
            <div className={styles.fullPanel}>
              <PromotionPanel {...panel} />
            </div>
          </Specimen>
        ))}
      </SpecimenGroup>
      <SpecimenGroup title="narrow panels: the art at the full height, the text on an ink block">
        {finnish.map(({ id, panel }) => (
          <Specimen key={id} state={`${id}, Finnish`} wide>
            <div className={styles.narrowPanel} lang="fi">
              <PromotionPanel {...panel} />
            </div>
          </Specimen>
        ))}
      </SpecimenGroup>
      <SpecimenGroup title="the page of the spotlight">
        <Specimen state="English, the content of the page" wide>
          <div className={styles.details}>
            <PromotionDetails
              language="en"
              {...details}
              heading={<h5 className={styles.detailsHeading}>{details.text.heading}</h5>}
            />
          </div>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="the rail">
        <Specimen state="English" wide>
          <div className={styles.rail}>
            <PromotionsRail language="en" />
          </div>
        </Specimen>
        <Specimen state="Finnish" wide>
          <div className={styles.rail} lang="fi">
            <PromotionsRail language="fi" />
          </div>
        </Specimen>
      </SpecimenGroup>
    </>
  )
}

function PromotionsExamples() {
  return <PromotionsSpecimens />
}

function PromotionsFrameExamples() {
  return (
    <div className={styles.rail} lang="fi">
      <PromotionsRail language="fi" />
    </div>
  )
}

export const promotionsGalleryEntry: GalleryEntry = {
  id: 'promotions',
  title: 'Promotion rail and panel',
  summary:
    'The rail at the top of the Games page: four panels from the content column to the right edge of the window, so the next panel shows in part. A text panel has the violet label, the title with its violet full stop, an optional body text and an optional round arrow link to a catalogue filter; its art is composed once from the reference layers. The fourth panel is the spotlight of one game: the layout of the second panel over the game picture, and the whole panel is one link to the page of the game. At 480 px a panel is the reference panel; a narrower panel grows with its text, shows its art at the full height and keeps the text on an ink block that fades into the art. The text comes from the content layer, the labels from the dictionary.',
  placements: [
    { variant: 'text panel', uses: ['Games page: promotions slot, panels 1 to 3'] },
    { variant: 'spotlight panel', uses: ['Games page: promotions slot, panel 4'] },
    { variant: 'rail', uses: ['Games page: promotions slot'] },
    { variant: 'spotlight page', uses: ['Push Pots page: main'] },
  ],
  Examples: PromotionsExamples,
  FrameExamples: PromotionsFrameExamples,
}
