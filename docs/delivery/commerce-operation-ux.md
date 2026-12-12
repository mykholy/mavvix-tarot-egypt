## P0 — Orders, customers, booking, shipment and refund action UX
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Standardize list/detail actions, explicit confirmations for irreversible transitions, local pending/error/success states, disable duplicate submit, field and state errors, show refresh failure separately; link customer/order details and preserve filters, avoid exposing private data.

## Expected ownership / files
OwnerOrders.tsx; OrderWorkspace.tsx; BookingRegister.tsx; CustomerDirectory.tsx; ShipmentEditor.tsx; RefundEditor.tsx

## Acceptance criteria
- [ ] Test actual order, payment proof, verify, shipping, cancellation, refund and booking flows on isolated QA; retry failures without duplicate financial entries; permission denial; mobile table and keyboard.

## Shared definition of done
- [ ] Implement actual code and focused tests; this initial commit is a planning document only.
- [ ] Preserve premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, existing SQLite data, API contracts and audit behavior.
- [ ] Test isolated QA with Node 22 and 22.14; security/ad pixel gates green; screenshots for UI changes; record exact CI links.
- [ ] Rebase onto latest main; review shared integration points with other PRs. Do not merge this planning-only commit or deploy unapproved production changes.
- [ ] Update #4 and mark ready only when acceptance evidence exists.

## Parallel coordination
Start isolated components, handlers and tests independently. Admin shell owns route integration; shared form system owns common feedback contracts; RBAC foundation owns registry and central API dispatch. Other PRs keep changes in separate files until those interfaces land. QA/release is the final integration gate.
