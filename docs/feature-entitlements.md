# Deployment feature entitlements
Only the deployment operator changes these server-side environment variables. They are not client-editable settings. Use `1` or `true` for enabled, `0` or `false` for disabled; unset/empty uses the documented default. Invalid nonempty values fail closed. Restart the actual application process after changing its environment and verify the web and admin. These are not payment-provider credentials or a tamper-proof licensing system for a customer with server access.

| Environment variable | Default | Scope |
|---|---|---|
| TAROT_FEATURE_LOYALTY | 0 | New point earning/redemption, admin editor. Existing earned balances and historical reconciliation remain available. |
| TAROT_FEATURE_CART_RECOVERY | 0 | Saved-cart capture/restore, admin/staff list and contact. Forget/remove/purge stay authorized for privacy/retention. |
| TAROT_FEATURE_PRODUCT_BUNDLES | 0 | Product-set presentation and editor; ordinary products/orders remain. |
| TAROT_FEATURE_CAMPAIGNS | 0 | Published campaign pages, sitemap inclusion, first-party attribution collection and editor. |
| TAROT_FEATURE_GROWTH_STUDIO | 0 | Growth hub navigation and shortcuts; does not implicitly disable the individual modules. |
| TAROT_FEATURE_ADVANCED_ANALYTICS | 0 | Detailed analytics navigation and funnel, campaign, promotion reports. Basic dashboard metrics stay available. |
| TAROT_FEATURE_PROMOTIONS | 1 | Agreed promotion engine, coupon entry and scoped promotion actions. |
| TAROT_FEATURE_MARKETING_DISPLAY | 1 | Agreed scheduled banner/popup and editor. |

Environment entitlement is an outer gate; enabled modules still require saved settings, publication rules and existing authorization. Public config projections never overwrite the stored configuration; owner config snapshots retain the saved settings to support safe editing of other modules, but disabled module settings cannot be changed through config saves. Staff permissions alone cannot override entitlement. Disabling is reversible and does not delete data. Do not switch off promised functionality or existing customer entitlements to compel payment. Confirm obligations before changing a running store. Existing order tracking, payment, returns, refunds, account access, security and backup remain core and must not be blocked. Additional core module switches require dependency analysis and tests; do not claim universal module control. Advanced external messaging, CAPI, general AI agent and offline PWA are not delivered by these flags.

CI enables all eight flags for the existing synthetic functional suite, then restarts with optional features at defaults and promotion/display explicitly off, checks API/UI boundaries and stored config, and restarts with features enabled again. This is not authorization to change production.
