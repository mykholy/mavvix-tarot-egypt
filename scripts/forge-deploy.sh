#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

SITE=/home/forge/tarot-egypt.mavvix.com
RELEASES=/home/forge/tarot-egypt-releases
PM2_NAME=site-3540526
PORT=8007
CONF=/home/forge/.pm2-conf/site-3540526.json
BRANCH="${FORGE_SITE_BRANCH:-main}"
cd "$SITE"
mkdir -p "$RELEASES" "$(dirname "$CONF")"
exec 9>"$RELEASES/.deploy.lock"
flock -n 9 || { echo 'Another deployment is active'; exit 1; }
[[ "$BRANCH" == main ]] || { echo 'Production deploy requires main'; exit 1; }
[[ "$(git branch --show-current)" == "$BRANCH" ]] || { echo 'Wrong checkout branch'; exit 1; }
[[ -f "$SITE/.env" ]] || { echo 'Missing .env'; exit 1; }
node -e 'const [a,b]=process.versions.node.split(".").map(Number);if(a!==22||b<16)process.exit(1)'
command -v pm2 >/dev/null
git pull --ff-only origin "$BRANCH"
[[ -z "$(git status --porcelain --untracked-files=no)" ]] || { echo 'Tracked local changes; refusing deployment'; exit 1; }
SHA="$(git rev-parse HEAD)"
RELEASE="$RELEASES/$(date -u +%Y%m%dT%H%M%S)-${SHA:0:12}-$$"
mkdir "$RELEASE"
git archive "$SHA" | tar -x -C "$RELEASE"
cd "$RELEASE"

# Build in isolation, never with the real database.
npm ci --include=dev
npm run test:media
npm run typecheck
chmod 600 "$SITE/.env"
ln -s "$SITE/.env" "$RELEASE/.env"
# Forge .env is the source of truth; stale inherited variables must not override it.
unset TAROT_PUBLIC_ORIGIN MAVVIX_TAROT_DB_PATH MAVVIX_TAROT_ADMIN_EMAIL MAVVIX_TAROT_ADMIN_PASSWORD MAVVIX_TAROT_LIVE
# Even if a future static route initializes storage during build, it can only use a disposable file.
env MAVVIX_TAROT_DB_PATH="$RELEASE/.build-only.sqlite" npm run build
rm -f "$RELEASE/.build-only.sqlite" "$RELEASE/.build-only.sqlite-wal" "$RELEASE/.build-only.sqlite-shm"
# Fail configuration and known-database checks while the old process is still serving.
npm run db:migrate -- --preflight

# The old site is still running until the release is built.
# Stop all workers before the database backup/migration.
if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then
  pm2 stop "$PM2_NAME"
fi
if ! npm run db:migrate; then
  echo 'Migration failed. Production remains stopped for inspection; no automatic database restore.'
  exit 1
fi

# Replace cluster configuration explicitly; do not leave legacy workers.
node - "$CONF" "$RELEASE" "$PM2_NAME" "$PORT" <<'NODE'
const fs=require('node:fs');
const [path,cwd,name,port]=process.argv.slice(2);
const config={apps:[{name,cwd,script:'node_modules/next/dist/bin/next',args:['start','--hostname','127.0.0.1','--port',port],interpreter:process.execPath,instances:1,exec_mode:'fork',env:{NODE_ENV:'production'},autorestart:true,min_uptime:'10s',max_restarts:5}]};
fs.writeFileSync(path+'.new',JSON.stringify(config,null,2),{mode:0o600});
fs.renameSync(path+'.new',path);
NODE
if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then pm2 delete "$PM2_NAME"; fi
pm2 start "$CONF"
ready=0
for attempt in $(seq 1 40); do
  if curl --fail --silent --max-time 5 -o /dev/null "http://127.0.0.1:$PORT/ar/tarot-egypt" && curl --fail --silent --max-time 5 -o /dev/null "http://127.0.0.1:$PORT/en/tarot-egypt/admin" && curl --fail --silent --max-time 5 -o /dev/null "http://127.0.0.1:$PORT/sitemap.xml"; then ready=1; break; fi
  sleep 2
done
if [[ "$ready" != 1 ]]; then
  pm2 stop "$PM2_NAME" || true
  echo 'New release failed readiness. Inspect PM2 logs and backup; database is not automatically restored.'
  exit 1
fi
ln -sfn "$RELEASE" "$RELEASES/current"
pm2 save
printf 'Deployed %s from %s\n' "$SHA" "$RELEASE"
