# Cartel FX — Competitive Website Redesign Report

Scope: redesign of `index.html` while preserving `window.CONFIG` in `config.js`, vanilla HTML/CSS/JS only, no framework/build step.

> Update: the visual system has since been upgraded to the monochrome + interactive liquid identity described in `LIQUID_INTERACTION_REPORT.md`. The first-screen structure, link hierarchy and config wiring documented below remain in force.

## A. Competitor analysis — `https://vaardaanfx.com/`

Direct inspection was performed in a real browser at desktop (observed viewport 1296 × 841) and mobile emulation (390 × 844). Cloudflare initially blocked raw headless fetches; the notes below are from the rendered pages after the challenge completed.

### Observed

| Area | Observation |
|---|---|
| Palette | Warm near-black background `rgb(10,9,8)`, warm-white text `rgb(236,228,211)`, muted text `rgb(168,158,138)`, gold CTA `rgb(240,204,115)`. |
| Typography | `Inter` for body/nav, `Fraunces` serif for the large display heading (~72px desktop), `IBM Plex Mono` for eyebrow labels, stats and buttons. |
| Header | Logo, nav links (Markets, Pricing, Who We Are, FAQ, Support) and a compact gold “Get Access” button. On mobile the nav links collapse; “Get Access” remains. |
| Hero | Single dominant product proposition: eyebrow, two-line H1, explanatory paragraph, price, large gold CTA, secondary text link, and a chart-style visual. A compact stat strip follows. |
| CTAs | One repeated primary action (“Get Vardaan — $30 / 40 Days”) in the header, hero, pricing, bonus and closing sections. Secondary links are text style. |
| Page structure | How it works → Markets → Pricing → Included → Who We Are → Bonus → FAQ → Support → final CTA → footer with social links and risk disclaimer. |
| Pricing | One plan, struck-through comparison price, “40% OFF — LIMITED TIME”, one-time payment copy. |
| Interactions | Anchor navigation and FAQ accordions. Mobile has no horizontal overflow and the hero CTA is visible in the first viewport. |
| Brand identity | Product-led SaaS/fintech tone with a named indicator, chart imagery, mono labels and strong display serif. |

### Inferred, not observed

- The competitor is optimizing for a single paid product conversion, not for a multi-destination personal-brand hub.
- Its urgency/pricing language is a conversion tactic; none of it was copied or treated as a Cartel FX claim.
- Exact design intent, analytics, conversion rates and real-world performance were not available.

## B. Design decisions and rationale

1. **Different positioning, not a clone.** Vardaan is a product funnel. Cartel FX is a person-led community and mentorship brand. The redesign therefore uses an editorial personal-introduction layout rather than a product-chart hero.
2. **Monochrome editorial fintech.** Deep black/near-black surfaces, white and grey type, thin white rules and a serif display name. Gold is reserved strictly for hover, keyboard focus and the interactive liquid background; no permanent gold buttons, borders, labels or headings. No particles, 3D scenes, marquees, preloader, magnetic buttons, tilt effects or custom cursor.
3. **Six destinations on the first screen.** Desktop uses a two-column hero: identity on the left, an explicitly labeled link hub on the right. Mobile keeps a compact portrait/name block, promotes Telegram, then shows Instagram and mentorship as rows and the two partners as a 2-column pair.
4. **Clear hierarchy.** Telegram is the only primary card, distinguished by order, label and emphasis rather than a permanent gold fill. Instagram and the two mentorship options are quiet secondary rows. WinProFX and Pipstone are grouped as partner links with smaller type. No identical gold buttons for everything.
5. **Config-driven and reversible.** All external destinations, prices, coupon and social handle still come from `window.CONFIG`. `config.js` remains a classic global script so `file://` previews work without module/CORS errors.
6. **Verified-content discipline.** No trading stats, win rates, balances, testimonials, years of experience or community counts were added. The unused placeholder `stats` array in `config.js` is not rendered. Existing prices are shown as configured; the educational risk disclaimer is retained.
7. **Accessible and low-maintenance.** Skip link, semantic headings, labeled icon controls, focus-visible rings, FAQ `aria-expanded`/`aria-controls`, `prefers-reduced-motion`, external links with `rel="noopener noreferrer"`, optimized portrait with WebP source, lazy partner logos.

