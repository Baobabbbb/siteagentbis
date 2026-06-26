/* cursor.js — bespoke bioluminescent cursor: a fast dot + a soft
   trailing ring that scales up over interactive elements. */
import { $, $$, TOUCH, REDUCE } from "../core/utils.js";
import { store } from "../core/store.js";

export function initCursor() {
  if (TOUCH || REDUCE) return;
  const ring = $("[data-cursor-ring]"), dot = $("[data-cursor-dot]");
  if (!ring || !dot) return;

  document.documentElement.style.cursor = "none";
  let mx = innerWidth / 2, my = innerHeight / 2;
  let rx = mx, ry = my, dx = mx, dy = my, scale = 1, tScale = 1, raf;

  const move = (e) => { mx = e.clientX; my = e.clientY; };
  window.addEventListener("mousemove", move, { passive: true });

  const tick = () => {
    dx += (mx - dx) * .35; dy += (my - dy) * .35;
    rx += (mx - rx) * .16; ry += (my - ry) * .16; scale += (tScale - scale) * .15;
    dot.style.transform = `translate(${dx}px,${dy}px) translate(-50%,-50%)`;
    ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%) scale(${scale})`;
    raf = requestAnimationFrame(tick);
  };
  tick();

  const over = () => { tScale = 2.3; ring.style.borderColor = "rgba(95,243,215,.9)"; ring.style.background = "rgba(95,243,215,.08)"; };
  const out = () => { tScale = 1; ring.style.borderColor = "rgba(63,224,230,.6)"; ring.style.background = "rgba(63,224,230,.04)"; };
  $$("a,button,input,textarea,[data-magnetic],[data-tilt],[data-hero-panel]").forEach((el) => {
    el.addEventListener("mouseenter", over); el.addEventListener("mouseleave", out);
  });

  store.cleanup.push(() => { window.removeEventListener("mousemove", move); cancelAnimationFrame(raf); document.documentElement.style.cursor = ""; });
}
