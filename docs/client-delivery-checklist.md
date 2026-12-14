# Love and Karma Spell — release handover and acceptance

## Canonical URLs
- Arabic: https://tarot-egypt.mavvix.com/ar
- English: https://tarot-egypt.mavvix.com/en
- Owner/staff administration: https://tarot-egypt.mavvix.com/ar/admin
- English administration: https://tarot-egypt.mavvix.com/en/admin

These are the delivery URLs for the existing deployment. Do not include credentials in this document, issue comments or public messages.

## Operator before release

1. Confirm exact final main SHA and green Node 22 / 22.14, security and pixel workflow gates. Candidate screenshots and synthetic data do not certify production.
2. Confirm the actual persistent SQLite path, current Forge mode (standard checkout or native release), PM2 process and Node version. Do not use an empty database or replace the persistent file.
3. As the deployment owner, use the existing online backup and isolated restore scripts in [production deployment](production-deployment.md). Record snapshot verification and table count; retain encrypted offsite copies independently. A drill must never overwrite the live database.
4. Review the 29 flags in [feature entitlements](feature-entitlements.md). Six additional features default off; maintain agreed client functions. Preserve existing customer obligations. Do not replace the whole production .env with the example. Keep provider integrations disabled unless approved.
5. Use the correct Forge deployment procedure only after backup and owner approval. Verify application readiness, running release directory, source revision and build provenance. Run node scripts/tarot-release-smoke.mjs https://tarot-egypt.mavvix.com (19 read-only public checks). Restore any temporary edge/security changes.
6. Verify actual owner login, rotate previously shared credentials through the supported owner procedure, confirm former credentials no longer authenticate, remove unneeded staff access, and keep secrets private. Confirm private repository visibility as approved at release.

## Client content and operational acceptance

- Confirm the actual Arabic/English brand, logo, categories, contact, policies and catalog. Use the Excel workbook as a collection format, not as direct CSV import. Prepare and preview CSV with actual SKUs, media IDs, names, variant prices and available quantities. Never invent stock or publish illustrative data as real inventory.
- For courses and services purchased through the store: use product fulfillment digital or service, respectively. A nonphysical-only cart has zero shipping and no address; mixed carts retain physical shipping. Confirm delivery instructions, availability and manual post-payment fulfillment. This is not an LMS or automated course access.
- Confirm actual InstaPay/Vodafone Cash recipients and payment proof process; manual transfer verification is not automated payment capture. Approve shipping fees, regions, delivery windows, booking calendar and existing refund obligations.
- Review the storefront and admin on AR/EN phone and desktop. Run all write tests (product edit/save/discard, checkout, payment proof, cancellation/refund, service fulfillment and role changes) only on an isolated QA deployment with a separate database and approved synthetic data, with external providers disabled. Never run write tests against the live database, even with test accounts. Production verification is read-only until authorized real business operations begin.
- Review final Lighthouse scores on candidate and actual deployment. Record mobile performance exceptions if 90+ is not achieved; do not market the score as certified. Record manual visual sign-off independently of automated screenshot checks.

## Handover

Demonstrate catalog/variant/media management, content and homepage controls, shipping, order and payment management, booking, roles and permissions, and the difference between product-based courses/services and appointment booking. Explain who handles support and fulfillment. Supply login privately after secure rotation. Record accepted scope, any explicit exceptions and client sign-off; defer advanced messaging, CAPI, full AI agent, offline PWA and additional marketing integrations as agreed.