## C. Completed redesign

- Main page: `index.html`
- Config: `config.js` (unchanged interface)
- Previous version preserved as reference: `index.old.html`
- Verification data: `verification-results.json`
- Screenshots: `shots/`

Below-the-fold order: About Yash/Cartel FX + community → mentorship comparison + 3-step flow → partners → FAQ → contact → footer disclosures. Repeated large buttons were removed; each section has one purpose.

## D. First-screen desktop screenshots

| Viewport | File | Six destinations in first viewport |
|---|---|---|
| 1920 × 1080 | `shots/1920x1080.png` | Yes |
| 1440 × 900 | `shots/1440x900.png` | Yes |
| 1366 × 768 | `shots/1366x768.png` | Yes |

Card vertical ranges measured in the rendered DOM: 366–802 px (1920), 276–713 px (1440), 210–647 px (1366).

## E. First-screen mobile screenshots

| Viewport | File | Six destinations in first viewport |
|---|---|---|
| 430 × 932 | `shots/430x932.png` | Yes |
| 390 × 844 | `shots/390x844.png` | Yes |
| 360 × 800 | `shots/360x800.png` | Yes |

Card vertical ranges: 256–651 px (430), 245–622 px (390), 245–622 px (360). At 360 px the container uses 12px side padding, the primary badge is hidden and the partner cards remain a readable 2-column pair.

## F. Before-and-after comparison

| Item | Before (`index.old.html`) | After (`index.html`) |
|---|---|---|
| First-screen destinations, 1366 × 768 | Several CTA links visible, but presented as seven repeated pill buttons and mixed partner/mentorship labels. | Six clearly named destinations in one labeled hub with three visual tiers. |
| First-screen destinations, 360 × 800 | Only 2–3 links visible without scrolling; measured horizontal overflow of 90px. | All six visible; horizontal overflow 0px. |
| Visual system | Large stroked background word, pulsing glow, particle canvas, preloader, custom cursor, tilt/magnetic effects. | Static CSS atmosphere, restrained borders, compact typography, subtle hover/focus states only. |
| Desktop composition | Centered hero with a 1fr/0.9fr layout and heavy effects. | Editorial left identity block + right conversion hub. |
| Mobile portrait | Large hero portrait dominated the screen. | 76–84px compact portrait beside the name/intro. |
| Content discipline | Repeated “Join Telegram” CTAs and decorative language. | One primary CTA; concise, non-hype positioning; no invented proof. |
| Performance surface | Three.js import map, dynamic 3D module, canvas, preloader and cursor scripts. | No Three.js/canvas/preloader/cursor code; one inline vanilla script and one config script. |
| Evidence | `shots/before-1366x768.png`, `shots/before-360x800.png` | `shots/1366x768.png`, `shots/360x800.png` |

## G. Link destination verification

All six destinations are rendered from `window.CONFIG`, open in a new tab and carry `rel="noopener noreferrer"`. Empirical click tests emitted the configured browser request for Telegram, Instagram and both WhatsApp enrollment links. The two partner hostnames contain placeholder tokens, so Chromium did not emit a network request; they are structurally wired but not deployable until real URLs are supplied.

| Destination | Source | Click test status | Deployable? |
|---|---|---|---|
| Telegram | `CONFIG.links.telegram` | Request emitted to configured value | No — placeholder token |
| Instagram | `CONFIG.links.instagram` | Request emitted to configured value | No — placeholder token |
| Basic Mentorship | hero card → `#mentorship-basic`; plan CTA from `CONFIG.links.enrollBasic` | Anchor hash/scroll passed; WhatsApp request emitted | No — placeholder number |
| 1-on-1 Mentorship | hero card → `#mentorship-1on1`; plan CTA from `CONFIG.links.enroll1on1` | Anchor hash/scroll passed; WhatsApp request emitted | No — placeholder number |
| WinProFX | `CONFIG.links.winprofx` | New-tab click fired; invalid placeholder hostname, no request | No — placeholder token |
| Pipstone | `CONFIG.links.pipstone` | New-tab click fired; invalid placeholder hostname, no request | No — placeholder token |

