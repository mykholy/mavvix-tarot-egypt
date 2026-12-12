## P0 — Spreadsheet-style variant editor
Tracks #4. New catalog delivery requirement.

## Scope and acceptance
- [ ] Responsive table for combinations with SKU, slug/ID, price, stock, visibility and image picker, row error state, preserve existing combinations on regenerate, explicit remove confirmation, keyboard-accessible fields, bulk price/stock/publish and preview; maintain stable variant IDs and checkout behavior. Mobile stacked rows or contained horizontal scroll; no page overflow. Test 2/250 variants, per-row values and image, global uniqueness, quote/stock and AR/EN.

## Dependencies
#103/#104 scoped permissions; #96 shared feedback; #110 integration acceptance. Coordinate identifier model in product-identifiers; CSV must not bypass saveConfig or reference/stock checks. UI changes own separate components to avoid concurrent LiveAdmin edits.

## Definition of done
- [ ] Code plus regression tests; Node 22/22.14, security and advertising gates green; visual QA AR/EN mobile/desktop; no production writes before approval.
- [ ] Update #4 with exact evidence; draft planning-only commits not mergeable as delivery.