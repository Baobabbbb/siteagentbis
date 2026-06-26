/* scroll-reveal.js — the scroll choreography: hero dive, depth-aware
   apparitions, pinned grow, 3D rotate words, bento entrance, counters,
   parallax layers and the scroll-progress bar.

   Readability rule: text reveals are ONE-TIME (they trigger once, then
   stay fully legible). We never scrub a paragraph's opacity across the
   scroll — copy must be readable the moment it is on screen. */
import { $, $$, REDUCE } from "../core/utils.js";

export function scrollAnims(gsap, ST) {
  /* ---- hero "dive": title scales/fades + canvas zooms on exit ---- */
  try {
    gsap.to("[data-hero-title]", {
      scale: 1.18, yPercent: -16, opacity: 0, ease: "none",
      scrollTrigger: { trigger: '[data-sec="hero"]', start: "top top", end: "bottom top", scrub: .6 }
    });
    gsap.to(".hero__canvas", {
      scale: 1.14, ease: "none",
      scrollTrigger: { trigger: '[data-sec="hero"]', start: "top top", end: "bottom top", scrub: .6 }
    });
    gsap.to(["[data-hero-cta]", ".hero__side", ".hero__scroll"], {
      y: 60, opacity: 0, ease: "none",
      scrollTrigger: { trigger: '[data-sec="hero"]', start: "top top", end: "40% top", scrub: .4 }
    });
  } catch (e) {}

  /* ---- generic reveal: rise + subtle 3D tilt-up (one-time) ---- */
  try {
    gsap.set($$("[data-reveal]"), { y: 50, opacity: 0, rotationX: 12, transformPerspective: 1200, transformOrigin: "50% 100%" });
    ST.batch("[data-reveal]", {
      start: "top 86%",
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, rotationX: 0, duration: 1.05, stagger: .12, ease: "power3.out", overwrite: true })
    });
  } catch (e) {}

  /* ---- SplitText char reveals on headings (one-time) ---- */
  splitReveal(gsap, ".cap__head h2", { stagger: .016, dur: .9, start: "top 84%" });
  splitReveal(gsap, ".demo__head h2", { stagger: .014, dur: .85, start: "top 84%" });
  splitReveal(gsap, ".chant__copy", { stagger: .006, dur: .7, start: "top 86%", soft: true });

  /* ---- manifeste — words rise like bubbles ---- */
  try {
    const words = $$(".rise-word");
    gsap.set(words, { yPercent: 150, opacity: 0, filter: "blur(6px)" });
    gsap.to(words, {
      yPercent: 0, opacity: 1, filter: "blur(0px)", duration: 1.2, stagger: .1, ease: "power4.out",
      scrollTrigger: { trigger: "[data-rise-phrase]", start: "top 78%" }
    });
  } catch (e) {}

  /* ---- manifeste — pinned grow to fullscreen ---- */
  try {
    gsap.fromTo("[data-grow]", { clipPath: "inset(32% 34% round 38px)" }, {
      clipPath: "inset(0% 0% round 0px)", ease: "none",
      scrollTrigger: { trigger: "[data-grow-wrap]", start: "top top", end: "+=130%", scrub: .55, pin: true, anticipatePin: 1 }
    });
    // caption: ONE-TIME legible reveal — readable the instant the panel
    // is on screen (no opacity scrub gating the text behind scroll).
    gsap.from("[data-grow-cap]", {
      opacity: 0, y: 44, filter: "blur(14px)", duration: 1.15, ease: "power3.out",
      scrollTrigger: { trigger: "[data-grow-wrap]", start: "top 72%", once: true }
    });
  } catch (e) {}

  /* ---- rotate words — 3D entrance ---- */
  try {
    const rw = $$(".rot-word");
    gsap.set(rw, { rotationX: 82, rotationY: -46, yPercent: 90, opacity: 0, transformOrigin: "50% 100% -80px" });
    gsap.to(rw, {
      rotationX: 0, rotationY: 0, yPercent: 0, opacity: 1, ease: "power3.out", stagger: .22,
      scrollTrigger: { trigger: '[data-sec="rotate"]', start: "top 74%", end: "bottom 56%", scrub: 1 }
    });
  } catch (e) {}

  /* ---- bento — staggered 3D entrance (depth tilt, separate from hover) ---- */
  try {
    const cards = $$("[data-bento] .card");
    gsap.set(cards, { y: 90, opacity: 0, rotationX: -26, transformPerspective: 1000, transformOrigin: "50% 120%" });
    ST.batch(cards, {
      start: "top 90%",
      onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, rotationX: 0, duration: 1.1, stagger: .09, ease: "power3.out", overwrite: "auto" })
    });
  } catch (e) {}

  /* ---- chant — one-time 3D apparition of the distort panel ---- */
  try {
    gsap.from(".distort", {
      scale: .84, rotationY: -16, opacity: .25, duration: 1.3, ease: "power3.out",
      scrollTrigger: { trigger: '[data-sec="chant"]', start: "top 72%", once: true }
    });
  } catch (e) {}

  /* ---- stats count-up ---- */
  try {
    $$("[data-count]").forEach((el) => {
      const target = parseFloat(el.getAttribute("data-count"));
      const dec = parseInt(el.getAttribute("data-dec") || "0", 10);
      const suffix = el.getAttribute("data-suffix") || "";
      const o = { v: 0 };
      gsap.to(o, {
        v: target, duration: 1.7, ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 92%" },
        onUpdate() { el.textContent = o.v.toFixed(dec) + suffix; }
      });
    });
  } catch (e) {}

  /* ---- chant — parallax drift on title + panel ---- */
  try {
    gsap.to(".chant__title", {
      yPercent: -16, ease: "none",
      scrollTrigger: { trigger: '[data-sec="chant"]', start: "top bottom", end: "bottom top", scrub: true }
    });
    gsap.fromTo(".distort", { yPercent: 14 }, {
      yPercent: -10, ease: "none",
      scrollTrigger: { trigger: '[data-sec="chant"]', start: "top bottom", end: "bottom top", scrub: true }
    });
  } catch (e) {}

  /* ---- CTA — water rises + wordmark apparition ---- */
  try {
    gsap.fromTo("[data-water]", { height: "8%" }, {
      height: "128%", ease: "none",
      scrollTrigger: { trigger: '[data-sec="cta"]', start: "top 88%", end: "bottom bottom", scrub: .5 }
    });
    gsap.fromTo("[data-wordmark]", { opacity: 0, scale: 1.16, yPercent: 14, filter: "blur(10px)" }, {
      opacity: 1, scale: 1, yPercent: 0, filter: "blur(0px)", ease: "power3.out", duration: 1.2,
      scrollTrigger: { trigger: '[data-sec="cta"]', start: "top 60%" }
    });
  } catch (e) {}
}

