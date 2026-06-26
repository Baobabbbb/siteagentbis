/* ============================================================
   main.js — entry point / orchestrator.

   Boot order:
   1. boot()  — wire DOM-only features, then run the preloader.
   2. start() — once the preloader is done, wait for the GSAP/Lenis
      globals, then initGSAP() (or fallback() if they never arrive).
   3. initGSAP() — register plugins, build smooth scroll + the full
      scroll choreography and pointer interactions.
   ============================================================ */
import { REDUCE } from "./core/utils.js";
import { store, applyParams } from "./core/store.js";
import { initLenis } from "./core/smooth-scroll.js";
import { runPreloader } from "./ui/preloader.js";
import { initNav } from "./ui/nav.js";
import { bindSettings } from "./ui/settings.js";
import { buildChat } from "./ui/chat.js";
import { startMarquee } from "./ui/marquee.js";
import { initWater } from "./effects/water.js";
import { initWebGLHero } from "./effects/webgl-hero.js?v=6";
import { initCursor } from "./effects/cursor.js";
import { splitHeroLetters, heroIntro, initHeroParallax } from "./effects/hero.js?v=2";
import { scrollAnims, initParallax, initProgress } from "./effects/scroll-reveal.js?v=2";
import { initTilt, initMagnetic, initStoryTilt } from "./effects/tilt.js?v=2";
import { initEmailRipple } from "./effects/email-ripple.js";

function waitForGSAP() {
  return new Promise((res, rej) => {
    let t = 0;
    const iv = setInterval(() => {
      t++;
      if (window.gsap && window.ScrollTrigger && window.Lenis) { clearInterval(iv); res(); }
      else if (t > 140) { clearInterval(iv); rej(); }
    }, 50);
  });
}

function fallback() {
  document.body.classList.add("is-ready");
  document.querySelectorAll("[data-reveal],[data-rise-word],[data-rot-word],[data-hero-fade]").forEach((el) => {
    el.style.opacity = "1"; el.style.transform = "none";
  });
  splitHeroLetters(true);
  startMarquee();
}

function initGSAP() {
  const gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);
  if (window.SplitText) gsap.registerPlugin(window.SplitText);
  store.gsapReady = true;
  if (store._fb) clearTimeout(store._fb);

  if (!REDUCE) initLenis();
  document.body.classList.add("is-ready");

  splitHeroLetters(false);
  heroIntro(gsap);
  scrollAnims(gsap, ST);
  initParallax(gsap, ST);
  initHeroParallax(gsap);
  initProgress(gsap, ST);
  initTilt(gsap);
  initMagnetic(gsap);
  initStoryTilt(gsap);
  startMarquee();
  try { ST.refresh(); } catch (e) {}
}

function start() {
  applyParams();
  waitForGSAP().then(initGSAP).catch(fallback);
  store._fb = setTimeout(() => { if (!store.gsapReady) fallback(); }, 2600);
}

function boot() {
  bindSettings();
  buildChat();
  initCursor();
  initNav();
  initWater();
  initEmailRipple();
  runPreloader(start);
  window.__thelxie = store; // debug handle
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
