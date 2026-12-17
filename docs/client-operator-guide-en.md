# Operator handover — Love and Karma Spell

This guide describes repository functionality, not a verified production release. Obtain the actual URL, owner credentials and approved content through a secure handover. Review the Arabic guide in [client-operator-guide-ar.md](client-operator-guide-ar.md) and the evidence gates in [client-delivery-checklist.md](client-delivery-checklist.md).

## Daily operating workflow
- Owner: edit the relevant module, save the changes, reopen the guest storefront in a private window in AR and EN. Unsaved edits are not published.
- Catalog: create categories, upload approved images, set prices and stock, configure options, then publish. Request-only items are not confirmed inventory. For new merchandising areas, add a custom homepage section linked to a published category.
- Booking: configure service price/duration, weekly hours, exceptions, interval and horizon; verify availability in Cairo time. Filter the register by booking status and appointment date range, sort by creation or appointment date, and open the record to review details. Staff access remains capability-limited.
- Commerce: verify configured shipping and manual payment details. The owner can independently show or hide Confirm with store, WhatsApp, InstaPay and Vodafone Cash; keep at least one method enabled. Confirm with store means no transfer now; WhatsApp coordinates payment in chat; the wallet and InstaPay transfer happens outside the website. Proof upload is optional and verified manually. Never treat an order or uploaded proof as confirmation of receipt.
- Marketing: schedule offers and campaign copy; verify eligible discounts and delivery quotes using an isolated QA database. Keep third-party advertising SDK runtime disabled until independent infrastructure, privacy and provider approval.
- Staff: assign least-privilege roles and verify access on QA, never share the owner password.

## Client inputs still needed
Approved bilingual brand/logo, product/variant images and descriptions, real prices/stock, course scope and fulfillment, seasonal categories, policies, payment accounts, verified contact details, delivery coverage and fees. Egypt governorate shipping is the current configured model; international delivery/currency and a learning platform are not implied.

## Acceptance evidence record
| Gate | Evidence to capture |
|---|---|
| Combined CI | Exact merged commit and successful release, security and unit gates |
| Content | Client-approved brand, actual sellable catalog and policies |
| Visual QA | AR/EN screenshots and human review at 320/390/768/1440px; keyboard, focus, reduced motion, contrast and overflow |
| Commerce | Isolated test order/booking with approved price, discount, stock, delivery and manual payment confirmation process |
| Infrastructure | Persistent DB, encrypted offsite backup, isolated restore, PM2/HTTPS/deploy log |
| Smoke | Read-only production HTTP smoke output and exact deployed commit |
| Handover | Secure credential delivery, walkthrough, support contact and recorded client approval |

No credentials, customer records, sample payment evidence or invented production claims belong in this guide.
