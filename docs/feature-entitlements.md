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

## Additional contracted module switches (all default on)

| Environment variable | Default | Behavior when off |
|---|---|---|
| TAROT_FEATURE_OVERVIEW | 1 | Hide dashboard; choose another enabled section or safe empty administration shell. |
| TAROT_FEATURE_ORDERS | 1 | Hide order management, deny its operational actions and pause new checkout. Existing guest tracking, receipts and proof submission remain. Re-enable before fulfilling outstanding orders. |
| TAROT_FEATURE_CUSTOMERS | 1 | Hide customer directory and deny CRM list/tag actions. Existing customer accounts and history are preserved. |
| TAROT_FEATURE_BOOKINGS | 1 | Hide booking register and pause new appointments. Existing tracking remains. |
| TAROT_FEATURE_PRODUCTS | 1 | Disable product edits and pause new checkout; existing public catalog remains readable. |
| TAROT_FEATURE_CATEGORIES | 1 | Disable category management; retain existing category links and data for products. |
| TAROT_FEATURE_SERVICES | 1 | Disable service editing and pause new appointments; retain service information. |
| TAROT_FEATURE_SCHEDULE | 1 | Disable schedule editing and pause new appointments. |
| TAROT_FEATURE_BRAND | 1 | Disable identity/navigation/brand editing; retain saved brand on the website. |
| TAROT_FEATURE_MEDIA | 1 | Disable media library operations and uploads; retain referenced images and receipt evidence. |
| TAROT_FEATURE_SLIDES | 1 | Hide slide management and serve fallback static hero rather than saved slideshow. |
| TAROT_FEATURE_SECTIONS | 1 | Hide homepage section management and stored section rendering. |
| TAROT_FEATURE_ZODIAC | 1 | Disable traditional zodiac editor and interactive zodiac directory/tool. |
| TAROT_FEATURE_LUNAR_ZODIAC | 1 | Disable lunar zodiac editor, route and public teaser. |
| TAROT_FEATURE_ARTICLES | 1 | Disable editorial management, journal routes and sitemap entries. |
| TAROT_FEATURE_FAQ | 1 | Disable general FAQ editing, route, homepage block and sitemap entry. Product-specific FAQs remain product content. |
| TAROT_FEATURE_SHIPPING | 1 | Disable shipping configuration; continue using saved shipping rules for existing and new orders. |
| TAROT_FEATURE_SETTINGS | 1 | Disable general settings editing, preserve saved payment/contact/legal rules. |
| TAROT_FEATURE_STAFF | 1 | Hide staff administration and deny staff management mutations; existing credentials and RBAC remain valid. |
| TAROT_FEATURE_AD_PIXELS | 1 | Hide advertising pixel editor and disable landing pixel configuration; existing independent approval/kill-switch still applies. |
| TAROT_FEATURE_REVIEWS | 1 | Hide product review UI and moderation, deny review read/submit/moderate actions. |

Environment entitlement is an outer gate; enabled modules still require saved settings, publication rules and existing authorization. Public config projections never overwrite the stored configuration; owner config snapshots retain the saved settings to support safe editing of other modules, but disabled module settings cannot be changed through config saves. Staff permissions alone cannot override entitlement. Disabling is reversible and does not delete data. Do not switch off promised functionality or existing customer entitlements to compel payment. Confirm obligations before changing a running store. Existing guest tracking, payment evidence, account access, legal pages, login, security and backup remain available. Order/booking management off pauses operational changes, so re-enable to process outstanding requests, returns or refunds; it never cancels or deletes those records. Do not disable a module during active fulfilment without an operational plan. Some switches disable management rather than public reads (e.g. brand, category, shipping) because removing saved core data would break existing contracts or purchases. The raw owner config snapshot remains available for revision-safe edits, but disabled module config mutations are denied. Advanced external messaging, CAPI, general AI agent and offline PWA are not delivered by these flags.

CI enables all 29 flags for the existing synthetic functional suite, then restarts with optional features at defaults and promotion/display explicitly off, checks API/UI boundaries and stored config, then checks all modules explicitly off, public read/safety exceptions and re-enables all modules on the same isolated database. This is not authorization to change production.
