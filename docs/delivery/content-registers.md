## P0 — Editorial content registers and editors
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Split article/FAQ/zodiac records into lists and single-item editors; bilingual fields, rich text/media, draft/publish where supported, keyboard controls, empty states, validation and preview; retain sanitization and existing slugs.

## Expected ownership / files
new ArticleRegister, FaqRegister, ZodiacRegister; LiveAdmin integration; WysiwygEditor

## Acceptance criteria
- [ ] CRUD article/FAQ and edit zodiac; safe rich content; invalid data retained; guest pages reflect actual published changes in both languages.

## Shared definition of done
- [ ] Implement actual code and focused tests; this initial commit is a planning document only.
- [ ] Preserve premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, existing SQLite data, API contracts and audit behavior.
- [ ] Test isolated QA with Node 22 and 22.14; security/ad pixel gates green; screenshots for UI changes; record exact CI links.
- [ ] Rebase onto latest main; review shared integration points with other PRs. Do not merge this planning-only commit or deploy unapproved production changes.
- [ ] Update #4 and mark ready only when acceptance evidence exists.

## Parallel coordination
Start isolated components, handlers and tests independently. Admin shell owns route integration; shared form system owns common feedback contracts; RBAC foundation owns registry and central API dispatch. Other PRs keep changes in separate files until those interfaces land. QA/release is the final integration gate.
