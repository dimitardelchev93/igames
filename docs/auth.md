# Authentication and browser storage

## What the demo does

A visitor opens the catalogue with no login wall. With accounts on, a visitor can create a disposable pseudonymous account, sign in, save a game from its details, reload, find it under Favourites and sign out. No email, payment data, personal profile or external account is used. The visible word is "favourites"; the code says saved games or favourites.

The page has three account states:

- **Guest.** The header shows Log in and Create account: in the row from 600 px and at the top of the phone menu. It shows no avatar, no level strip, no unread count and no sample value.
- **Seeded demo account.** Created one time with the reference values: the initials AP, Level 7, 82%, NEXT 10 FS, two unread rewards, two unread notifications and three favourites.
- **New registration.** The initials of its alias, Level 0, 0%, no rewards, no unread items and no favourites.

An account stores its alias, its password hash, its favourites, its sessions, its display values (level, progress, next reward and the two item lists) and its read marks. The display values are fixed when the account is created: there is no progression, no reward service and no profile editor. The form has two fields, alias and password, and tells the visitor not to use a real password. It has no "Forgot password" link.

## Live availability

This section gives one dated reading of the live site, https://igames.livingthreadstudios.com/, made with read-only GET requests. The state can change with an administrator step; read `GET /api/account/session` again to know it.

On 18 December 2026 at 16:26 (EET), on revision `f6cccf2`, accounts were on:

- `GET /api/account/session` with no cookie answered 200 `{"accounts":"on","account":null}` with `Cache-Control: private, no-store` and set no cookie.
- So a visitor sees Log in and Create account in the header, and the game details offer "Save to favourites".

Earlier the same day the live site answered `{"accounts":"off","account":null}`, and each other account request answered 503 `accounts_off`.

