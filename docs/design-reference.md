# Games page inventory

Read from the Figma viewer on 17 December 2026. Node numbers below identify layers in the supplied Test Task file. They are anchors for inspection. The layer bounds describe the reference, not fixed CSS heights. Recheck the current file, typography, asset availability, spacing and exact copy before final comparison. Only the two target frames were inspected in detail.

## Frame map

| Reference | Figma node | Observed bounds in px | Match |
| --- | --- | --- | --- |
| 01 · Games | 1:2131 | 1600 × 3106.08 | Full scrolling page, dark plum background with textured areas and violet accents |
| RefreshHeader | 1:2133 | 1600 × 132.8 | Navigation, actions and level strip |
| Decorative group | 1:2213 | oversized, clipped | Background texture, no horizontal document scroll |
| Promotion rail | 1:2629 | 1600 × 287.29 | Two full panels and a partially visible third, four dot positions |
| Category container | 1:2694 | 1568 × 68.99 | Horizontal category chips, overflow fade and forward control |
| Catalogue section | 1:2802 | 1568 × 1281 | Heading, filters, sort, result count, cards and Load More |
| LobbySeoBanner | 1:4011 | 1600 × 533 | Painted separator, article panel and four dots |
| Providers and footer | 1:4040 | 1600 × 723 | Logos, language options, links, badges and fine print |
| iPhone 16 & 17 Pro - 1 | 1:4299 | 402 × 874 | Header only on an otherwise empty reference body |
| Nav - Main | 1:4300 | 404 × 92 | Red test logo and three-line white hamburger |
| DevHeaderXpProgress | 1:4305 | 402 × 56.8 | Overlaps the nav bounds. Visible combined height about 132 px |

The desktop content looks centered in roughly 1280 px with 160 px margins. Confirm by inspecting inner layers. The wider mobile nav appears clipped by its parent. Match the visible boundary, avoid adding 92 and 56.8 mechanically or giving a 402 px phone a horizontal scrollbar. Compare the mobile header crop independently from the responsive body.

## Visible content in reading order

1. **Header.** Red test wordmark. Casino selected with a purple dot, Sports, Live casino, Rewards. Wheel icon, gift and bell with two small count badges showing 2, violet Deposit button, circular AP avatar. The second row shows Level 7, a violet XP track, 82% and NEXT 10 FS. The phone retains the progress row, logo and hamburger. Match the shorter mobile progress treatment.
2. **Promotions.** Game Catalogue / Casino with reel art, Jackpot / Be ready for the drop with Bass Hunter and a jackpot value, Drops & Wins / There's more in every spin with the third image clipped at the right. Match the panel outlines, shadows, internal copy, action arrows and first active dot. Preserve the partially visible edge without clipping unrelated content.
3. **Category strip.** All selected, Recommended, Most played TEST, New games, Blackjack, Jackpots, Baccarat Table and Blackjack Table are visible, with another partially obscured option. Confirm the full overflow list before assigning labels. Keep the unusual TEST copy unless the source changes.
4. **Casino Games.** Bold white heading with painted underline. Left column contains SUPPLIERS and SORT. The observed checkboxes in order are 3 Oaks Gaming, Big Time Gaming, Evolution Gaming, Habanero, NetEnt, Nolimit City, One Game, Play'n Go, Playtech, Pragmatic Play, Quickspin and Red Tiger. Recommended is initially selected. Right panel shows **73 Results** and 20 portrait tiles in five columns by four rows. Load More sits below the grid at the left.
5. **Article.** A purple painted separator precedes a dark article card with asymmetric violet border, Casino games at Test, two short lines of copy, centered Read More and four positions with the first selected. Preserve the large intentional breathing room.
6. **Providers.** Outlined panel, star, TEST / THE GAME MAKERS, PROVIDERS. Visible marks include Red Tiger, NetEnt, Evolution, Spribe, Play’n GO, Relax Gaming, Pragmatic Play, Quickspin and Habanero. Check the cropped end of the rail and any further items.
7. **Footer.** Responsible-play line and GCB, 18+ and Peluuri.fi marks. Casino group contains Rewards, Games, Banking and Profile. Support contains FAQ, Responsible gaming, Terms and Customer support. Language shows Suomi and English, English selected with a check. Finish with the rules, licence text and copyright. Treat reference marks and legal text as mock design content. Never represent the demo as a licensed operator. Use an access-limited review preview if appropriate.

