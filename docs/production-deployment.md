# Production deployment — Forge site 3540526
Use Forge's deployment orchestration; this repository does not create its own releases. Node 22.13+ (under 23); CI includes the production version 22.14.0, PM2, port 8007. Keep the existing database path unchanged, absolute and external to the site/release directories. Use /home/forge/tarot-egypt-storage/tarot-egypt.sqlite only if it is the actual persistent location. Configure the actual HTTPS origin (https://lkspell.com for the confirmed deployment) and private admin credentials. Nginx proxies to 127.0.0.1:8007. One fork process, no second daemon. Never keep TAROT_ALLOW_EMPTY_DB in the recurring environment.
## Standard Forge checkout (the existing git pull template)
```bash
set -Eeuo pipefail
cd /home/forge/lkspell.com
exec 9>/home/forge/.tarot-egypt-deploy.lock
flock -n 9
# Read-only checkout checks and fetch must succeed before taking the site offline.
test -z "$(git status --porcelain --untracked-files=no)" || { echo 'STOP: tracked checkout changes; inspect and preserve them before deployment.'; git status --short; exit 1; }
BRANCH="${FORGE_SITE_BRANCH:-main}"
test "$(git branch --show-current)" = "$BRANCH"
git fetch origin "$BRANCH"
TARGET="$(git rev-parse FETCH_HEAD)"
git merge-base --is-ancestor HEAD "$TARGET"
# Check the physical checkout and target deploy helper before stopping anything.
APP="$(pwd -P)"
[[ "$APP" == /home/forge/lkspell.com || "$APP" == /home/forge/tarot-egypt.mavvix.com ]] || { echo 'STOP: unexpected standard checkout'; exit 1; }
test -f "$APP/.env" || { echo 'STOP: missing shared environment'; exit 1; }
node -e 'const [a,b]=process.versions.node.split(".").map(Number);if(a!==22||b<13)process.exit(1)'
command -v pm2 >/dev/null
git show "$TARGET:scripts/forge-deploy.sh" | bash -n
# Stop before modifying the live checkout or .next directory.
if pm2 describe site-3540526 >/dev/null 2>&1; then pm2 stop site-3540526; fi
git merge --ff-only "$TARGET"
bash scripts/forge-deploy.sh prepare
bash scripts/forge-deploy.sh migrate
bash scripts/forge-deploy.sh start
```
This has downtime during the build. Dirty checkout, fetch and non-fast-forward failures now abort before stopping PM2. A merge, build, migration or readiness failure after stopping still requires operator recovery; never blindly restart a partially built or migrated release. For an existing checkout with generated TypeScript changes from releases before PR #148, preserve the diff privately and restore only the reviewed tracked generated/config files once before updating. Do not add recurring git restore, git reset --hard or git clean to deployment. Do not use this template on a Forge native release site.
## Forge native releases (only when enabled)
Ensure .env is shared by Forge and every release, with persistent database outside the site. Use Forge macros in its editor, not in a normal shell:
```bash
$CREATE_RELEASE()
set -Eeuo pipefail
cd "$FORGE_RELEASE_DIRECTORY"
exec 9>/home/forge/.tarot-egypt-deploy.lock
flock -n 9
bash scripts/forge-deploy.sh prepare
bash scripts/forge-deploy.sh stop
bash scripts/forge-deploy.sh migrate
$ACTIVATE_RELEASE()
bash scripts/forge-deploy.sh start
```
Build and preflight before stopping the previous process; migrate with all writers stopped, then activate and start. There is brief downtime; do not call this zero downtime. PM2's cwd is the resolved release directory. Forge handles release retention. If a rollback is needed, restart PM2 from the selected release after checking database compatibility. Never restore an old backup over newer customer writes. No automated DB rollback.
For a truly new store only, supply TAROT_ALLOW_EMPTY_DB=1 for the first deployment, remove immediately afterward. Existing DB without recognized seed markers is refused; inspect a copy rather than reseeding. The migration makes an online verified backup, checks integrity and preserves configuration and existing protected row counts. Off-site encrypted backup and retention must be set independently. Future schema/config migrations must be reviewed, versioned and tested; a successful CI does not prove production backup or cutover.

