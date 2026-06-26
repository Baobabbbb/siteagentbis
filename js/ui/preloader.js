/* preloader.js — counter 0→100, water fill rise, clip-path exit.
   Calls done() once it finishes (or instantly under reduced-motion). */
import { $, REDUCE } from "../core/utils.js";

export function runPreloader(done) {
  const el = $("[data-preloader]");
  const fill = $("[data-pre-fill]");
  const count = $("[data-pre-count]");
  document.body.classList.add("lock");

  const finish = () => {
    document.body.classList.remove("lock");
    document.body.classList.add("is-ready");
    if (el) el.remove();
    done();
  };

  if (REDUCE || !window.gsap) {
    if (count) count.textContent = "100";
    if (fill) fill.style.height = "100%";
    if (el) { el.style.transition = "opacity .4s"; el.style.opacity = "0"; setTimeout(finish, 400); }
    else finish();
    return;
  }

  const obj = { n: 0 };
  const tl = window.gsap.timeline({ onComplete: finish });
  tl.to(obj, {
    n: 100, duration: 1.9, ease: "power2.inOut",
    onUpdate() {
      const v = Math.round(obj.n);
      if (count) count.textContent = v;
      if (fill) fill.style.height = v + "%";
    }
  });
  tl.to("[data-pre-count]", { opacity: 0, duration: .35 }, "-=.15");
  tl.to("[data-preloader] .preloader__word, [data-preloader] .preloader__sub", { opacity: 0, y: -20, duration: .5, ease: "power2.in" }, "-=.25");
  tl.to("[data-preloader]", { clipPath: "inset(0% 0% 100% 0%)", duration: .9, ease: "power3.inOut" }, "-=.1");
}
