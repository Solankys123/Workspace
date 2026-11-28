# Paste this into the Codex implementation task

The detailed brief is already in this repository at `FolioVerse/CODEX_BUILD_BRIEF.md`.

```text
Build FolioVerse in the existing Solankys123/Workspace repository.

Read FolioVerse/CODEX_BUILD_BRIEF.md completely before implementation. Treat it as the product, visual-design, architecture, privacy, and acceptance specification, subject to applicable repository instructions. This is an implementation task: produce working code and verify it. Do not stop after writing a plan, generating an empty scaffold, or building only a static landing page.

First inspect Git status, applicable AGENTS.md files, existing source, manifests, lockfiles, and the actual runtime. Preserve other team members' work. Keep application changes inside FolioVerse/ and do not restructure the rest of the repository. Use an appropriate task/feature branch without discarding existing changes. Keep one compatible dependency set and one lockfile.

PRODUCT
Create an original, visually outstanding portfolio platform. A person can create and edit a portfolio without email/password signup. Each profile gets a unique /u/:slug URL. Public visitors need no login. New profiles are private. The owner can save drafts, explicitly publish a saved version, and make it private again. Implement server-side persistence and actual private access rules, including images, project pages, resume, metadata, and any public JSON. Prove publication in a second anonymous browser context. localStorage alone is not a backend.

DESIGN
Follow the Studio Edition direction in the brief: warm ivory #F4F2EA, deep ink #171B16, dark chapter surfaces #151A16, restrained lime #D8ED64, oversized editorial typography, generous negative space, subtle chapter markers, and large carefully composed project showcases. Build one exceptional style first. Give the hero a strong identity and position statement, the work section a large featured project plus supporting work, and each project a real narrative case study. Make the Studio calm and usable on phones as well as desktops.

Motion should include refined hero entrances, section reveals, restrained image hover/depth, button/link feedback, and polished menu transitions. Use native scrolling and CSS plus at most one animation library where useful. Respect reduced motion and keyboard/touch input. Do not add an artificial preloader, a replacement cursor, or a mandatory heavyweight 3D scene. Content must remain visible if animation JavaScript fails. Every visible control must work.

TECHNICAL DIRECTION
Use one Astro + TypeScript application with React for Studio/selective interactivity, same-origin server endpoints, and D1 persistence using a compatible official Cloudflare Workers adapter. Check current official docs: do not copy obsolete Pages or Astro.locals.runtime setup. Explicitly avoid unexpected image-transformation or session-storage bindings. The normal local path must work without paid APIs, cloud credentials, or payment details.

Use a shared validated content schema and shared renderer for public pages and the live preview. Keep draft content distinct from the published snapshot. Enforce unique slugs in the database, handle stale saves/publish races, and use a compact schema. Protect small bounded image uploads with ownership and published-snapshot membership checks. Follow the pilot quotas in the brief. Use a print-friendly resume labelled Print / Save as PDF rather than a fake download button.

OWNERSHIP AND PRIVACY
No traditional signup does not mean unauthorised editing. Generate a high-entropy recovery key, store only its digest, and establish a separate revocable HttpOnly owner-session cookie. Show the recovery key once with usable save/copy controls. Support recovery, key rotation, and sign-out. Never put credentials in URLs, localStorage, logs, or screenshots. Authorise every operation against the specific portfolio; block cross-owner access.

Apply server-side visibility gates and no-store policies to all user-derived responses. A draft-only upload on a public profile must remain private. After Make private succeeds, new anonymous requests to previously accessible profile/project/resume/media routes must fail without leaking private content. Do not claim to erase previously downloaded or externally cached copies.

EXECUTION
Proceed through the brief's stages: inspect and define contracts; build the flagship demo; implement persistent ownership/content; connect Studio; complete publication/privacy; refine responsive design and motion; verify and document. Continue autonomously between stages. If parallel workers are available, separate public UI, Studio, backend, and QA after agreeing shared contracts; give one integrator ownership of dependency and lockfile edits.

Use explicitly fictional demo data and original/licensed local assets. Never invent the user's employers, education, awards, testimonials, or results. Do not display unused controls for deferred themes, analytics, AI, or collaboration.

VERIFICATION
Run a real production build plus focused tests for create -> save -> publish -> anonymous view -> private, owner recovery/rotation, cross-owner denial, unpublished draft/media isolation, slug races, stale updates, and rejected unsafe inputs. Test persistence after a local server restart. Inspect the app at 320, 390, 768, and 1440 CSS pixels if browser tooling is available. Check the hero, projects, case study, Studio, mobile menu, keyboard access, and reduced motion. Inspect screenshots and refine visual defects; do not call a compiled page visually verified. Report only measured performance results, with their environment.

Keep the task at zero additional expenditure. Do not buy services, activate a paid plan, deploy publicly, change permissions, or merge a PR. Prepare the optional deployment guide after the local app is complete. If a dependency or tool is blocked, finish all independent work and identify the exact blocker without fabricating success or quietly removing a required feature.

FINAL HANDOFF
Return what was implemented, exact tested install/migrate/dev/build/test commands, demo/create routes, ownership and privacy behaviour, actual verification outcomes, safe visual evidence when available, deferred features, remaining limitations, and whether any commit/push/PR occurred. Leave working code, not another plan.
```
