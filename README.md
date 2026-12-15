# Tarot Egypt — standalone application

Client-specific application extracted from the tested commercial release 052c3b61f0fa132f39dddb5153b4234359d1cf69.
Next.js / TypeScript / Node 22 / SQLite. Includes bilingual storefront, 48 initial products, sessions, admin CMS and analytics, order/booking tracking and 35 local WebP assets. No other Mavvix sites, demo factory database, preview API, or shared customer data are included. The existing production database is not part of this source distribution.

## Configure

Copy .env.example to .env, set TAROT_PUBLIC_ORIGIN to the actual HTTPS origin (no trailing slash), set a dedicated absolute persistent database path outside the release tree, and configure the admin email and a strong private password (at least 24 characters). Do not commit .env or SQLite files. Node 22.13+ is required. For local development, set the origin to http://localhost:3000 and use a separate absolute test database.

```sh
npm ci --include=dev
npm run test:media
npm run typecheck
npm run build
npm run start -- -p 3000
```

Root redirects to `/ar`. English is `/en`; admin is `/ar/admin` or `/en/admin`. Use these canonical URLs for client delivery. All routes use the dedicated database. Use an isolated database for local QA; never initialize or reseed an existing client database. Existing seed versions preserve owner edits. For controlled deployments, use `npm run db:migrate` after building. It includes versioned idempotent seeds (the `db:seed` command is an alias); it refuses unknown/legacy databases and requires explicit authorization for a new database. See docs/production-deployment.md.

## Existing customer data and cutover

Do not use an empty DB for the paid client if the old installation already contains data. Create an initial consistent backup using the sqlite3 online backup API (not a raw copy of a WAL database). Store it privately with mode 600. Restore it into the dedicated new storage path for staging validation. Keep staging isolated and do not accept real traffic there. For final cutover, freeze writes to the old Tarot site, take a fresh SQLite backup, verify integrity, restore to the new storage path, and verify product/media/request counts and admin access. Never run two writable copies; no production cutover until the owner approves. Keep original DB and deployment for rollback; if new site has accepted writes, reconcile before rollback. Never share backups or actual admin credentials in GitHub.

## Forge

Create an independent Node application site and configure the HTTPS domain, persistent storage and env values before deployment. Build using npm ci --include=dev, npm run test:media, npm run build. Use the standard checkout or native Forge release script in docs/production-deployment.md. Run Next.js as one PM2 fork worker with the assigned Forge port; do not create separate releases outside Forge. Ensure the application user owns its storage directory (0700) and database (0600). Enable HTTPS and trusted proxy rate limiting. Verify public pages, admin, upload, checkout, booking and tracking after deployment. The site records order/booking requests; online payment capture is not implemented. Final brand, domain, prices and availability require owner confirmation.

## Repository transfer

Export the isolated release branch with git archive and initialize a **new** private Git repository from the archive. Do not push the branch itself or its history; its parent is the original Mavvix demo factory repository. The CI workflow also produces a clean ZIP after checks pass.

## Client delivery and operations

- [Production deployment](docs/production-deployment.md): Forge, persistent storage, verified backup and isolated restore.
- [Feature flags](docs/feature-entitlements.md): 29 server-controlled modules; six optional defaults off. Restart the real application process after changing its environment.
- [Client acceptance and handover](docs/client-delivery-checklist.md): operator and client checklist. A green CI is not production approval.