The migration uses the native node:sqlite backup API when available, otherwise SQLite VACUUM INTO with a bound destination path and read-only source. Both paths verify the resulting database and compare protected state. No raw WAL file copying is used. Node 22.14.0 can deploy without upgrading Node across the server.

## Standalone backup and restore drill
Create private directories outside the checkout (mode 0700). Run as the deployment owner, not root:
```bash
npm run db:backup -- /home/forge/tarot-egypt-storage/backups
# Use the two exact paths printed by the backup command:
npm run db:restore-drill -- /absolute/snapshot.sqlite /absolute/snapshot.sqlite.manifest.json /home/forge/tarot-egypt-storage/restore-drills
```
The backup uses SQLite's online snapshot API or VACUUM INTO on the read-only live source, verifies integrity and FK constraints, and records SHA256, bytes, config digest and all Tarot table counts in a private manifest. The drill creates a new isolated copy and verifies exact bytes and state; it never overwrites or starts the production database. The CI test uses synthetic WAL data and checks media bytes, live write isolation, tampering and permissions. A checksum is corruption detection, not authentication: keep backup and manifest in authenticated encrypted offsite storage with controlled retention. Run an application smoke test against the drill copy with a separate loopback server and disabled providers before a real recovery; manually plan cutover with writers stopped and preserve newer transactions. Remove drill copies according to your retention policy. No automated production restore, encryption or remote upload is included.

## Responsive static artwork
Always use `npm run build` (and `npm run dev` locally) rather than calling Next directly. The prebuild/predev script verifies the 35 original artwork checksums and generates bounded WebP variants in `public/assets/tarot-egypt/generated/responsive/`. Generated files are not committed; deployment must retain the generated `public` directory. Fingerprinted variants are immutable, source artwork is unchanged. Existing private upload access and cache controls are unchanged. Candidate browser QA verifies a smaller variant is actually served.

## PR #224 targeted role downgrade (only to its merge base)

The new custom-role registry is not backward-compatible with the strict decoder in the previous release. If rolling back specifically to `e68ccd701f702c0822512da5959dcdf89deb2e67`, retain the current release scripts until completing the following. Do not run this procedure for a different rollback target or as a routine deployment step.

1. Stop **all** processes that can write to the persistent database. Create and verify a new private backup using the standalone backup procedure above. Keep it for role review, not as an automatic restoration over newer orders.
2. Using Node 22.14+ and the current release, preview the targeted change against the actual configured persistent database: `node scripts/tarot-role-downgrade.mjs --database=/absolute/path/to/current.sqlite`.
3. Review the removed grants and affected accounts privately. Old homepage grants span both sections and slides, so the script retains these only when both corresponding grants are present; it never broadens a role. New-only grants cannot be represented in the previous version and are removed. Credentials set by delegates are invalidated and those accounts disabled; the owner must set new passwords and explicitly reactivate them. Existing staff sessions are revoked. The owner account is unchanged.
4. Apply the exact reviewed plan with `node scripts/tarot-role-downgrade.mjs --database=/absolute/path/to/current.sqlite --apply=PLAN_HASH` (replace the placeholder with the preview hash). The script rejects a changed plan and performs the targeted changes transactionally. It does not restore or overwrite unrelated orders, bookings, configuration, or media. Keep the backup and original preview securely for later owner-reviewed re-granting; re-upgrade does not silently restore removed privileges.
5. Start the previous release only after the command succeeds. Verify owner access, representative staff login/authorization, current orders and bookings, and public smoke routes. If the procedure fails, keep the previous process stopped and investigate rather than starting it with incompatible role data.
