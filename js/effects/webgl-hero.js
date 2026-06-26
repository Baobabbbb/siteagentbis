/* ============================================================
   webgl-hero.js — the spectacular tier.

   A real WebGL scene for the hero: an iridescent, noise-displaced
   "siren core" orb wrapped in a 3D bioluminescent particle field,
   lit by UnrealBloom. Camera parallaxes on the cursor, the palette
   crossfades on click, and the whole thing dives on scroll.

   Loaded lazily (dynamic import of Three.js via the page importmap)
   and fully optional: if WebGL or Three.js is unavailable, or the
   user prefers reduced motion, initWebGLHero() resolves false and
   the caller falls back to the Canvas-2D water (effects/water.js).

   Fluidity guards: pixel ratio capped, render paused off-screen,
   particle count modest, single mesh.
   ============================================================ */
import { $, clamp, lerp, REDUCE } from "../core/utils.js";
import { store } from "../core/store.js";
import { toggleScene } from "./water.js";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) { return false; }
}

/* ---- GLSL: Ashima 3D simplex noise (public domain) ---- */
const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const ORB_VERT = /* glsl */`
uniform float uTime; uniform float uAmp; uniform float uFreq;
varying vec3 vNormal; varying vec3 vView; varying float vN;
${NOISE}
float fbm(vec3 p){
  float n = snoise(p*uFreq + uTime*0.16);
  float n2 = snoise(p*uFreq*2.3 - uTime*0.22)*0.5;
  return n + n2;
}
vec3 displaced(vec3 p){ return p + normalize(p) * fbm(p) * uAmp; }
void main(){
  vec3 p = position;
  float f = fbm(p);
  vec3 dp = displaced(p);
  // smooth base normal — robust (no pole degeneracy / NaN). The
  // displacement still shapes the silhouette; fresnel reads clean.
  vec4 mv = modelViewMatrix * vec4(dp, 1.0);
  vNormal = normalize(normalMatrix * normalize(p));
  vView = normalize(-mv.xyz);
  vN = f;
  gl_Position = projectionMatrix * mv;
}`;

const ORB_FRAG = /* glsl */`
uniform float uTime; uniform float uScene; uniform float uGlow;
varying vec3 vNormal; varying vec3 vView; varying float vN;
void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vView);
  float fres = pow(1.0 - max(dot(N,V),0.0), 2.8);
  vec3 core  = vec3(0.015,0.10,0.14);
  vec3 cyan  = vec3(0.25,0.88,0.92);
  vec3 aqua  = vec3(0.37,0.95,0.84);
  vec3 pearl = vec3(0.68,0.97,1.0);
  vec3 coral = vec3(1.0,0.37,0.55);
  float t = 0.5 + 0.5*sin(vN*2.5 + uTime*0.6);
  vec3 iridA = mix(cyan, pearl, t);
  vec3 iridB = mix(coral, aqua, t);
  vec3 irid = mix(iridA, iridB, clamp(uScene,0.0,1.0));
  vec3 col = mix(core, irid, fres);
  col += irid * pow(fres, 2.4) * (0.45 + 0.4*uGlow);
  gl_FragColor = vec4(col, 1.0);
}`;

const PART_VERT = /* glsl */`
uniform float uTime; uniform float uSize;
attribute float aScale; attribute float aPhase;
varying float vA;
void main(){
  vec3 p = position;
  p.x += cos(uTime*0.28 + aPhase) * 0.18;
  p.y += sin(uTime*0.36 + aPhase*1.3) * 0.20;
  p.z += sin(uTime*0.22 + aPhase) * 0.15;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float zz = max(-mv.z, 0.25);
  gl_PointSize = clamp(uSize * aScale * (300.0 / zz), 0.0, 13.0);
  vA = (-mv.z > 0.0) ? aScale : 0.0; // cull points behind the camera
  gl_Position = projectionMatrix * mv;
}`;

const PART_FRAG = /* glsl */`
uniform vec3 uColor; uniform vec3 uColor2; uniform float uScene; uniform float uGlow;
varying float vA;
void main(){
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float a = smoothstep(0.5, 0.0, d);
  vec3 c = mix(uColor, uColor2, clamp(uScene,0.0,1.0));
  gl_FragColor = vec4(c * (0.75 + uGlow*0.25), a * vA * 0.5);
}`;

