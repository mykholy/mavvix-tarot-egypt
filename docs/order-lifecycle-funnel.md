# Order lifecycle funnel

Owner analytics only. Cohort: order creation date using the existing Cairo date boundaries (7, 30 or 90 days). Count distinct orders reaching each operational stage to date, including historical milestones before cancellation. Current advanced states imply required prior steps, which also supports legacy records. Completion can bypass shipping; report shipping and current cancellation separately. Refunds do not rewrite operational history. No client identifiers, payment claims, visitor tracking, or external calls. Visitor-to-checkout conversion requires separately consented event instrumentation.

Release gates: TypeScript/build, API E2E (empty cohort, totals, cancellation and refund invariance), responsive browser panel. Validate both languages and database query cost on realistic production volume before release.
