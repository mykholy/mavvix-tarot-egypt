## P0 — CSV product import / export and safe updates
Tracks #4. New catalog delivery requirement.

## Scope and acceptance
- [ ] Versioned UTF-8 BOM CSV template and export round-trip: product and variation rows, Arabic/English name/description, slug, SKU, category, price EGP, stock, publish/featured/request flags, media IDs and gallery, attributes/options, variant SKU/slug/price/stock/image. Match by SKU and verify slug; reject ambiguity; explicit create/update/upsert modes; blank on updates means retain unless explicit clear; no delete on missing rows. Dry run with row-level errors and diff; atomic revision-checked save, protect reservations and references, audit and RBAC preview/apply/export. Resolve image IDs through media library; ZIP or approved HTTPS importer only with validation, size limits and SSRF protections; no remote fetch until safe. Test duplicate/invalid rows, Arabic quoting, multiline CSV, import twice, conflict, malformed files, media references and public output. Premium wizard template→upload→mapping/preview→apply→report, progress, retry.

## Dependencies
#103/#104 scoped permissions; #96 shared feedback; #110 integration acceptance. Coordinate identifier model in product-identifiers; CSV must not bypass saveConfig or reference/stock checks. UI changes own separate components to avoid concurrent LiveAdmin edits.

## Definition of done
- [ ] Code plus regression tests; Node 22/22.14, security and advertising gates green; visual QA AR/EN mobile/desktop; no production writes before approval.
- [ ] Update #4 with exact evidence; draft planning-only commits not mergeable as delivery.