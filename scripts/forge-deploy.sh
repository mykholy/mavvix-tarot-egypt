#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

SITE=/home/forge/tarot-egypt.mavvix.com
ALT_SITE=/home/forge/lkspell.com
PM2_NAME=site-3540526
PORT=8007
CONF=/home/forge/.pm2-conf/site-3540526.json
MODE="${1:-}"
APP="$(pwd -P)"
[[ "$APP" == "$SITE" || "$APP" == "$SITE"/releases/* || "$APP" == "$ALT_SITE" || "$APP" == "$ALT_SITE"/releases/* ]] || { echo 'Run from the Forge checkout or its native release directory'; exit 1; }
[[ -f "$APP/.env" ]] || { echo 'Missing .env; configure Forge shared environment first'; exit 1; }
node -e 'const [a,b]=process.versions.node.split(".").map(Number);if(a!==22||b<13)process.exit(1)'
command -v pm2 >/dev/null
# Next.js should read the current shared .env, not old variables from the deploy shell.
unset TAROT_PUBLIC_ORIGIN MAVVIX_TAROT_DB_PATH MAVVIX_TAROT_ADMIN_EMAIL MAVVIX_TAROT_ADMIN_PASSWORD MAVVIX_TAROT_LIVE
case "$MODE" in
  stop)
    if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then pm2 stop "$PM2_NAME"; fi
    ;;
  prepare)
    npm ci --include=dev
    npm run test:media
    npm run typecheck
    # Never expose the live DB to next build, even if a future static route uses SQLite.
    BUILD_DB="$APP/.build-only.sqlite"
    [[ ! -e "$BUILD_DB" ]] || { echo 'Unexpected build database already exists'; exit 1; }
    MAVVIX_TAROT_DB_PATH="$BUILD_DB" npm run build
    rm -f "$BUILD_DB" "$BUILD_DB-wal" "$BUILD_DB-shm"
    npm run db:migrate -- --preflight
    ;;
  migrate)
    # Caller must stop the PM2 process and any independent writer first.
    if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then
      pm2 jlist | node -e 'const fs=require("node:fs");const a=JSON.parse(fs.readFileSync(0,"utf8"));if(a.some(p=>p.name==="site-3540526"&&p.pm2_env.status!=="stopped")){console.error("Stop every existing PM2 worker before migration.");process.exit(1)}'
    fi
    npm run db:migrate
    ;;
  start)
    mkdir -p "$(dirname "$CONF")"
    node - "$CONF" "$APP" "$PM2_NAME" "$PORT" <<'NODE'
const fs=require('node:fs');
const [path,cwd,name,port]=process.argv.slice(2);
const config={apps:[{name,cwd,script:'node_modules/next/dist/bin/next',args:['start','--hostname','127.0.0.1','--port',port],interpreter:process.execPath,instances:1,exec_mode:'fork',env:{NODE_ENV:'production'},autorestart:true,min_uptime:'10s',max_restarts:5}]};
fs.writeFileSync(path+'.new',JSON.stringify(config,null,2),{mode:0o600});
fs.renameSync(path+'.new',path);
NODE
    if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then pm2 delete "$PM2_NAME"; fi
    pm2 start "$CONF"
    for attempt in $(seq 1 40); do
      if curl --fail --silent --max-time 5 -o /dev/null "http://127.0.0.1:$PORT/ar" && curl --fail --silent --max-time 5 -o /dev/null "http://127.0.0.1:$PORT/en/admin" && curl --fail --silent --max-time 5 -o /dev/null "http://127.0.0.1:$PORT/sitemap.xml"; then
        pm2 save
        echo 'Local readiness checks passed.'
        exit 0
      fi
      sleep 2
    done
    pm2 stop "$PM2_NAME" || true
    echo 'Readiness failed; inspect PM2 logs. No automatic database restore.'
    exit 1
    ;;
  *) echo 'Usage: bash scripts/forge-deploy.sh {prepare|stop|migrate|start}'; exit 1;;
esac
