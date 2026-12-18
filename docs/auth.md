# Authentication and browser storage

## Intended demonstration

Open the catalogue in a fresh browser without a login wall. AP and the progress strip are sample visuals until a verified session exists. The account menu identifies this as a preview. Allow a visitor to create a disposable pseudonymous account, sign in, save a game from its details, reload, find it under Favourites, and sign out. No email, payment data, personal profile or external account is needed. Use synthetic data for tests and offer demo deletion or a documented short retention period.

The visible word is "favourites"; documents and code can say saved games. The page has three states. A guest sees the sample visuals of the reference. The seeded demo account is created one time with the reference values: the initials AP, Level 7, 82%, NEXT 10 FS, two unread rewards, two unread notifications and some favourites. A new registration uses the initials of its alias and starts at Level 0 with 0%, no rewards, no unread items and no favourites. An account stores its alias, its password hash, its favourites, its sessions, a small set of display values (level, progress, next reward and the two lists) and its read marks for rewards and notifications. The display values are fixed when the account is created. No logic changes them: there is no progression, no reward service and no profile editor. The form has two fields, alias and password, and tells the visitor not to use a real password. It has no "Forgot password" link. Profile is a read-only view of the alias and the level.

## Implementation proposal

Use the [Next.js authentication guide](https://nextjs.org/docs/app/guides/authentication) and a supported library. The preferred fit is [Auth.js with explicit JWT sessions](https://authjs.dev/concepts/session-strategies) and [Credentials](https://authjs.dev/getting-started/authentication/credentials) because the project specifically wants the JWT as the session credential. Auth.js [recommends Better Auth for most new projects](https://github.com/nextauthjs/next-auth). Check stable compatibility and security support against the selected Next.js version before installation. If choosing another library, verify that it actually provides JWT sessions. A separate API-token plugin or signed session cache alone does not establish that.

One Next.js Node runtime handles the whole flow. A local SQLite file on a private persistent volume is sufficient for a single-instance demo. The file stores account IDs, normalized unique aliases, password hashes, saved game pairs, the display values and read marks of each account, and revocable session IDs with expiry. Neither a database server nor another package is needed. Keep data outside public and outside the image. Document migrations, schema constraints, backup, expiry and reset. Use a composite unique key for saved game pairs. Only the server derives the account ID.

1. **Register and sign in.** Use an accessible dialog. Ask for an alias and a password, and tell the visitor to use a throwaway value. Validate lengths and accepted fields on the server. Apply rate limits to registration and login, use generic failure messages and limit duplicate creation. Use a maintained password hasher with unique salts and [OWASP Argon2id guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Never log or store plaintext. Credentials providers need an explicit lookup and verification step.
2. **Issue a session.** Use library-managed JWT protection with a server-only secret, minimal opaque subject and random session identifier. Give every login a fresh identifier. Define a short lifetime and server-enforced absolute expiry. Use the library's verified decoding path. Confirm integrity, expiration, expected token type and configured constraints. Avoid exposing token or private claims through session callbacks, HTML, URL, JS or logs. For Auth.js, explain its encrypted JWT format accurately.
3. **Transport.** In production require an HTTPS-only, host-only, HttpOnly cookie. Prefer the `__Host-` prefix with Path=/, Secure and no Domain attribute. Explicit SameSite=Lax is a starting point for this same-origin app. Match cookie expiry to server policy. Test actual production headers. Keep the cookie off sibling subdomains. Use HTTPS locally when testing production cookie behavior.
4. **Authorize.** Centralize a server-only session check including active session membership, user and expiry. Check again at every private read and mutation, even when UI hides the action. Validate the selected game ID against the catalogue. Use idempotent save/remove operations, safe errors and rollback on failure. Reject anonymous requests with 401 and forbidden actions with 403 as applicable. Avoid cache reuse for private responses.
5. **Protect writes.** Apply library CSRF protections for auth routes and explicit same-origin checks plus appropriate anti-CSRF tokens on custom cookie-authenticated mutations. Reject unexpected origins, including sibling subdomains, and never mutate on GET. Configure the reverse proxy's trusted host and scheme carefully. Limit request size and avoid unsafe markup or redirects.
6. **Sign out.** Revoke this login's server-side session identifier and expire the matching cookie. Invalidate private client state, recheck status on tab focus and notify other tabs without sharing credentials. A captured JWT should fail after logout, even before its expiry. Verify this against controlled test fixtures. Explain that this revocation check adds server state.
7. **Continue an interrupted save.** A guest who selects "Save to favourites" signs in or registers in a view of the same dialog, with no navigation and no reload, so the filters, sort order, loaded results, language, scroll position and open details stay. Only one dialog is open at a time. The waiting save is one game ID in page memory, never in Web Storage or the URL. It stays while the visitor changes between the two forms or corrects an error. Cancel, Escape, logout and expiry discard it. It runs one time, only after the server confirms the new session, and only for the sign-in that started from Save. Save means "put this game in the list" and remove is a separate request, so a double click or a retry cannot make a duplicate or remove the game. Show success only after the server confirms the save. If the save fails, keep the session and offer Retry for that game. Ignore a response that arrives after logout or that belongs to an earlier session. A sign-in of another account in another tab does not use the waiting save.
8. **Switch accounts on.** One server-side setting tells if accounts are on. When it is off, the page shows no save control and no sign-in action, and the account UI stays a guest preview. Production keeps it off until the owner approves the secret, the storage, the backups and the restoration. With accounts off, the account requests refuse registration, sign-in and each write.
9. **Limit open registration.** The site is public, so each visitor can register. The production plan sets a limit on the number of accounts, rate limits that use the client address from the proxy, a hash cost that fits one CPU and 512 MB, an alias rule that refuses an email address, and a retention period or account deletion.
10. **Seed the demo account.** The server creates the seeded demo account one time, at start, only when it is absent, from a runtime secret that holds the alias and a password hash. The password is never in the repository, in a log or in plain form on the server. A deployment does not overwrite the account, so its favourites and read marks stay. Tests use their own seeded account with synthetic credentials.
11. **Show the right account from the first paint.** The public page stays prerendered with the guest sample. A marker with no secret tells the page that a session can exist. The page then shows a placeholder of the same size until the session check ends: not the guest sample as the account, and never another account. An expired session shows the guest preview.

## Account server

The server half of the accounts is built. The page has no account interface yet: the dialog, the account menu, the save control and the favourites view are the work of the page. The [decisions](decisions.md) of 18 December 2026 record where the server differs from the proposal above: own route handlers with a signed JWT, scrypt instead of Argon2id, and the built-in `node:sqlite`.

Code: the routes in `src/app/api/account/`, the server modules in `src/lib/server/` (each starts with `import 'server-only'`), the start hook in `src/instrumentation.ts`, and the shared contract and the typed client for the page in `src/features/account/api/`. A search of the built browser files finds no text of the server modules.

### Settings

| Setting | Value |
| --- | --- |
| `IGAMES_ACCOUNTS` | `on` turns accounts on. No value or `off` keeps them off. Each other value keeps them off. |
| `AUTH_SECRET` | The signing key: base64 of at least 32 random bytes, for example `openssl rand -base64 32`. Server only. |
| `IGAMES_DATA_DIR` | An absolute path of a folder that exists and that the server can write. Production: `/data`. |
| `IGAMES_PUBLIC_ORIGIN` | The origin of the site, such as `https://example.test`. Each write must come from it. An `http` origin is accepted only on `localhost`, `127.0.0.1` or `[::1]`. |
| `IGAMES_DEMO_ACCOUNT_ALIAS` | Optional. The alias of the seeded demo account. |
| `IGAMES_DEMO_ACCOUNT_PASSWORD_HASH` | Optional. Its password hash from `yarn -s account:hash-password`. Without a valid alias and hash, no demo account is made and accounts stay on. |

Off means off. With accounts off, the session read answers `{"accounts":"off","account":null}`, each other account request gets `accounts_off` (503), and the server loads no database module, makes no file and reads no file in the data folder. A bad setting never stops the server: accounts stay off and one log line gives the reason, such as `[accounts] accounts off: secret_too_short`, with no value. Production keeps accounts off until the owner approves the secret, the storage and the backups.

### Run with accounts on

1. Make a data folder, for example `mkdir -p /tmp/igames-data`.
2. Start the server with the settings, for example `IGAMES_ACCOUNTS=on AUTH_SECRET="$(openssl rand -base64 32)" IGAMES_DATA_DIR=/tmp/igames-data IGAMES_PUBLIC_ORIGIN=http://localhost:3210 yarn dev`.
3. The log shows `[accounts] accounts on`. The cookie on a local `http` origin is `igames-session`, with no Secure.
4. To seed a demo account, run `yarn -s account:hash-password`, type a throwaway password two times at the hidden prompt, and set the printed hash and an alias in the two demo settings. The script takes no argument and prints only the hash; it also reads a password sent on standard input.
5. Remove the data folder to start again with no account.

### API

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

### Rules

- **Alias.** 3 to 20 characters of `a-z`, `0-9`, `-` and `_`, stored in lower case. An alias with `@` is refused, so an email address cannot be one. `alias_taken` tells that an alias exists; the registration limit below is the control for this.
- **Password.** 8 to 128 code points after NFKC. A sign-in failure has one message for a wrong alias and a wrong password, and both do the same hash work.
- **Session.** Seven days, at most ten sessions for each account (the oldest is removed), a new session ID at each sign-in. Each private request checks the token, its end time and its row in the session list.
- **Limits.** 200 registered accounts; the demo account does not count. Three registrations for each address in an hour. Five failed sign-ins or deletions for each address and alias, and twenty for each address, in ten minutes; a correct sign-in clears the count of its address and alias.
- **Client address.** The right-most entry of `X-Forwarded-For`, which the one proxy in front of the server adds. A request with no valid entry shares one bucket. A CDN or a second proxy in front changes this rule.
- **Retention.** An account with no sign-in for 30 days is deleted, except the demo account. The demo account cannot be deleted through the API. A check runs at start and each hour.
- **Logs.** Only fixed lines with a reason code. No alias, password, hash, token, session ID or secret is in a log line, an answer or an error.

### Still owed by the page

- The dialog with the two forms, the account menu, the save control, the favourites view, the read marks and the placeholder of the first paint (steps 1, 7 and 11 of the proposal). The page reads `hasAccountSessionHint(document.cookie)` for the placeholder and then `readAccountSession()`.
- A check of the session on tab focus and a message to other tabs after sign-out (step 6).
- The page hides each account control when the session read answers `accounts: "off"`.

## What to demonstrate

| Mechanism | Appropriate use on this page | Proof |
| --- | --- | --- |
| Session cookie | Browser stores the session from Set-Cookie and automatically adds Cookie to eligible requests. | Observe attributes and header presence with values redacted. A private action works with the session and fails without it. |
| Language cookie | The address is the source of the language: an address without `/fi` is English and an address under `/fi` is Finnish, such as `/casino` and `/fi/casino`. A non-sensitive cookie remembers the last choice only for a later first visit to `/`. | Open `/fi` with no cookie and get Finnish. Choose English in the switch and stay in English. Reload and open another same-origin tab. Test blocked cookies and an invalid cookie value. |
| localStorage | No use on this page, because the language is in the address. Never put the session, account data or the language there. | Use the page as a guest and as a signed-in visitor, then confirm that localStorage is empty. |
| sessionStorage | Per-tab convenience such as an unsubmitted mobile supplier-filter draft, cleared on apply or reset. | Reload the same tab, then open a fresh independent tab. Confirm draft isolation. |
| URL and React state | Shareable applied filters and sort in URL where useful. Dialog, focus and transient hover state in memory. | Back, forward, reload and reset preserve predictable state. |

No JWT, login identifier for authentication, password or privileged decision belongs in Web Storage. Same-origin scripts can read it. Sending its contents would require explicit code, often with Authorization: Bearer, and the local read itself makes no network request. Cookies do not inherently encrypt data. TLS protects transport. HttpOnly limits JavaScript reads while malicious code may still issue requests. SameSite is one part of CSRF protection. A signed JWT can be readable. JWE adds confidentiality. An opaque session ID normally refers to server state.

References for implementation and review include [MDN cookies](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies), [Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API), [JWT terminology](https://www.rfc-editor.org/rfc/rfc7519) and [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).
