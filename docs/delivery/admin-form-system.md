## P0 — Shared form lifecycle and error UX
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Define reusable pending/success/error/dirty state, bottom action bar with safe-area and keyboard focus, retry and cancellation, duplicate mutation guard, server field mapping, revision conflict recovery without overwriting draft, confirmation and accessible toast/live region; distinguish successful mutation with failed refresh; keep API authorization unchanged.

## Expected ownership / files
new AdminFormActions, AdminMutationFeedback, AdminFieldError utilities; AdminValidation.tsx; tests

## Acceptance criteria
- [ ] Simulate delayed success, 422, 403, 409, 429, network and 503; no duplicate requests; inputs retained on failure; focus first invalid field; mobile bar does not cover controls; reduced motion; AR/EN.

## Shared definition of done
- [ ] Implement actual code and focused tests; this initial commit is a planning document only.
- [ ] Preserve premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, existing SQLite data, API contracts and audit behavior.
- [ ] Test isolated QA with Node 22 and 22.14; security/ad pixel gates green; screenshots for UI changes; record exact CI links.
- [ ] Rebase onto latest main; review shared integration points with other PRs. Do not merge this planning-only commit or deploy unapproved production changes.
- [ ] Update #4 and mark ready only when acceptance evidence exists.

## Parallel coordination
Start isolated components, handlers and tests independently. Admin shell owns route integration; shared form system owns common feedback contracts; RBAC foundation owns registry and central API dispatch. Other PRs keep changes in separate files until those interfaces land. QA/release is the final integration gate.
