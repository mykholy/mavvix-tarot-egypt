## P0 — Granular marketing and settings permissions
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Separate campaign, promotion, coupon, loyalty, marketing display, advertising config, shipping and contact/payment read/write capabilities; restrict sensitive payment destinations to explicit privilege, redact secrets, preserve tracking opt-in and owner-only security operations.

## Expected ownership / files
new scoped marketing/settings policy/handlers; PromotionEditor; CampaignBuilder; Settings UI

## Acceptance criteria
- [ ] Cross-module payload and bulk-write attacks denied; separate read/write/publish tests; verify coupon rules and no activation without approved configuration; audit.

## Definition of done
- [ ] Implement actual code and focused tests; initial commit is planning only.
- [ ] Premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, SQLite backwards compatibility, no broad permission grants.
- [ ] Isolated QA on Node 22 and 22.14; security and advertising gates green; exact CI evidence and visual screenshots for UI changes.
- [ ] Rebase onto latest main, coordinate registry/API integration through RBAC foundation; other tasks own isolated handlers/tests. Do not merge planning-only PRs or deploy unapproved changes.
- [ ] Update #4 with acceptance evidence.
