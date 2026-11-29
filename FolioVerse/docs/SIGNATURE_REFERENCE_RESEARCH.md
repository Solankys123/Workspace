# Signature collection: reference research

Research date: 29 November 2026. This document records the sources and observations behind the ten new FolioVerse directions. It is a design research record, not a claim that the reference products or every interaction were reproduced.

## Scope and evidence

The earlier conversation referred to eighteen visuals without retaining eighteen individual template URLs. The ten references below are the explicit shortlist recovered from that conversation. Their official marketplace listings were checked, and all ten live demos were opened in a desktop browser. The screenshots were inspected directly; selected interactions were exercised where stated below. Reference mobile layouts, animation durations, easing curves, performance scores, and accessibility compliance were **not** independently measured.

The references inform composition, hierarchy, palette, and interaction patterns. FolioVerse uses its own components, styles, decorative artwork, content model, and user-uploaded images. No Framer remix, proprietary template source, demo portrait, desk photo, client logo, or project image was downloaded for redistribution.

## Reference-to-theme mapping

| FolioVerse key | Reference | Live demo | Distinctive direction |
| --- | --- | --- | --- |
| `noir` | [Freelance Developer](https://www.framer.com/marketplace/templates/freelance-developer/) | [Theo Marlow](https://kind-message-340165.framer.app/) | Dark cinematic workspace and an interactive project monitor |
| `swiss` | [Slab](https://www.framer.com/marketplace/templates/slab/) | [Slab live](https://slabtemplate.framer.website/) | Sharp grid, small metadata, broad image-led work presentation |
| `atelier` | [Plain](https://www.framer.com/marketplace/templates/plain/) | [Plain live](https://plain-template.framer.website/) | Restrained introduction, generous whitespace, work in the foreground |
| `index` | [SimplestFolio](https://www.framer.com/marketplace/templates/simplestfolio/) | [Oskar Lund](https://oskar-lund.framer.website/) | Oversized name and ruled project index |
| `monochrome` | [New Escape](https://www.framer.com/marketplace/templates/new-escape/) | [New Escape live](https://new-escape.framer.website/) | Large role, portrait split, floating navigation, soft monochrome surfaces |
| `terminal` | [Developer Template](https://www.framer.com/marketplace/templates/developer-template/) | [Haris Dev](https://haris-dev.framer.website/) | Black canvas, purple accents, terminal-style professional details |
| `blur` | [Basics](https://www.framer.com/marketplace/templates/basics/) | [Basics live](https://basics.framer.media/) | Compact personal introduction, pill navigation, softly framed content |
| `frame` | [Frame Folio](https://www.framer.com/marketplace/templates/frame-folio/) | [Frame Folio live](https://framefoliotemplate.framer.website/) | Bold split hero with a tall changing project frame |
| `gallery` | [Minima](https://www.framer.com/marketplace/templates/minimal-portfolio/) | [Minima live](https://minimal.framer.website/) | Broad editorial statement and asymmetric photographic projects |
| `minimal` | [Minimum 01](https://www.framer.com/marketplace/templates/minimum-01/) | [Minimum 01 live](https://minimum-01.framer.website/) | Narrow personal page with typography and compact project rows |

## What was actually seen

### Noir / Freelance Developer

The demo fills the first viewport with a night-time desk photograph: a blue city view, warm lamp, and a physical monitor. White display text pairs with a lime outlined second line. A project timeline runs along the bottom. Changing that control updated the project metadata and case-study destination; a captured intermediate state displayed code before the finished project preview appeared. Later screenshots showed another project and a corresponding light tint. The listing additionally describes a monitor zoom, scanline wipe, and route transitions; those details were not exhaustively tested.

**FolioVerse translation:** original decorative workspace/monitor artwork, actual portfolio projects, explicit project controls, readable foreground text, and a nonanimated fallback. Do not reproduce the reference's invented client metrics or Lighthouse claims.

### Swiss / Slab

The visible desktop layout uses white and black, a small evenly distributed header, a short introduction offset to the right, and a nearly edge-to-edge two-column work grid with sharp corners. The category labels are large text rather than filled pills. A line-and-percentage preloader was observed before content appeared. Category controls and a light/dark control are present. The listing describes scroll-linked case transitions and time-based theme selection; these were not independently verified.

**FolioVerse translation:** firm alignment, understated typography, clear project metadata, large image surfaces, and semantic filters where useful. The artificial loading screen is not needed for portfolio content already available on the server.

### Atelier / Plain

Plain opens with a small name and role above a short paragraph in a narrow, centered column. A large amount of whitespace separates that introduction from wide paired project images with modestly rounded corners. The canvas is white; hierarchy comes from scale and spacing. The official description explicitly emphasizes restraint rather than decorative animation.

**FolioVerse translation:** a quiet editorial alternative with strong case-study covers, concise professional context, and minimal motion. Its premium quality should come from spacing, typography, and image handling rather than ornamental effects.

### Index / SimplestFolio

The demo uses a warm near-white background, very large black name, compact monospaced metadata, and a ruled full-width project table. A short introduction sits beside the oversized name. Clicking the Brand filter changed its checked state and reduced the project list from twelve to three. The listing describes cursor-following image previews and a docked phone preview; those particular hover/mobile behaviors were not exercised in this audit.

**FolioVerse translation:** a readable project index with a visible image-preview surface, real project titles and roles, and equivalent access through focus and touch. Keep the owner's saved ordering unless the visitor explicitly selects a filter or sort.

### Monochrome / New Escape

The first viewport has a light-gray background, black rounded typography, an oversized two-line professional role on the left, and a large rounded rectangular portrait on the right. A floating white pill navigation sits above it. A black pill action and a row of skill chips complete the hero. Content initially present at zero opacity became visible in the rendered page, consistent with the listing's appear effects.

**FolioVerse translation:** an expressive portrait-and-type composition with gentle entrances. If there is no portrait, rebalance the layout rather than leaving a blank image box or inventing a person.

### Terminal / Developer Template

The Haris Dev demo is predominantly black with centered white type, subdued monospaced supporting text, and small purple accents. An outlined terminal-like email panel has two visible email categories. The next section introduces a five-stage process. The reference is more restrained than a dense green-code screen.

**FolioVerse translation:** a distinct technical profile treatment using actual role, skills, and projects. Terminal decoration must not imply commands were executed, external integrations exist, or a user's work has been verified.

### Blur / Basics

Basics presents a small rounded avatar, name, introduction, and social icons in a centered column roughly half the desktop viewport width. A pill-style content switcher sits above broad white cards, with text on one side and project imagery on the other. Clicking Services replaced the venture cards with service rows. The screenshot captured the fading transition, and a blur treatment was visible along the lower viewport.

**FolioVerse translation:** soft surfaces and concise navigation. Decorative blur must not obscure important content, keyboard focus, or controls, and all content must remain available without motion.

### Frame / Frame Folio

The demo uses a warm near-white canvas. A bold black headline and gray supporting text occupy the left side; a tall, softly rounded project frame occupies the right. Repeated screenshots showed that frame changing between project mockups while the surrounding layout stayed stable. Navigation and actions are simple black text or black pills.

**FolioVerse translation:** a stable frame for real project media, with an intentional project selection control. Preserve a readable aspect ratio and avoid automatic motion that cannot be paused.

### Gallery / Minima

Minima distributes identity, employment, location, and contact across the top. A large gap precedes a broad multiline introduction. Below it, paired project images have noticeably unequal widths, approximately two to one in the first row, with rounded corners. White space and photographic composition carry the visual identity.

**FolioVerse translation:** asymmetric work presentation and spacious editorial text. Real user imagery is essential; gracefully handle missing covers and long titles. The reference template is paid, so it is not a dependency or source asset for the zero-cost implementation.

### Minimal / Minimum 01

The demo is a narrow centered personal page with a small square monochrome portrait, a medium-sized semibold introduction, short paragraphs, and generous separation between sections. Selected work is a compact set of year-and-title rows. There is no giant cinematic hero or large image grid in the observed first screen.

**FolioVerse translation:** a fast, compact profile that still exposes projects, experience, certifications, and contact clearly. Small-screen legibility and keyboard navigation matter more here than decorative animation.

## Source and asset decisions

At research time, nine shortlist entries were labeled free under Framer's Limited license. Minima was listed at $30 under a Single-Use license. Framer's [Community terms, section 7.3](https://www.framer.com/legal/community-terms) permit specified end-product uses but restrict redistributing the template content and offering competing templates/assets. A marketplace listing marked “free” therefore does not make its source or demo imagery an unrestricted asset pack for a multi-user portfolio platform.

For this implementation, all template code and decorative visuals are authored within FolioVerse. The referenced demos are research sources only. Existing locally bundled fonts and their license notices should be retained. Portfolio project images, portraits, and certificate images come from the owner's uploads; external demos are not hotlinked into public profiles. No template purchase, paid animation library, or Framer subscription is required by these additions.

## Motion and content guardrails for implementation

- Respect the existing full/subtle/off motion setting and the operating system's reduced-motion preference.
- Render meaningful content on the server; animation should enhance already usable content.
- Use explicit controls for project previews. Support keyboard and touch alongside pointer interactions.
- Keep image space stable while assets load; do not introduce scroll hijacking or forced intro sequences.
- Use real portfolio data. Hide absent metrics, testimonials, affiliations, portraits, and links rather than inventing them.
- Include certification names, uploaded evidence images, and optional credential links in every applicable presentation. A supplied link is not proof that FolioVerse verified the certificate.
- Keep the same publication, section visibility, ownership, and media-access checks across all themes. A theme changes presentation, not the audience of the underlying content.

## Audit limitations

This reference research establishes desktop appearance and a small set of observed interactions. It is not a pixel-difference comparison, source-code review, license opinion, or benchmark of the third-party products. Final FolioVerse behavior must be verified against its own implementation, including narrow screens, long user content, empty states, reduced motion, certificates, and public/private transitions.