### Initial tile order

| Row | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| 1 | 24 Hour Grand Prix | 10 001 Nights | Arcade Bomb | Blue Diamond | Cash Volt |
| 2 | Reactoonz | Sweet Bonanza | Sweet Bonanza 1000 | Sugar Rush 1000 | Moon Princess |
| 3 | Bombuster | Lucky Valentine | Masquerade | Lucky Fridays | Golden Lotus |
| 4 | Rainbow Jackpots | King's Jackpots | Rainbow Jackpots Power Lines | Esqueleto Mariachi | Dragon's Luck Deluxe |

These display names are a visual transcription. Verify the artwork and provider labels against source exports. Preserve the supplied art's crops and accessible names. Avoid adding duplicate text over embedded titles.

## Behavior to implement

These are product decisions for the demo. Grigor requested visual fidelity and responsive behavior. Where no interaction or additional content was supplied, use the smallest coherent in-page behavior and document the choice.

| Surface | User action and expected result |
| --- | --- |
| Header and hamburger | Logo returns to the catalogue start. Casino and Games navigate to the grid. The mobile menu exposes the desktop actions. Open, dismiss, Escape, focus return, focus containment in modal mode, scroll lock, resize cleanup and active state all work. |
| Account, reward and utility controls | Avatar, Profile and the corresponding mobile action open the same account UI. Progress and Rewards show fixture details. Gift and notification lists support read state and consistent badges. Give the wheel a local informational preview. No playable game, reward award or real balance. |
| Links outside the assignment | Keep their exact visual placement. Explain unavailable destinations such as Deposit, Banking or Sports in a small accessible notice. No silent dead buttons, fake transactions, fabricated policies or new destination pages. |
| Promotions and article | Dots, arrows, keyboard and swipe move within their own rail, maintain selected state and support reduced motion. Provide deterministic initial slides and no unsolicited movement. Arrows navigate to the relevant catalogue filter or supporting content. Read More expands and collapses useful related copy. |
| Categories, suppliers, providers and sort | A category selects a subset. Checked suppliers form a union within that subset. Recommended restores the original stable order. Supply deterministic additional sort choices when unspecified. Link matching provider marks to the same filter. An unlisted provider can use a temporary filter with clear feedback. Allow reset, zero results and keyboard use. |
| Results and Load More | Back the displayed total with 73 deterministic unique demo records. The visible first 20 must match the source. Clearly distinguish invented fixture data for the remaining 53. Use approved artwork or original demo fallbacks for unseen records. Append up to 20, ending at 73 with no duplicates. Reset paging on filter or sort changes. Keep focus and announce changes. |
| Card details and saved games | Select a tile for a compact accessible details popover or dialog. Offer Save or Remove there. Guests can sign in and return to the same item. The avatar menu lists saved games. The default card design remains unchanged. No game launch or in-game screen. |
| Mobile body | Adapt the same sections below the supplied header. Collapse filters into an accessible sheet when necessary, preserve result count, fit columns to card minimum size, allow rails to scroll independently, stack footer groups and respect safe areas. |
| Language and support | English and Suomi switch UI strings and the document language. Remember the choice and test the longer labels. Keep product names and artwork unchanged. Use brief, honest demo information for support items. Do not send messages. |

Check the article's mention of search against the actual layers. If the desktop reference has no search field, keep the default frame unchanged and offer in-page search via a menu or filter disclosure. Track unknown copy, overflow items and unsupplied assets explicitly. Never claim an inferred state came from Figma.
