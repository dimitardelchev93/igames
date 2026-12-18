# Games page inventory

First read from the Figma viewer on 17 December 2026. Counts, names, bounds, type and colours were verified the same day through Figma's read-only design tools. Node numbers below identify layers in the supplied design file. They are anchors for inspection. The layer bounds describe the reference, not fixed CSS heights. Only the two target frames were inspected in detail. Reference exports, source assets and the full measurement tables are private and stay outside tracked files. A value marked measured comes from pixels of the 1× export. Visible copy says Test. Some layer names use another brand name. Use the visible copy.

## Frame map

| Reference | Figma node | Observed bounds in px | Match |
| --- | --- | --- | --- |
| 01 · Games | 1:2131 | 1600 × 3106.08 | Full scrolling page, dark plum background with textured areas and violet accents |
| RefreshHeader | 1:2133 | 1600 × 132.8 | Navigation, actions and level strip |
| Decorative group | 1:2213 | 2134.23 × 1457.74 at x 781.75, y 457.68, clipped by the frame | Background texture behind the catalogue, no horizontal document scroll |
| Promotion rail | 1:2629 | 1600 × 287.29 | Four panels of 480 × 185.29 with a 32 px gap. Two are fully visible, the third is cut by the frame edge and the fourth is outside the frame. Four dot positions |
| Category container | 1:2694 | 1568 × 68.99 | Horizontal category chips, overflow fade and forward control |
| Catalogue section | 1:2802 | 1568 × 1281 | Heading, filters, sort, result count, cards and Load More |
| Supplier and sort panel | 1:3473 | 271.21 × 613.4 | Starts at x 160, y 641.8. A 40 px gap separates it from the grid panel |
| Grid panel | 1:3616 | 968.79 × 1132.12 | Result count, four rows of five tiles and Load More |
| LobbySeoBanner | 1:4011 | 1600 × 533 | Painted separator, article panel and four dots |
| Providers and footer | 1:4040 | 1600 × 723 | Logos, language options, links, badges and fine print |
| Providers panel | 1:4111 | 1280 × 220.6 | Starts at x 157, which is 3 px left of the content column |
| Footer | 1:4042 | 1600 × 453.02 | Ends at the bottom of the frame |
| iPhone 16 & 17 Pro - 1 | 1:4299 | 402 × 874 | Header only on an otherwise empty reference body |
| Nav - Main | 1:4300 | 404 × 92 | Red test logo and three-line white hamburger |
| DevHeaderXpProgress | 1:4305 | 402 × 56.8 | Starts at y 75 and overlaps the nav bounds. Visible combined height 131.8 px |

The desktop content column is 1280 px wide and starts at x 160. The desktop header has two rows, 76 px and 56.8 px. The mobile nav layer is 404 px wide and is clipped by the 402 px frame. The mobile progress row covers the lower part of the 92 px nav. Match the visible boundary, avoid adding 92 and 56.8 mechanically or giving a 402 px phone a horizontal scrollbar. Compare the mobile header crop independently from the responsive body.

## Visible content in reading order

