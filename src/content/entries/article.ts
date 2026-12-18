import type { ContentEntry } from '../contentEntry'

/**
 * One block of the text that Read More shows: a paragraph, or a heading of
 * the next level below the position title.
 */
export type ArticleBlock = Readonly<{ kind: 'paragraph' | 'heading'; text: string }>

/**
 * One position of the article panel: its title, the intro that shows at
 * once, and the blocks that Read More shows.
 */
export type ArticlePosition = Readonly<{
  title: string
  intro: string
  more: readonly ArticleBlock[]
}>

export type ArticleText = Readonly<{
  /** The positions in order. Each language has the same number of positions. */
  positions: readonly ArticlePosition[]
}>

type ArticleBody = Pick<ArticlePosition, 'intro' | 'more'>

/**
 * Gives each title the same intro and the same Read More text. Cards with
 * one text have one height, closed and open, so the page below the panel
 * does not move when the cards change.
 */
function positionsWithOneBody(
  titles: readonly string[],
  body: ArticleBody,
): readonly ArticlePosition[] {
  return titles.map((title) => ({ title, ...body }))
}

/**
 * The article panel of the Games page: four positions with the reference
 * text. Title 1 is the reference title. Titles 2 to 4 are written for the
 * demo and are near the length of title 1, so that each title takes the
 * same number of lines on a narrow screen.
 */
export const articleEntry: ContentEntry<Readonly<Record<never, never>>, ArticleText> = {
  shared: {},
  localized: {
    en: {
      positions: positionsWithOneBody(
        [
          'Casino games at Test',
          'Find a game quickly',
          'Well-known studios',
          'Play on every screen',
        ],
        {
          intro:
            'Explore the Test casino game catalogue and find slots, jackpots, table games and live casino titles in one place. Use categories, search and supplier filters to move quickly from browsing to playing.',
          more: [
            {
              kind: 'paragraph',
              text: 'Browse recommended games, new releases and familiar favourites, or narrow the catalogue by category and supplier. Each lobby is designed to make comparing available games straightforward on desktop and mobile.',
            },
            { kind: 'heading', text: 'A growing game catalogue' },
            {
              kind: 'paragraph',
              text: 'The available selection comes from the live Test game catalogue and can change as new titles are added. Open a game to review its details and availability before you start playing.',
            },
          ],
        },
      ),
    },
    fi: {
      positions: positionsWithOneBody(
        ['Testin kasinopelit', 'Löydä pelisi heti', 'Tutut pelistudiot', 'Pelaa missä vain'],
        {
          intro:
            'Tutustu Testin kasinopelivalikoimaan ja löydä kolikkopelit, jättipotit, pöytäpelit ja live-kasinon pelit yhdestä paikasta. Kategoriat, haku ja pelintarjoajasuodattimet vievät sinut nopeasti selailusta pelaamiseen.',
          more: [
            {
              kind: 'paragraph',
              text: 'Selaa suositeltuja pelejä, uutuuksia ja tuttuja suosikkeja tai rajaa valikoimaa kategorian ja pelintarjoajan mukaan. Jokainen aula on suunniteltu niin, että saatavilla olevien pelien vertailu on helppoa sekä tietokoneella että mobiilissa.',
            },
            { kind: 'heading', text: 'Kasvava pelivalikoima' },
            {
              kind: 'paragraph',
              text: 'Saatavilla oleva valikoima tulee Testin pelikatalogista, ja se voi muuttua, kun uusia pelejä lisätään. Avaa peli, niin näet sen tiedot ja saatavuuden ennen kuin aloitat pelaamisen.',
            },
          ],
        },
      ),
    },
  },
}
