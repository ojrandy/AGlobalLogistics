# Aurevant Global Logistics — Brand Guide

> **Context:** The Aurevant Global Logistics platform is **already built and working**: public website, tracking engine, Express/SQLite API,
> admin console, documents and quotes. Claude is acting as a **senior professional developer** maintaining and improving
> this existing codebase. Nothing here is built from scratch; every task modifies the working system in place and must
> leave it working. See `CLAUDE.md §0`.

**Approach:** apply the brand through the existing design system (`src/styles/tokens.css`), not by replacing the UI.

## 1. Name usage

| Context | Use |
|---|---|
| Legal line, invoices, terms, footer copyright | **Aurevant Global Logistics Group** (`LEGAL_NAME`) |
| First mention on a page, titles, meta | **Aurevant Global Logistics Group** (`COMPANY`) |
| Repeated mentions, buttons, UI labels | **Aurevant Global Logistics** (`COMPANY_SHORT`) |

All three come from `src/config/brand.ts`; never hard-code them. Never shorten the name to just "Aurevant" in copy (the app icon label in `site.webmanifest` is the one exception). `AG` is an ID prefix only, not a name for copy.

Copyright line: `© {currentYear} Aurevant Global Logistics Group. All rights reserved.` (year computed, not hard-coded).

## 2. Positioning

**One line:** Aurevant Global Logistics moves time-critical and high-value cargo across borders, with one tracking number
and one accountable team from pickup to proof of delivery.

**Tagline:** *Global Reach • Trusted Delivery* (`TAGLINE` in `brand.ts`). Use "•" (U+2022)
with a space either side. The same string serves where plain text is needed (OG/Twitter title, JSON-LD `slogan`).

**Pillars** (every page should reinforce at least one):
1. **Global reach.** Air, ocean and road connected under one network.
2. **Total visibility.** One 8-character tracking ID and live milestones from start to finish.
3. **Custody you can trust.** Scanned hand-offs, sealed high-value cargo, signed proof of delivery.
4. **People who answer.** Real coordinators, around the clock, across time zones.

## 3. Voice & tone

- **Confident, clear, calm.** We sound like the coordinator who already has it handled.
- Short sentences. Active voice. Concrete nouns ("customs clearance", "signed POD") over buzzwords.
- **Avoid:** "revolutionary", "cutting-edge", "seamless synergy", "60 FPS telemetry", Americanisms that
  assume a U.S. reader ("interstate", "nationwide", "coast to coast").
- **Spelling:** International English (British spelling: *organisation, colour, centre, licence*) to suit a
  worldwide audience. Be consistent.
- **Numbers:** only real, verifiable numbers. Otherwise, describe the capability without a figure.
- **Tracking term:** "tracking ID" everywhere in the public site (not "consignment ID", "waybill number", etc.).
  On documents: "Tracking ID / Waybill No.".

## 4. Colour

The palette follows the logo: black lettering with a red swoosh, banner and globe. Tokens live in
`src/styles/tokens.css`.

- **Brand Primary** = graphite (the logo black).
- **Brand Accent** = brand red (500 = `#D3070B`).
- **Ink / Deep** = a very dark graphite for the dark hero, footer and admin sidebar.
- **Contrast:** body text on backgrounds ≥ 4.5:1; large text/buttons ≥ 3:1. Adjust lightness, not hue.

### 4.1 Token names

```css
:root {
  /* Brand */
  --ngf-primary-50 … --ngf-primary-900;   /* graphite */
  --ngf-accent-50  … --ngf-accent-900;    /* brand red */
  --ngf-ink-950, --ngf-ink-900, --ngf-ink-800, --ngf-ink-700;  /* deep surfaces */

  /* Semantic (keep: shipment status colours must stay universally readable) */
  --ngf-success-*  (green)   /* Delivered */
  --ngf-warning-*  (amber)   /* Delayed / Exception pending */
  --ngf-danger-*   (red)     /* Exception / Held */
  --ngf-info-*     (blue)    /* In transit */

  /* Neutrals */
  --ngf-slate-50 … --ngf-slate-900, --ngf-white;

  /* Role aliases, which components should use */
  --ngf-color-bg, --ngf-color-surface, --ngf-color-text, --ngf-color-muted,
  --ngf-color-brand, --ngf-color-brand-contrast, --ngf-color-accent, --ngf-color-border, --ngf-color-focus;
}
```

Component classes use the `ngf-` prefix (e.g. `.ngf-nav-link`, `.ngf-timeline-card`).

### 4.2 Palette

| Role | Hex | Notes |
|---|---|---|
| Primary 900 (main buttons, headings) | `#171717` | graphite; full scale in `src/styles/tokens.css` |
| Accent 500 | `#D3070B` | brand red (Track button, highlights). Use Accent 600 `#B50407` for small red text on white, Accent 400 `#FE7060` for small red text on Ink |
| Ink 950 | `#141414` | hero/footer/admin sidebar (7.8% lightness) |
| Text on light | `#171717` | 17.93:1 on white (muted `#525252`: 7.81:1) |
| Text on dark | `#FFFFFF` | 18.42:1 on Ink 950 (muted `#D4D4D4`: 12.43:1). Accent 500 on Ink is 3.34:1: large text/icons only |