1. **Header.** Red test wordmark, one raster image shown at 76 × 35. Casino selected with a purple dot, Sports, Live casino, Rewards. Wheel icon, gift and bell with two small count badges showing 2, violet Deposit button, circular AP avatar. The second row shows Level 7, a violet XP track, 82% and NEXT 10 FS. On desktop the fill is 890.82 px of a 1083 px track, which is 82%. The phone header contains only the wordmark and a 24 px three-line menu icon above the progress row. In the phone frame the fill layer keeps its desktop width, so the 173 px track looks full while the label says 82%. The phone reward box also differs from desktop: pink border, a different icon and Inter instead of Cousine. The owner decided on 17 December 2026 to show a true 82% on the phone. See [decisions](decisions.md).
2. **Promotions.** Game Catalogue / Casino with reel art, Jackpot / Be ready for the drop with Bass Hunter and a jackpot value, Drops & Wins / There's more in every spin with the third image clipped at the right. A fourth panel sits outside the frame. It shows one image and no visible text. Panel 1 has body copy and no arrow. Panels 2 and 3 each have a 32 px round arrow. Match the panel outlines, shadows, internal copy, action arrows and first active dot. Preserve the partially visible edge without clipping unrelated content.
3. **Category strip.** Eleven chips in this order: All (selected), Recommended, Most played TEST, New games, Blackjack, Jackpots, Baccarat Table, Blackjack Table, Roulette Table, Roulette and Weekly jackpots. At 1600 px the first eight are fully visible, the ninth is partly under the fade and the last two are outside the strip. A 36 px forward control sits at the right end. The last two chips use a light style in the file that never shows at 1600 px. Keep the unusual TEST copy unless the source changes.
4. **Casino Games.** White heading in Archivo at weight 900 and 48 px with a painted underline. Left column contains SUPPLIERS and SORT. The file has 17 supplier rows in a list clipped to 448 px, so 12 are visible: 3 Oaks Gaming, Big Time Gaming, Evolution Gaming, Habanero, NetEnt, Nolimit City, One Game, Play'n Go, Playtech, Pragmatic Play, Quickspin and Red Tiger. The other five are Relax Gaming, Slotmill, Spinomenal, Spribe and Tom Horn. The sort control is a closed select that shows Recommended. The file has no option list. Right panel shows **73 Results** and 20 portrait tiles in five columns by four rows. A tile box is 178.72 × 236.13 and its art is 172.34 × 230.46. The column pitch is 191.52 and the row pitch is 250.53. Load More sits below the grid at the left.
5. **Article.** A purple painted separator precedes a dark article card with asymmetric violet border, Casino games at Test, one paragraph on two lines, centered Read More and four positions with the first selected. The text block is clipped to 110 px. Below the clip the file holds two more paragraphs and the heading A growing game catalogue. That copy is the Read More content. Only the first of the four positions has content in the file. Preserve the large intentional breathing room.
6. **Providers.** Outlined panel, star, TEST / THE GAME MAKERS, PROVIDERS. The rail holds 18 marks in this order: Red Tiger, NetEnt, Evolution Gaming, Spribe, Play'n Go, Relax Gaming, Pragmatic Play, Quickspin, Habanero, One Game, Playtech, Nolimit City, 3 Oaks Gaming, Big Time Gaming, Slotmill, Spinomenal, Novomatic and Tom Horn. Nine are fully visible and the tenth is under the fade. Novomatic is a provider mark but not a supplier filter. Each mark sits in a 112 × 58 box. The source marks are small, 36 × 24 shown at 84 × 36, so they look soft in the reference too.
7. **Footer.** Responsible-play line and GCB, 18+ and Peluuri.fi marks. Casino group contains Rewards, Games, Banking and Profile. Support contains FAQ, Responsible gaming, Terms and Customer support. Language shows Suomi and English, English selected with a check. Each language has a flag that is an emoji character in the file. Some systems render flag emoji as letters, so the page uses two local SVG flags. Finish with the rules, licence text and copyright. The panel and the footer stand on the ink frame surface and a plum brush shape (1:4041, 2308 × 874 at x −200), and the footer content is a plum box over the lower part of the brush. Treat reference marks and legal text as mock design content. Never represent the demo as a licensed operator. Use an access-limited preview if appropriate.

### Initial tile order

| Row | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| 1 | 24 Hour Grand Prix | 10 001 Nights | Arcade Bomb | Blue Diamond | Cash Volt |
| 2 | Reactoonz | Sweet Bonanza | Sweet Bonanza 1000 | Sugar Rush 1000 | Moon Princess |
| 3 | Bombuster | Lucky Valentine | Masquerade | Lucky Fridays | Golden Lotus |
| 4 | Rainbow Jackpots | King's Jackpots | Rainbow Jackpots Power Lines | Esqueleto Mariachi | Dragon's Luck Deluxe |