/* SplitText char/word reveal helper — always one-time + fully legible */
export function splitReveal(gsap, sel, opts = {}) {
  if (!window.SplitText) return;
  $$(sel).forEach((el) => {
    try {
      const sp = new window.SplitText(el, { type: opts.soft ? "words" : "chars,words" });
      const targets = opts.soft ? sp.words : sp.chars;
      gsap.set(targets, opts.soft ? { opacity: 0, y: 14 } : { yPercent: 120, opacity: 0 });
      gsap.to(targets, {
        yPercent: 0, y: 0, opacity: 1, ease: "power4.out",
        duration: opts.dur || .9, stagger: opts.stagger || .018,
        scrollTrigger: { trigger: el, start: opts.start || "top 84%" }
      });
    } catch (e) {}
  });
}

/* parallax: background depth layers + any [data-parallax] element */
export function initParallax(gsap, ST) {
  if (REDUCE) return;
  try {
    gsap.to(".bg-caustics", { yPercent: 16, ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: true } });
    gsap.to(".bg-godrays", { yPercent: -14, ease: "none", scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: true } });
  } catch (e) {}

  $$("[data-parallax]").forEach((el) => {
    const sp = parseFloat(el.getAttribute("data-parallax")) || .2;
    const sec = el.closest("[data-sec]") || el;
    try {
      gsap.fromTo(el, { yPercent: sp * 60 }, {
        yPercent: -sp * 60, ease: "none",
        scrollTrigger: { trigger: sec, start: "top bottom", end: "bottom top", scrub: true }
      });
    } catch (e) {}
  });
}

/* the liquid scroll-progress bar */
export function initProgress(gsap) {
  const bar = $("[data-progress]");
  if (!bar) return;
  try {
    gsap.fromTo(bar, { scaleX: 0 }, {
      scaleX: 1, ease: "none",
      scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: .3 }
    });
  } catch (e) {}
}
