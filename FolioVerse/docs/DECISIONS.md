# Implementation decisions

- Astro prerenders the landing page and fictional demo in Node. The official Cloudflare adapter serves real portfolios, Studio, and API routes in workerd from one origin. React provides the editor and shares the portfolio renderer with Astro’s public pages.
- D1 stores one draft and at most one public snapshot per portfolio. Separate draft revision and state version checks protect edits, publication, and privacy transitions.
- The publication filter builds a snapshot and asset manifest using visible sections and opted-in contact information. Each asset is immutable and checked against its owner or the current public manifest on access.
- Astro framework sessions and runtime image optimisation are disabled. D1 holds revocable owner sessions and small WebP assets, so the application has one data binding. The demo ships with static sample assets.
- Public routes use CSS and small browser scripts for motion. The browser’s reduced-motion preference takes precedence over the site setting. The print view uses browser printing.
- The application ships one visual style. Extra themes, collaborative editing, custom domains, PDF generation, hosted video, analytics, AI features, and public profile directories are outside this release.
