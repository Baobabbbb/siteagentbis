/* smooth-scroll.js — Lenis init (wired to the GSAP ticker) +
   velocity-driven liquid skew + a smart scrollTo(). */
import { store } from "./store.js";
import { $$, clamp, REDUCE } from "./utils.js";

export function initLenis() {
  try {
    const gsap = window.gsap, ST = window.ScrollTrigger;
    if (store.lenis) { store.lenis.destroy(); store.lenis = null; }

    const lenis = new window.Lenis({
      duration: 1.15 / clamp(store.params.scroll, .4, 2),
      easing: (t) => 1 - Math.pow(1 - t, 3.2),
      smoothWheel: true, lerp: .085, wheelMultiplier: 1, syncTouch: false
    });
    store.lenis = lenis;

    // velocity-driven liquid skew on tagged elements ([data-skewy])
    const skewEls = $$("[data-skewy]");
    const skewSetter = (gsap && skewEls.length) ? gsap.quickTo(skewEls, "skewY", { duration: .5, ease: "power3" }) : null;
    store._skewSetter = skewSetter;

    lenis.on("scroll", (e) => {
      ST.update();
      store.vel = e.velocity || 0;
      if (skewSetter) skewSetter(clamp(store.vel * .35, -4.5, 4.5));
    });

    if (!store._lenisTick) {
      store._lenisTick = (time) => { if (store.lenis) store.lenis.raf(time * 1000); };
      gsap.ticker.add(store._lenisTick);
      gsap.ticker.lagSmoothing(0);
    }
  } catch (e) {}
}

export function scrollTo(target) {
  if (store.lenis) { store.lenis.scrollTo(target, { offset: -8, duration: 1.4 }); return; }
  const el = (typeof target === "string") ? document.querySelector(target) : null;
  const top = (target === 0) ? 0 : (el ? el.getBoundingClientRect().top + window.scrollY - 8 : 0);
  window.scrollTo({ top, behavior: REDUCE ? "auto" : "smooth" });
}
