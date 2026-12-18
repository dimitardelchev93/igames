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

/**
 * The article panel of the Games page: four positions. Position 1 is the
 * reference text; positions 2 to 4 are short original text about the
 * catalogue, written for the demo.
 */
export const articleEntry: ContentEntry<Readonly<Record<never, never>>, ArticleText> = {
  shared: {},
  localized: {
    en: {
      positions: [
        {
          title: 'Casino games at Test',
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
        {
          title: 'Find a game in a few steps',
          intro:
            'Pick a category above the catalogue, then tick one or more suppliers. The result count and the games change at once, and Load More adds 20 games at a time.',
          more: [
            {
              kind: 'paragraph',
              text: 'Each choice is kept in the address, so a link or a reload shows the same games in the same order.',
            },
            { kind: 'heading', text: 'Sort the way you like' },
            {
              kind: 'paragraph',
              text: 'Sort by recommendation, by name from A to Z or from Z to A, or show the newest games first.',
            },
          ],
        },
        {
          title: 'Studios you know',
          intro:
            'The catalogue brings together games from well-known studios such as Red Tiger, NetEnt and Pragmatic Play. Use the supplier filter to see the games of one studio.',
          more: [
            {
              kind: 'paragraph',
              text: "The providers panel at the end of the page lists each studio. A tile opens the studio's own site in a new tab.",
            },
            { kind: 'heading', text: 'Jackpots and table games' },
            {
              kind: 'paragraph',
              text: 'Jackpot slots, blackjack, baccarat and roulette each have their own category, so a game type is one press away.',
            },
          ],
        },
        {
          title: 'Play on any screen',
          intro:
            'The Games page works the same way on a phone, a tablet and a wide desktop screen. Where space is short, the filters open in a panel of their own.',
          more: [
            {
              kind: 'paragraph',
              text: 'Each control works with a keyboard and a screen reader, and nothing glides when your device asks for reduced motion.',
            },
            { kind: 'heading', text: 'In English and Finnish' },
            {
              kind: 'paragraph',
              text: 'Change the language in the footer. You stay on the same page, with the same filters and the same games.',
            },
          ],
        },
      ],
    },
    fi: {
      positions: [
        {
          title: 'Testin kasinopelit',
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
        {
          title: 'Löydä peli muutamassa vaiheessa',
          intro:
            'Valitse kategoria pelivalikoiman yläpuolelta ja rastita yksi tai useampi pelintarjoaja. Tulosten määrä ja pelit vaihtuvat heti, ja Lataa lisää tuo 20 peliä kerrallaan.',
          more: [
            {
              kind: 'paragraph',
              text: 'Jokainen valinta tallentuu osoitteeseen, joten linkki tai sivun uudelleenlataus näyttää samat pelit samassa järjestyksessä.',
            },
            { kind: 'heading', text: 'Järjestä haluamallasi tavalla' },
            {
              kind: 'paragraph',
              text: 'Järjestä pelit suosituksen tai nimen mukaan A–Ö tai Ö–A, tai näytä uusimmat pelit ensin.',
            },
          ],
        },
        {
          title: 'Tutut pelistudiot',
          intro:
            'Valikoimassa on pelejä tunnetuilta studioilta, kuten Red Tigeriltä, NetEntiltä ja Pragmatic Playltä. Pelintarjoajasuodattimella näet yhden studion pelit.',
          more: [
            {
              kind: 'paragraph',
              text: 'Sivun lopussa oleva pelintarjoajapaneeli näyttää jokaisen studion. Laatta avaa studion oman sivuston uuteen välilehteen.',
            },
            { kind: 'heading', text: 'Jättipotit ja pöytäpelit' },
            {
              kind: 'paragraph',
              text: 'Jättipottipeleillä, blackjackilla, baccaratilla ja ruletilla on kullakin oma kategoriansa, joten pelityyppi on yhden painalluksen päässä.',
            },
          ],
        },
        {
          title: 'Pelaa millä näytöllä tahansa',
          intro:
            'Pelisivu toimii samalla tavalla puhelimessa, tabletissa ja leveällä näytöllä. Kun tilaa on vähän, suodattimet avautuvat omaan paneeliinsa.',
          more: [
            {
              kind: 'paragraph',
              text: 'Jokainen toiminto toimii näppäimistöllä ja ruudunlukijalla, eikä mikään liu’u, kun laitteesi pyytää vähennettyä liikettä.',
            },
            { kind: 'heading', text: 'Englanniksi ja suomeksi' },
            {
              kind: 'paragraph',
              text: 'Vaihda kieli alatunnisteessa. Pysyt samalla sivulla samoilla suodattimilla ja samoilla peleillä.',
            },
          ],
        },
      ],
    },
  },
}
