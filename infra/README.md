# Publishing igames

The repository runs the release workflow (`deploy.yml`) on pushes to main and manual dispatches on main. The owner authorized automatic publication of verified main updates on 17 December 2026. A local commit alone does not publish. Keep sensitive input, reference originals and private coordination outside Git. Only push assets cleared for the site.

## Release path

1. **One package for each run.** The checks (`checks.yml`) build the release package one time for the Git tree under test: `IGAMES_STANDALONE=1 yarn build` creates the Next.js deployment output, and `bash infra/package.sh <empty-directory>` stages the traced files, static assets and public directory. No job of the checks restores a cache: each installs the locked packages from the registry, so the package and its tests depend only on the tree, the lockfile and the pinned Node.js version, and nothing from an earlier run can reach them. The package holds no revision; the revision is a separate value of the deployment. The package is one artifact, `igames-release-<tree>-attempt-<n>.tar.gz`, kept for one day, and GitHub records its SHA-256. The container test and each browser job fetch that artifact by its ID, check its SHA-256, record what they checked as a notice of the job, and test those bytes. Only the staged directory is used as Docker context. The production container runs as UID 1000 with a read-only filesystem. The gallery is a second build for the gallery tests and never goes to production.
2. **The path of a push to main.** The first job of the release workflow runs `infra/select_release.py`. It has read access only and no deployment secret. It answers "promote" only when each of these holds, and each fact comes from Git on main or from a record that GitHub keeps about the run. A file name, a file of the pull request, a workflow path or a head revision alone is never the evidence.
   - The push is one commit on main. It changes no file under `.github/` or `infra/` and not `yarn.lock`.
   - The commit is the merge of exactly one pull request of this repository. A fork does not count.
   - The newest run of the pull request check for the head of that pull request passed. The newest run is the one whose latest attempt started last, so a rerun of an older run counts. An older green run is never read.
   - GitHub recorded the merge commit that the run tested. Git says that its parents are the earlier main revision and the head, and that its tree equals the tree of main now. So a squash merge of the tested tree passes, and a check that ran on an older main does not.
   - Each required job ran exactly one time in the newest attempt and passed: the plan, the release package, the gallery build, the quality checks, the container test, each part of the Chromium tests, and "Pull request check". A missing, repeated, skipped, cancelled or failed required job stops the reuse, and so does a rerun of only the failed jobs. Only the documents job can be skipped. `infra/release_candidate.py` holds the names and the parts, and `infra/test_release_candidate.py` compares them with the workflow files.
   - That attempt made exactly one release package, while its package job ran, and the name agrees with the tree and the attempt.
   - The container test and each browser job recorded that they checked the SHA-256 of that same artifact.
3. **Promote.** No install, no build and no test runs again. The deployment job fetches the package by its artifact ID, checks the SHA-256 again and stops on a difference. The SHA-256 identifies the file; its name after the download is not read. The job runs no file of the package.
4. **Build.** Each other case: a direct push, a manual run, a changed tree, an older main under the check, a fork, a change of a workflow, a release script or the lockfile, a documents-only pull request, an expired or missing package, or a record that cannot be read. `checks.yml` builds main fresh and runs each check and the full set of the browser tests, and the package of that run goes to production. The summary of the run names the path and the reason. A run for a revision that main has left behind answers "superseded": it checks and deploys nothing, and the run of the newer revision releases it.
5. **Deployment.** When `DEPLOY_ENABLED=true`, the job checks that the revision is still the newest on main and streams the package with the main revision to the project-specific receiver over SSH. The receiver checks the SHA-256, builds the same pinned runtime using the host-owned Dockerfile, checks the exact HTTPS revision through Traefik and restores the preceding healthy image on a failed update. The workflow verifies the public page, revision, health and HTTP redirect. A restart can briefly interrupt the site. A newer push cancels the checks of an older revision, and deployments run one at a time. The first job is in no concurrency group, so the run of an older revision cannot cancel the decision of a newer one.
6. Production is https://igames.livingthreadstudios.com/. An unindexed public site can still be accessed by anyone with its URL. Keep real credentials and confidential material out of the public app.