No replacement URLs were invented. The exact configured values remain in `config.js` and `verification-results.json`; **they must be replaced before publishing.**

## H. Functional test results

| Test | Result |
|---|---|
| Six destination cards fully inside first viewport at all six required sizes | Pass |
| Horizontal overflow at all six sizes | 0px |
| Browser console/page errors | 0 |
| Single H1 | Pass |
| FAQ open/close and `aria-expanded` | Pass |
| Mobile menu open and close-on-link | Pass |
| Coupon copy from config (`YASHBOGO`) with toast | Pass |
| Instagram handle safely falls back when config is a placeholder | Pass |
| Mentorship anchor navigation and scroll to plan | Pass |
| Prices rendered from config (₹20,000 / ₹60,000) | Pass |
| Images after full-page scroll | 3/3 loaded (960×1200 portrait, two 320×96 logos) |
| Removed effects/code (Three.js, canvas, import map, preloader, cursor, marquee, tilt, magnetic) | Pass |
| Visible placeholder copy in body text | None |
| External links with safe `rel` | 13/13 |

## I. Performance findings

- `index.html` is ~42 KB uncompressed; no framework, bundler, runtime 3D library or animation loop.
- Local Edge load event averaged ~293 ms in the verification run; zero console errors.
- Hero portrait uses a 960 × 1200 WebP source with JPEG fallback and `fetchpriority="high"`; partner logos use `loading="lazy"`.
- Only one external font stylesheet request (Google Fonts: Cinzel + Inter). This is the main external dependency and will vary with network conditions.
- `config.js` is a small classic script loaded before the inline initializer; no module/CORS failure on `file://`.
- Limitations: this was a local desktop-browser pass, not a Lighthouse rerun or physical-device profile.

## J. Competitive comparison scorecard

Scores are 1–5 and are evidence-based judgments from the rendered pages, not claims of measured traffic or conversion.

| Criterion | Vardaan | Cartel FX after redesign | Rationale |
|---|---:|---:|---|
| First-screen conversion clarity | 4 | 5 | Vardaan has one strong CTA; Cartel keeps one primary and five clearly labeled secondary/partner routes visible. |
| Access to all required destinations | 2 | 5 | Competitor is a single-product funnel; Cartel exposes all six without a menu or scroll. |
| Visual coherence | 4 | 4 | Both use disciplined dark/warm/gold systems; Cartel is intentionally more editorial and personal. |
| Mobile first-screen efficiency | 3 | 5 | Competitor shows one hero CTA; Cartel fits six routes compactly at 360px with no overflow. |
| Content depth below the fold | 5 | 4 | Competitor has extensive product education; Cartel covers all six requested sections but stays compact. |
| Trust/risk communication | 4 | 4 | Both include risk language; Cartel additionally labels partner links. |
| Technical simplicity | 3 | 4 | Cartel has no 3D/particle/preloader stack; competitor's source was not fully audited beyond rendered behavior. |
| Personal-brand distinctiveness | 2 | 4 | Cartel retains Yash's identity rather than adopting a product UI. |
| Accessibility basics | 3 | 4 | Cartel adds skip link, focus states, ARIA accordion/menu state and reduced-motion support. |

## K. Remaining shortcomings

1. **Deployment is blocked by placeholder destinations** in `config.js` (Telegram, Instagram, both affiliate links and the WhatsApp number). The redesign preserves them rather than inventing values.
2. `config.js` still contains indicative `stats`; they are deliberately unused. Remove them if the file is being handed to a client as final.
3. `assets/og.jpg` remains a placeholder social-preview image.
4. Partner copy is descriptive only; verify the wording and coupon terms with each partner before publishing.
5. Physical-device touch testing, Lighthouse, cross-browser Safari/Firefox checks and a hosted-origin test were not part of this pass.
6. Google Fonts remains a third-party runtime dependency; self-hosting would improve privacy and offline reliability.
7. Competitor scoring is based on rendered inspection, not analytics or conversion data.
