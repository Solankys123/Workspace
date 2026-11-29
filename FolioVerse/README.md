# FolioVerse

FolioVerse Studio Edition lets creators build a case-study portfolio, save a private draft, and publish a specific saved version at a unique `/u/:slug` URL. Visitors can view public portfolios without signing in. Creators manage access with a recovery key and a separate browser session.

## Run locally

Use Node 24.22.3 and npm 11.19.1. Run these commands from `FolioVerse/`.

```sh
npm ci --no-audit --no-fund
npm run db:migrate
npm run dev
```

Open `http://127.0.0.1:4321`. The local worker and D1 emulator run without a Cloudflare account, API key, or payment details.

| Path | Use |
| --- | --- |
| `/` | FolioVerse home |
| `/demo` | Fictional sample portfolio with case studies, ready without seeding |
| `/themes` | Browse the ten Signature themes and open their full demos |
| `/demo/themes/:theme` | A theme demo with matching case studies and résumé, for example `/demo/themes/noir` |
| `/create` | Create a private portfolio and save its recovery key |
| `/studio` | Edit, preview, publish, or make the current portfolio private |
| `/recover` | Restore the Studio session using a saved recovery key |
| `/u/:slug` | Published portfolio, with project and print-friendly resume routes |

An active session manages one profile. Keep the recovery key somewhere private. Anyone who has it can restore ownership. Rotate it from Studio if it is lost while you still have a session, or if someone else may have obtained it. Key rotation revokes earlier sessions and issues one replacement session.

Save Draft updates the private working copy. Publish replaces the public snapshot with the current saved revision. Make Private blocks new unauthorised requests for the portfolio, case studies, resume, and referenced media. Previously downloaded copies and already open pages remain outside the app’s control.

## Themes and certifications

In **Studio → Layout → Signature · 10**, choose a theme and review the live preview. The seven original themes remain available under **Original · 7**. Theme changes stay in your draft until you publish. Full demos are available from the picker and `/themes`.

In **Studio → About**, add a certification name and optionally upload its image, enter an issuer or issue date, and supply a credential link. The link is optional even when an image is attached. Use **Add details** to turn an existing text certification into an editable card; cards can be reordered. Published images open in a zoomable viewer, and certificate names and links also appear in the generated résumé. Hiding About and publishing removes its certifications from the public snapshot.

These additions use the existing portfolio content and image storage. They introduce no new dependencies or database migration; existing drafts and text certifications remain supported.

## Check and preview

```sh
npm run check
npm run build
npm test
npm run preview
```

Run one local server at a time on port 4321. The preview starts the built Worker through Wrangler. The Playwright suite uses separate, temporary D1 state and an isolated listening port. Use a local Chromium installation or install Playwright’s Chromium with `npx playwright install chromium`. The Playwright configuration uses a system Chromium when available.

Migrations, development, and built preview share `.wrangler/state/`. To reset your local environment, stop the local server and move that directory aside, then rerun `npm run db:migrate`. This clears the active local profiles, assets, and sessions. Keep the moved directory if you may need the data again.

```sh
mv .wrangler/state ".wrangler/state-backup-$(date +%Y%m%d-%H%M%S)"
npm run db:migrate
```

See [implementation decisions](docs/DECISIONS.md), [local verification results](docs/VERIFICATION.md), [Signature and certification verification](docs/SIGNATURE_VERIFICATION.md), and [optional Cloudflare deployment guidance](docs/DEPLOYMENT.md).