These display names are read from the source art. Each tile is one flat image with the title and the provider label inside the art. The file has no text layers for them. The provider label is Red Tiger on every tile except Reactoonz and Moon Princess (Play'n Go), Sweet Bonanza, Sweet Bonanza 1000 and Sugar Rush 1000 (Pragmatic Play) and King's Jackpots (OneGame). Source art is 330 × 440, or 345 × 460 for Blue Diamond and Bombuster. Preserve the supplied art's crops and accessible names. Avoid adding duplicate text over embedded titles.

## Type and colour

The file uses five font families. Its variables name only Poppins.

| Family | Weights | Use |
| --- | --- | --- |
| Poppins | 400, 500, 700, 800, 900 | Level label, supplier names, result count, article, providers, footer, selected chip |
| Inter | 400, 500, 700, 900 | Navigation, buttons, chips, SUPPLIERS and SORT labels, badges, promotion body, first article paragraph |
| Archivo | 900 | Casino Games at 48 px, promotion labels at 12 px |
| Archivo Black | One weight | Promotion titles at 32 px and 22 px |
| Cousine | 700 | NEXT and 10 FS in the desktop reward box. The phone frame uses Inter 700 there |

The file defines 30 variables: brand colours `#8a2be2`, `#ff2d8e`, `#1a0e24` and `#f2ecf5`, text sizes 12, 16 and 32, spacing from 4 to 64, radius 8 and stroke 1. Many layer values are literal and fractional, for example 13.12 px text, 12.8 px gaps and a 14.824 px radius. An exact match at 1600 px needs those literal values.

Surfaces: header `#1b0e26`, header rows `#1a0e24`, grid panel and providers panel `#1c0e27`, article card `#1b0e26`, footer `#241333`, sort select `#2f2239`, supplier panel white at 4%. The desktop page background is a vertical gradient, measured from about `#241333` at the top to `#1a0e24` at the bottom. The phone frame fill is a gradient from `#0f0715` to `#1b0e26`.

Figma strokes take no layout space. A layer with 12 px padding and a 1 px stroke needs a 1 px border and 11 px padding in CSS.

## Not supplied by the reference

- Mobile body below the header, and the open state of the menu icon.
- Sort options other than Recommended. The owner decided on A–Z, Z–A and Newest.
- Hover, focus, pressed, checked, disabled, loading, empty and error states. Each tile has a hidden 4 px pink line at its top edge with zero width. It suggests a hover accent. That reading is an inference.
- Content for article positions 2 to 4, and visible text for promotion panel 4. The owner decided that positions 2 to 4 get original demo copy. Panel 4 is drawn in the design as a full picture under a violet overlay with no text; its game name is its text alternative.
- A target for the promotion arrows. The Jackpot arrow leads to the Jackpots category and the Drops & Wins arrow to the Pragmatic Play supplier filter, in the same language.
- A narrow promotion panel. Below 480 px of panel width the art moves to a band at the top and the panel grows taller.
- A search field.
- Art for 53 of the 73 games. The frame shows 20 tiles. A hidden layer holds one more tile, Golden Tsar by Red Tiger, which serves one of the 53. The owner decided that the 21 supplied pictures repeat for the other 52, each repeat with a visible number. See [decisions](decisions.md).

## Behavior to implement

These are product decisions for the demo. The project scope requests visual fidelity and responsive behavior. Where no interaction or additional content was supplied, use the smallest coherent in-page behavior and document the choice.

| Surface | User action and expected result |
| --- | --- |
| Header and hamburger | The logo opens the home page at `/`. Casino and Games open the Games page at `/casino` and navigate to its grid. The mobile menu exposes the desktop actions. Open, dismiss, Escape, focus return, focus containment in modal mode, scroll lock, resize cleanup and active state all work. |
| Account, reward and utility controls | Avatar, Profile and the corresponding mobile action open the same account UI. For a guest it has the label "Guest preview", shows the sample progress and says that an account lets the visitor save games. With accounts on, it offers "Log in" and "Create account". For a signed-in visitor it shows the initials of the account and offers Profile, Favourites and Log out. The seeded demo account shows the reference values: AP, Level 7, 82%, NEXT 10 FS and both badges at 2. A new registration shows the initials of its alias, Level 0, an empty progress bar at 0%, no rewards and no badge. These values have no real value, and no logic changes them. Progress and Rewards show fixture details. Gift and notification lists support read state and consistent badges: for a guest the read state stays in the page, and for an account the server stores it. A list with no item shows a short empty message. Give the wheel a local informational preview. Nothing opens by itself on the first view. No playable game, reward award or real balance. |
| Header and footer destinations | Keep their exact visual placement. A destination without a section on the Games page, such as Sports, Deposit or Banking, opens a simple page at its own address with the header, the footer and one heading with the page name. `src/config/routes.ts` lists these pages. A page that needs an account stays a simple page until the accounts task adds sign-in. No silent dead buttons, fake transactions or fabricated policies. |
| Promotions and article | Dots, arrows, keyboard and swipe move within their own rail, maintain selected state and support reduced motion. Provide deterministic initial slides and no unsolicited movement. Arrows navigate to the relevant catalogue filter or supporting content. Read More expands and collapses useful related copy. |
| Categories, suppliers, providers and sort | A category selects a subset. Checked suppliers form a union within that subset. Recommended restores the original stable order. The sort choices are Recommended, A–Z, Z–A and Newest. A provider mark opens the provider's own website in a new tab (owner decision, 18 December 2026); a provider with no known website links to the catalogue filtered by that supplier. Allow reset, zero results and keyboard use. |
| Results and Load More | Back the displayed total with 73 deterministic unique demo records. The visible first 20 must match the source. The remaining 53 records are demo data: Golden Tsar, then repeats of the 21 supplied pictures. Each repeat shows a visible number, 2, 3 or 4, on the tile and in its name. Append up to 20, ending at 73 with no duplicate records. Reset paging on filter or sort changes. Keep focus and announce changes. |
| Card details and saved games | Select a tile for a compact accessible details dialog. With accounts on, it offers "Save to favourites", or "Remove from favourites" for a saved game. A guest who saves gets the view "Sign in to save [game name]" in the same dialog, with login and registration, and the filters, sort order, loaded results, language, scroll position and open details stay as they are. Only one dialog is open at a time. After the server confirms the session, the game is saved one time and focus returns to the details. "Saved to favourites" shows only after the server confirms the save. Cancel or Escape returns to the same game and discards the waiting save. If the save fails after a good sign-in, the visitor stays signed in and gets Retry for that game. The account menu lists the favourites. The default card design remains unchanged. No game launch or in-game screen. |
| Mobile body | Adapt the same sections below the supplied header. Show the filter form as a sheet that fills the usable screen on the narrowest windows and as a side drawer where there is room, with a chip for each active filter above the grid. Preserve result count, fit columns to card minimum size, allow rails to scroll independently, stack footer groups and respect safe areas. |
| Language and support | English and Suomi switch UI strings and the document language. The English addresses have no prefix and the Finnish addresses start with `/fi`: the Games page is at `/casino` and `/fi/casino`, and the home page is at `/` and `/fi`. The switch keeps the filters, the sort order, the loaded results and the scroll position. Remember the choice and test the longer labels. Keep product names and artwork unchanged. Use brief, honest demo information for support items. Do not send messages. |

The article copy mentions search. The desktop reference has no search field. Keep the default frame unchanged and offer in-page search via a menu or filter disclosure. Track unknown copy, overflow items and unsupplied assets explicitly. Never claim an inferred state came from Figma.