export async function initWebGLHero() {
  if (REDUCE || !hasWebGL()) return false;
  const panel = $("[data-hero-panel]");
  if (!panel) return false;

  let THREE, EffectComposer, RenderPass, UnrealBloomPass, OutputPass;
  try {
    THREE = await import("three");
    ({ EffectComposer } = await import("three/addons/postprocessing/EffectComposer.js"));
    ({ RenderPass } = await import("three/addons/postprocessing/RenderPass.js"));
    ({ UnrealBloomPass } = await import("three/addons/postprocessing/UnrealBloomPass.js"));
    ({ OutputPass } = await import("three/addons/postprocessing/OutputPass.js"));
  } catch (e) {
    return false; // CDN/import failed → caller uses the 2D fallback
  }

  try {
    const cnv = document.createElement("canvas");
    cnv.className = "hero__webgl";
    Object.assign(cnv.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "1" });
    const ref = $("[data-water-canvas]", panel);
    if (ref) ref.insertAdjacentElement("afterend", cnv); else panel.appendChild(cnv);
    // the 2D canvas isn't running in WebGL mode — keep it out of the way
    if (ref) ref.style.display = "none";

    const renderer = new THREE.WebGLRenderer({ canvas: cnv, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, .1, 100);
    const baseZ = 3.9;
    camera.position.set(0, 0, baseZ);

    const group = new THREE.Group();
    scene.add(group);

    /* ---- siren core orb ---- */
    const orbMat = new THREE.ShaderMaterial({
      vertexShader: ORB_VERT, fragmentShader: ORB_FRAG,
      uniforms: {
        uTime: { value: 0 }, uScene: { value: 0 }, uGlow: { value: 1 },
        uAmp: { value: .24 }, uFreq: { value: 1.05 }
      }
    });
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 48), orbMat);
    group.add(orb);

    /* ---- bioluminescent particle field ---- */
    const COUNT = 1100;
    const pos = new Float32Array(COUNT * 3);
    const scl = new Float32Array(COUNT);
    const pha = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      // spherical shell with some volume scatter
      const r = 2.1 + Math.pow(Math.random(), .5) * 3.6;
      const th = Math.acos(2 * Math.random() - 1), ph = Math.random() * Math.PI * 2;
      pos[i * 3] = r * Math.sin(th) * Math.cos(ph);
      pos[i * 3 + 1] = r * Math.sin(th) * Math.sin(ph) * .7;
      pos[i * 3 + 2] = r * Math.cos(th);
      scl[i] = .3 + Math.random() * .9;
      pha[i] = Math.random() * 6.28;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    pGeo.setAttribute("aScale", new THREE.BufferAttribute(scl, 1));
    pGeo.setAttribute("aPhase", new THREE.BufferAttribute(pha, 1));
    const pMat = new THREE.ShaderMaterial({
      vertexShader: PART_VERT, fragmentShader: PART_FRAG,
      uniforms: {
        uTime: { value: 0 }, uSize: { value: 5.5 }, uScene: { value: 0 }, uGlow: { value: 1 },
        uColor: { value: new THREE.Color(0.30, 0.85, 0.85) },
        uColor2: { value: new THREE.Color(0.95, 0.45, 0.62) }
      },
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    });
    const particles = new THREE.Points(pGeo, pMat);
    group.add(particles);

    /* ---- post-processing: bloom ---- */
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .42, .7, .5);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    /* ---- sizing ---- */
    function size() {
      const r = panel.getBoundingClientRect();
      const w = Math.max(2, r.width), h = Math.max(2, r.height);
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      bloom.resolution.set(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    size();
    let rt;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(size, 160); });

    /* ---- interaction ---- */
    let tpx = 0, tpy = 0, px = 0, py = 0, scrollP = 0;
    panel.addEventListener("mousemove", (e) => {
      const r = panel.getBoundingClientRect();
      tpx = (e.clientX - r.left) / r.width - .5;
      tpy = (e.clientY - r.top) / r.height - .5;
    }, { passive: true });
    panel.addEventListener("click", () => toggleScene());

    const onScroll = () => {
      scrollP = clamp((window.scrollY || 0) / Math.max(1, innerHeight), 0, 1);
      cnv.style.opacity = String(1 - scrollP * .9);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* ---- viewport pause ---- */
    let running = true;
    new IntersectionObserver((ents) => ents.forEach((en) => { running = en.isIntersecting; }), { threshold: 0 }).observe(panel);

    /* ---- render loop ---- */
    const clock = new THREE.Clock();
    let sceneU = 0;
    function frame() {
      requestAnimationFrame(frame);
      if (!running) return;
      const t = clock.getElapsedTime();

      // smooth pointer + palette + glow
      px += (tpx - px) * .05; py += (tpy - py) * .05;
      sceneU += ((store.params.scene || 0) - sceneU) * .05;
      const glow = store.params.glow != null ? store.params.glow : 1;

      orbMat.uniforms.uTime.value = t; orbMat.uniforms.uScene.value = sceneU; orbMat.uniforms.uGlow.value = glow;
      pMat.uniforms.uTime.value = t; pMat.uniforms.uScene.value = sceneU; pMat.uniforms.uGlow.value = glow;
      bloom.strength = .32 + glow * .16;

      group.rotation.y += .0016;
      group.rotation.x = py * .35;
      group.rotation.z = px * .12;
      orb.rotation.y -= .0009;

      camera.position.x += (px * 1.1 - camera.position.x) * .06;
      camera.position.y += (-py * .9 - camera.position.y) * .06;
      camera.position.z = baseZ + scrollP * 1.1;
      camera.lookAt(0, 0, 0);

      composer.render();
    }
    frame();
    return true;
  } catch (e) {
    return false;
  }
}
