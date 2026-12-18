# Design reference

The reference is two frames: the Games page at 1600 CSS px and the phone header at 402 CSS px. Its counts, bounds, type and colours were read on 17 December 2026 and checked against the built page. The layer bounds describe the reference, not fixed CSS heights. A value marked measured comes from the pixels of a 1× export. The reference exports, the source assets and the full measurement tables are private and are not in the repository. Visible copy says Test; use the visible copy.

## Frames and regions

| Region | Bounds in px | What it holds |
| --- | --- | --- |
| Games page | 1600 × 3106.08 | Full scrolling page, dark plum background with textured areas and violet accents |
| Header | 1600 × 132.8 | Navigation, actions and level strip |
| Page texture | 2134.23 × 1457.74 at x 781.75, y 457.68, cropped by the frame | Background texture behind the catalogue, no horizontal document scroll |
| Promotion rail | 1600 × 287.29 | Four panels of 480 × 185.29 with a 32 px gap. Two are fully visible, the third is cut by the frame edge and the fourth is outside the frame. Four dots |
| Category strip | 1568 × 68.99 | Category chips, overflow fade and forward control |
| Catalogue section | 1568 × 1281 | Heading, filters, sort, result count, cards and Load More |
| Supplier and sort panel | 271.21 × 613.4 | Starts at x 160, y 641.8. A 40 px gap separates it from the grid panel |
| Grid panel | 968.79 × 1132.12 | Result count, four rows of five tiles and Load More |
| Article | 1600 × 533 | Painted separator, article panel and four dots |
| Providers and footer | 1600 × 723 | Logos, language options, links, marks and fine print |
| Providers panel | 1280 × 220.6 | Starts at x 157, which is 3 px left of the content column |
| Footer | 1600 × 453.02 | Ends at the bottom of the frame |
| Phone frame | 402 × 874 | Header only, on an otherwise empty body |
| Phone navigation | 404 × 92 | Red test logo and three-line white menu icon |
| Phone level row | 402 × 56.8 | Starts at y 75 and overlaps the navigation bounds. Visible combined height 131.8 px |

The desktop content column is 1280 px wide and starts at x 160. The desktop header has two rows, 76 px and 56.8 px. The phone navigation is 404 px wide and is cropped by the 402 px frame, and the level row covers the lower part of the 92 px navigation. The page matches the visible boundary: it does not add 92 and 56.8, and a 402 px phone gets no horizontal scrollbar.

A reference stroke takes no layout space. A layer with 12 px padding and a 1 px stroke is a 1 px border and 11 px padding in CSS.

## Visible content in reading order

