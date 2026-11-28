# FolioVerse — Codex implementation brief

**Prepared:** 28 November 2026  
**Repository:** `Solankys123/Workspace`  
**Application boundary:** `FolioVerse/`  
**Release:** Studio Edition, first complete local release  
**Status of this document:** An implementation specification. The application has not been implemented or tested by preparing this brief.

## 1. The assignment

Build an original, exceptionally polished portfolio platform that a four-person team can proudly demonstrate to an organisation. A creator should turn their experience and projects into an attractive personal website without writing code. Every profile receives a distinct `/u/:slug` URL. Anyone can view a published public profile without signing in. Its creator can edit privately, explicitly publish changes, and make the profile private again.

The user prioritises outstanding visual quality, thoughtful motion, and strong project presentation. Deliver a working product with those qualities, not merely a marketing landing page or a static portfolio sample.

There must be **zero compulsory additional expenditure**: no paid API, purchased asset, required custom domain, premium template, or mandatory paid service. A full local development and demonstration path is mandatory. Cloud hosting is a documented optional next step within current free allowances; unlimited free hosting is not promised.

### What completion means

One cohesive flagship portfolio design, a functioning Studio, persistent server-side data, recovery-key ownership, real project case studies, distinct URLs, and tested public/private behaviour. A portfolio created in one browser must be viewable in a second anonymous browser after publication. Making it private must block subsequent unauthorised requests to its app-controlled content.

### Working rules for Codex

1. Inspect Git status, the existing files, applicable `AGENTS.md` instructions, manifests, lockfiles, and the actual runtime before making changes. This repository was observed to contain a root README and `FolioVerse/README.md`; recheck rather than assume it is still unchanged.
2. Keep all new application source, configuration, migrations, tests, and documentation inside `FolioVerse/`. Preserve unrelated repository files and existing edits. Do not introduce a root monorepo or root-wide dependency changes.
3. Use the existing task branch if appropriate. Otherwise create a feature branch only after checking the working tree. Do not reset, clean, force-push, or silently move somebody else's work.
4. This is an implementation task. Work in runnable stages and continue through integration and verification. Do not finish after writing another plan or scaffolding empty components.
5. Make routine design and implementation decisions autonomously. Record material deviations in `docs/DECISIONS.md`; preserve the user's requirements.
6. Follow the repository's package-manager convention where it exists. If none exists for this independent folder, use npm with one committed matching lockfile. Record the tested Node version.
7. Use compatible installed/current stable dependencies and their official documentation. Do not assume a version number or combine examples from incompatible framework generations.
8. Never expose keys or session tokens in source, terminal output, screenshots, URLs, documentation, or the final report.
9. Do not purchase, subscribe, enter payment details, deploy publicly, change repository permissions, or merge a pull request as part of this first implementation task. Prepare deployment instructions after the local result is complete.
10. If credentials, network access, browser tooling, or another real dependency is missing, complete all independent work and report the exact remaining blocker. Do not label a simulation as a completed capability.

## 2. Scope: finish one exceptional product slice

| Required for this release | Deferred until the core is verified |
| --- | --- |
| One flagship Studio Edition design | Multiple independent themes or a theme marketplace |
| Responsive public portfolio and case studies | A navigable 3D world or obligatory WebGL scene |
| Simple guided creation and editing | Arbitrary drag-and-drop page construction |
| Server-persisted drafts and explicit publication | Real-time team co-editing and comments |
| Unique slug and shareable public URL | Custom domains and subdomain provisioning |
| Secure owner session and recovery key | Email, social-login, or password accounts |
| Public/private switch with server enforcement | Unlisted links, guest invitations, access passwords |
| Small protected image uploads | Video hosting and arbitrary file storage |
| Print-friendly resume using the same content | Server-side PDF generation |
| Basic metadata and generic social preview | Personalised dynamic social-image rendering |
| Validation, meaningful tests, visual refinement | AI writing, GitHub import, visitor analytics |

Do not place nonfunctional controls for deferred features in the interface. A roadmap belongs in documentation.

## 3. Art direction: FolioVerse / Studio Edition

Create a confident editorial experience: warm ivory, deep ink, a restrained lime accent, oversized typography, generous space, and large project visuals. The person and their work are the focal points. Use a quiet, efficient editor behind the expressive public presentation.

This is our original design proposal. References are useful for principles, not for copying layout, text, images, or identity:

