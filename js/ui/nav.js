/* nav.js — anchor smooth-scroll, glass-on-scroll, hide-on-scroll-down,
   and the ambient audio-bars toggle. */
import { $, $$, REDUCE } from "../core/utils.js";
import { scrollTo } from "../core/smooth-scroll.js";

export function initNav() {
  const nav = $("[data-nav]");

  $$("[data-target]").forEach((a) => {
    a.addEventListener("click", (e) => { e.preventDefault(); scrollTo(a.getAttribute("data-target")); });
  });
  const top = $("[data-scrolltop]");
  if (top) top.addEventListener("click", () => scrollTo(0));
  const at = $("[data-audiotoggle]");
  if (at) at.addEventListener("click", () => toggleAudio(at));

  if (!nav) return;
  let last = 0, ticking = false;
  const update = () => {
    const y = window.scrollY || 0;
    nav.classList.toggle("scrolled", y > 50);
    if (!REDUCE) {
      const dir = y > last ? 1 : -1;
      nav.classList.toggle("hidden", dir === 1 && y > 360);
    }
    last = y; ticking = false;
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", onScroll, { passive: true });
  update();
}

function toggleAudio(btn) {
  let on = btn.getAttribute("data-on") !== "0";
  on = !on;
  btn.setAttribute("data-on", on ? "1" : "0");
  $$(".audio__bar", btn).forEach((b) => {
    b.style.animationPlayState = on ? "running" : "paused";
    b.style.opacity = on ? "1" : ".35";
  });
}
