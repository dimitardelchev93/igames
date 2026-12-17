# Publishing igames

The private repository runs the verify and deploy workflow on pushes to main and manual dispatches on main. The owner authorized automatic publication of verified main updates on 17 December 2026. A local commit alone does not publish. Keep sensitive input, Figma originals and private coordination outside Git. Only push assets cleared for the site.

## Release path

1. The runner installs the locked dependencies, runs `yarn verify` and runs the configured production Playwright projects. Installing a browser engine does not add a test project for it.
2. `IGAMES_STANDALONE=1 yarn build` creates the Next.js deployment output. `bash infra/package.sh <empty-directory>` stages the traced files, static assets and public directory. Only the staged directory is used as Docker context. The production container runs as UID 1000 with a read-only filesystem. The runner tests the container, health route and receiver.
3. When `DEPLOY_ENABLED=true`, the workflow checks the current main SHA and streams its verified package to the project-specific receiver over SSH. The receiver builds the same pinned runtime using the host-owned Dockerfile, checks the exact HTTPS revision through Traefik and restores the preceding healthy image on a failed update. The workflow verifies the public page, revision, health and HTTP redirect. A restart can briefly interrupt the site.
4. Production is https://igames.livingthreadstudios.com/. An unindexed public site can still be accessed by anyone with its URL. Keep real credentials and confidential material out of the public app.

## Administration

Use a dedicated restricted SSH key in GitHub Actions secret `VPS_SSH_KEY`, the verified SSH host key in `VPS_KNOWN_HOSTS`, and repository variables `VPS_USER`, `VPS_HOST` and `DEPLOY_ENABLED`. The user is `deploy-igames`. No interactive shell or Docker group membership is needed. The receiver only accepts the dedicated release format.

An administrator maintains `/opt/apps/igames/{compose.yaml,Dockerfile}` and `/usr/local/sbin/deploy-igames` from the reviewed copy of `infra/deploy.py`. Changes to these files require an administrator update before releasing. Only the igames service joins the existing web network for this app. There are no published host ports. The service reserves /data for persistent state. Before enabling accounts, provision server-side runtime secrets, restricted data access, backups and tested restoration for the selected database. The scaffold has no database.

To pause releases set `DEPLOY_ENABLED=false`. To retry, dispatch the workflow on current main. For recovery after a later regression, revert the affected changes through a reviewed main update. The server also retains the prior healthy tag in `previous-revision` for administrator recovery. Confirm database compatibility before any future rollback. Always verify the site and health response after recovery.