The repository has no signed artifact attestations, so the evidence is the GitHub API and Git. A pull request job has read access only and no secret. To see a decision again, read the first job of the release run; to test a change of the decision, run `python3 -B infra/test_select_release.py`.

## Administration

Use a dedicated restricted SSH key in GitHub Actions secret `VPS_SSH_KEY`, the verified SSH host key in `VPS_KNOWN_HOSTS`, and repository variables `VPS_USER`, `VPS_HOST` and `DEPLOY_ENABLED`. The user is `deploy-igames`. No interactive shell or Docker group membership is needed. The receiver only accepts the dedicated release format.

An administrator maintains `/opt/apps/igames/{compose.yaml,Dockerfile}` and `/usr/local/sbin/deploy-igames` from the reviewed copy of `infra/deploy.py`. Changes to these files require an administrator update before releasing. Only the igames service joins the existing web network for this app. There are no published host ports. The service reserves /data for persistent state: the account database and its backups. Accounts stay off until an administrator follows [Accounts](#accounts).

To pause releases set `DEPLOY_ENABLED=false`. To retry, dispatch the workflow on current main. For recovery after a later regression, revert the affected changes through a reviewed main update. The server also retains the prior healthy tag in `previous-revision` for administrator recovery. Confirm database compatibility before any future rollback. Always verify the site and health response after recovery.

## Accounts

Accounts are off by default. The application reads six [settings](../docs/auth.md#settings). On the server they come from one optional file, `/opt/apps/igames/secrets.env`, that `compose.yaml` loads with `required: false`. Without the file the service starts as before, with accounts off, and so does the container test of the checks. A merge changes the application and the reviewed copy of `compose.yaml` only. The server copy of `compose.yaml`, the settings file and the data folder change only by an administrator, and a merge never turns accounts on. Each step below needs the owner's word.

### Prepare the server (accounts stay off)

1. Run `docker compose version`. The optional file needs Docker Compose 2.24.0 or later. An older version cannot read the new `compose.yaml`: then a release and its automatic rollback both fail. Update Compose first.
2. Keep the current file as `compose.yaml.previous`, then copy the reviewed `infra/compose.yaml` to `/opt/apps/igames/compose.yaml`. Check: the next release is healthy, and `/api/account/session` answers `{"accounts":"off","account":null}`.
3. Give the data folder to the container user: `chown 1000:1000 /opt/apps/igames/data && chmod 700 /opt/apps/igames/data`. Check: `stat -c '%u:%g %a' /opt/apps/igames/data` prints `1000:1000 700`. The server makes `igames.sqlite` (mode 600) and `backups/` (mode 700) in it.
4. Make the settings file: `install -m 600 -o root -g root /dev/null /opt/apps/igames/secrets.env`. Check: `stat -c '%U:%G %a'` on it prints `root:root 600`. Compose reads it as root through the receiver. The container user never reads the file; it gets only the values.

### The settings file

```sh
IGAMES_ACCOUNTS=off
AUTH_SECRET='<output of openssl rand -base64 32>'
IGAMES_DATA_DIR=/data
IGAMES_PUBLIC_ORIGIN=https://igames.livingthreadstudios.com
IGAMES_DEMO_ACCOUNT_ALIAS='<alias>'
IGAMES_DEMO_ACCOUNT_PASSWORD_HASH='<output of yarn -s account:hash-password>'
```

- Put a value in single quotes. Compose replaces `$NAME` in an unquoted or a double-quoted value, and keeps a single-quoted value exactly. The password hash has four `$`. Unquoted, it arrives changed, and the log shows `demo account: not seeded (demo_hash_invalid)`.
- The owner makes the hash in the owner's own terminal, at the hidden prompt of `yarn -s account:hash-password`. Only the hash reaches the server. No password, hash or secret goes into Git, a log, a message or a release.
- Put only these six settings in the file: a value in it replaces a value of the image, such as `PORT`. Never name it `.env`: the receiver rewrites `/opt/apps/igames/.env` at each release.
- `docker compose config` without `--quiet`, and `docker inspect`, print the values. Do not run them where the output is kept or shared.
- Check that the container has the hash exactly, without printing it. The answer is `same` or `different`:

```sh
a=$(docker compose -p igames -f /opt/apps/igames/compose.yaml exec -T app printenv IGAMES_DEMO_ACCOUNT_PASSWORD_HASH | sha256sum)
b=$(sed -n "s/^IGAMES_DEMO_ACCOUNT_PASSWORD_HASH='\(.*\)'\$/\1/p" /opt/apps/igames/secrets.env | sha256sum)
[ "$a" = "$b" ] && [ "$a" != "$(printf '\n' | sha256sum)" ] && echo same || echo different
```

### Turn accounts on

1. With all six settings in the file and `IGAMES_ACCOUNTS=off`, start the service again: `docker compose -p igames -f /opt/apps/igames/compose.yaml up -d --wait` (the receiver's `.env` gives `IMAGE_TAG`). Check: the site and `/api/health` are unchanged, and the hash check prints `same`.
2. Set `IGAMES_ACCOUNTS=on` and start the service again. The demo settings must be in the file at this first start: the server creates the seeded demo account before it serves the first registration. Read the lines with `docker compose -p igames -f /opt/apps/igames/compose.yaml logs app | grep '\[accounts\]'`. Expected: `database migrated from version 0 to 1`, `demo account: created`, `accounts on`.
   - `demo account: alias_taken`: another account holds the alias. Stop: set `IGAMES_ACCOUNTS=off`, start again and tell the owner. Do not change or delete that account.
   - `demo account: not seeded (<reason>)`: set `IGAMES_ACCOUNTS=off` and start again before you correct the demo settings, so that no one can register the alias first.
   - `accounts off: <reason>`: correct the named setting. Accounts stayed off and the site worked.
3. On the live site, with a throwaway alias and password: register, save a game, reload, find it, sign out, then delete the throwaway account. Check the HTTPS-only facts: the session cookie is `__Host-igames-session` with `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` and no `Domain`; the hint cookie `igames-session-hint` has `Secure`; each `/api/account/` answer has `Cache-Control: private, no-store` after Traefik; `http://` redirects to `https://`; a second browser sees no account; after five wrong sign-ins of the throwaway alias, the sixth answers `rate_limited` while a second network still signs in, which proves that the right-most `X-Forwarded-For` entry is the visitor's address.
4. The owner signs in with the demo account: AP, Level 7, 82%, NEXT 10 FS, two unread rewards, two unread notifications and three favourites.

A later start logs `demo account: present`. No start, release or changed demo setting overwrites an existing account, its favourites or its read marks.

### Backups and restore

- The server makes a consistent copy with the SQLite backup command, never a file copy: at start and then each hour when the newest copy is a day old, and before each migration of an existing file. The copies are in `/opt/apps/igames/data/backups/`, and the newest 7 stay.
- The copies are on the same disk. They protect against a bad migration or a damaged file, not against the loss of the server.
- The first copy after the seed is the reset point of the seeded demo account. It leaves `backups/` after 7 days, so keep it once outside the data folder, as root with mode 600.
- Restore: stop the service with `docker compose -p igames -f /opt/apps/igames/compose.yaml stop app`, move `igames.sqlite`, `igames.sqlite-wal` and `igames.sqlite-shm` to a dated folder, `install -m 600 -o 1000 -g 1000 <copy> /opt/apps/igames/data/igames.sqlite`, and start it with `up -d --wait`. Check: the log shows `demo account: present` and `accounts on`; the demo account signs in and has its favourites. Each account and change after the copy is lost, and each session made after it ends.

### Switch accounts off, roll back, recover

- Switch off: set `IGAMES_ACCOUNTS=off` and start the service again. The page is the guest preview, each account request answers `accounts_off`, and the data stays.
- Image rollback works as above. Each migration only adds, so an earlier image with accounts can open a newer file, and an image without accounts ignores the settings and the data. Make a copy before a manual rollback over a migration.
- `compose.yaml` rollback: put `compose.yaml.previous` back and start the service again.
- No setting changes the demo password or resets the demo account. A restore of the reset point does both and removes later accounts; any other way needs an application change first.
