/* utils.js — environment flags + tiny DOM/math helpers. */
export const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const TOUCH = matchMedia("(hover: none), (pointer: coarse)").matches;

export const $ = (s, r) => (r || document).querySelector(s);
export const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