## 5. Typography

Keep the current, well-performing trio (already loaded in `index.html`):

| Use | Font | Weights |
|---|---|---|
| Display / headings | Plus Jakarta Sans | 600, 700, 800 |
| Body / UI | Inter | 400, 500, 600 |
| Tracking IDs, codes, labels | JetBrains Mono | 500, 600 |

- Headings: tight tracking (-0.02em), line-height 1.1.
- Body: 16px min (17–18px on marketing pages), line-height 1.6.
- Fonts are self-hosted (`src/assets/fonts/`, Latin and Latin Extended WOFF2, `font-display: swap`); see the README there.

## 6. Logo usage

- Source: `images/Aurevant Global Logistics Logo.png` (2170×725, transparent RGBA; a vector original is still wanted).
  Black "AUREVANT" with red speed lines and swoosh, white "GLOBAL LOGISTICS GROUP" on a red banner, and a black and red
  globe with an aircraft at the top right. Trimmed, `logo.png` is 2143×576 (about 3.7:1). The tagline is not in the artwork.
- `node scripts/optimize-images.mjs --brand` builds everything in `Public/brand/`: `logo.png` (full colour), `logo-white.png`
  (dark surfaces: black turned white, red kept), the header/footer copies `logo-web.webp` and `logo-white-web.webp` (387×104),
  `mark.png` (globe with its trail and aircraft), the favicons and app icons, and `og-image.jpg` (1200×630). It also writes
  lossless masters for print and social profiles to `images/aurevant-global-logistics-group-logo-transparent.png` and
  `…-white-transparent.png`. `/brand` files are cached for 30 days: bump `?v=` whenever the logo changes.
- Header uses the full-colour logo on light surfaces, the white logo on Ink.
- Clear space = about half the logo's height on every side. Minimum width: 130px desktop, 120px mobile.
- Never stretch, recolour, add shadows, or place on busy photos without an overlay.

## 7. Tracking ID and other identifiers

**Tracking ID (8 characters exactly):** `AG` + 6 characters from the safe alphabet (`TRACKING_PREFIX` in `brand.ts`).

```
Format:    AG + [6 chars]            e.g. AG7K2M9P, AGQ4X8TA
Alphabet:  23456789ABCDEFGHJKLMNPQRSTUVWXYZ   (no 0/O, 1/I, to avoid misreading)
Capacity:  32^6 = 1,073,741,824 unique IDs
Regex:     ^AG[2-9A-HJ-NP-Z]{6}$
Input:     trim, uppercase, strip spaces and dashes before validating ("ag 7k2-m9p" → AG7K2M9P)
```

- One shared module, `src/shared/trackingId.ts`, used by the server and the client. **The server is the authority:**
  `server/trackingIds.ts` generates with `crypto.randomInt`, checks uniqueness against the DB and retries on collision.
- **Multi-piece child labels:** base ID + piece suffix, e.g. `AG7K2M9P-01`, `AG7K2M9P-02`. The tracking ID
  itself stays 8 characters, and a search for a child label resolves to the parent.
- **Returns:** a return gets its own new AG ID and is linked to the original (no `RTO-` prefix).

**Other references** (`src/shared/references.ts`, prefix `REFERENCE_PREFIX`; not tracking IDs, so not bound by the
8-character rule):

| Reference | Format | Example |
|---|---|---|
| Security seal | `AG-SL-######` | AG-SL-892401 |
| Support / contact ticket | `AG-TKT-######` | AG-TKT-418230 |
| Invoice | `AG-INV-######` | AG-INV-004091 |
| Tracking ID not yet assigned | `AG······` placeholder | shown until the server returns the ID |
| Quote | `QR-2026-#####` | server-issued; format still open (tracker Blocked #35) |

## 8. Imagery

**Style:** real operations with real people in them: aircraft loading, container terminals, warehouses, couriers
handing over parcels, customs and documentation, vehicles on carriers. Natural light, slightly cool grade, no
cheesy stock handshakes. Diverse global settings (Africa, Europe, Asia, the Americas, the Middle East).
No photo may show a company name or logo.

**Pipeline:** source photos live in `images/free-stock/` (credits in `SOURCES.md`) and `images/free-cc0/`.
`scripts/optimize-images.mjs` writes WebP + JPG per width into `Public/images/site/` and the manifest
`src/data/siteImages.ts` (`SITE_IMAGES`), which `<ResponsiveImage>` reads. Slot names, pages and alt text: CONTENT §12.

## 9. UI details that carry the brand

- **Radius:** 14px cards, 10px inputs, 999px pills.
- **Shadows:** soft and layered (they also sell the 3D depth), e.g.
  `0 1px 2px rgb(0 0 0 / .06), 0 8px 24px rgb(0 0 0 / .08)`; lifted state adds `0 24px 48px rgb(0 0 0 / .12)`.
- **Buttons:** Primary = brand fill; Secondary = outline; the "Track" button always uses the accent.
- **Icons:** lucide-react, 1.75 stroke, sized 18/20/24.
- **Status chips:** fixed semantic colours (see §4.1), never brand colours, so status is always readable.
