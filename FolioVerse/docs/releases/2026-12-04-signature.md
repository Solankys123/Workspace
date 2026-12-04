# Signature production deployment — 4 December 2026

## Release

- Production URL: https://folioverse.solankys98.workers.dev
- Existing profile checked: https://folioverse.solankys98.workers.dev/u/sandeep-solanki-pro
- Deployment time: 4 December 2026, 09:12:30 IST (03:42:30 UTC).
- Source release commit: `833f2f23d3d2c01deaf3dd2d593552b723e82104`.
- Feature commit: `432b080c6bde9022943529fa665a68529e68985d`.
- Release branch: `deploy/folioverse-signature`.
- Worker: `folioverse`.
- Worker version: `d186e228-8a22-41bf-afe6-7bf930006e75`.
- Deployment ID: `ef45ceaf-ffa5-4fa9-9d1c-82111556eb53`.
- Traffic allocation: 100% to the Signature version, confirmed by the Workers deployments API after deployment.

This release adds ten Signature themes, the public theme collection and demos, and rich certification cards with optional images, issuer, date and verification links. Existing themes remain available.

## Production configuration

The release reconciles the source configuration with the live Worker:

- Existing D1 binding `DB`, database `folioverse`, ID `3eb5d5b0-1099-424d-824d-9061e971a78a`.
- Existing `ASSETS` binding.
- `REGISTRATION_OPEN="false"`.
- `LOCAL_HTTP` absent.
- Compatibility date `2026-11-28` and `nodejs_compat`.
- workers.dev enabled; preview URLs disabled.
- Existing standard usage model, with no additional infrastructure provisioned.

No SQL migrations changed in this release. No remote migration, reset, profile import, ownership change or content edit was performed.

## Build and deployment

Using the pinned project dependencies:

1. `npm run check`: 83 files, zero errors, warnings or hints.
2. `npm run build`: passed.
3. `npx --no-install wrangler deploy --dry-run --config dist/server/wrangler.json --outdir .wrangler/release-dry-run`: passed; the intended DB, ASSETS and closed-registration bindings were reported.
4. Uploaded the complete manifest of 134 public assets through Cloudflare's asset upload API; all three upload buckets succeeded.
5. Uploaded the verified 47-module Worker build as a new, initially undeployed version with the completed asset manifest.
6. Inspected the staged version's bindings and compatibility settings, then created the 100% production deployment.
7. Confirmed the active deployment, bindings and subdomain settings again through the API.

Cloudflare reported a 33 ms startup time when accepting the version. This is an upload-time platform measurement, not a production request-latency or CPU benchmark.

The assets configuration preserves the generated `_headers` rule for immutable `/_astro/*` resources.

## Live browser verification

The connected browser successfully rendered:

- The production home page and `/themes` collection.
- All ten Signature demos: noir, swiss, atelier, index, monochrome, terminal, blur, frame, gallery and minimal.
- The existing Sandeep Solanki portfolio, portrait and multiple published project images.
- The published FolioVerse case study, full-screen image viewer, and Next-image navigation.
- The generated résumé for the existing profile.
- The existing authenticated Studio, including the ten Signature choices under Layout and the certification editor under About.

No application console errors were captured on the checked demo, profile, Studio and résumé pages. The nine demos measured with DOM geometry had no horizontal document overflow at the browser's 1265 px viewport; the Night Console demo was visually inspected and its project selector was exercised.

The Studio remained Saved, with Save draft disabled. Its existing Classic presentation and published content were not changed by these checks.

## Validation scope

These checks were production smoke checks, not a complete browser regression run. The full Playwright browser suite, hosted Lighthouse results and production load/CPU measurements were not run for this deployment. Earlier request-test and manual browser evidence is recorded in [SIGNATURE_VERIFICATION.md](../SIGNATURE_VERIFICATION.md).

The production browser checks used the existing browser session. They should not be interpreted as a fresh anonymous ownership/privacy test or a new certificate-upload test against production.

## Rollback reference

- Previous live Worker version: `d5f8f2b4-2a27-4c94-8de6-b8e085d3c930`.
- Previous deployment: `6c950115-e107-4b81-92d8-5b5d1f73285c`.

If an operator needs to roll back, create a Workers deployment assigning 100% traffic to the previous version after checking the current deployment. A code rollback does not restore or reverse D1 data changes.

Cloudflare API references: [asset direct uploads](https://developers.cloudflare.com/workers/static-assets/direct-upload/) · [versions and deployments](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/).
