## P1 — Marketing, promotions, campaigns and product sets CRUD UX
Tracks #4. Status: planned, not implemented.

## Implementation checklist
- [ ] Consistent tables and single record editing, search/filter and status badges, date/eligibility validation, preview and safe confirmation, pending/result feedback; preserve coupon math, consent and disabled pixels defaults.

## Expected ownership / files
CampaignBuilder.tsx; PromotionEditor.tsx; ProductSetEditor.tsx; MarketingEditor.tsx; LoyaltyEditor.tsx

## Acceptance criteria
- [ ] Create/edit/disable promotion/campaign/set; checkout precedence unchanged; publish only eligible records; preview and filter retained; no unapproved advertising or messaging.

## Shared definition of done
- [ ] Implement actual code and focused tests; this initial commit is a planning document only.
- [ ] Preserve premium bilingual RTL/LTR UX, responsive layout, clean TypeScript, existing SQLite data, API contracts and audit behavior.
- [ ] Test isolated QA with Node 22 and 22.14; security/ad pixel gates green; screenshots for UI changes; record exact CI links.
- [ ] Rebase onto latest main; review shared integration points with other PRs. Do not merge this planning-only commit or deploy unapproved production changes.
- [ ] Update #4 and mark ready only when acceptance evidence exists.

## Parallel coordination
Start isolated components, handlers and tests independently. Admin shell owns route integration; shared form system owns common feedback contracts; RBAC foundation owns registry and central API dispatch. Other PRs keep changes in separate files until those interfaces land. QA/release is the final integration gate.
