## P0 — Granular editorial and website permissions
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Separate read/create/edit/delete/publish/reorder permissions per module; brand/menu/footer permissions separate; allow only explicitly permitted fields and records, sanitized bilingual content; no access to payment, staff or other config via content capability.

## Expected ownership / files
new scoped content policy/handlers; Article/FAQ/Zodiac/Slider/Section editors

## Acceptance criteria
- [ ] Per-action positive and negative API matrix; malicious extra fields denied; content publication reflects site; audit, dependencies and role UI groups.

## Definition of done
- [ ] Implement actual code and focused tests; initial commit is planning only.
- [ ] Premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, SQLite backwards compatibility, no broad permission grants.
- [ ] Isolated QA on Node 22 and 22.14; security and advertising gates green; exact CI evidence and visual screenshots for UI changes.
- [ ] Rebase onto latest main, coordinate registry/API integration through RBAC foundation; other tasks own isolated handlers/tests. Do not merge planning-only PRs or deploy unapproved changes.
- [ ] Update #4 with acceptance evidence.
