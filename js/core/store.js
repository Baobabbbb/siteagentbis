/* store.js — shared mutable app state + CSS-var bridge.
   Every module imports this singleton instead of passing state around. */

export const store = {
  /* ambience params (mirrored to CSS vars + read by the water canvas) */
  params: { wave: 1, density: 1, depth: 1, glow: 1, grain: 1, scroll: 1, scene: 0 },

  /* runtime handles */
  lenis: null,
  vel: 0,
  gsapReady: false,
  heroLetters: [],
  chat: null,
  cleanup: [],

  /* private bookkeeping (kept here so modules can coordinate) */
  _skewSetter: null,
  _lenisTick: null,
  _marqueeStarted: false,
  _marqueeTick: null,
  _waterSpawn: null,
  _typeTimer: null,
  _fb: null
};

/* push the ambience params onto the document as CSS custom properties */
export function applyParams() {
  const p = store.params;
  const rs = document.documentElement.style;
  rs.setProperty("--wave", p.wave);
  rs.setProperty("--density", p.density);
  rs.setProperty("--depth", p.depth);
  rs.setProperty("--glow", p.glow);
  rs.setProperty("--grain", p.grain);
}
