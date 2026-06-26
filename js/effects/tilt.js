/* tilt.js — pointer-reactive 3D: bento card tilt + parallaxed inner
   content + cursor glow, magnetic buttons, and the story panel distort. */
import { $, $$, TOUCH } from "../core/utils.js";

export function initTilt(gsap) {
  if (TOUCH) return;
  $$("[data-tilt]").forEach((card) => {
    const glow = $("[data-glow]", card);
    const inner = $(".card__in", card);
    const onMove = (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      gsap.to(card, { rotationX: (.5 - py) * 10, rotationY: (px - .5) * 12, duration: .5, ease: "power2.out", transformPerspective: 900, transformOrigin: "center" });
      if (inner) gsap.to(inner, { x: (px - .5) * 16, y: (py - .5) * 12, duration: .5, ease: "power2.out" });
      if (glow) { glow.style.setProperty("--gx", (px * 100) + "%"); glow.style.setProperty("--gy", (py * 100) + "%"); glow.style.opacity = "1"; }
    };
    const onLeave = () => {
      gsap.to(card, { rotationX: 0, rotationY: 0, duration: .9, ease: "power3.out" });
      if (inner) gsap.to(inner, { x: 0, y: 0, duration: .9, ease: "power3.out" });
      if (glow) glow.style.opacity = "0";
    };
    card.addEventListener("mousemove", onMove); card.addEventListener("mouseleave", onLeave);
  });
}

export function initMagnetic(gsap) {
  if (TOUCH) return;
  $$("[data-magnetic]").forEach((el) => {
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { x: (e.clientX - (r.left + r.width / 2)) * .3, y: (e.clientY - (r.top + r.height / 2)) * .4, duration: .6, ease: "power3.out" });
    };
    const onLeave = () => gsap.to(el, { x: 0, y: 0, duration: .7, ease: "elastic.out(1,0.4)" });
    el.addEventListener("mousemove", onMove); el.addEventListener("mouseleave", onLeave);
  });
}

export function initStoryTilt(gsap) {
  if (TOUCH) return;
  const sec = $('[data-sec="chant"]');
  const panel = sec && $("[data-distort]", sec);
  if (!panel) return;
  const onMove = (e) => {
    const r = sec.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
    gsap.to(panel, { rotationY: px * 20, rotationX: -py * 16, duration: .7, ease: "power2.out", transformPerspective: 1100 });
  };
  const onLeave = () => gsap.to(panel, { rotationX: 0, rotationY: 0, duration: 1, ease: "power3.out" });
  sec.addEventListener("mousemove", onMove); sec.addEventListener("mouseleave", onLeave);
}
