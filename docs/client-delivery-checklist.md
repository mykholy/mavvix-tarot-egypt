# Client delivery acceptance — Tarot Egypt

Mark a gate only with evidence from the deployed release, not merely an open PR.

## Required before client handover
- [ ] Combined main CI green; review all unresolved findings and record the exact deployed commit.
- [ ] Run production backup, isolated restore drill and authenticated encrypted offsite copy. Confirm a rollback plan that preserves new orders.
- [ ] Run Forge deployment preflight; verify PM2 single worker, actual persistent database and HTTPS origin. Never reseed an existing production DB.
- [ ] Run `node scripts/tarot-release-smoke.mjs https://<actual-origin>` after deployment. It makes 19 anonymous GET checks, does not follow redirects, send credentials, create orders or bookings, or print response bodies. It is HTTP availability only, not visual or functional acceptance.
- [ ] Manual AR/EN browser acceptance at 320, 390, 768 and 1440 CSS px: home, shop, product, checkout, sessions, account, tracking and admin; check layout, focus, labels, touch targets, reduced motion and console errors.
- [ ] Test checkout and booking on a separate QA database; owner confirms actual availability, delivery charges, payment addresses, email/WhatsApp, prices, policies and opening hours. Do not fabricate live payments or bookings.
- [ ] Confirm initial owner access via secure channel, moderator roles, audit records, media editing and customer isolation. Never put passwords in GitHub or public handover documents.
- [ ] Confirm approved imagery and sellable catalog; sample/request-only products must not imply available stock. Verify accurate domain, contact details and public metadata.
- [ ] Record dependency advisories, remediation or documented acceptance, and production secret hygiene. Security CI alone is insufficient.
- [ ] Obtain client sign-off on visuals and content; share URLs, administration walkthrough and support contacts.

## Merchandising verification
- [ ] Check Launch configuration review: real product images, sale pricing, published category relationships, session prices and empty catalog showcases. An on-request product may legitimately have no sale price; verify its display and contact flow.
- [ ] Verify requested courses, exclusive offers, salts and sprays, and seasonal sections in both languages with approved content. A catalog showcase is not an LMS or course-delivery system; confirm the required fulfillment flow separately.

## Expanded scope / separate acceptance
Sales assignment, staff performance, visitor conversion instrumentation, ad pixels, optional AI and notification providers can be phased after launch only if the client approves the revised scope. No external tracking or messaging without consent, configuration and applicable platform eligibility. Do not mark agreed functionality complete merely because this checklist exists.