1. **Header.** Red test wordmark, one raster image shown at 76 × 35. Casino selected with a purple dot, Sports, Live casino, Rewards. Wheel icon, gift and bell with two small count badges showing 2, violet Deposit button, circular AP avatar. The second row shows Level 7, a violet XP track, 82% and NEXT 10 FS. On desktop the fill is 890.82 px of a 1083 px track, which is 82%. The phone header holds only the wordmark and a 24 px three-line menu icon above the level row. The phone reward box differs from desktop: pink border, a different icon and Inter instead of Cousine.
2. **Promotions.** Game Catalogue / Casino with reel art, Jackpot / Be ready for the drop with Bass Hunter and a jackpot value, Drops & Wins / There's more in every spin with the third image cut at the right. A fourth panel sits outside the frame, with one image and no visible text. Panel 1 has body copy and no arrow. Panels 2 and 3 each have a 32 px round arrow.
3. **Category strip.** Eleven chips in this order: All (selected), Recommended, Most played TEST, New games, Blackjack, Jackpots, Baccarat Table, Blackjack Table, Roulette Table, Roulette and Weekly jackpots. At 1600 px the first eight are fully visible, the ninth is partly under the fade and the last two are outside the strip. A 36 px forward control sits at the right end.
4. **Casino Games.** White heading in Archivo at weight 900 and 48 px with a painted underline. The left column holds SUPPLIERS and SORT: 17 supplier rows in a list cut at 448 px, so 12 are visible (3 Oaks Gaming, Big Time Gaming, Evolution Gaming, Habanero, NetEnt, Nolimit City, One Game, Play'n Go, Playtech, Pragmatic Play, Quickspin and Red Tiger); the other five are Relax Gaming, Slotmill, Spinomenal, Spribe and Tom Horn. The sort control is a closed select that shows Recommended. The right panel shows **73 Results** and 20 portrait tiles in five columns by four rows. A tile box is 178.72 × 236.13 and its art is 172.34 × 230.46. The column pitch is 191.52 and the row pitch is 250.53. Load More sits below the grid at the left.
5. **Article.** A purple painted separator precedes a dark article card with an asymmetric violet border, the title Casino games at Test, one paragraph on two lines, a centred Read More and four dots with the first selected. The text block is cut at 110 px. Below the cut the reference holds two more paragraphs and the heading A growing game catalogue: that copy is the Read More content. Only the first of the four positions has content.
6. **Providers.** Outlined panel, star, TEST / THE GAME MAKERS, PROVIDERS. The rail holds 18 marks in this order: Red Tiger, NetEnt, Evolution Gaming, Spribe, Play'n Go, Relax Gaming, Pragmatic Play, Quickspin, Habanero, One Game, Playtech, Nolimit City, 3 Oaks Gaming, Big Time Gaming, Slotmill, Spinomenal, Novomatic and Tom Horn. Nine are fully visible and the tenth is under the fade. Novomatic is a provider mark but not a supplier filter. Each mark sits in a 112 × 58 box. The source marks are small, 36 × 24 shown at 84 × 36, so they look soft in the reference too.
7. **Footer.** Responsible-play line and the GCB, 18+ and Peluuri.fi marks. The Casino group holds Rewards, Games, Banking and Profile. Support holds FAQ, Responsible gaming, Terms and Customer support. Language shows Suomi and English, English selected with a check. Then the rules, the licence text and the copyright. The panel and the footer stand on the ink frame surface and a plum brush shape (2308 × 874 at x −200), and the footer content is a plum box over the lower part of the brush.

### Initial tile order

| Row | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| 1 | 24 Hour Grand Prix | 10 001 Nights | Arcade Bomb | Blue Diamond | Cash Volt |
| 2 | Reactoonz | Sweet Bonanza | Sweet Bonanza 1000 | Sugar Rush 1000 | Moon Princess |
| 3 | Bombuster | Lucky Valentine | Masquerade | Lucky Fridays | Golden Lotus |
| 4 | Rainbow Jackpots | King's Jackpots | Rainbow Jackpots Power Lines | Esqueleto Mariachi | Dragon's Luck Deluxe |

The display names are read from the art. Each tile is one flat picture with the title and the provider label inside the art, and the reference has no text for them. The provider label is Red Tiger on every tile except Reactoonz and Moon Princess (Play'n Go), Sweet Bonanza, Sweet Bonanza 1000 and Sugar Rush 1000 (Pragmatic Play) and King's Jackpots (OneGame). The page adds no text over the embedded titles; the game name is the accessible name of the tile.

## Type and colour

The reference uses five font families. Its variables name only Poppins.

| Family | Weights | Use |
| --- | --- | --- |
| Poppins | 400, 500, 700, 800, 900 | Level label, supplier names, result count, article, providers, footer, selected chip |
| Inter | 400, 500, 700, 900 | Navigation, buttons, chips, SUPPLIERS and SORT labels, badges, promotion body, first article paragraph |
| Archivo | 900 | Casino Games at 48 px, promotion labels at 12 px |
| Archivo Black | One weight | Promotion titles at 32 px and 22 px |
| Cousine | 700 | NEXT and 10 FS in the desktop reward box. The phone frame uses Inter 700 there |

The reference defines 30 variables: brand colours `#8a2be2`, `#ff2d8e`, `#1a0e24` and `#f2ecf5`, text sizes 12, 16 and 32, spacing from 4 to 64, radius 8 and stroke 1. Many layer values are literal and fractional, for example 13.12 px text, 12.8 px gaps and a 14.824 px radius. The page keeps those values at 1600 px, each with a name in the design system.

Surfaces: header `#1b0e26`, header rows `#1a0e24`, grid panel and providers panel `#1c0e27`, article card `#1b0e26`, footer `#241333`, sort select `#2f2239`, supplier panel white at 4%. The desktop page background is a vertical gradient, measured from about `#241333` at the top to `#1a0e24` at the bottom. The phone frame fill is a gradient from `#0f0715` to `#1b0e26`.

## Assets

Each asset is a sized web version made from the reference originals. The originals stay private.

| Asset | Files |
| --- | --- |
| Wordmark | `src/features/header/wordmark/wordmark.png` |
| Game tiles | 21 pictures, each as WebP at 240 × 320 and 330 × 440 (42 files), in `src/content/assets/games/` |
| Promotion art | WebP at one and two times the panel size, in `src/content/assets/promotions/`, composed from the masked reference layers; the fourth file is the art of the Push Pots spotlight |
| Heading underline | `src/features/games/heading/`, a render of the stroke with a transparent background |
| Page texture and footer brush | `src/features/games/art/page-texture.svg` and `src/features/footer/backdrop/footer-brush.svg`, the vector shapes of the reference |
| Article separator | `src/features/article/art/`, WebP at two widths |
| Provider logos | 18 files in `src/features/providers/logos/` |
| Footer marks | `src/features/footer/marks/`: GCB at 48 × 27.2 and 18+ at 36 × 36; Peluuri.fi is outlined text |
| Icons | `src/assets/icons/`, each icon of the reference, and two drawn flags |
| Fonts | The latin files of the five families in `public/fonts/`, with the licence of each family in `public/fonts/licenses/` |
| Site icon | A white lowercase t on red (#DA2028): `favicon.ico`, `icon.svg` and `apple-icon.png` in `src/app/` |

## Responsive adaptations

The phone reference shows only the header. Below it, the page adapts the same sections, and [the responsive rules](architecture.md#responsive-rules) give each change point. In short:

- The header row keeps the 402 px frame below 600 px, adds Deposit and My account from 600 px and shows the full row from 1100 px. The menu is a drawer.
- The game grid has two to five columns from its own width; the filter form is a sheet, a drawer or the reference sidebar.
- A narrow promotion panel keeps the reference text sizes, shows its art at the full panel height at the end side and grows taller with a longer text.
- The footer has four, two or one column, in reading order.
- Above 1600 px the content column stays 1280 px wide.

## Interactions

The reference gives no interaction. These are the behaviours of the demo, the smallest coherent in-page behaviour for each control.

| Surface | What the visitor can do |
| --- | --- |
| Header and menu | The wordmark opens the home page at `/`. Casino opens the Games page at `/casino`. Wheel, Rewards, Info centre and the account button open a panel; Escape and an outside click close it, and focus returns. The menu drawer holds the four page links, the three panel actions with their counts, Deposit and My account. Nothing opens by itself. |
| Account, rewards and wheel | The reference shows the signed-in header of the seeded demo account. A visitor with no account sees Log in and Create account and no account value; Rewards and Info centre are empty for that visitor. A signed-in account sees its initials, its level strip and its lists, and opening a list sets its unread count to 0 on the server. The account panel has Profile, Favourites and Log out. The Wheel panel says that it is a preview with no prizes ([authentication](auth.md)). |
| Header and footer destinations | Each destination with no section on the Games page opens a simple page at its own address with the header, the footer and one heading. With accounts on, Deposit, Banking and Profile show a guest one notice and one Log in button. |
| Promotions | Dots, a mouse drag, touch and the keyboard move the rail; a drag coasts on and settles on a panel. The rail has no previous and next controls. The arrow of the Jackpot panel opens the Jackpots category, and the arrow of the Drops & Wins panel the Pragmatic Play supplier filter, in the same language. The fourth panel is one link to the Push Pots page. |
| Categories, suppliers and sort | A category selects a subset; checked suppliers form a union within it. The sort choices are Recommended, A–Z, Z–A and Newest. An empty result shows a message and Clear all. |
| Results and Load More | 73 results. Load More appends up to 20, to 40, 60 and 73. A filter or sort change starts again at 20. |
| Game details | A tile opens a details dialog. With accounts on it has "Save to favourites" or "Remove from favourites". A guest who saves signs in within the same dialog, and the page state stays. No game launch. |
| Article | Dots, a mouse drag from any point of a card, touch and the keyboard move the cards, one card for each swipe or drag. Read More opens the rest of the text below the intro, with no script, and Read less closes it; the page scrolls so that Read less stays under the pointer or the focus. |
| Providers | Each time the rail comes on the screen it moves by itself for at most 5 seconds, with no control, as in the reference; a hover holds it and manual input stops it. A mouse drag, a wheel, touch and the keyboard move the rail. A mark opens the provider's website in a new tab. One Game has no known website, so its tile opens the catalogue filtered by One Game. |
| Footer | The language switch keeps the filters, the sort order, the loaded results and the scroll position. GCB and Peluuri.fi open their websites in a new tab; 18+ opens the Responsible gaming page. |

## Not supplied by the reference

- The phone body below the header, and the open state of the menu icon.
- Sort options other than Recommended.
- Hover, focus, pressed, checked, disabled, loading, empty and error states. Each tile has a hidden 4 px pink line at its top edge with zero width; reading it as a hover accent is an inference.
- Content for article positions 2 to 4, and text for promotion panel 4.
- A target for the promotion arrows.
- A search field. The article copy mentions search; the page has no search.
- Art for 53 of the 73 games. A hidden layer holds one more tile, Golden Tsar by Red Tiger.

## Demo data limitations

- The catalogue, the promotions, the rewards, the notifications, the level values and the legal text are demo content. No game can be played, and no value is real.
- Records 21 to 73 are demo data: Golden Tsar, then repeats of the 21 supplied pictures, each with a visible number. 13 repeats of Red Tiger pictures carry the name of another supplier, so each supplier filter has a game. Five table-game categories hold repeats of slot pictures.
- The release dates of Newest are fixed demo dates in 2026.
- The licence line says in each language that the demo has no gambling licence and takes no real money.

## Intentional differences

| Difference from the reference | Reason |
| --- | --- |
| The phone progress bar shows 82%. In the phone frame the fill keeps its desktop width, so the 173 px track looks full while the label says 82% | A full bar contradicts its own label |
| The language flags are two drawn SVG images, not emoji | Some systems show a flag emoji as letters |
| Article positions 2 to 4 have their own titles and repeat the text of position 1 | Each dot must show something; the reference has content for the first position only. One text keeps each card at the same height, so the page does not move when the cards change |
| Repeated tiles show a number over the art, and their names carry it | Each record stays unique for filters, sort and accessible names |
| The open list of the sort select is styled where the browser supports `appearance: base-select` | The native list in a light system style does not belong to the page |
| The category chips Roulette and Weekly jackpots use the dark chip style | The light style of the reference never shows at 1600 px |
| Active filters show as chips above the results where the sidebar is absent | The reference has no sheet or drawer layout |
| The footer marks are links | Each mark leads to its subject; no link claims a licence |
| The fourth promotion panel is the spotlight of 3 Rich Oinks: Push Pots, with the layout of the second panel over the game picture, and it links to a details page | The reference shows a picture with no text and no target; the page says that the game is not in the catalogue and has no play control |
| The headings inside the Read More text use the style `article-subheading`, 18 to 22 px | The reference draws that heading at 43.2 px below a 32 px card title, so it was the largest heading of the card |
| The open article text starts at the card start and is at most 720 px wide | The reference shows the closed card only; a centred open text moved its left edge by up to 225 px |
| The focus ring is brand pink | The reference has no focus state; pink has a contrast of 4.27:1 or more on each page surface |
| Text colours below 4.5:1 stay as drawn: the 12 px violet promotion labels, the footer legal line, the providers eyebrow and the promotion eyebrows | The page is compared with the reference; the accessibility check lists each case with its measured ratio |

## Attribution

The wordmark, the game art, the promotion art, the provider logos and the footer marks come from the reference and are shown for this demonstration only. Game, supplier and provider names belong to their owners. The demo has no relation to the providers, the regulator or the support service that the marks name, and it is not a licensed operator. The fonts are under the SIL Open Font License; the licence of each family is in `public/fonts/licenses/`.
