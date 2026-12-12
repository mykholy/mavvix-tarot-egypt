## P1 — Media, staff, settings and remaining independent actions UX
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Separate staff list from creation/edit, media selection/upload progress, archive confirmation and retry; consistent save feedback for role/account updates, settings and scoped staff edits; no password or proof exposure; preserve audit and references.

## Expected ownership / files
MediaLibrary.tsx; MediaArchiveAction.tsx; StaffAccounts.tsx; CustomRoleManager.tsx; ScopedCatalogWorkspace.tsx; settings editors

## Acceptance criteria
- [ ] Upload valid/invalid files; archive referenced asset denied; staff role assignment and reset with confirmations and revocation; 403/503/slow responses; AR/EN responsive.

## Shared definition of done
- [ ] Implement actual code and focused tests; this initial commit is a planning document only.
- [ ] Preserve premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, existing SQLite data, API contracts and audit behavior.
- [ ] Test isolated QA with Node 22 and 22.14; security/ad pixel gates green; screenshots for UI changes; record exact CI links.
- [ ] Rebase onto latest main; review shared integration points with other PRs. Do not merge this planning-only commit or deploy unapproved production changes.
- [ ] Update #4 and mark ready only when acceptance evidence exists.

## Parallel coordination
Start isolated components, handlers and tests independently. Admin shell owns route integration; shared form system owns common feedback contracts; RBAC foundation owns registry and central API dispatch. Other PRs keep changes in separate files until those interfaces land. QA/release is the final integration gate.
