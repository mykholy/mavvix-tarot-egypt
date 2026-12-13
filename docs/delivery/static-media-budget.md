# Static media performance budget

Tracks delivery issue #4. This gate measures repository assets, not live PageSpeed.

- Current generated WebP inventory at f59ee2c: 35 files, 3,483,234 bytes total; largest 136,862 bytes.
- CI fails when a generated file exceeds 160 KiB or the collection exceeds 4 MiB, in addition to current format, decode, dimension and SHA-256 checks.
- These limits apply to generated static images only. Uploaded media uses the bounded WebP encoder and responsive derivatives; payment proof is private and separate.
- A passing budget does not guarantee LCP, INP, CLS, accessibility or Google scores. Measure the actual production origin after deployment and document mobile/desktop route-specific results; the total asset inventory is not a page payload.
- Do not change image URLs or use long immutable caching on stable filenames that may be replaced.
