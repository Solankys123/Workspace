# Local verification

The checks ran in the Codex Linux x86-64 environment with Node 24.22.3, npm 11.19.1, and system Chromium 156.0.8078.79. The built Worker ran in local Wrangler with an isolated D1 database for each test.

## Results

| Check | Result |
| --- | --- |
| `npm ci --no-audit --no-fund` | Installed the pinned dependency set from the lockfile |
| `npm run db:migrate` | Applied the schema and passed a repeat run |
| `npm run check` | 0 errors, warnings, or hints |
| `npm run build` | Built the Worker and prerendered the landing page, demo, three case studies, and demo résumé |
| `npm test` | 10 passed |
| Development to preview persistence | A profile saved and published through `npm run dev` remained readable through `npm run preview` after shutdown. The owner session still worked. The synthetic profile was deleted after the check. |

The suite verified private creation and one-time key copy/download, failed-save retry, and draft preview. A separate anonymous Chromium context saw a saved publish, its uploaded case-study image, and the print-friendly résumé. After Make Private, subsequent anonymous requests to the portfolio, projects, résumé, and images returned neutral 404 responses. The suite also covered Worker restart, unpublished assets, hidden sections and contact fields, recovery, rotation, revocation, cross-owner access, stale saves, input validation, and concurrent slug and capacity limits.

Chromium checked the demo, case study, long-name profile, and Studio at 320, 390, 768, and 1440 CSS pixels. Visual review caught cramped headline spacing, a narrow-screen banner wrap, and missing Studio arrow glyphs. The final build includes the fixes. Keyboard menu navigation, reduced motion, and public rendering with JavaScript disabled were exercised.

## Local demo performance

A Lighthouse 13.6 mobile lab run on the final built `/demo/` in Headless Chromium 156 recorded a performance score of 100, LCP of 1.82 seconds, CLS of 0, and total blocking time of 0 ms. The demo's only script was 2,004 bytes inline, or 837 bytes when gzip-compressed in a separate build-size measurement. Production traffic, field Web Vitals, and hosted Worker CPU use remain unmeasured.
