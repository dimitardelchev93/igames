# Architecture

This guide describes the current design of the Games page and the reasons for it, by subject. It replaces a dated log of decisions. When a change replaces a design choice, edit the section of that subject and give the reason in the same section.

The page has two reference frames: the Games page at 1600 CSS px and the phone header at 402 CSS px. [The design reference](design-reference.md) holds their measurements. Each other width is a design choice of this project, and this guide gives the rule.

## Scope

- One Next.js App Router application at the repository root, with one `package.json`, one Yarn lockfile and one container. No separate API server.
- The deliverable is the Games page and the phone header. Each header and footer destination opens a simple page with the header, the footer and one heading. Deposit, Banking and Profile add an account notice for a guest when accounts are on. The Push Pots promotion has one details page, `/promotions/push-pots` and `/fi/promotions/push-pots`, with the promotion art, short factual text and a link back to the Games page; the game is not in the catalogue and has no play control.
- No game can be played. No wagering, no money movement, no payments, no email and no real licence. The catalogue, the promotions, the rewards and the notifications are demo data.
- The catalogue is complete without an account. Accounts are an optional demo behind one server setting ([authentication](auth.md)).

## Toolchain

| Part | Version |
| --- | --- |
| Next.js | 16.5.3 (App Router, Cache Components off) |
| React | 19.3.1 |
| TypeScript | 6.0.3, strict |
| Node.js | 22.18 or later (`engines` in `package.json`); the container uses the pinned runtime of `infra/Dockerfile` |
| Yarn | classic 1.22.22 |
| Styles | Sass with SCSS Modules |
| Tests | Jest 30 with Testing Library, Playwright 1.66 |
| Token | `jose` 6.3.1 |

The versions are the newest stable versions that their peers support. TypeScript 7 waits for typescript-eslint, and Sass 2 waits for the Next.js peer range. Jest loads `jest.config.ts` with the native TypeScript support of Node.js 22.18.

## Next.js rendering

