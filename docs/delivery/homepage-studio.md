## P0 — Homepage sections, sliders and brand premium studio
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Separate rows from editors, show thumbnails/status/placement and reorder controls; prevent invalid route and hidden-target references; preserve brand navigation/footer/service promise management; preview without publishing; align homepage visuals to approved brand, no fabricated marketing claims.

## Expected ownership / files
new HomepageSectionRegister, SliderRegister; SitePresentationEditor; ServicePromisesEditor; LiveAdmin integration

## Acceptance criteria
- [ ] Reorder/publish/hide/edit both locales, verify actual homepage and navigation; mobile reduced motion; no extra save from navigation; preserve existing data.

## Shared definition of done
- [ ] Implement actual code and focused tests; this initial commit is a planning document only.
- [ ] Preserve premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, existing SQLite data, API contracts and audit behavior.
- [ ] Test isolated QA with Node 22 and 22.14; security/ad pixel gates green; screenshots for UI changes; record exact CI links.
- [ ] Rebase onto latest main; review shared integration points with other PRs. Do not merge this planning-only commit or deploy unapproved production changes.
- [ ] Update #4 and mark ready only when acceptance evidence exists.

## Parallel coordination
Start isolated components, handlers and tests independently. Admin shell owns route integration; shared form system owns common feedback contracts; RBAC foundation owns registry and central API dispatch. Other PRs keep changes in separate files until those interfaces land. QA/release is the final integration gate.
