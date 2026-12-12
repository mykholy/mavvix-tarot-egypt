## P0 — Granular variation and media capabilities
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Define variant view/create/edit/delete, price/stock/publish/media actions independently; media list/upload/edit metadata/archive/restore scoped to authorized actor and safe references; keep files protected; integrate through RBAC foundation rather than broad config write.

## Expected ownership / files
new scoped variant/media policy handlers; VariationEditor.tsx; MediaLibrary.tsx; media upload routes

## Acceptance criteria
- [ ] Per-action allow/deny including direct API calls and upload; variant stock/pricing integrity; reference-aware archive; audit and session revocation; owner-only behavior unchanged.

## Definition of done
- [ ] Implement actual code and focused tests; initial commit is planning only.
- [ ] Premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, SQLite backwards compatibility, no broad permission grants.
- [ ] Isolated QA on Node 22 and 22.14; security and advertising gates green; exact CI evidence and visual screenshots for UI changes.
- [ ] Rebase onto latest main, coordinate registry/API integration through RBAC foundation; other tasks own isolated handlers/tests. Do not merge planning-only PRs or deploy unapproved changes.
- [ ] Update #4 with acceptance evidence.
