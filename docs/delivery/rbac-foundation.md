## P0 — Action-level RBAC foundation and shared API policy
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Define explicit permission registry grouped by module, dependencies, least-privilege defaults, deny-by-default server policy, safe versioning/backward compatibility; disallow escalation through bulk config save or direct endpoints; protect owner-only roles/credentials; coordinate shared API/model edits and integrate scoped handlers.

## Expected ownership / files
custom-role-model.ts; custom-role-store.ts; staff-model.ts; new policy helpers; API route integration

## Acceptance criteria
- [ ] Registry completeness and dependency tests; old role compatibility; direct request deny; session revocation/audit; no generic owner-config grant; unknown action rejected.

## Definition of done
- [ ] Implement actual code and focused tests; initial commit is planning only.
- [ ] Premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, SQLite backwards compatibility, no broad permission grants.
- [ ] Isolated QA on Node 22 and 22.14; security and advertising gates green; exact CI evidence and visual screenshots for UI changes.
- [ ] Rebase onto latest main, coordinate registry/API integration through RBAC foundation; other tasks own isolated handlers/tests. Do not merge planning-only PRs or deploy unapproved changes.
- [ ] Update #4 with acceptance evidence.
