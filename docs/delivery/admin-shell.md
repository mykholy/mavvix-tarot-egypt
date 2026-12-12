## P0 — Admin shell, record routes and draft safety
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Extract shared route codec for section/entity/edit/create and safe allowlists; preserve filters and page on back/forward; support direct links and refresh for saved entities; maintain locale and section on language switch; guard reload/close and route exits with dirty drafts; never persist sensitive form data in URLs; coordinate module editor integration via stable props.

## Expected ownership / files
LiveAdmin.tsx; StaffWorkspace.tsx; locale admin route; navigation tests

## Acceptance criteria
- [ ] Direct links to each of 29 owner sections and permitted staff sections; reload and browser history restore saved record and filters; invalid or unauthorized routes safe fallback; cancelled navigation preserves draft; no cross-role leakage.

## Shared definition of done
- [ ] Implement actual code and focused tests; this initial commit is a planning document only.
- [ ] Preserve premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, existing SQLite data, API contracts and audit behavior.
- [ ] Test isolated QA with Node 22 and 22.14; security/ad pixel gates green; screenshots for UI changes; record exact CI links.
- [ ] Rebase onto latest main; review shared integration points with other PRs. Do not merge this planning-only commit or deploy unapproved production changes.
- [ ] Update #4 and mark ready only when acceptance evidence exists.

## Parallel coordination
Start isolated components, handlers and tests independently. Admin shell owns route integration; shared form system owns common feedback contracts; RBAC foundation owns registry and central API dispatch. Other PRs keep changes in separate files until those interfaces land. QA/release is the final integration gate.