- **Prerendered by default.** The home page, the Games page and each simple page are prerendered at build time for `en` and `fi` under `src/app/[lang]/`. Cache Components is off. The pages read no cookie and no request header, so a visitor with an account and a guest get the same HTML.
- **Catalogue state on the server.** An address with a catalogue parameter (`category`, `suppliers`, `sort`, `shown` or `game`, listed in `src/config/catalogueAddress.ts`) is rewritten by the proxy to the state route `/[lang]/casino/state`. That route renders the state for each request, so a deep link and a reload show the right games in the first HTML, with no loading fallback and no layout shift. The address in the browser stays `/casino?…`. The state route has a canonical link to the Games page and `noindex, follow`. A direct visit to `/casino/state` redirects with 308 to the Games page.
- **Proxy.** `src/proxy.ts` calls `routeLanguage` (`src/i18n/languageProxy.ts`) for each request except `/api/`, `/_next/` and files. [Localization](#localization) gives its rules.
- **The 404 page.** The root layout is in the dynamic segment `[lang]`, so a not-found file in the segment is not used. `src/app/global-not-found.tsx` (`experimental.globalNotFound`) renders the frame, the heading, a link to the Games page and the footer in the language of the address. An unknown page is not a route (`dynamicParams = false`).
- **Server and client components.** Server Components render the frame and the static content. Only the controls that need state hydrate: the catalogue controls, the dialogs, the header panels, the rails and the account provider. A client component gets the strings and data that it needs as props.
- **Standalone build.** `IGAMES_STANDALONE=1 yarn build` gives the Next.js standalone output that the release package holds. `/api/health` answers `{"status":"ok"}`, and the server HTML of `/` holds the text "Casino Games", which the release checks read.
- **Site icon.** `favicon.ico`, `icon.svg` and `apple-icon.png` are the App Router icon files in `src/app/`. The framework writes their head links with a content hash, so the root layout has no `icons` metadata.

## Data flow

```text
src/content/entries/*  ──getSectionContent(section, language)──┐
src/content/entries/catalogue/*  ──getCatalogue(language)───────┼─> Server Component ─props─> client component
src/i18n/dictionaries/*  ──getDictionary(language)──────────────┘
/api/account/*  <──typed client (src/features/account/api/)── AccountProvider (browser)
```

- **Mock CMS.** Editorial text (intros, legal lines, footer links, marks, promotions, article text, provider links) is content in `src/content/entries/`. Each entry has fields that are the same in each language and fields for each language. `getSectionContent(section, language)` in `src/content/sectionContent.ts` is the data access layer. A real CMS later changes only the body of that function: it fetches the entry, checks the response at that boundary and returns the same shape.
- **Catalogue.** Games, suppliers, categories and tile pictures are entries of the same mock CMS in `src/content/entries/catalogue/`, with the picture files in `src/content/assets/games/`. Entries link to each other by ID. `getCatalogue(language)` (`src/content/catalogueLoader.ts`) checks each relation and stops the read, and so the build, on a broken link: an unknown supplier, category or picture, a repeated ID, a supplier of the filter form with no game or a category with no game. `getGameIds()` gives the IDs with no language, for the server check of a saved game.
- **Domain rules.** The catalogue types and the pure rules stay in `src/features/games/`: `types/catalogue.ts`, and `utils/` with `gameFiltering.ts` and `gameSorting.ts`. The page derives the total and the visible tiles from one filtered, ordered list, so the count and the grid cannot differ.
- **No API route for content.** The pages are prerendered at build time, when no server runs, so a Server Component calls the content layer directly. The catalogue that a client component gets as props is about 21 KB of JSON (3 KB with gzip).
- **Server only.** A unit test fails when a `'use client'` file imports a dictionary or the content layer, so the text of the other language is not in the browser bundle.
- **Private data.** Account data never comes through props or HTML. The browser reads it from the account API on demand ([Account boundaries](#account-boundaries)).

## Loading and caching

Measured on the live site with read-only requests on 18 December 2026.

| Request | Rendering | `Cache-Control` |
| --- | --- | --- |
| `/`, `/casino`, `/fi/casino`, each simple page and the Push Pots page | Prerendered | `s-maxage=31536000` (the build output; a new release replaces it) |
| The Games page with a catalogue parameter | Per request (state route) | `private, no-cache, no-store, max-age=0, must-revalidate` |
| A 404 page | Per request | `private, no-cache, no-store, max-age=0, must-revalidate` |
| `/_next/static/…` (scripts, styles, tile pictures) | Build output, content-hashed | `public, max-age=31536000, immutable` |
| `/fonts/<family>.<hash>.woff2` | `public/fonts/`, content-hashed name | `public, max-age=31536000, immutable` (`next.config.ts`) |
| `/favicon.ico` and the other icon files | Build output | `public, max-age=0, must-revalidate` |
| `/api/health` | Per request | `no-store` |
| `/api/account/…`, each answer and each refusal | Per request | `private, no-store` |

- **Query string in the cache key.** The Games page with and without parameters has the same address path. A cache in front of the server must keep the query string in its key. The release has one proxy and no CDN.
- **Tile pictures.** Each of the 21 pictures has two WebP files, 240 × 320 and 330 × 440 (quality 85), made once from the reference originals. A static import gives each a content-hashed URL. The server does no image work: the container has one shared core and 512 MB, and an image optimizer cache would be lost at each release. The record of each picture gives the size that reserves its space, and `pickPictureVariant` picks a file for a width. The first tiles of the grid load eagerly (`earlyTileCount` in `GameGrid`), the rest lazily.
- **Fonts.** The site serves the latin files of its five families itself, from `public/fonts/`, each named after its content hash, with the licence of each family. Each face has `font-display: optional` and a metric-matched Arial fallback, so a font that arrives after the first paint never moves text. Each root layout, the 404 document included, preloads each file in the order of `siteFontFiles` (`src/fonts/`). Cost: a view whose font arrives late keeps the fallback face; the next view uses the cached file. A build downloads no font.
- **In the browser.** Filters, sort and Load More work on the catalogue that the page already has, with no request, and the results on screen stay. A category, supplier or sort change adds a history entry with the History API. Load More and the open details dialog (`game=<id>`) replace the entry. Back and Forward read the address again. The category chips set `prefetch={false}`, because the page handles a chip itself.
- **Private data.** The account provider reads the session after hydration. When the answer holds an account, it reads the favourites, the rewards and the notifications. The session hint cookie only tells the header to show the avatar and the level strip with no value, in place of the guest controls, until the first answer. A slow or failed account answer never blocks the catalogue.

## Layout stability

The target for Cumulative Layout Shift is 0 at each tested width and on each connection.

- Each image, font and late part reserves its final box. The tile record gives the picture size, and the font faces cannot swap.
- The main landmark has a minimum block size of `100svh`, so the footer always starts below the first screen. The small viewport unit does not change when a phone browser bar moves.
- A slow processor can paint a part of the page before the rest of the HTML arrives. So the header navigation, the header controls, the level row, the reward box, the filter toolbar and the promotion dots take their final boxes before their later siblings arrive. The navigation starts at a fixed distance from the wordmark; the controls and the reward box keep reserved widths through `:has()` rules, so the page at rest is unchanged and an engine without `:has()` keeps the old behaviour. The widths are tokens in `src/sass/_tokens.scss`: the measured text widths of the navigation labels, Deposit, Log in, Create account, the widest sort option and the reward label, in rem, with Finnish values in one `:root:lang(fi)` rule. The controls reserve the width of the guest controls, or with the session hint the width of the controls of an account, and the navigation offset follows the same state.
- Known limits: glyph widths do not grow in proportion to the text size. At 125% text the sort field can still grow by 6.5 px in English and 3 px in Finnish when its options arrive, and the navigation can be up to 0.7 px from its place; at 200% text in Finnish up to 2.5 px.
- A decoration that may extend past its box has `data-decoration`: hidden from assistive technology, no text or control, positioned absolutely.

## Reusable components

### Design system

- **Tokens.** Every colour value is written once, in the palette `src/sass/_colors.scss`; each colour, surface and gradient token reads from it. Each reference text style has one name in `src/sass/_typography.scss`, and each spacing value one name in `src/sass/_tokens.scss`. Each gap, padding and width of the page has a `--layout-` name, exact at 402 and 1600 px. A unit test fails on a literal font, spacing, radius, line or shadow value, or a colour outside the palette, in the stylesheet of a part.
- **Focus.** One token, `--focus-ring-color`, gives the focus ring of each control. It uses the brand pink, which has a contrast of 4.27:1 or more on each page surface; the brand violet is below 3:1 on two surfaces.
- **Fonts.** The page sets `font-synthesis: none`, so a missing weight shows as a wrong weight and not as a false bold.

### Primitives

Each primitive is in `src/components/ui/` with its SCSS Module, unit tests and a gallery entry.

| Primitive | Uses on the page |
| --- | --- |
| `Button` | Deposit, Read More, Load More and dialog actions; a button or a link, with a pending state |
| `IconButton` | Header actions with a count, the phone menu button and dialog close buttons |
| `Badge` | Unread counts; nothing at 0, "99+" above 99 |
| `Avatar` | The account circle, with initials or a placeholder |
| `ProgressBar` | The XP bar of the level strip, desktop and phone |
| `NavLink` | Header navigation and the phone menu, with the current-page dot |
| `CarouselDots` | The promotion rail and the article panel |
| `Rail` | The providers panel, the category strip, the promotion rail and the article panel ([Rail](#rail)) |
| `Chip` | Category chips: a link with `aria-current` or a toggle with `aria-pressed` |
| `FilterChip` | An active filter above the results, with a separate remove button |
| `Checkbox` | Supplier filter rows |
| `Select` | Sort. Where the browser supports `appearance: base-select` (Chromium, current WebKit) the open list is styled; Firefox keeps its native list. The element stays a native select in each browser |
| `TextField` | Log in and Create account, with a password toggle, a hint and an error state |
| `Notice` | A short status or alert message |
| `Dialog` | The account dialog, game details, the filter form (`screen-then-drawer`), the favourites list and the phone menu; optional `actions`, `returnFocus` and `onEscape`; when a view removes the focused control, focus goes to the title |
| `Popover` | The Wheel, Rewards, Info centre and account panels of the header: the native popover API, with a script fallback with the same placement, dismissal and focus return for a browser without it |
| `Divider` | The lines above the licence text and the copyright line of the footer |

A composite that one feature uses stays in that feature and has a gallery entry: the game tile, the promotion panel, the article card, the provider tile, the level strip, the footer groups and the account views.

### Rail

One `Rail` serves each row that scrolls sideways. With no option a rail is one native scrolling row. The options:

- **Fade.** A fade at the end or at both ends. The `overflow` fade shows at an edge only while an item is beyond that edge by more than 1 px; it adds no padding, so the scroll range and the item positions are the same in each state. The providers panel uses it.
- **Controls.** Previous and next controls for a fine pointer, out of the tab order. `controlsReveal: 'hover'` shows them only while a mouse is over the rail. Only the category strip has them, at rest; the promotion rail, the article and the providers panel have none.
- **Mouse drag.** The promotion rail, the article and the providers panel use it. A press becomes a drag after 6 px of horizontal movement, so a normal click still reaches the link, and only the click that ends a real drag is stopped. The article can be dragged from its text; `user-select: none` applies only during a drag, so keyboard selection, touch selection and a double click on a word stay. Touch, wheel, trackpad and keyboard keep the native scroll.
- **Momentum.** At the release, the speed of the last 100 ms gives a coast that slows down with a time constant of 325 ms. A rail with slide targets glides to the target nearest to where the coast would end, in 240 to 600 ms, and a snapping rail moves one slide at most for each drag. A press, a wheel, a touch, a key or a resize stops the motion at once. With the reduced motion preference the row goes to its target with no motion. The motion runs on animation frames outside React state; its pure functions are in `src/components/ui/railMotion.ts`.
- **Autoplay.** The providers rail moves by itself, at 14 CSS px each second, for at most 5 seconds of motion each time it comes on the screen. A hover holds it; manual input or keyboard focus ends it for that appearance; with the reduced motion preference it never moves. Motion of 5 seconds or less needs no pause control under WCAG 2.2.2, so the rail has none, as in the reference. The rules are pure functions in `src/components/ui/railAutoplay.ts`, applied by `useRailAutoplay`.
- **Pagination and snapping.** `pagination` renders `CarouselDots` in the server HTML with the first slide current. `snap: 'start'` snaps each item to the start of the row. After hydration the item of the current slide has `data-current-slide` (`src/components/ui/railAttributes.ts`); the server HTML has none.
- **`keepCurrentClear`.** The item that holds `aria-current` stays clear of the fade at load, on a change of the current item and on a resize. The rail moves its own row, never the page, and not while the visitor moves the row.
- **Focus.** A focused item scrolls clear of a fade at once. A pointer press does not start that correction, so a press on a link that a fade covers in part opens the link.

### Code placement

- Routes stay thin. A feature owns its components, hooks, rules, fixtures and tests in `src/features/<feature>/`.
- A helper that one feature uses stays in that feature's `utils/`. A helper that two features use goes to `src/utils/`. Server-only code is in `src/lib/server/`, and each module starts with `import 'server-only'`.
- One implementation for each rule. The shared helpers include `joinClassNames` (class lists), `fillTemplate` and `countedText` (dictionary templates and plurals), `isRecord` (untrusted JSON), `numberedLabels` (dot names), `hasSlotContent` and `slotAttribute` (layout slots), and `decorationAttribute` and `scrollerAttribute` (`src/config/layoutAttributes.ts`).
- Module names follow [module naming](../CLAUDE.md#module-naming): an ordinary module has a lower camelCase noun name for what it owns, such as `gameFiltering.ts` with `filterGames()`.

### Component gallery

The gallery at `/gallery` shows each primitive, each composite and five foundation pages: type, spacing, colours, lines with radius and shadows, and icons. Next.js reads its route file `src/app/gallery/page.gallery.tsx` only in a build with `IGAMES_GALLERY=1`, which writes to `.next-gallery/`. So the production build has no gallery route, code or text, with no runtime switch. To add an entry, write `src/gallery/entries/<Name>Entry.tsx` that exports a `GalleryEntry`, and add one line to `galleryEntries` in `src/gallery/utils/galleryEntries.ts`.

## Responsive rules

One fluid layout serves each width from 280 to 3840 CSS px. The same components, state and reading order serve each width; no component has a device copy.

- **Fluid sizes.** `src/sass/_fluid.scss` has `fluid-length` (px) and `fluid-type` (rem, so the font size setting applies). Each passes exactly through its value at 402 px and at 1600 px and is constant outside. `fluid-type` stops the build when browser zoom would not enlarge the text.
- **Breakpoints come from the content.** `src/sass/_breakpoints.scss` holds the only list, with `media-up`, `media-down`, `container-up` and `container-down`. The tests read the compiled list with `readBreakpoints()` (`tests/helpers/breakpoints.ts`), and nothing of the list reaches the browser bundle. The tests keep their own expected layouts at fixed widths, so a wrong breakpoint cannot pass its own test.

| Breakpoint | Width | Query |
| --- | --- | --- |
| `header-compact-actions` | 600 px | window |
| `filters-drawer` | 600 px | window |
| `header-full` | 1100 px | window |
| `header-create-account` | 1250 px | window |
| `grid-3-columns`, `grid-4-columns`, `grid-5-columns` | 448, 540 and 780 px | container `game-grid` |
| `promotion-panel-full` | 480 px | container `promotion-panel` |
| `filters-sidebar` | 1044 px | content container |
| `footer-2-columns`, `footer-4-columns` | 464 and 1101 px | container `footer` |

- **Page grid.** `main` is a grid with the lines `window-start`, `content-start`, `content-end` and `window-end` (`src/sass/_layout.scss`). Each child is a column section and its own `content` query container. A rail that continues to the window edge uses `column-to-window-end`; a band from edge to edge uses `window-wide`. No width uses `100vw`, which includes the scrollbar.
- **Query containers on sections.** A container is one section, not the whole column, because an older engine can add layout containment to a container, and a fixed or absolute descendant is then placed inside it. So an overlay uses the top layer (a modal `dialog` or a popover).
- **Scrollers.** A part that is designed to scroll sideways has `data-scroller` and `overflow-x: auto`. The width sweep accepts content outside the window only there. No fault is hidden with `overflow: hidden`.
- **Above 1600 px.** The content column stays 1280 px wide and the margins grow. The header, the level row, the page background and the promotion rail extend with the window. A proportional scale of the whole page was measured and refused: with the root font size bound to the window width, some zoom steps did not enlarge the text.
- **Header.** Each page shows the navigation row. From `header-full` (1100 px) it has the wordmark, four page links and all actions; from `header-compact-actions` (600 px) it has Deposit, Log in (or My account for a signed-in visitor) and Menu; below, only Menu, as in the 402 px frame. Create account joins Log in in the row from `header-create-account` (1250 px), where both fit; below it, Create account is in the menu and in the Log in dialog. The menu is one drawer from the end side with the same content at each width; for a visitor with no account, Log in and Create account are at its top. Only the Games page adds the level strip below the row, and only for a signed-in account.
- **Filter form.** One supplier and sort form has three presentations, chosen by CSS so that the server HTML is right at each width: a sheet that fills the usable screen on the narrowest windows, a drawer from `filters-drawer`, and the permanent sidebar from `filters-sidebar`, where the supplier controls and five readable cards fit together. In the sheet and the drawer the sort control is in the toolbar beside the Filters button, and each checked supplier shows as a chip above the results. A change applies at once. A resize keeps the selections, the sort order, the loaded results and the place in the list; when the sidebar comes, the dialog closes and focus moves to the same control in the sidebar. Only a resize that changes the width can move the page to keep the place: a phone browser sends a resize when its bars collapse during a scroll, and that resize changes only the height, so the page is never moved then. A modal never opens by itself.
- **Game grid.** Two columns below 448 px of grid width, three from 448 px, four from 540 px and five from 780 px. The count never goes down while the window grows. With an overlay scrollbar the changes are at window widths of 483, 578, 827 and 1100 px (the sidebar comes, five columns stay). Two columns at 402 px give tiles near the reference tile width; three columns keep the card between 133 and 163 px. Load More stays at 20, so in the three-column range a step can end on a short row.
- **Sidebar.** From 1044 px of content (a 1100 px window) the sidebar starts at 224 px with a 24 px gap and grows to 271.21 px and 40 px at 1280 px of content, so the page at 1600 px matches the reference.
- **Promotion panels.** From 480 px of panel width (`promotion-panel-full`) a panel is the reference panel, with the art behind the text. A narrower panel keeps the text sizes: its art fills the panel height at the end side, and the label, the title and the body stand on an ink block from the top start corner that fades out at its end and its foot. The panel grows with a longer text. A narrow title wraps at 7.2em, a Finnish one at 9em, which holds the longest title word whole at normal text size.
- **Article.** Each text block of a card starts at the start padding of the card and is at most 720 px wide (`--size-article-intro`). Open, the Read More text continues the intro, and one centred Read less follows the last paragraph; the summary moves with CSS `order` only, so the native `details` element still works with no script. The row is as tall as the current card only: after hydration each other card is 1 px tall, and before hydration the first card is the measure, so the hydration moves nothing. Each card stops the snapping (`scroll-snap-stop: always`), so a swipe moves one card, and each card keeps its open or closed state.
- **Footer.** The columns are a CSS grid in reading order. From 1101 px of footer width four columns of 1.6, 1, 1 and 1 parts with 48 px gaps (395, 247, 247 and 247 px at 1600 px); from 464 px two columns, two by two in reading order; below, one column. The breakpoints are in px, so at 200% text the columns stay and the labels wrap.
- **Backdrops.** The page texture and the footer brush keep their reference size from 1600 px and scale with the window below it. Each is one decoration layer that crops only at the window edges.

## Localization

- **The address is the language.** English is at `/` and Finnish is the same path after `/fi`, such as `/casino` and `/fi/casino`. The server renders each address in its language and sets `lang` on the root element. Nothing in the browser stores the language. `src/i18n/languageAddress.ts` gives the language of a path and the path of a page in a language; never build a language path by hand.
- **Two kinds of text.** Interface text is in the dictionaries `src/i18n/dictionaries/<language>.ts`, grouped by feature; the type of the Finnish dictionary refuses a missing key. Editorial text is content ([Data flow](#data-flow)). Product, game and supplier names and the brand stay the same in each language. A category name has one value for each language in the catalogue entries.
- **Proxy rules.**
  - An English address is served from the `/en` segment by a rewrite, so `/` answers 200 with no redirect. `/en` and `/en/...` redirect with 308 to the address without `/en`.
  - A typed visit to `/` with the Finnish choice in the cookie goes to `/fi` with 307 and `Cache-Control: private, no-store`.
  - The proxy owns two request headers and removes a client copy of each: a rewrite marker with a value that is new in each server process (with `HOSTNAME=127.0.0.1` the rewritten request passes the proxy a second time), and the language of the 404 page.
  - The proxy also runs for each `/fi/...` address with a dot, so its 404 page is Finnish.
- **Language cookie.** `igames-language` holds `en` or `fi` and only remembers the last choice for a later first visit to `/`. It is not HttpOnly, because the switch writes it at the click. Without JavaScript the proxy writes it on a click on a link of the site.
- **The switch.** `LanguageSwitch` in the footer is a list of normal links. With JavaScript a click keeps the query string and the hash, does not scroll and keeps the focus on the chosen language, so the filters, the sort order and the loaded results stay. Without JavaScript the links are prerendered and cannot know the query string.
- **Repeated slashes.** The live proxy merges repeated slashes before a request reaches the server, and a browser reads a path that starts with `//` as another site. So the address of the other language always starts with one slash, and an inline script in each root document merges repeated slashes in the address bar before the router starts.

## Account boundaries

[Authentication](auth.md) gives the full design. The boundaries:

- The public pages hold no account value. A guest and a visitor with an account get the same prerendered HTML.
- **Signed-out and signed-in states (18 December 2026).** The header no longer shows a guest preview with the sample values of the reference. A visitor with no account sees Log in and Create account and no account value; a signed-in visitor sees the initials and the saved data of the account, with Profile, Favourites and Log out. The sample values looked like the data of an account that nobody had, and the live site has accounts on. One shared session state drives both states, and the session hint keeps the first paint of a signed-in visitor free of guest controls. Known limit: a hint that outlives its session moves the header one time when the check answers.
- Private data lives only in the state of `AccountProvider` in the browser, never in Web Storage, and comes only from `/api/account/` answers with `private, no-store`.
- Server code of the accounts is in `src/lib/server/` and `src/app/api/account/`. A server with accounts off loads no database module and reads no data file.
- Each private request checks the signed token, its end time and its session row on the server, also when the interface hides the action.

## Accessibility

- Each part uses the HTML element that matches its meaning: landmarks, one level-one heading on each page, heading levels in order, lists, native buttons, links and form controls. ARIA is used only where no native element gives the role or the state.
- Each control has an accessible name, and each change that sight shows is also announced.
- **Contrast follows the reference.** A text colour that the reference gives stays as drawn, also below 4.5:1. The accessibility check lists each such case with its measured ratio, and any other contrast failure fails the check ([verification](verification.md#accessibility)). A colour that the reference does not give, such as the focus ring, meets the target.
- Motion respects the reduced motion preference.

## Catalogue data

- 73 games. The first 20 tiles are the reference tiles in the reference order. Records 21 to 73 are demo data: Golden Tsar (a hidden tile of the reference), then repeats of the 21 supplied pictures.
- A repeat is named after its first record with its number, "Sweet Bonanza 1000 (2)", ID `sweet-bonanza-1000-2`, and the tile draws the number over the art. A repeat keeps the supplier of its picture, except 13 repeats of Red Tiger pictures that go to the 13 suppliers of the filter form with no game in the reference, so each supplier filter shows a game.
- Each game has a fixed demo date in 2026 for Newest; no function reads the clock. One table gives the categories of each game, so each category chip selects a non-empty subset.
- The sort orders are Recommended (the reference order), A–Z, Z–A and Newest. A–Z uses one rule with no locale, the same in each browser and language: case and the apostrophe are ignored, numbers compare by value, and the base name comes before the repeat number. Equal values keep the Recommended order.
- Novomatic is a provider mark with no supplier row: `inFilterForm: false` and no game.
