import { gamesPagePath } from '@/config/routes'
import { AccountActions } from '@/features/account/components/AccountActions'
import { SignInActions } from '@/features/account/components/SignInActions'
import { ArticlePanel } from '@/features/article/components/ArticlePanel'
import { FooterBackdrop } from '@/features/footer/components/FooterBackdrop'
import { SiteFooter } from '@/features/footer/components/SiteFooter'
import type { Catalogue } from '@/features/games/types/catalogue'
import {
  type CatalogueAddressState,
  writeCatalogueAddressSearch,
} from '@/features/games/utils/catalogueAddressState'
import { GamesPageHeader } from '@/features/header/components/GamesPageHeader'
import { PromotionsRail } from '@/features/promotions/components/PromotionsRail'
import { ProvidersPanel } from '@/features/providers/components/ProvidersPanel'
import { getDictionary } from '@/i18n/dictionaryLoader'
import type { Language } from '@/i18n/languages'

import { CatalogueProvider } from './CatalogueProvider'
import { CatalogueSection } from './CatalogueSection'
import { CategoryStrip } from './CategoryStrip'
import { GameDetailsWithFavourites } from './GameDetailsWithFavourites'
import { GamesHeading } from './GamesHeading'
import { GamesPageShell } from './GamesPageShell'
import { PageTexture } from './PageTexture'

export type GamesPageProps = Readonly<{
  language: Language
  /** The catalogue in the page language. */
  catalogue: Catalogue
  /**
   * The catalogue state of the address. The prerendered Games page gives the
   * default state; the state route gives the state that it read from the
   * address on the server.
   */
  initialState: CatalogueAddressState
}>

/**
 * The Games page in one language. The prerendered Games route and the Games
 * state route both render it, so the two cannot drift apart. The category
 * strip and the catalogue are separate regions that share one state.
 */
export function GamesPage({ language, catalogue, initialState }: GamesPageProps) {
  const dictionary = getDictionary(language)
  return (
    <CatalogueProvider
      catalogue={catalogue}
      language={language}
      text={dictionary.catalogue}
      initialState={initialState}
    >
      <GamesPageShell
        header={
          <GamesPageHeader
            language={language}
            accountActions={<AccountActions />}
            signInActions={<SignInActions />}
          />
        }
        promotions={{
          label: dictionary.promotions.regionLabel,
          content: <PromotionsRail language={language} />,
        }}
        categories={{ label: dictionary.catalogue.categoriesLabel, content: <CategoryStrip /> }}
        catalogue={
          <CatalogueSection
            heading={<GamesHeading>{dictionary.common.pageNames.games}</GamesHeading>}
            gameDetails={<GameDetailsWithFavourites />}
          />
        }
        article={<ArticlePanel language={language} />}
        providers={<ProvidersPanel language={language} />}
        footer={
          <SiteFooter
            language={language}
            pagePath={gamesPagePath}
            switchSearch={writeCatalogueAddressSearch(initialState, catalogue, '')}
          />
        }
        footerBackdrop={<FooterBackdrop />}
        background={<PageTexture />}
      />
    </CatalogueProvider>
  )
}
