/* hero.js — split title into masked letters, the cinematic intro
   timeline, and the live 3D mouse-parallax of the hero layers. */
import { $, $$, REDUCE, TOUCH } from "../core/utils.js";
import { store } from "../core/store.js";

/* split "THELXIE" into per-letter spans inside overflow-hidden masks */
export function splitHeroLetters(instant) {
  const grad = $("[data-hero-title] .grad");
  if (!grad || grad.dataset.split) return;
  const text = grad.textContent;
  grad.dataset.split = "1";
  grad.textContent = "";
  store.heroLetters = [];
  for (let i = 0; i < text.length; i++) {
    const wrap = document.createElement("span");
    wrap.className = "hl-wrap";
    wrap.style.display = "inline-block";
    wrap.style.overflow = "hidden";
    wrap.style.verticalAlign = "top";
    const s = document.createElement("span");
    s.className = "hl";
    s.textContent = text[i];
    s.style.display = "inline-block";
    s.style.willChange = "transform";
    wrap.appendChild(s);
    grad.appendChild(wrap);
    store.heroLetters.push(s);
  }
  if (instant) store.heroLetters.forEach((s) => { s.style.opacity = "1"; s.style.transform = "none"; });
}

export function heroIntro(gsap) {
  if (REDUCE) { $$("[data-hero-fade]").forEach((e) => { e.style.opacity = "1"; }); return; }
  const letters = store.heroLetters || [];
  const fades = $$("[data-hero-fade]");
  const panel = $("[data-hero-panel]");

  gsap.set(letters, { yPercent: 130, opacity: 0 });
  gsap.set(fades, { y: 28, opacity: 0 });

  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  if (panel) {
    gsap.set(panel, { clipPath: "inset(12% 16% round 32px)", scale: 1.06, opacity: 0 });
    tl.to(panel, { clipPath: "inset(0% 0% round 0px)", scale: 1, opacity: 1, duration: 1.5, ease: "power3.inOut" }, 0);
  }
  tl.to(letters, { yPercent: 0, opacity: 1, duration: 1.15, stagger: .06, ease: "power4.out" }, .35);
  tl.to(fades, { y: 0, opacity: 1, duration: .9, stagger: .12 }, .8);
}

/* live depth: title tilts in 3D, canvas + scene drift on the cursor */
export function initHeroParallax(gsap) {
  if (TOUCH || REDUCE) return;
  const hero = $('[data-sec="hero"]');
  if (!hero) return;
  const grad = $("[data-hero-title] .grad");
  const canvas = $(".hero__canvas");
  const scene = $("[data-scene2]");

  const gy = grad && gsap.quickTo(grad, "rotationY", { duration: .8, ease: "power3" });
  const gx = grad && gsap.quickTo(grad, "rotationX", { duration: .8, ease: "power3" });
  const cx = canvas && gsap.quickTo(canvas, "x", { duration: 1, ease: "power3" });
  const cy = canvas && gsap.quickTo(canvas, "y", { duration: 1, ease: "power3" });
  const sx = scene && gsap.quickTo(scene, "x", { duration: 1.2, ease: "power3" });
  const sy = scene && gsap.quickTo(scene, "y", { duration: 1.2, ease: "power3" });

  hero.addEventListener("mousemove", (e) => {
    const nx = (e.clientX / innerWidth) - .5, ny = (e.clientY / innerHeight) - .5;
    if (gy) { gy(nx * 16); gx(-ny * 11); }
    if (cx) { cx(nx * -30); cy(ny * -22); }
    if (sx) { sx(nx * 24); sy(ny * 18); }
  }, { passive: true });
}
