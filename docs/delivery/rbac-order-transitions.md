## P0 — Order transition, export and finance capabilities
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Split confirm/process/ship/complete/cancel and export by explicit capability; separate customer data/export, payment verify/reverse, shipment/refund permissions; preserve state machine, PII minimization, inventory reservation and financial audit; migration mapping must not broaden old roles.

## Expected ownership / files
new scoped order transition policy; owner/staff order actions; order-csv.ts

## Acceptance criteria
- [ ] Every valid and invalid transition tested per role; unauthorized export 403; CSV formula escaping; idempotent refund/cancel; audit and revoked sessions.

## Definition of done
- [ ] Implement actual code and focused tests; initial commit is planning only.
- [ ] Premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, SQLite backwards compatibility and least privilege.
- [ ] Isolated QA on Node 22 and 22.14; security and advertising gates green; exact CI evidence and visual screenshots for UI changes.
- [ ] Rebase onto latest main and coordinate shared files. Do not merge planning-only PRs or deploy unapproved changes.
- [ ] Update #4 with acceptance evidence.
