# Signature themes and certificate cards: verification

Verified on 29 November 2026 against the local built Cloudflare Worker. This report distinguishes automated request checks from browser review and tests that could not run in this environment.

## Delivered

- Ten new Signature themes: Night Console, Swiss Archive, Plain Executive, Floating Index, Monochrome, Purple Stack, Soft Focus, Creative Frame, Gallery and Minimum One.
- Studio theme cards and full demos at `/themes` and `/demo/themes/:theme`, including themed case studies, recruiter pages and printable résumés.
- Original seven themes remain available. Initial creation retains those seven; the ten additional choices are available while editing in Studio.
- Real project selection in Night Console and Creative Frame; technology filtering in Swiss Archive and Floating Index; reduced-motion support and server-rendered content.
- Rich certificate cards with a required name and optional issuer, date, uploaded image and credential link. Existing text credentials are retained and can be upgraded with **Add details**.
- Native certificate image viewer with Zoom, Close, Escape and focus restoration.
- Exact server-rendered accent style hashes in CSP. No blanket `unsafe-inline` allowance.
- No package changes, SQL migrations, paid services or template asset imports.

See [reference research](SIGNATURE_REFERENCE_RESEARCH.md) for the original sources and the difference between observed reference behavior and FolioVerse's implementation. See [certificate documentation](CERTIFICATIONS.md) for data compatibility and image visibility rules.

## Automated checks that passed

| Check | Result |
| --- | --- |
| `npm run check` | 83 files; zero errors, warnings or hints |
| `npm run build` | Production Worker and prerendered demos built successfully |
| Signature HTTP integration | 1 passed |
| Existing ownership integration | 4 passed |
| Certification API boundaries | 1 passed |
| `git diff --check` | Passed |

The six request-based tests cover:

- All ten selected themes rendering published content in saved project and section order.
- Credential names, optional links, legacy deduplication and hidden About content.
- Public portfolio, case-study, recruiter and résumé routes; private routes and media returning neutral `404` responses.
- Published media remaining available until the revised snapshot is published, and otherwise unreferenced hidden credential images becoming private afterward.
- Rejection of foreign image IDs, unsafe credential URLs and duplicate credential IDs.
- Public view-query parameters retaining the owner's chosen theme.
- Exact SHA-256 hashes for the actual rendered custom-accent style attributes on four dynamic surfaces per theme: public portfolio, public case study, owner preview and owner case-study preview. Arbitrary inline style permission remains absent.
- Forty Signature demo routes returning `200`, plus all five Ultra demo recruiter destinations.
- Existing recovery/session revocation, stale revisions, concurrent slug claims, profile limits and media race behavior.

The CSP integration check caught an actual rendering race: asynchronous digest generation could run after Astro emitted its CSP. The final implementation computes the small style hashes synchronously with the runtime's existing `node:crypto` compatibility, then registers them before rendering.

## Browser review that completed

Reviewed the app through the supported cloud browser against a built Worker with a separate temporary local D1 database. Only fictional test content was created.

- Visually inspected the collection page and all ten desktop demo hero compositions.
- Created a private test portfolio through the actual UI and continued into Studio after saving its recovery key. No recovery key was included in screenshots, logs or this report.
- Selected Night Console in Studio; checked Undo/Redo and theme persistence after reload.
- Added a named certification, issuer and date while leaving its credential link empty.
- Uploaded a real WebP fixture through the file chooser; verified it appeared in the editor and saved preview after reload. The image was clearly illustrative artwork, not an asserted qualification.
- Published that local test profile, opened the certificate viewer, activated Zoom, closed with Escape, and confirmed focus returned to the originating image link.
- Returned the local test profile to Private using the actual Studio control.
- Switched all ten themes in the Studio mobile preview with a long display name. At the measured 373-pixel content width, each preview had zero horizontal overflow and its name had zero text overflow. Decorative artwork outside its own box remained clipped without expanding the preview.
- Changed Night Console's hero project and confirmed its visible image/caption selection changed.
- Applied a Swiss Archive technology filter, confirmed the matching project, and reset it to restore the saved three-project order.
- Followed the Swiss case-study, recruiter, return-to-portfolio and printable résumé links.
- Activated the visitor's reduced-motion control and inspected the resulting static Soft Focus layout.

The managed preview was restarted after a production rebuild so Wrangler could reload the new static asset manifest. A temporary missing demo/asset response from the old running preview was resolved by that restart.

## Verification limits

The full browser-based Playwright suite has **not** passed in this environment. There is no working Chromium executable in the executor, and the official Playwright browser download returned HTTP `403`. The cloud-browser review above is separate evidence; it is not reported as an automated E2E pass.

New browser specs are included for certificate editing/legacy conversion/Undo/Redo, uploads and dialog focus, all ten themes at 320/390/768/1440 widths, long names, JavaScript-disabled rendering, motion preferences and Studio persistence. The exact 320/390/768/1440 matrix and no-JavaScript browser cases remain to be executed on a machine with Chromium. The manual 373-pixel Studio review does not replace that matrix. Public custom-accent permission was verified from actual SSR markup and CSP hashes; the native colour-picker interaction was not independently completed in browser review.

No hosted Lighthouse score, Worker CPU benchmark or production deployment is claimed. The source branch is independent of the existing deployment branch; production portfolio data was not used or changed.

## Reproduce locally

From `FolioVerse/`:

```sh
npm ci --no-audit --no-fund
npm run db:migrate
npm run check
npm run build
```

Run the request checks without a browser:

```sh
npm test -- tests/integration/ownership.spec.ts tests/integration/signature.spec.ts
npm test -- tests/e2e/certifications.spec.ts --grep "Credential images"
```

For full browser verification, use a working system Chromium via `CHROMIUM_PATH`, or install the official browser and run the complete suite:

```sh
npx playwright install chromium
npm test
```

The test harness uses isolated temporary D1 state. It does not reset the normal local portfolio database.
