## P0 — Stable product and variation SKU/slug identity
Tracks #4. New catalog delivery requirement.

## Scope and acceptance
- [ ] Product SKU case-insensitive uniqueness across products and variants; preserve existing product and variation IDs and old links/orders. Treat current ID as immutable canonical slug until safe alias/redirect support is built. Backfill legacy records deterministically with collision detection; editable SKU validated server-side; separate slug field only with stable identity and redirects. Search/export SKU and slug; protect existing order references. Test old DB, duplicate identifiers, case variants, URL canonical behavior, stock/order integrity.

## Dependencies
#103/#104 scoped permissions; #96 shared feedback; #110 integration acceptance. Coordinate identifier model in product-identifiers; CSV must not bypass saveConfig or reference/stock checks. UI changes own separate components to avoid concurrent LiveAdmin edits.

## Definition of done
- [ ] Code plus regression tests; Node 22/22.14, security and advertising gates green; visual QA AR/EN mobile/desktop; no production writes before approval.
- [ ] Update #4 with exact evidence; draft planning-only commits not mergeable as delivery.