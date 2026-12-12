## P0 — Production collections and client branding readiness
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Validate approved Love and Karma Spell bilingual name/logo, eight categories and showcases, courses, exclusive offers, salts/sprays and seasonal sections; idempotent dry-run/apply with preservation of existing DB; import only client-approved products/images/prices and verified inventory; check all collection routes.

## Expected ownership / files
client-collections.ts; launch-readiness.mjs; brand/catalog configuration; release runbook

## Acceptance criteria
- [ ] QA seed dry run and repeat without duplicates; 8 category routes HTTP 200 after approved production apply; no fake stock/data; client approval and backup required for production.

## Definition of done
- [ ] Implement actual code and focused tests; initial commit is planning only.
- [ ] Premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, SQLite backwards compatibility and least privilege.
- [ ] Isolated QA on Node 22 and 22.14; security and advertising gates green; exact CI evidence and visual screenshots for UI changes.
- [ ] Rebase onto latest main and coordinate shared files. Do not merge planning-only PRs or deploy unapproved changes.
- [ ] Update #4 with acceptance evidence.

### Implemented increment
Additive collection provisioning now shows a non-mutating bilingual preview of existing/new category and showcase records and published product counts. Existing idempotent provisioning is preserved. Client-approved catalog and production approval remain.
