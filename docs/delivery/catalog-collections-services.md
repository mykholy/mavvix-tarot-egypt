## P0 — Collections and service CRUD register
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Replace inline all-record editors with searchable paginated table, count/status/image/actions, dedicated create/edit form, back/cancel, explicit publish state, preserve category ordering and product association checks; maintain add-client-collections action and booking service duration/price validation.

## Expected ownership / files
new CollectionRegister.tsx and ServiceRegister.tsx; isolated integration in LiveAdmin.tsx; catalog tests

## Acceptance criteria
- [ ] Create/edit/reorder/hide/delete with reference safety; saved changes appear on storefront and booking; one editor visible; search/pagination retained; no accidental duplicate collection.

## Shared definition of done
- [ ] Implement actual code and focused tests; this initial commit is a planning document only.
- [ ] Preserve premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, existing SQLite data, API contracts and audit behavior.
- [ ] Test isolated QA with Node 22 and 22.14; security/ad pixel gates green; screenshots for UI changes; record exact CI links.
- [ ] Rebase onto latest main; review shared integration points with other PRs. Do not merge this planning-only commit or deploy unapproved production changes.
- [ ] Update #4 and mark ready only when acceptance evidence exists.

## Parallel coordination
Start isolated components, handlers and tests independently. Admin shell owns route integration; shared form system owns common feedback contracts; RBAC foundation owns registry and central API dispatch. Other PRs keep changes in separate files until those interfaces land. QA/release is the final integration gate.
