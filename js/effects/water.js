/* water.js — the hero's living water.

   Perf model: every soft shape (god rays, pools, plankton, cursor
   light) is pre-rendered ONCE to an offscreen sprite, then blitted
   with drawImage each frame. Zero per-frame gradient allocation +
   a sub-CSS-resolution backing store = buttery scroll. Scroll
   velocity (store.vel) energises the current; a click crossfades
   to the siren-coral palette. */
import { $, TOUCH, REDUCE, clamp, lerp } from "../core/utils.js";
import { store } from "../core/store.js";

export function initWater() {
  const canvas = $("[data-water-canvas]"); if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  let w = 0, h = 0, dpr = 1, t = 0, raf = 0, running = true, sceneMix = 0;
  const mouse = { x: .5, y: .5, tx: .5, ty: .5, active: false };
  let pools = [], parts = [], rays = [], caustics = [];
  const P = () => store.params;

  /* palettes — A: abyssal cyan, B: siren coral */
  const PAL = {
    a: { ray: [120, 230, 240], pool: [95, 243, 215], pool2: [63, 224, 230], part: [174, 247, 255] },
    b: { ray: [255, 150, 190], pool: [255, 94, 138], pool2: [120, 220, 235], part: [255, 200, 220] }
  };

  /* ---- offscreen sprite cache (rebuilt on resize) ---- */
  let sprites = {};
  function radialSprite(size, rgb, peak) {
    const c = document.createElement("canvas"); c.width = c.height = size;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grd.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${peak})`);
    grd.addColorStop(.45, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${peak * .4})`);
    grd.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, size, size);
    return c;
  }
  function raySprite(rgb) {
    const c = document.createElement("canvas"); c.width = 64; c.height = 256;
    const g = c.getContext("2d");
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},1)`);
    grd.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, 64, 256);
    const hf = g.createLinearGradient(0, 0, 64, 0);
    hf.addColorStop(0, "rgba(0,0,0,0)"); hf.addColorStop(.5, "rgba(0,0,0,1)"); hf.addColorStop(1, "rgba(0,0,0,0)");
    g.globalCompositeOperation = "destination-in"; g.fillStyle = hf; g.fillRect(0, 0, 64, 256);
    return c;
  }
  function dotSprite(rgb) {
    const c = document.createElement("canvas"); c.width = c.height = 32;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(.25, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.95)`);
    grd.addColorStop(.6, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.4)`);
    grd.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
    return c;
  }
  function buildSprites() {
    sprites = {
      poolA: radialSprite(256, PAL.a.pool, .5), poolA2: radialSprite(256, PAL.a.pool2, .42),
      poolB: radialSprite(256, PAL.b.pool, .5), poolB2: radialSprite(256, PAL.b.pool2, .42),
      rayA: raySprite(PAL.a.ray), rayB: raySprite(PAL.b.ray),
      dotA: dotSprite(PAL.a.part), dotB: dotSprite(PAL.b.part),
      cursorA: radialSprite(256, PAL.a.pool, .6), cursorB: radialSprite(256, PAL.b.pool, .6)
    };
  }

  function spawnAll() {
    const p = P(); const area = (w * h) / (dpr * dpr);
    const cap = TOUCH ? 42 : 90;
    const n = clamp(Math.round(area / 17000 * p.density * (TOUCH ? .45 : 1)), 0, cap);
    parts = [];
    for (let i = 0; i < n; i++) parts.push({ x: Math.random() * w, y: Math.random() * h, z: .3 + Math.random() * .7, r: .6 + Math.random() * 1.7, sp: .1 + Math.random() * .5, ph: Math.random() * 6.28, tw: .5 + Math.random() * .5 });
    pools = [];
    for (let j = 0; j < 7; j++) pools.push({ x: Math.random(), y: Math.random(), r: .2 + Math.random() * .32, sp: .04 + Math.random() * .08, ph: Math.random() * 6.28, amp: .06 + Math.random() * .1, alt: j % 2 });
    rays = [];
    for (let k = 0; k < 6; k++) rays.push({ x: .06 + k * .16 + Math.random() * .05, w: .05 + Math.random() * .06, sp: .1 + Math.random() * .2, ph: Math.random() * 6.28 });
    caustics = [];
    for (let c = 0; c < 5; c++) caustics.push({ x: Math.random(), y: .2 + Math.random() * .7, len: .12 + Math.random() * .18, sp: .3 + Math.random() * .5, ph: Math.random() * 6.28 });
  }
  store._waterSpawn = spawnAll;

  function resize() {
    const r = canvas.getBoundingClientRect();
    // Backing store BELOW css resolution — the scene is all soft glow,
    // so the downscale is invisible but saves a lot of fillrate on a
    // full-bleed canvas. Key to keeping the page fluid.
    const q = TOUCH ? .6 : .78;
    dpr = Math.max(.7, Math.min(1.5, (window.devicePixelRatio || 1)) * q);
    w = canvas.width = Math.max(2, Math.floor(r.width * dpr));
    h = canvas.height = Math.max(2, Math.floor(r.height * dpr));
    buildSprites();
    spawnAll();
  }

  const mixRGB = (A, B, k) =>
    `${Math.round(lerp(A[0], B[0], k))},${Math.round(lerp(A[1], B[1], k))},${Math.round(lerp(A[2], B[2], k))}`;

  function step() {
    const p = P(), glow = p.glow;
    let wave = p.wave;
    // scroll velocity energises the current
    const boost = clamp(Math.abs(store.vel || 0) * .05, 0, 1.3);
    wave = wave * (1 + boost * .55);
    t += .016 * (1 + boost * .4);
    sceneMix = lerp(sceneMix, p.scene || 0, .045);
    const mb = sceneMix;
    mouse.x = lerp(mouse.x, mouse.tx, .12); mouse.y = lerp(mouse.y, mouse.ty, .12);

    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    const drawRay = (spr, cx, ww, a) => { if (a <= 0) return; ctx.globalAlpha = .5 * glow * a; ctx.drawImage(spr, cx - ww / 2, 0, ww, h); };
    const blob = (spr, cx, cy, rad, a) => { if (a <= 0) return; ctx.globalAlpha = glow * a; ctx.drawImage(spr, cx - rad, cy - rad, rad * 2, rad * 2); };

    // god rays
    for (let i = 0; i < rays.length; i++) {
      const ry = rays[i];
      const x = (ry.x + Math.sin(t * ry.sp + ry.ph) * .02) * w;
      const ww = ry.w * w * 2;
      drawRay(sprites.rayA, x, ww, .9 - mb);
      if (mb > .01) drawRay(sprites.rayB, x, ww, mb);
    }

    // soft pools
    for (let j = 0; j < pools.length; j++) {
      const po = pools[j];
      const cx = (po.x + Math.sin(t * po.sp + po.ph) * po.amp) * w;
      const cy = (po.y + Math.cos(t * po.sp * .8 + po.ph) * po.amp) * h;
      const rad = po.r * Math.min(w, h) * (.9 + .12 * Math.sin(t * .5 + po.ph)) * Math.max(.5, wave);
      blob(po.alt ? sprites.poolA2 : sprites.poolA, cx, cy, rad, .9 - mb);
      if (mb > .01) blob(po.alt ? sprites.poolB2 : sprites.poolB, cx, cy, rad, mb);
    }

    ctx.globalAlpha = 1;

    // caustic ribbons (cheap strokes)
    ctx.lineWidth = 1.4 * dpr;
    ctx.strokeStyle = `rgba(${mixRGB(PAL.a.pool, PAL.b.pool, mb)},${.07 * glow})`;
    for (let c = 0; c < caustics.length; c++) {
      const ca = caustics[c];
      const yy = ca.y * h, x0 = (ca.x + Math.sin(t * ca.sp + ca.ph) * .04) * w, ln = ca.len * w;
      ctx.beginPath();
      for (let xx = -ln; xx <= ln; xx += 10 * dpr) {
        const yo = Math.sin(xx * .03 / dpr + t * 2 + ca.ph) * 6 * dpr * wave;
        if (xx === -ln) ctx.moveTo(x0 + xx, yy + yo); else ctx.lineTo(x0 + xx, yy + yo);
      }
      ctx.stroke();
    }

    // wave rows (bounded point count)
    ctx.lineWidth = 1.2 * dpr;
    ctx.strokeStyle = `rgba(${mixRGB(PAL.a.pool2, PAL.b.pool2, mb)},${.05 * glow})`;
    const rows = 7, stepX = Math.max(14 * dpr, w / 110);
    for (let r = 0; r < rows; r++) {
      const yy2 = (r + .5) / rows * h;
      ctx.beginPath();
      for (let x2 = 0; x2 <= w; x2 += stepX) {
        const yo2 = Math.sin(x2 * .01 / dpr + t * 1.2 + r) * 8 * dpr * wave + Math.sin(x2 * .026 / dpr - t * .7 + r * 1.7) * 5 * dpr * wave;
        if (x2 === 0) ctx.moveTo(x2, yy2 + yo2); else ctx.lineTo(x2, yy2 + yo2);
      }
      ctx.stroke();
    }

    // cursor light
    if (mouse.active) {
      const mx = mouse.x * w, my = mouse.y * h, radm = Math.min(w, h) * .3 * Math.max(.5, wave);
      ctx.globalAlpha = .5 * glow * (1 - mb);
      ctx.drawImage(sprites.cursorA, mx - radm, my - radm, radm * 2, radm * 2);
      if (mb > .01) { ctx.globalAlpha = .5 * glow * mb; ctx.drawImage(sprites.cursorB, mx - radm, my - radm, radm * 2, radm * 2); }
    }

    // plankton particles
    for (let pI = 0; pI < parts.length; pI++) {
      const pt = parts[pI];
      pt.y -= pt.sp * pt.z * dpr * (.6 + wave * .6);
      pt.x += Math.sin(t * .5 + pt.ph) * .3 * pt.z * dpr;
      if (mouse.active) {
        const ddx = pt.x - mouse.x * w, ddy = pt.y - mouse.y * h, d2 = ddx * ddx + ddy * ddy, radp = 150 * dpr;
        if (d2 < radp * radp) { const d = Math.sqrt(d2) || 1, f = (1 - d / radp) * 2.4 * dpr; pt.x += ddx / d * f; pt.y += ddy / d * f; }
      }
      if (pt.y < -10) { pt.y = h + 10; pt.x = Math.random() * w; }
      if (pt.x < -10) pt.x = w + 10; else if (pt.x > w + 10) pt.x = -10;
      const tw = .5 + .5 * Math.sin(t * 2 * pt.tw + pt.ph);
      const a = (.25 + .6 * tw) * pt.z * glow;
      const rr = pt.r * pt.z * dpr * (1 + tw * .5) * 6;
      ctx.globalAlpha = a * (1 - mb);
      ctx.drawImage(sprites.dotA, pt.x - rr, pt.y - rr, rr * 2, rr * 2);
      if (mb > .01) { ctx.globalAlpha = a * mb; ctx.drawImage(sprites.dotB, pt.x - rr, pt.y - rr, rr * 2, rr * 2); }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function loop() { if (running) step(); raf = requestAnimationFrame(loop); }

  const panel = $("[data-hero-panel]") || canvas;
  panel.addEventListener("mousemove", (e) => { const r = canvas.getBoundingClientRect(); mouse.tx = (e.clientX - r.left) / r.width; mouse.ty = (e.clientY - r.top) / r.height; mouse.active = true; });
  panel.addEventListener("mouseleave", () => { mouse.active = false; });
  panel.addEventListener("click", () => toggleScene());

  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(resize, 180); });
  const io = new IntersectionObserver((ents) => ents.forEach((en) => { running = en.isIntersecting; }), { threshold: 0 });
  io.observe(canvas);

  store.params.scene = 0;
  resize();
  if (REDUCE) { t = 1.6; step(); } else { raf = requestAnimationFrame(loop); }
}

/* click the hero to crossfade abyssal ↔ siren palette + iris the overlay */
export function toggleScene() {
  const ov = $("[data-scene2]"); if (!ov) return;
  store.params.scene = store.params.scene ? 0 : 1;
  const next = store.params.scene;
  if (window.gsap && !REDUCE) {
    if (next === 1) window.gsap.fromTo(ov, { clipPath: "circle(0% at 50% 56%)" }, { clipPath: "circle(150% at 50% 56%)", duration: 1.5, ease: "power3.inOut" });
    else window.gsap.to(ov, { clipPath: "circle(0% at 50% 56%)", duration: 1.2, ease: "power3.inOut" });
  } else {
    ov.style.clipPath = next ? "circle(150% at 50% 56%)" : "circle(0% at 50% 56%)";
  }
}
