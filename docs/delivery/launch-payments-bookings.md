## P0 — Verified payment, checkout and booking launch readiness
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Validate genuine InstaPay/Vodafone Cash destinations, WhatsApp/contact, shipping, policies, actual booking availability; verify logos and clear manual transfer instructions; exercise proof upload, pending/verification, order tracking and booking lifecycle; do not enable invalid or unapproved recipient.

## Expected ownership / files
PaymentMethodCards.tsx; CheckoutDrawer.tsx; TransferInstructions.tsx; launch readiness and QA scripts

## Acceptance criteria
- [ ] QA payment/booking full journeys in both languages; no claim of automatic settlement; actual production verification only with approved recipient/test plan; no real charge or invented data.

## Definition of done
- [ ] Implement actual code and focused tests; initial commit is planning only.
- [ ] Premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, SQLite backwards compatibility and least privilege.
- [ ] Isolated QA on Node 22 and 22.14; security and advertising gates green; exact CI evidence and visual screenshots for UI changes.
- [ ] Rebase onto latest main and coordinate shared files. Do not merge planning-only PRs or deploy unapproved changes.
- [ ] Update #4 with acceptance evidence.

### Implemented increment
Payment readiness now includes Vodafone Cash, per-method configuration status and explicit recipient ownership disclaimer. Unit regression added; production recipient approval and complete launch acceptance remain.
