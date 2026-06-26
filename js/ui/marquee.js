/* marquee.js — infinite ribbon whose speed + direction react to
   scroll velocity (eased on the GSAP ticker). */
import { $, REDUCE, clamp, lerp } from "../core/utils.js";
import { store } from "../core/store.js";

export function startMarquee() {
  const track = $("[data-marquee]");
  if (!track || REDUCE || !window.gsap || store._marqueeStarted) return;
  store._marqueeStarted = true;

  const gsap = window.gsap;
  const base = gsap.to(track, { xPercent: -50, ease: "none", duration: 24, repeat: -1 });

  if (!store._marqueeTick) {
    store._marqueeTick = () => {
      const ts = clamp(1 + Math.abs(store.vel) * .18, 1, 5);
      const dir = store.vel < -0.05 ? -1 : 1;
      base.timeScale(lerp(base.timeScale(), ts * dir, .1));
    };
    gsap.ticker.add(store._marqueeTick);
  }
}