- [Brittany Chiang](https://brittanychiang.com/): a clearly structured experience and project narrative.
- [Dennis Snellenberg](https://dennissnellenberg.com/): prominent work presentation and a strong personal identity.
- [Bruno Simon](https://bruno-simon.com/): an example of an interactive portfolio; a comparable 3D world is outside this release.

These pages were consulted as references. This brief does not claim an exhaustive visual or performance audit of them.

### Design tokens

| Token | Value or rule |
| --- | --- |
| Paper canvas | `#F4F2EA` |
| Ink text | `#171B16` |
| Dark chapter canvas | `#151A16` |
| Text on dark | `#F2F4EB` |
| Accent | `#D8ED64`, with dark text; never light text on this accent |
| Secondary text | `#586152` on paper; `#B6BFB1` on dark |
| Type | A locally bundled, license-verified sans such as Manrope; robust system fallback |
| Optional secondary face | One editorial serif emphasis, only if available with a suitable license and worth the payload |
| Display | `clamp(3.25rem, 7.5vw, 7.5rem)` as a starting point; adapt for long content |
| Section headings | Approximately 40–64 px desktop; responsive on mobile |
| Body and metadata | 16–18 px body; 12–14 px metadata, never tiny essential text |
| Content width | At most 1320 px; reading columns around 720–800 px |
| Gutters | 64 px wide desktop, 32 px tablet, 20 px phone |
| Grid | 12 columns desktop, 6 tablet, 4 phone |
| Spacing scale | 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 px |
| Radius | About 8 px controls, 16–24 px media frames |
| Surface language | Mostly flat surfaces and thin rules; selective elevated controls |

Check actual contrast for every used combination. These values are design inputs, not an accessibility certification.

### Signature composition

Use chapter numbering such as `01 / SELECTED WORK`, an understated active-section indicator on wide screens, and a consistent small arrow treatment. Give each project a deliberate colour environment while keeping the overall typography and grid coherent. Alternate light and dark chapters sparingly to create rhythm.

Avoid a collection of interchangeable cards. Avoid default purple glow, excessive glass blur, unexplained numbers, floating technology logos, or gradients added to every surface. Project imagery and composition should create most of the visual interest.

## 4. Public portfolio: exact page anatomy

### Header

Owner name or monogram on the left. Work, Experience, About, and Contact navigation on the right when those sections exist. A visible, accessible mobile menu. Public visitors never see owner controls. Keep a normal browser cursor, readable focus states, and ordinary working links.

### Hero

An asymmetric 7/5 or 8/4 desktop composition: a strong editable positioning statement beside a supplied portrait or an original composition of project previews. Show name, role, a concise introduction, and a clear View selected work action. Contact and resume actions appear when meaningful.

Availability is an explicit creator setting. Use a designed typographic identity block when no portrait or project images exist. Do not invent a headshot or hard-code a professional history for the user. Avoid rigid line breaks that fail for long names or small screens.

Essential information is readable immediately. There is no artificial preloader and no requirement to interact with an animation to discover the person's role.

### Selected work

Feature up to three projects. Give the strongest a generous visual treatment, then two supporting presentations with deliberate spacing. Additional projects may use a concise archive list.

Each presentation has a title, short problem/outcome statement, actual role, selected technologies, and a real case-study link. Live and source links appear only if valid destinations exist. Use original local demo visuals or real uploaded screenshots, with sensible crops and explicit image dimensions.

### Experience

A quiet chronological section with a title column and a readable list. Include organisation, role, dates, and a few specific contributions. A thin rule and subtle active-state treatment are enough. Hide this section when empty; a student profile with no employment history must still look intentional.

### Capabilities and about

Group skills by meaningful capability and, where supplied, connect them to actual projects. No skill percentages. About should support a short personal narrative, optional education, and relevant links. Do not show empty section headings.

### Contact and footer

Use a large closing line and a direct contact action. An actual `mailto:` link or a valid supplied external contact URL is sufficient. Do not implement a form that only pretends to send a message. Show public contact data only when the creator chooses to expose it. Keep platform attribution subtle.

## 5. Project case-study design

Every published project has a real detail route with:

1. Back-to-portfolio navigation and project title.
2. Short overview, role, dates if supplied, and technologies.
3. A large opening visual or a deliberate image-free composition.
4. The problem and constraints.
5. The creator's specific contribution and technical decisions.
6. A small screenshot gallery with useful descriptions.
7. Outcomes; metrics only when supplied by the creator.
8. Lessons or next steps, if supplied.
9. Real live/source links and a next-project link where applicable.

Keep prose in a readable column while allowing media to extend to the main grid. No horizontal-scroll trap. A case study must remain useful with keyboard navigation, reduced motion, or JavaScript unavailable.

## 6. Motion contract

Use CSS/native browser animation as the baseline. Add one animation library, such as Motion, only where it earns its cost. Public pages should not hydrate the entire application merely to animate a few elements. Do not stack GSAP, Lenis, Motion, Three.js, and React Three Fiber by default.

| Interaction | Proposed behaviour |
| --- | --- |
| Hero entrance | Opacity and 12–20 px vertical movement, 500–650 ms; at most three groups staggered around 80 ms |
| Section reveal | Once per visit, 16–24 px movement, 400–550 ms |
| Project hover | Image scale up to 1.025 inside its frame, around 280 ms |
| Arrow hover/focus | Translation of 3–4 px, 160–220 ms |
| Button | Colour/border response and small movement, without shifting surrounding layout |
| Drawer/dialog | 180–240 ms with correct focus management |
| Optional pointer depth | Up to 8 px on one decorative element, fine-pointer devices only |
| Route change | Optional brief fade, only if normal navigation and focus restoration remain correct |
| Scrolling | Native scrolling; sensible anchor offsets below the header |

Support `prefers-reduced-motion` and a visible Reduce motion preference. The OS preference always wins. Disable parallax, large transforms, stagger, and smooth scrolling in that mode. Content remains present if animation code fails. Respect touch input; hovering is never the only way to access content.

Motion's documented reduced-motion APIs can help implement this behaviour [S4]. They do not replace keyboard, contrast, or usability checks.

## 7. Studio: simple creation, serious functionality

### Creation flow

1. Enter display name, professional role, and a desired URL slug.
2. Create a private portfolio and establish the owner session on the server.
3. Show the recovery key once with working Copy and Download controls. Explain that whoever holds the key can manage the profile. Ask the creator to acknowledge saving it before continuing.
4. Edit an introduction, contact preferences, and a first project. Other sections are optional.
5. Preview the actual portfolio renderer.
6. Explicitly publish after validation.

No email/password signup and no email delivery service are required. Returning owners use their existing secure browser session or paste their saved recovery key.

### Editor composition

- Wide screens: section navigation, editing panel, and a live preview when there is enough space.
- Tablet: editor and preview tabs instead of three cramped columns.
- Phone: one column with a clear Preview action and accessible editing controls.
- Show real Unsaved / Saving / Saved / Save failed state, current visibility, and the public URL.
- Keep Save draft, Publish changes, and Make private conceptually distinct.
- Provide project and experience CRUD, optional-section visibility, and accessible Move up / Move down section ordering.
- Start with the one curated style. Do not expose arbitrary CSS or a colour picker that can make text unreadable.

Use one validated content model and the same visual renderer in public pages and Studio preview. Preview changes can be immediate in editor memory; persistence must come from the server. Do not use localStorage as the database or put owner credentials there. Retain unsaved edits in the current editor on a failed request and offer Retry.

Autosave on a sensible debounce or blur, with an explicit Save action available. Avoid a database write on every keystroke. Handle stale revisions and network failures visibly. Creating another profile must not silently discard the current profile's recovery path.

This release supports one active portfolio per browser session. Before creating or recovering another portfolio, explain that it switches the active Studio profile and confirm that the existing profile's recovery key is saved. Existing profile data stays intact and can be reopened with its key. An account-wide portfolio dashboard is outside this release.

### Small-content and long-content fixtures

Verify a profile with one project and no experience; a long name and long job title; missing avatar/contact fields; and a profile with multiple projects. The design must not depend on perfectly balanced sample copy.

## 8. Visibility and publication are separate state

| Operation | Expected result |
| --- | --- |
| Create | Private draft, unique slug reserved, no public snapshot |
| Save draft | Changes owner-visible draft only |
| Publish first version | Validated snapshot becomes public atomically |
| Edit after publishing | Public visitors keep seeing the last published version |
| Publish changes | Replace the public snapshot with the explicitly selected saved revision |
| Make private | Block public access while retaining content for the owner |
| Publish while private | Explicit publication makes the selected validated version public again |

Unlisted is excluded from this release. A noindex page or an obscure link is not a private page.

The private-state guarantee applies to new unauthorised requests after the server acknowledges the change. It cannot erase screenshots, previously downloaded content, outside search/social caches, already-rendered browser tabs, or requests already in flight. Explain this briefly near visibility controls; do not claim universal erasure.

## 9. Technical architecture

Use **one Astro application**, TypeScript, React for the Studio and selective interactive components, the official compatible Cloudflare adapter, Cloudflare Workers, and D1. Keep the API on the same origin using Astro endpoints. Use shared Zod validation, ordinary SQL migrations and prepared statements, and plain CSS/design tokens or Tailwind if it improves consistency.

No separate Hono service, FastAPI server, Redis, vector database, paid AI, or separate frontend/backend deployment is needed for this scope.

### Current compatibility corrections

The current Astro Cloudflare adapter targets Workers and no longer supports Pages. Current binding access differs from older `Astro.locals.runtime` examples, and local preview uses `workerd`. Check the selected version's documentation before configuring it [S1].

Explicitly choose supported compile/passthrough image handling; the documented default can provision a Cloudflare Images binding. Do not use runtime optimisation for protected user uploads. Use the app's D1-backed owner sessions rather than introducing KV-backed framework sessions. Inspect generated bindings before any future deployment [S1].

### Rendering boundary

Prerender the platform landing page, static brand assets, and the explicitly fictional demo when appropriate. Render every real user portfolio, project page, resume, and protected media endpoint dynamically. Never bundle real user profiles into a static build or client JavaScript.

Use a public DTO that contains only fields approved for publication. Owner-only settings, credentials, hidden contact fields, and drafts never enter public HTML, JSON-LD, hydration props, or metadata. Shared UI components must not import server credentials or database modules into client bundles.

Build the published asset manifest from this validated, visibility-filtered public DTO. Content and assets referenced only by hidden sections or owner-only fields must not become available through direct project or media URLs. Hiding a section in the editor's publication settings means excluding its content from the next published snapshot, not merely concealing it with CSS.

## 10. Route map

| Route | Purpose / access |
| --- | --- |
| `/` | Polished platform introduction with Create portfolio and View demo actions |
| `/demo` | Clearly labelled fictional sample using the flagship renderer |
| `/demo/projects/:slug` | Fictional sample case studies |
| `/create` | Creation flow |
| `/recover` | Restore ownership using a saved key |
| `/studio` | Active owner's editor, or a neutral recovery/create entry |
| `/studio/preview` | Authorised draft preview; never public |
| `/u/:slug` | Published portfolio only when public |
| `/u/:slug/projects/:projectSlug` | Project from that same published snapshot |
| `/u/:slug/resume` | Gated print-friendly published profile |
| `/media/:assetId` | Gated immutable uploaded image |
| `/api/v1/*` | Same-origin server endpoints with explicit authorisation |

Application routes are deployment-root paths even though the source lives in a repository subfolder. Do not accidentally deploy the source folder name as a URL prefix unless the actual host requires it.

Use a neutral `404` response for private or nonexistent public resources. It must not reveal the private person's name, title, image, or slug availability details. A slug check may say unavailable; it must not expose private profile metadata.

## 11. Minimal persistent model

Prefer a compact schema over fifteen unnecessary tables:

| Entity | Minimum fields / responsibilities |
| --- | --- |
| `portfolios` | Opaque ID, unique normalised slug, visibility, validated draft JSON, nullable published JSON, draft/published revision, state version, timestamps |
| `owner_credentials` | Portfolio scope, recovery-secret digest, credential generation |
| `owner_sessions` | Session-token digest, portfolio scope, credential generation, expiry/revocation |
| `assets` | Opaque ID, portfolio scope, MIME, byte count, dimensions, immutable BLOB |
| Abuse/quota records if needed | Bounded expiring counters and pilot capacity checks |

For this version, keep one draft and one published snapshot rather than an unbounded version history. Each snapshot includes an explicit validated manifest of referenced uploaded asset IDs. Immutable revision tables are an acceptable alternative if simpler to implement safely, but retention must stay bounded.

### Content schema

Use `schemaVersion: 1` and a shared typed schema for:

- Identity: name, role, positioning line, introduction, optional avatar asset.
- Public contact: optional email with an explicit visibility setting and validated social/contact URLs.
- Optional availability text controlled by the creator.
- Projects: stable IDs, unique project slugs within a portfolio, title, summary, role, dates, technologies, problem, contribution, decisions, outcomes, lessons, asset IDs, alt text, optional live/source URLs.
- Experiences: organisation, role, date range, contributions.
- Capabilities/skills and optional education.
- Allowed section order and section visibility.

Proposed limits: name 80 characters; role 100; positioning line 160; introduction 1,200; at most 12 projects, 3 featured projects, 12 experiences, and a bounded number of links/skills. Limit each serialised snapshot to 64 KiB. Validate lengths and collection limits on the server as well as in the editor.

### Slugs and concurrency

Normalise slugs to lowercase ASCII; allow 3–32 characters matching a simple words-and-hyphens format. Reserve application names. Enforce uniqueness with a database constraint. An availability check is advisory; a racing duplicate creation must return `409`.

Require `expectedRevision` or a state version for draft saves and publication. A stale editor receives `409` with a recoverable message; it must not overwrite newer work. A late publish request must not silently reverse a more recent Make private action.

Publish the validated snapshot and its asset manifest in one atomic state change. Validate every referenced asset belongs to the same portfolio. If using multiple statements, use supported transactional behaviour and check affected rows; a zero-row compare-and-swap is not success. D1's documented batch and consistency behaviour should guide implementation [S5].

Deletion of an uploaded asset still referenced by either the saved draft or published snapshot must be blocked. Replacing an image creates a new asset. These rules prevent a draft update from changing a previously published image.

Ownership, reference-existence, and quota checks must be atomic with the relevant database mutation. Apply this to uploads, deletes, draft saves, publication, and profile-capacity claims. A separate read-check-write sequence is insufficient: a concurrent delete must not leave a newly saved draft referencing a missing asset. Use conditional statements or supported transactional constraints; do not assume a zero-row statement automatically aborts a batch.

## 12. Server API contract

The exact endpoint decomposition can be refined without changing these behaviours:

| Endpoint | Behaviour |
| --- | --- |
| `POST /api/v1/portfolios` | Validate slug, quota, and input; atomically create a private profile; set owner session; return the recovery key once |
| `GET /api/v1/slug-availability?slug=...` | Rate-limited availability result only; final claim remains transactional |
| `POST /api/v1/owner/recover` | Validate supplied key; establish a new session; generic failure |
| `GET /api/v1/owner/session` | Safe session metadata and CSRF bootstrap; no raw session secret |
| `GET /api/v1/owner/portfolio` | Authorised draft and editing settings |
| `PATCH /api/v1/owner/draft` | Validated optimistic draft save |
| `POST /api/v1/owner/publish` | Publish selected saved revision using state-version checks |
| `POST /api/v1/owner/make-private` | Change visibility; never publish unsaved edits |
| `POST /api/v1/owner/assets` | Validate and store a bounded image in the current profile scope |
| `DELETE /api/v1/owner/assets/:id` | Delete only owned, unreferenced asset |
| `POST /api/v1/owner/rotate-key` | Rotate recovery credential and revoke prior sessions; establish a new current session |
| `POST /api/v1/owner/sign-out` | Revoke current session and clear cookie |
| `POST /api/v1/owner/sign-out-all` | Revoke all owner sessions, including the current one |
| `DELETE /api/v1/owner/portfolio` | After deliberate confirmation, delete owned portfolio and associated data |

An unauthorised owner request returns `401`/`403` or a generic `404` where appropriate. Invalid fields return actionable structured `400`/`422` errors. Conflict is `409`; oversized uploads `413`; rate limit `429`. Never return stack traces or secrets to the client. Use no state-changing GET requests.

A public JSON API is not required. If introduced, it must pass the identical publication and privacy checks as public HTML.

## 13. Accountless ownership and security

The product has no traditional account signup. **Owner authentication still exists**: the recovery key and secure browser session establish who can manage a portfolio. A public URL never conveys ownership.

### Credentials

Generate a 32-byte recovery secret with a cryptographically secure random source. Include a version and opaque portfolio ID in its human-copyable representation. Store only its SHA-256 digest. The secret is random, not a human password. Generate a separate random session token and store its digest too.

Use a production `__Host-` cookie with `HttpOnly`, `Secure`, `Path=/`, no Domain, and explicit SameSite policy. Use server-side expiry, proposed at 30 days, and revocation. An HTTP local-development cookie exception must have a separate ordinary name and cannot activate in production. Never use the recovery key itself as the everyday session token [S6].

Recovery submits a key in a POST body, never in a URL. Require HTTPS in production; allow HTTP only for explicitly configured localhost development. The one-time key response uses no-store headers. Keep credentials out of localStorage, analytics, error reports, and test screenshots. A valid remaining session can deliberately rotate a lost key; losing both the key and every session has no automatic recovery path.

Key rotation invalidates the old key and existing sessions. Sign out all devices revokes sessions without pretending to change an already-shared recovery key. Explain the distinction in the Studio. Tests must cover both actions.

### Authorisation and input

Resolve the session's portfolio scope server-side. Never trust a client-supplied owner ID. Every draft read/write, image operation, publish, visibility change, and delete checks the requested resource's ownership. A valid session for portfolio A provides no access to portfolio B [S7].

Require a verified same-origin request and an explicit CSRF strategy for mutations, including creation/recovery. Use a session-bound token for owner writes, strict content-type validation, and reject foreign/null origins. Handle any local test exception explicitly; do not weaken production defaults. SameSite is supplementary [S8].

Accept plain text and constrained structured fields, not arbitrary HTML, scripts, custom CSS, or iframes. Escape rendered text and metadata. Permit only intentional URL schemes; normal external links use HTTPS/HTTP as appropriate, while email links are generated from a validated email field. Add safe external-link attributes. Do not fetch arbitrary user-supplied URLs on the server.

Use prepared SQL statements, appropriate security headers, and a CSP compatible with the actual assets. Test the policy rather than adding a header that silently breaks the application.

## 14. Private media and cache policy

All real user HTML, JSON, resume, draft preview, and media responses—including currently public content—must use `Cache-Control: private, no-store`. Do not add them to a CDN Cache API, service worker, image transformation cache, or static build. Static brand/demo assets may be cached separately.

Before returning an uploaded image, check either a valid matching owner session, or **both** a currently public portfolio and membership of that asset in its current published snapshot. Being an asset of a public portfolio alone is insufficient: newly uploaded draft images are still private.

Authorise before responding to GET, HEAD, or a range/conditional request. Do not expose protected metadata or return `304`/partial content before the access check. Use the same neutral missing response for inaccessible assets. Fetch access-control state from the primary database; do not add stale replica decisions or in-memory visibility caches [S5].

Protect titles, descriptions, canonical tags, structured data, and any future personalised OG image as carefully as the page body. For this release use a generic platform OG image. Do not create a directory of profiles or a user-profile sitemap. Static platform routes can have ordinary SEO metadata.

No-store is an application delivery policy, not a way to retract outside copies [S9].

## 15. Zero-budget media and resource envelope

Use a small, explicitly bounded pilot rather than assuming free storage is unlimited:

- Store each compressed uploaded image as a separate D1 BLOB row behind `/media/:assetId`.
- Target **200 KiB maximum per stored image**, **8 assets and 1.5 MiB total per profile**, and an initial **100-profile pilot cap**. Enforce limits server-side and safely under concurrent requests. These are our application limits, not provider guarantees.
- Resize/re-encode images in the browser to still WebP, preferably through an sRGB canvas. Check the actual output MIME because an unsupported encoder may return a different format. Validate RIFF signature, declared length, chunk bounds, allowed chunks, still-image flags, dimensions, and byte cap on the server. Reject EXIF/XMP personal metadata and animation; do not confuse benign colour information with personal metadata. Do not trust a client-supplied MIME or only the client compressor.
- Restrict dimensions, for example to 1600 pixels on the longest edge. Explain a failed compression clearly and let the creator retry. Do not silently substitute a broken upload.
- No arbitrary SVG/HTML uploads, video, remote image imports, or arbitrary resume files in this release. Trusted, repository-authored SVG illustration assets are a separate static category.
- Do not encode image bytes into profile JSON or require public external storage for private media. Send the correct image MIME and `X-Content-Type-Options: nosniff` [S10].

Use a lightweight runtime-compatible structural validator. This is not proof that every compressed pixel stream decodes correctly; handle a decode/preview failure clearly. Do not require full server pixel decoding or transcoding. Reserve replacement headroom within the upload quota, for example one staging slot, so replacing a published screenshot does not require deleting the currently published image first.

Use an `AssetStore` boundary so a later version can migrate to object storage. The current choice is for a bounded pilot, not a general-purpose media service. D1 currently documents a 500 MB free-database ceiling and a 2,000,000-byte row/BLOB/string limit [S3]. Leave headroom for text, indexes, sessions, and temporary operations.

The currently documented free allowances include 100,000 Workers requests per day, 10 ms CPU per HTTP request, 5 million D1 rows read per day, and 100,000 written per day [S2, S11]. These limits make lean rendering and indexed queries relevant; do not introduce server image transcoding, headless PDF rendering, or AI calls. Free-tier limits can interrupt availability. Recheck terms before a future deployment.

Generate the resume as a readable HTML/print view, labelled **Print / Save as PDF**. Invoke browser printing rather than advertising an unimplemented PDF download. R2 and paid transformation services are not compulsory dependencies.

### Abuse controls before public creation

Implement create/recover/upload/write throttles and strict database-enforced capacity limits. Do not describe an in-memory map or approximate edge counter as a strict global quota. Use bounded, expiring abuse counters; avoid retaining raw IP histories. The current Workers limiter is approximate by location [S12].

Keep local creation fully usable. For a public deployment, expose an explicit registration-open setting and document its rate-limit/capacity configuration. If a CAPTCHA is required, validate it server-side; a client widget alone is not protection [S13]. Do not claim that anonymous registration is safe for unlimited traffic. An exhausted pilot needs a clear capacity message, not an automatic paid upgrade.

## 16. Suggested project layout

```text
FolioVerse/
  CODEX_BUILD_BRIEF.md
  CODEX_START_PROMPT.md
  README.md
  AGENTS.md
  package.json
  package-lock.json
  astro.config.mjs
  wrangler.jsonc
  tsconfig.json
  .gitignore
  .dev.vars.example
  public/
    brand/
    demo/
    fonts/
  src/
    components/
      portfolio/
      studio/
      ui/
    layouts/
    pages/
      index.astro
      create.astro
      recover.astro
      demo/
      studio/
      u/
      media/
      api/v1/
    server/
      db/
      ownership/
      portfolios/
      media/
      abuse/
    shared/
      schema.ts
      types.ts
    styles/
    fixtures/
  migrations/
  tests/
    integration/
    e2e/
  docs/
    DECISIONS.md
    VERIFICATION.md
    DEPLOYMENT.md
    ASSET_LICENSES.md
```

This layout is guidance, not a reason to create empty directories. Keep complexity proportional to the actual implementation. Create `FolioVerse/AGENTS.md` only with concise project conventions consistent with applicable parent instructions.

Ignore local databases, build output, dependencies, browser traces with credentials, and real environment files. Example configuration must contain placeholders only. Keep CI instructions inside this folder for now; do not modify root workflows without scope justification.

## 17. Execution stages inside one Codex task

| Stage | Deliverable | Exit evidence |
| --- | --- | --- |
| 1. Inspect and establish | Repo boundary, compatible dependencies, content/security contracts, design tokens | Local start path and decisions recorded |
| 2. Flagship experience | Responsive demo portfolio and real sample case-study routes | Inspect desktop and mobile; refine composition |
| 3. Persistent core | Migrations, session/recovery, draft persistence, unique slug | Create/reload/restart tests pass |
| 4. Studio | Guided editor, actual live renderer, validation, meaningful save/error states | A creator can build a profile through the UI |
| 5. Publication/privacy | Atomic snapshot publishing, private mode, guarded assets and print view | Anonymous and cross-owner tests pass |
| 6. Visual integration | Complete motion, responsive refinement, keyboard/reduced-motion support | Production build reviewed in a browser |
| 7. Handoff | Accurate README, run commands, test record, deployment notes | No unsupported completion claims |

Stages are an execution order, not permission gates. Continue between them without repeatedly asking the user to approve routine work.

If parallel agents or four developers are available, agree the schema and component/API contracts first. Give one integrator ownership of dependency and lockfile changes.

| Owner | Suggested responsibility |
| --- | --- |
| Developer 1 | Public portfolio, case-study composition, responsive visual polish |
| Developer 2 | Studio, validation UX, live preview, save/publish states |
| Developer 3 | Persistence, recovery/session, publication, privacy, media |
| Developer 4 | Integration, focused verification, accessibility, performance, run/deployment docs |

Use small reviewable changes. Review cross-component contracts together. Do not create four incompatible schemas or independently replace the design system.

## 18. Required acceptance tests

Use Vitest or the chosen stack's focused test tools plus browser tests such as Playwright. Tests should verify meaningful promises and boundaries, not duplicate trivial implementation details. Use a separate local test database and synthetic test credentials; never point destructive tests at production.

### Core end-to-end journey

1. Create a profile without an email/password account; confirm private-by-default behaviour.
2. Save identity, a project, and experience. Reload the editor and restart the local server; the same local database retains the data.
3. In a separate anonymous browser context, the profile URL and its private project/media/resume routes return a neutral unavailable response.
4. Publish. The second context now sees the saved public content and case study with no owner cookie.
5. Edit the draft and upload a new image. Public visitors still see the old version; the new image is unavailable by direct URL.
6. Publish the changed saved revision. Visitors now see that revision and its referenced image.
7. Make private after previously requesting all public routes. Subsequent anonymous GET/HEAD requests to profile, project, resume, media, and any JSON/metadata route are blocked, with no content leaked through response headers or payloads.

### Ownership and race conditions

8. Restore ownership in a fresh browser using the recovery key. Invalid keys give a generic failure.
9. Rotate the key: the old key and old sessions fail; the new key and replacement session work. Sign out all devices revokes every old session.
10. An owner of A cannot read, update, publish, delete, or retrieve draft assets of B, including by changing IDs in requests.
11. Two simultaneous claims of the same normalised slug produce one success and one conflict. Quota races cannot exceed configured capacity.
12. A stale draft/publish request cannot overwrite newer content or undo a later private transition.
13. Reject foreign-origin/invalid-CSRF mutations, dangerous link schemes, oversized files, invalid image structures, and cross-profile asset references. Ensure XSS payloads cannot execute or become markup; safely escaped code examples remain valid content.
14. Failed save/publish requests show a meaningful error and preserve the editor's pending content. No optimistic success before the server confirms.

### UI and content

15. All visible navigation, case-study links, recovery copy/download, preview, section-order, print, privacy, and contact actions work. Omit nonexistent live/source destinations.
16. No real person's credentials or fabricated achievements appear in the fixture. Label the demo `Sample portfolio · fictional content` and use clearly illustrative project visuals. New real profiles start clean.
17. Public HTML never contains unpublished draft text, owner settings, keys, tokens, or hidden contact information—even in script tags and hydration data.

## 19. Visual and performance review

Inspect the built application at **320, 390, 768, and 1440 CSS pixels**, and check a wide screen if available. Review hero, selected work, experience, case study, Studio, recovery, mobile menu, private/unavailable state, and empty-content state.

Required observations:

- No unintended horizontal scrolling, clipped headings, overlapping navigation, or unreadable forms.
- Strong first-screen hierarchy: identity, role, statement, primary action, and intentional focal point.
- Project media carries the work; the page has enough visual variation and space.
- At least 44-by-44 CSS-pixel practical touch targets for primary controls.
- Keyboard access, visible focus, labelled fields, useful errors, sensible tab order, dismissible overlays, and focus return.
- Reduced-motion mode is calm and complete; all content remains readable without animation JavaScript.
- Optional empty sections disappear gracefully. Long titles wrap without hiding essential text.
- Image dimensions reserve space. Fonts have sensible fallbacks and limited loading overhead.
- Private/recovery screens never leak credentials into screenshots or traces saved as evidence.

If browser tooling is available, inspect actual screenshots and revise the implementation. Compilation alone does not establish visual quality. Save only safe demo screenshots if useful; do not fabricate a screenshot or claim visual review when no browser was available.

### Targets, not pre-earned scores

Aim for a lightweight public page: approximately 150 KiB or less compressed initial application JavaScript, lean CSS/font loading, and a documented mobile Lighthouse performance target of 90+ on the representative demo. Measure the actual build and report the environment. Reduce or remove expensive effects if needed.

Use LCP at or below 2.5 seconds, CLS at or below 0.1, and INP at or below 200 ms as field-performance objectives [S14]. A local Lighthouse run does not establish real-user INP or field success. Automated accessibility checks support, but do not replace, keyboard/manual review.

The free Worker CPU budget also needs measurement before claiming a cloud deployment is viable. Local completion remains valuable if a deployment/performance check is unavailable; identify that limitation precisely.

## 20. Runbook and final report requirements

Provide scripts that actually exist and were exercised for clean install, local database migrations, optional fictional demo seeding, development, type checking, testing, build, and production-mode local preview. Document the exact Node version, package manager, local state path, and reset command. Reset must be opt-in and clearly destructive to local demo data.

Use one explicit local persistence directory, proposed as `FolioVerse/.wrangler/state`, for migrations, Astro development, and built preview; prove that they read the same database. Use an isolated test directory. Configure a supported local-only binding identifier rather than requiring a cloud-provisioned database ID. If the chosen adapter resolves paths differently, document and test the actual shared location.

Do not require Cloudflare login, an API key, or payment details for the normal local path. Keep local and remote migration commands distinctly named. Supply an optional deployment guide explaining the selected free plan, bindings, quotas, HTTPS cookies, abuse settings, and how to verify them before opening public registration. Do not execute deployment in this task.

At the end, report:

1. What is implemented and where.
2. Exact tested run/build/migration/test commands.
3. How to open the demo and create a separate real profile.
4. How recovery, publication, and private mode work.
5. Checks actually run, their results, and checks that were unavailable.
6. Safe visual-review evidence when available.
7. Remaining limitations and explicitly deferred features.
8. Whether any commit, push, PR, or deployment occurred.

Do not call the app production-ready solely because it builds. Do not claim measured scores, security guarantees beyond tested behaviour, completed cloud deployment, or unlimited free usage without evidence.

## 21. Official reference notes

Links below were checked while preparing this brief on 28 November 2026. Dependencies, hosting terms, and APIs can change; check relevant current documentation during implementation. The numeric design limits and visual direction in this brief are project decisions, not quotations from these sources.

- **S1 — Astro Cloudflare adapter:** https://docs.astro.build/en/guides/integrations-guide/cloudflare/ — deployment target, binding access, local runtime, image-service configuration.
- **S2 — Workers limits:** https://developers.cloudflare.com/workers/platform/limits/ — request and CPU allowances.
- **S3 — D1 limits:** https://developers.cloudflare.com/d1/platform/limits/ — database and row/BLOB bounds.
- **S4 — Motion accessibility:** https://motion.dev/docs/react-accessibility and https://motion.dev/docs/react-use-reduced-motion — motion preferences.
- **S5 — D1 database API:** https://developers.cloudflare.com/d1/worker-api/d1-database/ — batches and consistency controls.
- **S6 — OWASP session management:** https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — session/token/cookie design guidance.
- **S7 — OWASP authorisation:** https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — resource-specific permission checks.
- **S8 — OWASP CSRF:** https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html — mutation protection.
- **S9 — MDN HTTP caching:** https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching — caching behaviour and limits.
- **S10 — OWASP file uploads:** https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html — upload validation and exposure boundaries.
- **S11 — D1 pricing:** https://developers.cloudflare.com/d1/platform/pricing/ — free allowances and limits.
- **S12 — Workers rate limiting:** https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ — approximate per-location limiting.
- **S13 — Turnstile validation:** https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ — server verification when enabled.
- **S14 — Web Vitals:** https://web.dev/articles/vitals — field-performance metrics and thresholds.

## 22. Final instruction to Codex

Build the complete first release described above. Use the visual contract to make a distinctive portfolio, and use the end-to-end journey to prove it is a functioning portfolio platform. Keep refining the implementation until the required checks pass or a concrete environmental blocker is documented. Leave the user with running code and an honest handoff, not another promise to begin.
