## P0 — Full admin and storefront acceptance and production handoff
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Integrate independent regression suites; cover 29 sections and current public routes across AR/EN at 390/768/1440 plus narrow 320; navigation, CRUD, delayed saves, conflict, field errors, direct API RBAC, storefront reflection, visual screenshots and accessibility; verify backup/restore on isolated DB and exact combined main CI; deploy only with approval, record HTTPS production smoke, rollback and operator signoff.

## Expected ownership / files
scripts/tarot-live-qa.mjs; standalone workflow; docs/release checklist

## Acceptance criteria
- [ ] Zero unexpected JS/overflow errors; documented route count and results, Node 22/22.14, security and pixel gates; no unchecked P0; approved production backup/restore and real-data smoke; no secrets in repo.

## Definition of done
- [ ] Implement actual code and focused tests; initial commit is planning only.
- [ ] Premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, SQLite backwards compatibility and least privilege.
- [ ] Isolated QA on Node 22 and 22.14; security and advertising gates green; exact CI evidence and visual screenshots for UI changes.
- [ ] Rebase onto latest main and coordinate shared files. Do not merge planning-only PRs or deploy unapproved changes.
- [ ] Update #4 with acceptance evidence.

### Implemented integration
Final gate combines tested order, marketing, collection and payment branches; standalone suite now executes full sitemap HTTP review and 29 admin modules in AR/EN at 320/390/768/1440, with screenshots at 390/1440. This is automated layout/functional evidence, not human visual approval. Production signoff, approved catalog/payment data, broader remaining action permissions and manual visual review remain outstanding.
