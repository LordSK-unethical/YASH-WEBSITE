# Cartel FX — Monochrome Liquid Interaction Report

Implementation: `index.html`  
Config: `config.js` (unchanged interface)  
Raw browser results: `verification-results.json`, `liquid-verification.json`  
Rendered pixel evidence: `liquid-pixel-evidence.json`  
Rendered screenshots: `shots/`

## 1. Visual system delivered

The default page is now black and white. The previous permanent gold labels, borders, badges, icons and buttons were replaced with white/grey surfaces and white borders. Gold appears only on:

- actual hover / keyboard focus states;
- the interactive background when the pointer or touch point is near;
- subtle focus rings and illumination attached to interaction.

Default computed values captured in the browser:

| Element | Default |
|---|---|
| Primary card border | `rgba(255, 255, 255, 0.38)` |
| Primary card title | `rgb(255, 255, 255)` |
| Eyebrow | `rgb(208, 208, 208)` |
| Primary badge | `rgb(208, 208, 208)` |
| Full-page gold pixels, no interaction | `0` |

Hover/focus values:

| State | Card border | Title | Icon | Badge |
|---|---|---|---|---|
| Pointer on Telegram card | `rgb(212, 175, 55)` | `rgb(232, 211, 160)` | `rgb(232, 211, 160)` | `rgb(232, 211, 160)` |
| Keyboard focus on Telegram card | `rgb(212, 175, 55)` | `rgb(232, 211, 160)` | `rgb(232, 211, 160)` | — |

A small `.is-focus` class is added on real focus events so keyboard styling is identical across engines, in addition to native `:focus-visible`.

Mentorship and partner surfaces use the same interaction language:

| Element | Default | Hover |
|---|---|---|
| Basic plan card | `rgba(255,255,255,0.25)` border, white title/label, no shadow | `rgba(212,175,55,0.996)` border, `rgb(232,211,160)` title/label, subtle gold shadow |
| WinProFX partner row | `rgba(255,255,255,0.10)` border, white name | `rgba(214,178,62,0.32)` border, `rgb(235,216,170)` name |

## 2. Liquid background architecture

Chosen implementation: **one custom WebGL canvas with a single full-screen fragment shader**. No Three.js, no particles, no models, no external shader/library dependency, no second background renderer.

- Canvas: `#fluid-canvas`, `position: fixed`, `z-index: 0`, `pointer-events: none`.
- Header/main/footer: `z-index: 1`, so all text and controls stay above the canvas.
- One shared pointer state feeds the shader; CSS handles element hover independently.
- Single fullscreen triangle; no per-frame object allocation or DOM writes.
- Pointer position and influence are smoothed; gold fades faster than it rises so mouse exit settles naturally.
- Shader combines procedural dark contours, a soft moving reflection, pointer-driven coordinate displacement, a short-range ripple and radial gold falloff.
- Internal render scale is reduced on coarse-pointer/low-core devices; DPR is capped.
- `requestAnimationFrame` is capped, skipped when the tab is hidden, stopped entirely for reduced motion, and limited to a short pulse on touch devices.
- `webglcontextlost` / `webglcontextrestored` are handled; CSS static fallback applies if WebGL is unavailable.

Browser check: `renderer: "webgl"`, zero console/page errors. Markup balance and inline-JS syntax were also checked after the final edits.

## 3. Rendered visual evidence

Pixel counts use a gold test of `R > 45 && R > G × 1.10 && G > B × 1.10` on the rendered PNGs. Final raw numbers are in `liquid-pixel-evidence.json`.

| Test | Screenshot | Evidence |
|---|---|---|
| No interaction | `shots/liquid-a-baseline.png` | Gold pixels in background crop: **0**. Crop mean is neutral `(16.26, 16.26, 16.26)`. |
| Mouse over empty background | `shots/liquid-b-pointer-bg.png` | Gold pixels in same crop: **2,243**. Mean shifts warm to `(29.07, 27.03, 20.58)`. |
| Surface displacement | baseline vs pointer crop | **63,996** pixels changed by more than 8/255; mean difference `(12.85, 10.84, 4.61)`. The change is localized, not a whole-page flash. |
| Pointer on Telegram card | `shots/liquid-c-pointer-card.png` | Card-region gold pixels: **12,871** vs **0** at baseline. Card border/title/icon/badge all compute to gold values. |
| Before mouse exit | `shots/liquid-d-before-exit.png` | Gold pixels in background crop: **12,993**. |
| After mouse exit | `shots/liquid-e-after-exit.png` | Gold pixels: **0**; crop returns near-neutral `(18.05, 17.73, 16.69)`. Influence decayed to ~0.051. |
| Mobile touch | `shots/liquid-mobile-touch.png` | Full-frame gold pixels: **7,381**; touch influence rose then decayed toward 0 without continuous animation. |
| Reduced motion | `shots/liquid-reduced.png` | Gold pixels: **0**; frames stayed at 1 after pointer movement; hover color still works. |

## 4. Functional verification

| Requirement | Result |
|---|---|
| Black-and-white default | Pass — computed white/grey values and zero gold pixels in baseline render |
| White interactive elements turn gold on hover | Pass — link cards, plan cards, nav/text links, buttons, icons, labels, headings, partner rows and underlines |
| Keyboard focus is equally clear | Pass — gold outline plus gold border/title/icon via `.is-focus` |
| Dark reflective liquid appearance | Pass — procedural contour/reflection shader, neutral default |
| Liquid moves away from pointer | Pass — localized pixel displacement around pointer (63,996 changed pixels) |
| Gold increases with proximity | Pass — influence ~0.82 near background point, ~0.99 over CTA |
| Gold fades on pointer exit | Pass — gold pixels 12,993 → 0 after exit |
| Old particle / Three.js background removed | Pass — no Three.js, canvas effects, preloader, cursor, marquee, tilt or magnetic code remains |
| Six destinations above the fold | Pass at 1920×1080, 1440×900, 1366×768, 430×932, 390×844, 360×800 |
| No horizontal overflow | 0px at all six sizes |
| Readability during interaction | Pass — content at z-index 1, cards have translucent black backplates, canvas is non-interactive |
| Reduced motion | Pass — one static render, no pointer-following, no ripple expansion; hover/focus colors preserved |
| Canvas fails safely | CSS static monochrome fallback |
| One rendering context | Pass — single WebGL canvas |
| Hidden-tab processing | Pass — 0 frames rendered while `document.hidden` was true |
| External dependencies | None added for the effect |
| Console/page errors | 0 |

## 5. First-screen screenshots after this upgrade

`shots/1920x1080.png`, `shots/1440x900.png`, `shots/1366x768.png`, `shots/430x932.png`, `shots/390x844.png`, `shots/360x800.png`.

All six destinations remain visible without scrolling. Telegram is still primary by label, order and emphasis — not by a permanent gold fill.

## 6. Performance notes and caveats

- Headless Microsoft Edge in this environment used software WebGL (SwiftShader). Repeated 1366×768 runs measured roughly **6.5–10 fps**; this is a software-rasterizer result, not a hardware-GPU result.
- The shader was simplified from 3-octave/two-fbm sampling to a lighter 2-octave/single-fbm form and internal render scale was reduced; no meaningful fps gain was observed under SwiftShader, so further visual degradation was avoided.
- On GPU-backed devices the same shader should run at the configured ~30fps cap, but that has not been measured here.
- Touch animation is intentionally short-lived to protect battery life.
- Placeholder destinations still exist in `config.js`; they were preserved rather than invented and must be replaced before publishing.
- Physical-device, Firefox/Safari and Lighthouse checks remain outstanding.
