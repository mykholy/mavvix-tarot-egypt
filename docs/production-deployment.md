# Production deployment — Forge site 3540526
Node 22.16+ (under 23), PM2, port 8007, site directory /home/forge/tarot-egypt.mavvix.com. Configure the persistent SQLite path /home/forge/tarot-egypt-storage/tarot-egypt.sqlite and the actual HTTPS origin in the site's .env; keep the same path as the existing live DB, never create a replacement. Protect .env (0600), DB (0600), storage (0700). Use a dedicated Git checkout on main and configure Nginx to proxy to 127.0.0.1:8007. No second Forge daemon or cluster workers.
Deploy only after CI passes:
```bash
set -Eeuo pipefail
cd /home/forge/tarot-egypt.mavvix.com
git pull --ff-only origin main
bash scripts/forge-deploy.sh
```
For a genuinely new store only, run once with TAROT_ALLOW_EMPTY_DB=1 before bash scripts/forge-deploy.sh. Do not put this flag in the recurring deployment or .env. Existing data must be restored/cut over first. The script archives the exact commit, builds without the production DB, preflights the database while the old site is still live, stops the existing PM2 workers, runs db:migrate (which includes seeds), verifies backups/integrity and preserved config/row counts, starts one fork worker, and checks local readiness. There is brief planned downtime. No automated rollback or deletion of DB/releases/backups. On migration/readiness failure inspect logs; never restore a backup over new customer writes. Stop all other writers and do not run two writable copies. Existing databases without the two known seed markers require a separately reviewed migration on a copy; no automatic reseeding. CI tests first and repeated migration against temporary SQLite, including owner edits, removed product and order data.
Backups are local; configure encrypted off-site copies and retention independently. Changes to future schema/config versions must remain additive or be explicitly reviewed, versioned and tested on a copy. The script does not verify GitHub checks itself or guarantee zero downtime.