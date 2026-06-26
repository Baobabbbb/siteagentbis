/* settings.js — the floating ambience panel. Each slider writes a
   param into the store, repaints CSS vars, and (where relevant)
   respawns the canvas or rebuilds Lenis. */
import { $, $$, REDUCE } from "../core/utils.js";
import { store, applyParams } from "../core/store.js";
import { initLenis } from "../core/smooth-scroll.js";

export function bindSettings() {
  const wrap = $("[data-settings]");
  const toggle = $("[data-settings-toggle]");
  if (toggle) toggle.addEventListener("click", () => {
    const open = wrap.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  $$("[data-slider]").forEach((sl) => {
    const key = sl.getAttribute("data-slider");
    const out = $(`[data-out="${key}"]`);
    sl.addEventListener("input", () => {
      const v = parseFloat(sl.value);
      store.params[key] = v;
      if (out) out.textContent = v.toFixed(key === "depth" ? 2 : 1);
      applyParams();
      if (key === "density" && store._waterSpawn) store._waterSpawn();
      if (key === "scroll" && !REDUCE && store.gsapReady) initLenis();
    });
  });

  const reset = $("[data-settings-reset]");
  if (reset) reset.addEventListener("click", () => {
    $$("[data-slider]").forEach((sl) => { sl.value = 1; sl.dispatchEvent(new Event("input")); });
  });
}
