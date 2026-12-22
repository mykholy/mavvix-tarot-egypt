# Love and Karma Spell — release handover and acceptance

## Canonical URLs
- Arabic: https://lkspell.com/ar
- English: https://lkspell.com/en
- Owner/staff administration: https://lkspell.com/ar/admin
- English administration: https://lkspell.com/en/admin

These are the confirmed canonical delivery URLs. The former preview domain is not the client handover URL. Do not include credentials in this document, issue comments or public messages.

## Operator before release

1. Confirm exact final main SHA and green Node 22 / 22.14, security and pixel workflow gates. Candidate screenshots and synthetic data do not certify production.
2. Confirm the actual persistent SQLite path, current Forge mode (standard checkout or native release), PM2 process and Node version. Do not use an empty database or replace the persistent file.
3. As the deployment owner, use the existing online backup and isolated restore scripts in [production deployment](production-deployment.md). Record snapshot verification and table count; retain encrypted offsite copies independently. A drill must never overwrite the live database.
4. Review the 29 flags in [feature entitlements](feature-entitlements.md). Six additional features default off; maintain agreed client functions. Preserve existing customer obligations. Do not replace the whole production .env with the example. Keep provider integrations disabled unless approved.
5. Use the correct Forge deployment procedure only after backup and owner approval. Verify application readiness, running release directory, source revision and build provenance. Run node scripts/tarot-release-smoke.mjs https://lkspell.com (19 read-only public checks). Restore any temporary edge/security changes.
6. Verify actual owner login, rotate previously shared credentials through the supported owner procedure, confirm former credentials no longer authenticate, remove unneeded staff access, and keep secrets private. Confirm private repository visibility as approved at release.

## Client content and operational acceptance

- Confirm the actual Arabic/English brand, logo, categories, contact, policies and catalog. Use the Excel workbook as a collection format, not as direct CSV import. Prepare and preview CSV with actual SKUs, media IDs, names, variant prices and available quantities. Never invent stock or publish illustrative data as real inventory.
- For courses and services purchased through the store: use product fulfillment digital or service, respectively. A nonphysical-only cart has zero shipping and no address; mixed carts retain physical shipping. Confirm delivery instructions, availability and manual post-payment fulfillment. This is not an LMS or automated course access.
- Confirm actual InstaPay/Vodafone Cash recipients and payment proof process; manual transfer verification is not automated payment capture. Approve shipping fees, regions, delivery windows, booking calendar and existing refund obligations.
- Review the storefront and admin on AR/EN phone and desktop. Run all write tests (product edit/save/discard, checkout, payment proof, cancellation/refund, service fulfillment and role changes) only on an isolated QA deployment with a separate database and approved synthetic data, with external providers disabled. Never run write tests against the live database, even with test accounts. Production verification is read-only until authorized real business operations begin.
- Review final Lighthouse scores on candidate and actual deployment. Record mobile performance exceptions if 90+ is not achieved; do not market the score as certified. Record manual visual sign-off independently of automated screenshot checks.

## Handover

Demonstrate catalog/variant/media management, content and homepage controls, shipping, order and payment management, booking, roles and permissions, and the difference between product-based courses/services and appointment booking. Explain who handles support and fulfillment. Supply login privately after secure rotation. Record accepted scope, any explicit exceptions and client sign-off; defer advanced messaging, CAPI, full AI agent, offline PWA and additional marketing integrations as agreed.

## دليل تشغيل مختصر للعميلة (AR)

- الدخول إلى [لوحة الإدارة](https://lkspell.com/ar/admin) بالحساب الذي يتم تسليمه بطريقة آمنة. يُفضّل استخدام حساب مستقل لكل مشرف ومنح أقل صلاحيات لازمة لأداء عمله.
- **المنتجات والأقسام:** تعديل الاسم والسعر والتوفر والصور والمتغيرات بالعربي والإنجليزي، ومراجعة المنتج على المتجر بعد الحفظ. إخفاء المنتج غير المتاح بدلاً من حذف سجل مرتبط بطلب سابق.
- **الصفحة الرئيسية والمجلة:** مراجعة ترتيب وظهور الأقسام والسلايدر والمقالات من أدوات المحتوى. معاينة الصفحات باللغتين قبل اعتماد التعديلات.
- **الطلبات:** مراجعة بيانات الطلب والمبلغ وطريقة الدفع والشحن، ومطابقة الحوالة الفعلية مع إثبات الدفع قبل اعتمادها. رفع صورة التحويل لا يعني استلام المبلغ؛ لا تعتمدي الدفع قبل التحقق من الحساب المستلم. تحديث حالة الطلب وفق التنفيذ الفعلي.
- **الجلسات:** مراجعة نوع الجلسة وموعدها وبيانات الحجز، والتحقق من الدفع عند الحاجة. تحديث الحالة وفق الموعد المحدد، وتجنب حجز نفس الموعد مرتين. المنتجات الرقمية المباعة من المتجر تختلف عن حجز موعد.
- **الطباعة:** من تفاصيل الطلب أو الحجز افتحي خيار الطباعة وراجعي المعلومات والمبلغ والشعار وبيانات التواصل قبل حفظ PDF أو الطباعة. تحققي من حالة الدفع بشكل منفصل من سجل الطلب أو الحجز أو بيانات التحويل حسب الحالة؛ لا تعرض معاينة الطباعة حالة الدفع ولا تعني اعتماد الحوالة تلقائيًا.
- **الإعدادات:** مراجعة بيانات التواصل والشعار وسياسات المتجر والشحن وطرق الدفع. عدم نشر بيانات حساب تحويل غير مؤكدة. اختبري أي تعديل مؤثر في بيئة QA أولاً.
- **الدعم والحماية:** عدم مشاركة كلمة المرور؛ إبلاغ فريق الدعم عند تعذر الدخول أو ظهور خطأ. تُحفظ النسخ الاحتياطية واستعادتها لدى مسؤول التشغيل، ولا تُرسل عبر روابط عامة.

## Final acceptance evidence

Record the exact deployed SHA, smoke-check result, date and verified backup/drill references privately, and both mobile/desktop visual results. Use a synthetic QA database for writes (including staff roles, bookings, test-only payment proof, and order status changes). Record which configured methods were covered and ensure test-only external providers are disabled. A successful synthetic test does not prove a real transfer was received. Keep production read-only for test purposes; do not create fake orders or transfer receipts in the client database. Keep the issue open if any acceptance criterion remains unverified.
