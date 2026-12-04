# Studio image picker — production release

Deployed on 4 December 2026 at 09:46 IST (04:16 UTC).

## Source and deployment

- Source commit: `f0a86882ad300bed2bebfeea8aa9e3746b3f1af7`
- Branch: `deploy/folioverse-signature`
- Worker: `folioverse`
- Production URL: https://folioverse.solankys98.workers.dev
- Studio: https://folioverse.solankys98.workers.dev/studio
- Version: `f9ce1437-cb69-4bf4-9e5d-c7aacb28dbb7`
- Deployment: `d8b36d43-815f-4459-8502-7d810a1d9680`
- Traffic: 100% on this version, confirmed through the deployments API.
- Previous production version, retained for rollback: `d186e228-8a22-41bf-afe6-7bf930006e75`

## Change

The shared image dropdown showed every portfolio image in every image field. It is replaced with a compact selected-image preview and an explicit thumbnail chooser.

- Portrait choices use the identity image collection.
- Project choices use the exact project's stable ID. Images already attached to another slot are excluded to prevent duplicate gallery entries; the existing order controls move gallery images into the cover position.
- Certificate choices show images attached to certificate cards.
- Company logos remain a separate asset kind and collection.
- Unattached uploads appear only after opening **Unused uploads**. Older uploads have no stored category, so their previews and dimensions identify them without inventing a filename or type.
- Existing selections, including shared images, remain intact. Hidden sections still reserve their images.
- Direct upload, remove-from-field, keyboard dismissal, and focus restoration are retained. Upload completion is guarded against updating a removed or replaced field.

No schema migration, dependency change, or production content edit was required. Existing D1 and ASSETS bindings, compatibility date, closed registration, and the absence of LOCAL_HTTP in production were preserved.

## Verification

- `npm run check`: 85 files, zero errors, warnings, or hints.
- `npm run build`: passed.
- `npm test -- tests/unit/image-choices.spec.ts`: 8 passed. Covers scope isolation, hidden references, shared selections, duplicate exclusions, unused legacy uploads, asset kinds, undo-style reference changes, and stable project identity.
- `git diff --check`: passed.
- Production packaging: Wrangler dry run passed with the generated server configuration; 47 Worker modules and 134 static assets packaged. Only two changed static assets needed uploading.
- Live browser check on the deployed Studio: portrait chooser displayed one profile photo; the project's cover chooser displayed that project's cover only; the empty certificate field displayed zero certificate images; its two unused uploads appeared only when explicitly requested; logo chooser displayed three company logos.
- Live Escape dismissal restored focus to the opening control. Merely browsing choices left Save draft and Undo disabled. No browser console errors were recorded during these checks.
- At a 390 × 844 viewport, the chooser fit within the viewport and had zero internal horizontal overflow. The temporary viewport override was reset.
- The public portfolio still opened with its expected title and hero content.

New browser regression cases are in `tests/e2e/image-picker.spec.ts`; existing Studio and logo selectors were updated. These Playwright browser cases were not executed in this environment because the runner's Chromium executable was unavailable. The manual live checks above are separate from automated E2E results. Selection persistence and upload mutations were not exercised against production data.
