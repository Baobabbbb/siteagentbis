# THELXIE — site vitrine

Showcase landing page for **THELXIE**, an aquatic/siren-themed AI agent.
Cinematic, 3D, fluid — built to an Awwwards bar with **vanilla JS + bespoke CSS**
(no framework, no build step), enhanced by GSAP + Lenis.

## Stack

- **GSAP 3.13** — ScrollTrigger (scroll choreography) + SplitText (text reveals)
- **Lenis 1.0** — smooth scroll, wired to the GSAP ticker
- **Canvas 2D** — the hero "water" (sprite-cached, allocation-free render loop)
- **ES modules** — no bundler; the browser loads `js/main.js` natively
- Fonts: Clash Display + General Sans (Fontshare)

No images or video assets — every visual is CSS, SVG, or Canvas.

## Project structure

```
.
├── index.html              # markup only (no inline CSS/JS)
├── css/
│   ├── tokens.css          # design tokens: color, type, motion, layout
│   ├── base.css            # reset, typography, bg layers, cursor, progress
│   ├── animations.css      # shared @keyframes
│   ├── components.css      # nav, buttons, marquee, bento, chat, settings, footer
│   └── sections.css        # per-section layout + responsive
├── js/
│   ├── main.js             # entry point / orchestrator (boot order)
│   ├── core/
│   │   ├── utils.js        # env flags + DOM/math helpers
│   │   ├── store.js        # shared state + CSS-var bridge
│   │   └── smooth-scroll.js# Lenis init, velocity skew, scrollTo()
│   ├── ui/
│   │   ├── preloader.js    # intro loader
│   │   ├── nav.js          # nav behaviour + audio toggle
│   │   ├── settings.js     # ambience sliders panel
│   │   ├── chat.js         # demo conversation
│   │   └── marquee.js      # velocity-reactive ribbon
│   └── effects/
│       ├── water.js        # hero canvas (sprite-cached)
│       ├── cursor.js       # bespoke cursor
│       ├── hero.js         # title split, intro, 3D mouse parallax
│       ├── scroll-reveal.js# scroll choreography + parallax + progress
│       ├── tilt.js         # bento tilt, magnetic, story distort
│       └── email-ripple.js # CTA email field ripple
└── THELXIE.dc.html         # original Claude-Design source (reference only)
```

## Run locally

ES modules require an HTTP origin (not `file://`):

```bash
npx serve -l 4321 .
# → http://localhost:4321
```

After editing, hard-refresh (Ctrl/Cmd + Shift + R) to bypass the cache.

## Conventions

- **Readable copy first.** Text reveals are one-time and fully legible the
  moment they enter — never scrub a paragraph's opacity across the scroll.
- **Fluid first.** Heavy work is sprite-cached / GPU-transform only; the
  canvas renders below CSS resolution; `prefers-reduced-motion` is respected.
- Ambience is tunable live via the settings panel (CSS vars in `store.js`).