[Run with accounts on](#run-with-accounts-on) gives the local setup. Turning accounts on in production is an administrator step with its own checks ([Accounts](../infra/README.md#accounts)).

## Design

The account API is a set of JSON route handlers in `src/app/api/account/` over server-only modules in `src/lib/server/` (each starts with `import 'server-only'`). The start hook is `src/instrumentation.ts`. The shared contract and the typed client for the page are in `src/features/account/api/`. A search of the built browser files finds no text of the server modules. The API has no sign-in page, no provider and no redirect, so an authentication framework would add code that the demo does not use; with own handlers each check is in code that the tests reach.

- **Token.** A JWT signed with HS256 and `AUTH_SECRET` through `jose`. Type `igames-session+jwt`, issuer and audience `igames`, an opaque account ID as the subject and a random session ID. It holds no private claim, so it is signed and not encrypted.
- **Revocation.** The server keeps the SHA-256 of each session ID in a session row. A token is valid only while its row exists, so a sign-out stops a captured token before its end time. This check adds server state to each private request.
- **Cookies.** An `https` origin gives `__Host-igames-session` with `Secure`. A loopback `http` origin (`localhost`, `127.0.0.1`, `[::1]`) gives `igames-session` with no `Secure`, for a local run. Each other `http` origin turns accounts off with the reason `origin_insecure_http`. Each session cookie is `HttpOnly`, `Path=/`, `SameSite=Lax`, host-only and seven days long. The hint cookie `igames-session-hint=1` has no secret and no `HttpOnly`, so the page can hold its guest values before the session read.
- **Writes.** Each write needs the header `X-IGames-Request: 1`, a `Sec-Fetch-Site` of `same-origin` when the browser sends one, and an `Origin` equal to `IGAMES_PUBLIC_ORIGIN`. The custom header and Fetch Metadata are the primary defence for a JSON API; the Origin check is the fallback for an older browser. No GET changes data.
- **Password hash.** scrypt from `node:crypto` at N = 2^16, r = 8, p = 2, with a 16-byte random salt and a 32-byte key in PHC form (`$scrypt$ln=16,r=8,p=2$<salt>$<key>`). This is the OWASP alternative of equal cost, and it needs no native package; Argon2id would need one. An unknown alias is checked against a hash of the same cost, so the time of an answer does not tell whether the alias exists. At most two hashes run and eight wait; the next request gets `server_busy` with `Retry-After: 2`. Measured on one CPU core with the built server: one hash takes 0.5 to 0.7 s, ten queued sign-ins end within 4.8 s, and the peak memory is 221 MiB of the 512 MiB limit.
- **Database.** One SQLite file, `igames.sqlite`, opened with the built-in `node:sqlite` of Node.js 22 in WAL mode, behind one module. STRICT tables, foreign keys that delete the rows of a deleted account, and add-only migrations in one transaction with a version table; a file of a newer release is left as it is. A backup with the SQLite backup function is made before each migration and each day, and the newest seven stay in `backups/`. The files have mode 0600. One writer in one container needs no database server.

## Settings

| Setting | Value |
| --- | --- |
| `IGAMES_ACCOUNTS` | `on` turns accounts on. No value or `off` keeps them off. Each other value keeps them off. |
| `AUTH_SECRET` | The signing key: base64 of at least 32 random bytes, for example `openssl rand -base64 32`. Server only. |
| `IGAMES_DATA_DIR` | An absolute path of a folder that exists and that the server can write. Production: `/data`. |
| `IGAMES_PUBLIC_ORIGIN` | The origin of the site, such as `https://example.test`. Each write must come from it. An `http` origin is accepted only on `localhost`, `127.0.0.1` or `[::1]`. |
| `IGAMES_DEMO_ACCOUNT_ALIAS` | Optional. The alias of the seeded demo account. |
| `IGAMES_DEMO_ACCOUNT_PASSWORD_HASH` | Optional. Its password hash from `yarn -s account:hash-password`. Without a valid alias and hash, no demo account is made and accounts stay on. |

The seeded demo account is made at the first start with accounts on, so the two demo settings must be there at that start: before it, a visitor can register the alias. When a registered account already has the alias, the server makes no demo account, leaves that account unchanged and logs the warning `demo account: alias_taken`. No setting changes the password of the seeded demo account or resets it: once the account exists, a changed demo setting is ignored and the log says `demo account: present`.

Off means off. With accounts off, the session read answers `{"accounts":"off","account":null}`, each other account request gets `accounts_off` (503), and the server loads no database module, makes no file and reads no file in the data folder. A bad setting never stops the server: accounts stay off and one log line gives the reason, such as `[accounts] accounts off: secret_too_short`, with no value.

## Run with accounts on

1. Make a data folder, for example `mkdir -p /tmp/igames-data`.
2. Start the server with the settings, for example `IGAMES_ACCOUNTS=on AUTH_SECRET="$(openssl rand -base64 32)" IGAMES_DATA_DIR=/tmp/igames-data IGAMES_PUBLIC_ORIGIN=http://localhost:3210 yarn dev`.
3. The log shows `[accounts] accounts on`. The cookie on a local `http` origin is `igames-session`, with no Secure.
4. To seed a demo account, run `yarn -s account:hash-password`, type a throwaway password two times at the hidden prompt, and set the printed hash and an alias in the two demo settings. The script takes no argument and prints only the hash; it also reads a password sent on standard input.
5. Remove the data folder to start again with no account.

## API

Each address starts with `/api/account`. A write sends JSON, at most 4 KiB, with exactly the fields in the table, and the header `X-IGames-Request: 1`. A private request needs the session cookie.

| Method and path | Request | Answer |
| --- | --- | --- |
| `GET /session` | — | 200 `{"accounts":"on"\|"off","account":<summary>\|null}`. Clears a cookie that is not valid. |
| `POST /register` | `{"alias","password"}` | 201 `{"account":<summary>}` and the cookies |
| `POST /sign-in` | `{"alias","password"}` | 200 `{"account":<summary>}` and new cookies |
| `POST /sign-out` | — | 204, the session row removed and the cookies cleared |
| `POST /delete` | `{"password"}` | 204, the account and its data removed and the cookies cleared |
| `GET /favourites` | — | 200 `{"gameIds":[...]}`, the newest first |
| `PUT /favourites/{gameId}` | — | 204. A second save changes nothing. |
| `DELETE /favourites/{gameId}` | — | 204. A second removal changes nothing. |
| `GET /rewards`, `GET /notifications` | — | 200 `{"items":[{"id","read"}]}` |
| `PUT /rewards/{itemId}/read`, `PUT /notifications/{itemId}/read` | — | 204 |

The summary is `{"alias","initials","level","progressPercent","nextRewardFreeSpins","unreadRewards","unreadNotifications"}`. The seeded demo account has the initials AP, level 7, 82%, 10 free spins, the rewards `welcome-free-spins` and `level-up-bonus`, the notifications `new-games` and `favourites-tip`, and three favourites. A new account starts at level 0. Its initials are the first letters of the first two parts of its alias, such as LS for `lucky-star`, or its first two letters, such as PL for `player7`.

A refusal is `{"error":{"code","message"}}`. The codes: `invalid_request` 400, `unknown_game` 400, `invalid_credentials` 401, `unauthenticated` 401, `forbidden_origin` 403, `demo_account_protected` 403, `not_found` 404, `alias_taken` 409, `payload_too_large` 413, `unsupported_media_type` 415, `rate_limited` 429 with `Retry-After`, `internal_error` 500, `accounts_off` 503, `registration_closed` 503 and `server_busy` 503 with `Retry-After`. The typed client adds `network_error` and `unexpected_response`, with the status 0 for no answer.

## Rules

- **Alias.** 3 to 20 characters of `a-z`, `0-9`, `-` and `_`, stored in lower case. An alias with `@` is refused, so an email address cannot be one. `alias_taken` tells that an alias exists; the registration limit below is the control for this.
- **Password.** 8 to 128 code points after NFKC. A sign-in failure has one message for a wrong alias and a wrong password, and both do the same hash work.
- **Session.** Seven days, at most ten sessions for each account (the oldest is removed), a new session ID at each sign-in. Each private request checks the token, its end time and its row in the session list. A token with an issue time more than 5 seconds in the future, or with a life longer than one session plus those 5 seconds, is refused like any other invalid token. So a later release that makes the session shorter ends each older, longer token at once. A server clock that steps back by more than 5 seconds refuses the tokens issued in that interval until the clock passes them; the visitor signs in again, and the session list is not harmed.
- **Limits.** 200 registered accounts; the demo account does not count. Three registrations for each address in an hour. Five failed sign-ins or deletions for each address and alias, and twenty for each address, in ten minutes; a correct sign-in clears the count of its address and alias. A try counts in the same step as its check, before the hash work, so parallel requests cannot pass the check together; the count gives back a try whose password was correct or whose hash did not run because the queue was full.
- **Client address.** The right-most entry of `X-Forwarded-For`, which the one proxy in front of the server adds. A request with no valid entry shares one bucket. A CDN or a second proxy in front changes this rule.
- **Retention.** An account with no sign-in for 30 days is deleted, except the demo account. The demo account cannot be deleted through the API. A check runs at start and each hour.
- **Logs.** Only fixed lines with a reason code. No alias, password, hash, token, session ID or secret is in a log line, an answer or an error.

## The page

- **One state for each page.** The language layout holds `SiteAccountProvider` (`src/app/[lang]/SiteAccountProvider.tsx`): the account provider of `src/features/account/` and a bridge that gives the header its display. The state is `unknown`, `checking`, `off`, `guest` or `account`. Private data lives only in this state, never in Web Storage. Each session change starts a new generation and cancels the open requests, so an answer of an older generation changes nothing: an old answer after a sign-out cannot show private data again.
- **First paint.** The pages stay prerendered with the guest controls, and no account value is in their HTML. A small script in the document head reads only whether `igames-session-hint` exists and then sets `data-account-checking` on the root before the first paint. The header then shows the avatar and, on the Games page, the level strip in their reserved boxes with no value, in place of Log in and Create account, until the first session check ends; the provider removes the attribute. A visitor with no hint sees Log in and Create account at once. Known limit: a hint that outlives its session (the server ended the session early) shows the reserved avatar and strip first, and the guest controls replace them when the check answers, so that one case moves the page.
- **Accounts off and outage.** The live site has accounts on. When the session read answers `accounts: "off"`, the header keeps the place of Log in and Create account empty and shows no account control, no level strip, no save control and no gate. When the server cannot be reached, a short note "Account unavailable" and Retry take the place of Log in.
- **Log in and Create account.** One centre dialog with two views; a text line below the fields changes the view and keeps the typed values. The form checks the alias and the password of the contract before a request, names the first problem at its field and moves focus there. A refusal of the server gives one message: a wrong alias or password, the minutes to wait from `Retry-After`, a taken alias, registration closed, a busy server or a network fault. A second press while a request runs sends nothing. After a registration, a short view says "Account created" with the alias and the 30-day retention, and Continue closes it.
- **Save to favourites.** The game details of the Games page have the save control. A guest who saves sees "Sign in to save <game>" in the same dialog, with the Log in form at once. After a sign-in or a registration in that view, the game is saved one time and the details come back with the result. Back and Escape return to the details and discard the waiting save; a close, another game or a session change from elsewhere discards it too. The waiting save lives only in memory. "Saved to favourites" shows only after the server confirmed the save; a failed save keeps the visitor signed in and offers Retry. A save that the server confirmed while the list was loading stays when the older list answer arrives.
- **Favourites.** The account panel and the "My account" view of the phone menu have Profile, Favourites and a full-width Log out. On the Games page, Favourites opens a centre dialog with the saved games; a row opens the details of its game, and a button removes it. On another page, Favourites leads to the Games page, which opens the list.
- **Read marks.** Opening the rewards or the notifications list of a signed-in account marks its unread items as read on the server and sets the count to 0.
- **Sign-out and other tabs.** Log out shows the guest controls at once, closes the account panel with focus on Log in, and then calls the API. A sign-in, a registration or a sign-out tells the other tabs of the site through a `BroadcastChannel`, and each tab checks the session again. A tab also checks it on focus, when it becomes visible and when the network returns, at most every two seconds, so an expired session shows the guest controls. When the answer of a sign-out is lost, a session check decides: a guest confirms the sign-out, and a session that still exists gives "Log out again"; no answer of that time shows the account again. A page that goes into the back-forward cache hides the account values when it leaves and checks the session when Back or Forward shows it again. No engine restored a page from that cache in the local Playwright runs, so unit tests prove this rule, and the browser tests prove only Back and Forward without that cache.
- **Gate.** With accounts on, Deposit, Banking and Profile show a guest one notice and one Log in button below the heading, and the sign-in dialog opens one time on the visit. After it closes, focus is on that button. The gate is a display rule, not a protection: those pages hold no private data. The gate is in the slot of the simple page, below the centred heading, so the heading does not move when the gate appears after the session check. With accounts off, and for a signed-in visitor, the pages are as they were.
- **No delete control.** The page has no control to delete an account. An account with no sign-in for 30 days is deleted (see Retention); the API keeps its delete request.
- **Tests.** The browser tests of `tests/e2e/accounts/` run on a second server of the same build with accounts on: a key that each run makes, a new data folder for each start, and a seeded demo account with a synthetic test password (`tests/helpers/accountsServer.ts`). Each test sends its own documentation address in `X-Forwarded-For`, so the limits of one test do not reach another. Every other browser test runs on the default server, where accounts are off as in production; `tests/e2e/accounts-off.spec.ts` checks that state.

## What to demonstrate

| Mechanism | Appropriate use on this page | Proof |
| --- | --- | --- |
| Session cookie | The browser stores the session from `Set-Cookie` and adds it to each request of the site. The hint cookie tells the page only that a session can exist. | Observe the attributes and the header with the values redacted. A private action works with the session and fails without it. |
| Language cookie | The address is the source of the language: an address without `/fi` is English and an address under `/fi` is Finnish, such as `/casino` and `/fi/casino`. A non-sensitive cookie remembers the last choice only for a later first visit to `/`. | Open `/fi` with no cookie and get Finnish. Choose English in the switch and stay in English. Reload and open another same-origin tab. Test blocked cookies and an invalid cookie value. |
| localStorage | No use on this page, because the language is in the address. Never put the session, account data or the language there. | Use the page as a guest and as a signed-in visitor, then confirm that localStorage is empty. |
| sessionStorage | No use. A filter change applies at once, so the page keeps no draft. | Use the page as a guest and as a signed-in visitor, then confirm that sessionStorage is empty. |
| URL and React state | The category, the suppliers, the sort order, the loaded count and the open game details are in the address. Dialogs, focus, the waiting save and private data are in memory. | Back, Forward, reload and a language change keep the catalogue state. |

No JWT, login identifier for authentication, password or privileged decision belongs in Web Storage. Same-origin scripts can read it. Sending its contents would require explicit code, often with Authorization: Bearer, and the local read itself makes no network request. Cookies do not inherently encrypt data. TLS protects transport. HttpOnly limits JavaScript reads while malicious code may still issue requests. SameSite is one part of CSRF protection. A signed JWT can be readable. JWE adds confidentiality. An opaque session ID normally refers to server state.

## Limitations

- Accounts are a demo and hold no real value: no balance, no reward, no progression.
- No email, no password reset and no profile editor. A forgotten password means a new account; an account with no sign-in for 30 days is deleted.
- One server instance. The rate limits and the hash queue live in the memory of that process, and the client address rule assumes one proxy in front of the server.
- The backups are on the same disk as the database. They protect against a bad migration or a damaged file, not against the loss of the server.
- No engine restored a page from the back-forward cache in the local browser runs, so unit tests prove the rule for that cache.

## References

References for implementation and review include [MDN cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies), [Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API), [JWT terminology](https://www.rfc-editor.org/rfc/rfc7519) and [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).
