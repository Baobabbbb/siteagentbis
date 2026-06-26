/* email-ripple.js — a water-ring that pulses out of the email field
   on input, plus a friendly placeholder swap on submit. */
import { $, REDUCE } from "../core/utils.js";

export function initEmailRipple() {
  const inp = $("[data-emailinput]"), rip = $("[data-emailripple]");
  if (!inp) return;

  inp.addEventListener("input", () => {
    if (!rip || REDUCE) return;
    rip.style.transition = "none";
    rip.style.opacity = ".7"; rip.style.transform = "translate(-50%,-50%) scale(.6)";
    requestAnimationFrame(() => {
      rip.style.transition = "transform .7s ease-out, opacity .7s ease-out";
      rip.style.opacity = "0"; rip.style.transform = "translate(-50%,-50%) scale(3.2)";
    });
  });

  const form = $("[data-emailform]");
  if (form) form.addEventListener("submit", (e) => {
    e.preventDefault();
    inp.value = "";
    inp.setAttribute("placeholder", "Vous voilà dans le courant ✶");
  });
}
