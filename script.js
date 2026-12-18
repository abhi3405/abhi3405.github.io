/* =========================================================
   SHARED STATE
========================================================= */
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;

/* =========================================================
   PRELOADER
========================================================= */
const preloader = document.getElementById("preloader");
const preloaderFill = document.getElementById("preloaderFill");

function hidePreloader() {
  preloaderFill.style.width = "100%";
  setTimeout(() => {
    preloader.classList.add("is-hidden");
    document.querySelector(".hero").classList.add("is-in");
  }, 260);
}

(function runPreloader() {
  let progress = 0;
  const tick = setInterval(() => {
    progress += Math.random() * 18;
    if (progress >= 88) {
      progress = 88;
      clearInterval(tick);
    }
    preloaderFill.style.width = `${progress}%`;
  }, 120);

  const ready = new Promise((resolve) => {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(resolve);
    } else {
      resolve();
    }
  });
  const minTime = new Promise((resolve) => setTimeout(resolve, 700));

  Promise.all([ready, minTime]).then(() => {
    clearInterval(tick);
    hidePreloader();
  });

  // hard safety net so the site never stays stuck behind the loader
  setTimeout(() => {
    clearInterval(tick);
    hidePreloader();
  }, 3200);
})();

/* =========================================================
   NAV — scroll state, mobile toggle, scroll-spy
========================================================= */
const nav = document.getElementById("nav");
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");
const navAnchors = [...navLinks.querySelectorAll("[data-nav]")];

// While the dark hero is still behind the nav, the bar stays dark ("is-solid").
// It only turns ivory ("is-scrolled") once the hero has scrolled past it.
const heroSection = document.querySelector(".hero");
function onScrollNav() {
  const moved = window.scrollY > 24;
  const overHero = heroSection.getBoundingClientRect().bottom > nav.offsetHeight;
  nav.classList.toggle("is-scrolled", moved && !overHero);
  nav.classList.toggle("is-solid", moved && overHero);
}
onScrollNav();
window.addEventListener("scroll", onScrollNav, { passive: true });
window.addEventListener("resize", onScrollNav);

navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("is-open");
  navToggle.classList.toggle("is-open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  document.body.style.overflow = open ? "hidden" : "";
});

navAnchors.forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("is-open");
    navToggle.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  });
});

const spySections = navAnchors
  .map((a) => document.querySelector(a.getAttribute("href")))
  .filter(Boolean);

const spyObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = `#${entry.target.id}`;
        navAnchors.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === id));
      }
    });
  },
  { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
);
spySections.forEach((s) => spyObserver.observe(s));

/* =========================================================
   SCROLL REVEAL — sections fade up into view
========================================================= */
const revealTargets = document.querySelectorAll(
  ".section__head, .about__text, .about__hobbies, .about__stats, .timeline__item, .skills__group, .project-card, .edu-card, .contact__inner"
);
revealTargets.forEach((el) => el.classList.add("fade-up"));

const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        const t = entry.target;
        setTimeout(() => { t.style.transitionDelay = "0ms"; }, 1300);
        io.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
);
revealTargets.forEach((el) => io.observe(el));

document.querySelectorAll(".skills__group").forEach((el, i) => {
  el.style.transitionDelay = `${i * 60}ms`;
});
document.querySelectorAll(".project-card").forEach((el, i) => {
  el.style.transitionDelay = `${i * 100}ms`;
});

/* =========================================================
   FOOTER YEAR
========================================================= */
document.getElementById("year").textContent = new Date().getFullYear();

/* =========================================================
   CARD TILT + GLARE (projects, education)
   One shared engine. Mouse position drives a smoothed (lerped) target
   on every animation frame, so the card follows the cursor fluidly
   across its whole surface. Works on hybrid laptops (mouse + touch
   screen) because mouse and touch listeners are attached together
   instead of being chosen by a one-time device check.
========================================================= */
const canHover = window.matchMedia("(any-hover: hover) and (any-pointer: fine)").matches;

function wireTilt(card, { max, lift, scale, glare }) {
  let tx = 0, ty = 0, cx = 0, cy = 0, active = false, raf = 0;

  function render() {
    cx += (tx - cx) * 0.16;
    cy += (ty - cy) * 0.16;
    card.style.transform =
      `perspective(1000px) rotateX(${(-cy * max).toFixed(2)}deg) rotateY(${(cx * max).toFixed(2)}deg) ` +
      `translateZ(${active ? lift : 0}px) scale(${active ? scale : 1})`;
    const settled = Math.abs(tx - cx) < 0.002 && Math.abs(ty - cy) < 0.002;
    if (!active && settled) {
      raf = 0;
      card.style.transform = "";
      card.classList.remove("is-tilting");
      return;
    }
    raf = requestAnimationFrame(render);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(render); }

  function track(clientX, clientY) {
    const r = card.getBoundingClientRect();
    const x = (clientX - r.left) / r.width;
    const y = (clientY - r.top) / r.height;
    tx = Math.max(-0.5, Math.min(0.5, x - 0.5)) * 2;
    ty = Math.max(-0.5, Math.min(0.5, y - 0.5)) * 2;
    if (glare) {
      card.style.setProperty("--glare-x", `${x * 100}%`);
      card.style.setProperty("--glare-y", `${y * 100}%`);
    }
  }
  function enter(x, y) {
    active = true;
    card.classList.add("is-tilting");
    track(x, y);
    kick();
  }
  function leave() { active = false; tx = 0; ty = 0; kick(); }

  if (prefersReducedMotion) {
    if (glare) {
      card.style.setProperty("--glare-x", "30%");
      card.style.setProperty("--glare-y", "20%");
    }
    return;
  }

  if (canHover) {
    card.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") enter(e.clientX, e.clientY); });
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      if (!active) enter(e.clientX, e.clientY);
      track(e.clientX, e.clientY);
      kick();
    });
    card.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") leave(); });
  }

  // touch: tilt toward the finger, settle on release
  card.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    enter(t.clientX, t.clientY);
    card.classList.add("is-touch-active");
  }, { passive: true });
  card.addEventListener("touchmove", (e) => {
    const t = e.touches[0];
    track(t.clientX, t.clientY);
    kick();
  }, { passive: true });
  const release = () => {
    leave();
    setTimeout(() => card.classList.remove("is-touch-active"), 350);
  };
  card.addEventListener("touchend", release, { passive: true });
  card.addEventListener("touchcancel", release, { passive: true });
}

document.querySelectorAll("[data-tilt]").forEach((card) =>
  wireTilt(card, { max: 9, lift: 0, scale: 1.02, glare: true })
);
document.querySelectorAll("[data-tilt-soft]").forEach((card) =>
  wireTilt(card, { max: 4, lift: 4, scale: 1.01, glare: false })
);

/* =========================================================
   HERO PORTRAIT TILT + GLOW
   Same tap-to-reveal approach: on touch, the ripple / warm color-grade
   / focus-pull effects that only fired on :hover now fire on tap, and
   settle back smoothly after release instead of staying stuck open.
========================================================= */
document.querySelectorAll("[data-tilt-photo]").forEach((wrap) => {
  const frame = wrap.querySelector(".hero__portrait-frame");
  if (!frame) return;
  const strength = 7; // slightly gentler than project cards

  function applyFromPoint(clientX, clientY) {
    const rect = frame.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    frame.style.transform = `rotateX(${(-(y - 0.5) * strength).toFixed(2)}deg) rotateY(${((x - 0.5) * strength).toFixed(2)}deg)`;
    frame.style.setProperty("--glare-x", `${x * 100}%`);
    frame.style.setProperty("--glare-y", `${y * 100}%`);
  }
  function reset() {
    frame.style.transform = "rotateX(0deg) rotateY(0deg)";
  }

  if (prefersReducedMotion) {
    frame.style.setProperty("--glare-x", "50%");
    frame.style.setProperty("--glare-y", "25%");
    return;
  }

  if (canHover) {
    wrap.addEventListener("mousemove", (e) => applyFromPoint(e.clientX, e.clientY));
    wrap.addEventListener("mouseleave", reset);
  }

  /* touch: the finger tilts the photo; a quick TAP toggles the photo swap
     (stays visible ~4s, tap again to go back) — a phone has no hover */
  let touching = false, startX = 0, startY = 0, moved = false, revertTimer = 0, lastTouch = 0;
  const setActive = (on) => {
    clearTimeout(revertTimer);
    wrap.classList.toggle("is-touch-active", on);
    if (on) revertTimer = setTimeout(() => wrap.classList.remove("is-touch-active"), 4000);
  };
  wrap.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    touching = true; moved = false; startX = t.clientX; startY = t.clientY;
    applyFromPoint(t.clientX, t.clientY);
  }, { passive: true });
  wrap.addEventListener("touchmove", (e) => {
    const t = e.touches[0];
    if (Math.hypot(t.clientX - startX, t.clientY - startY) > 10) moved = true;
    applyFromPoint(t.clientX, t.clientY);
  }, { passive: true });
  const release = (e) => {
    touching = false;
    lastTouch = performance.now();
    reset();
    if (e.type === "touchend" && !moved) setActive(!wrap.classList.contains("is-touch-active"));
  };
  wrap.addEventListener("touchend", release, { passive: true });
  wrap.addEventListener("touchcancel", release, { passive: true });
  // tapping anywhere else puts the portrait back
  document.addEventListener("touchstart", (e) => {
    if (!wrap.contains(e.target)) { clearTimeout(revertTimer); wrap.classList.remove("is-touch-active"); }
  }, { passive: true });

  /* phones/tablets have no cursor, so give the portrait a slow, gentle
     idle sway to keep it alive — paused when off-screen or while touched */
  if (isTouch) {
    let visible = true, raf = 0;
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(sway); }, { threshold: 0.05 }).observe(wrap);
    const sway = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      if (!touching && now - lastTouch > 600) {
        const t = now / 1000;
        frame.style.transform = `rotateX(${(Math.sin(t * 0.7) * 2.2).toFixed(2)}deg) rotateY(${(Math.cos(t * 0.55) * 3).toFixed(2)}deg)`;
        frame.style.setProperty("--glare-x", `${50 + Math.cos(t * 0.55) * 30}%`);
        frame.style.setProperty("--glare-y", `${35 + Math.sin(t * 0.7) * 20}%`);
      }
      raf = requestAnimationFrame(sway);
    };
    raf = requestAnimationFrame(sway);
  }
});

/* =========================================================
   TAP-TO-REVEAL for content cards without a tilt effect
   (stat tiles, timeline body, education cards): these use pure-CSS
   :hover for their lift/glow, which never fires on touch. Toggling
   the same is-touch-active class on tap gives them the identical
   settle-in / settle-out motion touch users would otherwise miss.
========================================================= */
if (isTouch) {
  document.querySelectorAll(".about__stats li, .timeline__body, .edu-card").forEach((el) => {
    el.addEventListener(
      "touchstart",
      () => el.classList.add("is-touch-active"),
      { passive: true }
    );
    const release = () => setTimeout(() => el.classList.remove("is-touch-active"), 400);
    el.addEventListener("touchend", release, { passive: true });
    el.addEventListener("touchcancel", release, { passive: true });
  });
}

/* =========================================================
   HERO 3D SCENE — LIVING NEURAL NETWORK
   An organized, layered network (like a neural net's layers) that
   fills the whole hero background on every screen size:

   • Layout adapts: layers run left→right on landscape screens and
     top→bottom on portrait phones; node count scales with the device.
   • Mouse / pen / touch all feed one pointer: nearby nodes are pushed
     aside and lift toward the camera with spring physics, and the
     connections between them light up in gold.
   • Click or tap sends a ripple ring across the network.
   • Every few seconds a "forward pass" sweeps through the layers.
   • With no input it idles with a gentle wandering light, so phones
     (no hover) still feel alive. Tilting a phone adds parallax.
   • Pauses when off-screen or the tab is hidden, adapts resolution if
     the device struggles, and respects prefers-reduced-motion.

   three.js is loaded from ./vendor (works offline) with a CDN
   fallback, and everything is wrapped in try/catch so a WebGL
   problem can never affect the rest of the page.
========================================================= */
async function loadThree() {
  try {
    return await import("./vendor/three.module.min.js");
  } catch (e) {
    return await import("https://unpkg.com/three@0.160.0/build/three.module.min.js");
  }
}

(async function initScene() {
  const canvas = document.getElementById("scene");
  const heroEl = document.querySelector(".hero");
  if (!canvas || !heroEl) return;

  try {
    const THREE = await loadThree();

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch (err) {
      return; // no WebGL — the hero still reads fine with its gradient background
    }
    const maxDpr = window.matchMedia("(pointer: coarse)").matches ? 1.75 : 2;
    let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const FOV = 45;
    const CAM_Z = 10;
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
    camera.position.set(0, 0, CAM_Z);
    const tanHalf = Math.tan((FOV * Math.PI) / 360);

    const group = new THREE.Group();
    scene.add(group);

    const C = {
      base: new THREE.Color(0xb5525a),
      rose: new THREE.Color(0xd98a96),
      gold: new THREE.Color(0xe8c25a),
      hot: new THREE.Color(0xffe3a0),
      dust: new THREE.Color(0xc7b9a9),
    };

    /* ---------- soft round glowing points (shared shader) ---------- */
    function makePointMaterial(opacity) {
      return new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uScale: { value: 500 }, uOpacity: { value: opacity } },
        vertexShader: `
          attribute vec3 aColor; attribute float aSize; attribute float aGlow;
          uniform float uScale;
          varying vec3 vColor; varying float vGlow;
          void main() {
            vColor = aColor; vGlow = aGlow;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = max(1.0, aSize * (1.0 + aGlow * 1.5) * uScale / -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform float uOpacity; varying vec3 vColor; varying float vGlow;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            if (d > 1.0) discard;
            float halo = pow(1.0 - d, 2.2);
            float core = smoothstep(0.38, 0.0, d);
            vec3 col = vColor * (0.55 + vGlow * 1.2) * halo + vec3(1.0, 0.93, 0.8) * core * (0.25 + vGlow * 0.9);
            gl_FragColor = vec4(col, (halo * (0.5 + vGlow * 0.5) + core * 0.4) * uOpacity);
          }`,
      });
    }

    const nodeMat = makePointMaterial(0.95);
    const dustMat = makePointMaterial(0.5);
    const lightMat = makePointMaterial(0.0);
    const edgeMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

    /* ---------- state that is rebuilt when the layout changes ---------- */
    let nodes = [];          // { hx,hy,hz, x,y,z, vx,vy,vz, u, glow }
    let edges = [];          // [a, b]
    let nodeGeo, edgeGeo, nodesObj, edgesObj, dustGeo, dustObj;
    let nodePos, nodeCol, nodeSize, nodeGlow, edgePos, edgeCol;
    let layoutKey = "";
    let visW = 1, visH = 1, spanX = 1, spanY = 1;

    const rnd = (a, b) => a + Math.random() * (b - a);

    function disposeNetwork() {
      [nodeGeo, edgeGeo, dustGeo].forEach((g) => g && g.dispose());
      [nodesObj, edgesObj, dustObj].forEach((o) => o && (o.parent ? o.parent.remove(o) : 0));
    }

    function buildNetwork(portrait, w) {
      disposeNetwork();
      nodes = [];
      edges = [];

      // density by device class — a clean triangulated lattice
      const small = w < 600, mid = w < 1100;
      const layers = portrait ? (small ? 16 : 20) : small ? 12 : mid ? 18 : 24;
      const rows = portrait ? (small ? 5 : 7) : small ? 7 : mid ? 9 : 11;

      const pitchU = 1 / (layers - 1);
      const layerNodes = [];
      for (let l = 0; l < layers; l++) {
        const u = l * pitchU;                       // 0..1 along the main axis
        const list = [];
        for (let r = 0; r < rows; r++) {
          // alternate layers are offset by half a row → triangulated mesh
          const v = (r + 0.25 + 0.5 * (l % 2)) / rows;
          const jU = rnd(-0.1, 0.1) * pitchU;
          const jV = rnd(-0.1, 0.1) / rows;
          const a = portrait ? (v + jV - 0.5) * spanX : (u + jU - 0.5) * spanX;
          const b = portrait ? (0.5 - (u + jU)) * spanY : (0.5 - (v + jV)) * spanY;
          // soft edge falloff so the lattice melts into the background
          const ex = a / (spanX * 0.5), ey = b / (spanY * 0.5);
          const rad = Math.hypot(ex * 0.82, ey * 0.95);
          const vis = Math.min(1, Math.max(0.5, 1.45 - rad));
          const n = {
            hx: a, hy: b, hz: rnd(-0.55, 0.55) + Math.sin(u * Math.PI * 2) * 0.25,
            x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, u, glow: 0, vis,
            tint: Math.random(), size: rnd(0.1, 0.17) * (0.55 + 0.45 * vis),
          };
          n.x = n.hx; n.y = n.hy; n.z = n.hz;
          list.push(n); nodes.push(n);
        }
        layerNodes.push(list);
      }

      // organized wiring: each node reaches its 2 nearest neighbours in the
      // next layer and the node beside it in its own layer
      const seen = new Set();
      const idx = new Map(nodes.map((n, i) => [n, i]));
      const link = (a, b) => {
        const i = idx.get(a), j = idx.get(b);
        const k = i < j ? i + "-" + j : j + "-" + i;
        if (i === j || seen.has(k)) return;
        seen.add(k); edges.push([i, j]);
      };
      const d2 = (a, b) => (a.hx - b.hx) ** 2 + (a.hy - b.hy) ** 2;
      for (let l = 0; l < layers; l++) {
        const L = layerNodes[l];
        for (let r = 0; r < L.length - 1; r++) link(L[r], L[r + 1]);
        if (l < layers - 1) {
          L.forEach((n) => {
            const sorted = layerNodes[l + 1].slice().sort((p, q) => d2(n, p) - d2(n, q));
            link(n, sorted[0]);
            link(n, sorted[1]);
          });
        }
      }

      // buffers
      const N = nodes.length;
      nodePos = new Float32Array(N * 3);
      nodeCol = new Float32Array(N * 3);
      nodeSize = new Float32Array(N);
      nodeGlow = new Float32Array(N);
      nodes.forEach((n, i) => {
        const c = n.tint < 0.14 ? C.gold : n.tint < 0.4 ? C.rose : C.base;
        nodeCol.set([c.r * n.vis, c.g * n.vis, c.b * n.vis], i * 3);
        nodeSize[i] = n.size;
      });
      nodeGeo = new THREE.BufferGeometry();
      nodeGeo.setAttribute("position", new THREE.BufferAttribute(nodePos, 3));
      nodeGeo.setAttribute("aColor", new THREE.BufferAttribute(nodeCol, 3));
      nodeGeo.setAttribute("aSize", new THREE.BufferAttribute(nodeSize, 1));
      nodeGeo.setAttribute("aGlow", new THREE.BufferAttribute(nodeGlow, 1));
      nodesObj = new THREE.Points(nodeGeo, nodeMat);
      nodesObj.frustumCulled = false;

      edgePos = new Float32Array(edges.length * 6);
      edgeCol = new Float32Array(edges.length * 6);
      edgeGeo = new THREE.BufferGeometry();
      edgeGeo.setAttribute("position", new THREE.BufferAttribute(edgePos, 3));
      edgeGeo.setAttribute("color", new THREE.BufferAttribute(edgeCol, 3));
      edgesObj = new THREE.LineSegments(edgeGeo, edgeMat);
      edgesObj.frustumCulled = false;

      // ambient dust in a deeper volume (parallaxes against the network)
      const dustN = small ? 50 : mid ? 90 : 140;
      const dp = new Float32Array(dustN * 3), dc = new Float32Array(dustN * 3);
      const ds = new Float32Array(dustN), dg = new Float32Array(dustN);
      for (let i = 0; i < dustN; i++) {
        dp.set([rnd(-0.75, 0.75) * visW * 1.2, rnd(-0.6, 0.6) * visH * 1.2, rnd(-9, -2.5)], i * 3);
        dc.set([C.dust.r, C.dust.g, C.dust.b], i * 3);
        ds[i] = rnd(0.05, 0.11); dg[i] = Math.random() * 0.3;
      }
      dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dp, 3));
      dustGeo.setAttribute("aColor", new THREE.BufferAttribute(dc, 3));
      dustGeo.setAttribute("aSize", new THREE.BufferAttribute(ds, 1));
      dustGeo.setAttribute("aGlow", new THREE.BufferAttribute(dg, 1));
      dustObj = new THREE.Points(dustGeo, dustMat);
      dustObj.frustumCulled = false;

      group.add(edgesObj, nodesObj);
      scene.add(dustObj);
    }

    /* ---------- pointer light + ripple rings ---------- */
    const lightGeo = new THREE.BufferGeometry();
    const lightPos = new Float32Array(3);
    lightGeo.setAttribute("position", new THREE.BufferAttribute(lightPos, 3));
    lightGeo.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array([C.gold.r, C.gold.g, C.gold.b]), 3));
    lightGeo.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array([1.5]), 1));
    lightGeo.setAttribute("aGlow", new THREE.BufferAttribute(new Float32Array([0.2]), 1));
    const lightObj = new THREE.Points(lightGeo, lightMat);
    lightObj.frustumCulled = false;
    group.add(lightObj);

    const ringGeo = new THREE.RingGeometry(0.985, 1, 96);
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
        color: C.gold, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      }));
      m.visible = false; m.frustumCulled = false;
      group.add(m);
      rings.push({ mesh: m, age: 99, x: 0, y: 0 });
    }
    let ringCursor = 0;

    /* ---------- sizing & responsive layout ---------- */
    let width = 1, height = 1;
    function resize() {
      const rect = heroEl.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (w === width && h === height && layoutKey) return;
      width = w; height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      visH = 2 * tanHalf * CAM_Z;
      visW = visH * camera.aspect;
      const portrait = camera.aspect < 0.95;
      spanX = visW * (portrait ? 0.92 : 1.08);
      spanY = visH * 1.04;

      const bucket = w < 600 ? "s" : w < 1100 ? "m" : "l";
      const key = (portrait ? "p" : "l") + bucket;
      if (key !== layoutKey) { layoutKey = key; buildNetwork(portrait, w); }
      else {
        // same layout family, new proportions: rescale home positions
        buildNetwork(portrait, w);
      }
      updateScale();
    }
    function updateScale() {
      const s = (height * renderer.getPixelRatio()) / (2 * tanHalf);
      nodeMat.uniforms.uScale.value = s;
      dustMat.uniforms.uScale.value = s;
      lightMat.uniforms.uScale.value = s;
    }

    /* ---------- unified pointer (mouse, pen, touch) ---------- */
    const ptr = { cx: 0, cy: 0, has: false, down: false, kind: "mouse", strength: 0, lastMove: -99 };
    const idle = { x: 0.5, y: 0.5 };
    function setPtr(x, y, kind) {
      ptr.cx = x; ptr.cy = y; ptr.has = true; ptr.kind = kind; ptr.lastMove = performance.now() / 1000;
    }
    window.addEventListener("pointermove", (e) => setPtr(e.clientX, e.clientY, e.pointerType || "mouse"), { passive: true });
    window.addEventListener("pointerdown", (e) => {
      setPtr(e.clientX, e.clientY, e.pointerType || "mouse");
      ptr.down = true;
      if (e.target.closest && e.target.closest("a, button, input, textarea, select, label")) return;
      spawnRipple();
    }, { passive: true });
    window.addEventListener("pointerup", () => { ptr.down = false; if (ptr.kind === "touch") ptr.has = false; }, { passive: true });
    window.addEventListener("pointercancel", () => { ptr.down = false; if (ptr.kind === "touch") ptr.has = false; }, { passive: true });
    // touch keeps tracking while the page scrolls (pointer events are cancelled then)
    const onTouch = (e) => { const t = e.touches[0]; if (t) setPtr(t.clientX, t.clientY, "touch"); };
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", () => { if (!ptr.down) ptr.has = false; }, { passive: true });
    window.addEventListener("touchcancel", () => { ptr.has = false; }, { passive: true });
    document.documentElement.addEventListener("mouseleave", () => { ptr.has = false; });
    window.addEventListener("blur", () => { ptr.has = false; });

    // phone tilt parallax (Android / browsers that don't need a permission prompt)
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    if ("DeviceOrientationEvent" in window && typeof DeviceOrientationEvent.requestPermission !== "function") {
      window.addEventListener("deviceorientation", (e) => {
        if (e.gamma == null || e.beta == null) return;
        tilt.tx = Math.max(-1, Math.min(1, e.gamma / 30));
        tilt.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      }, { passive: true });
    }

    /* ---------- pointer → network-local coordinates ---------- */
    const ray = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hit = new THREE.Vector3();
    const ndc = new THREE.Vector2();
    const local = new THREE.Vector3();
    function pointerToLocal(nx, ny, out) {
      ndc.set(nx * 2 - 1, -(ny * 2 - 1));
      ray.setFromCamera(ndc, camera);
      if (!ray.ray.intersectPlane(plane, hit)) return false;
      out.copy(hit);
      group.worldToLocal(out);
      return true;
    }

    function spawnRipple() {
      const rect = canvas.getBoundingClientRect();
      const nx = (ptr.cx - rect.left) / rect.width, ny = (ptr.cy - rect.top) / rect.height;
      if (nx < -0.05 || nx > 1.05 || ny < -0.05 || ny > 1.05) return;
      if (!pointerToLocal(nx, ny, local)) return;
      const r = rings[ringCursor++ % rings.length];
      r.age = 0; r.x = local.x; r.y = local.y; r.mesh.visible = true;
    }

    /* ---------- simulation ---------- */
    const col = new THREE.Color();
    let sweepFront = -1, sweepWait = 1.2;
    const RIPPLE_SPEED = () => visW * 0.42, RIPPLE_LIFE = 2.2;

    function simulate(t, dt) {
      // choose the active "finger": real pointer, or a slow wandering light when idle
      const rect = canvas.getBoundingClientRect();
      let nx, ny, target;
      const sinceMove = performance.now() / 1000 - ptr.lastMove;
      const real = ptr.has && (ptr.kind !== "touch" || ptr.down || sinceMove < 0.6);
      if (real) {
        nx = (ptr.cx - rect.left) / rect.width; ny = (ptr.cy - rect.top) / rect.height;
        target = nx >= -0.02 && nx <= 1.02 && ny >= -0.02 && ny <= 1.02 ? 1 : 0;
      } else {
        idle.x = 0.5 + Math.sin(t * 0.21) * 0.34 + Math.sin(t * 0.47) * 0.06;
        idle.y = 0.5 + Math.cos(t * 0.29) * 0.28;
        nx = idle.x; ny = idle.y; target = 0.32;
      }
      ptr.strength += (target - ptr.strength) * Math.min(1, dt * (target > ptr.strength ? 8 : 3));
      const S = ptr.strength;

      let px = 0, py = 0;
      if (pointerToLocal(nx, ny, local)) { px = local.x; py = local.y; }
      lightPos[0] = px; lightPos[1] = py; lightPos[2] = 0.6;
      lightGeo.attributes.position.needsUpdate = true;
      lightMat.uniforms.uOpacity.value = 0.12 + 0.55 * S * (real ? 1 : 0.5);

      const R = visH * (ptr.kind === "touch" ? 0.34 : 0.26);   // influence radius (bigger for a fingertip)
      const R2 = R * R;
      const k = 7.5, damp = 5.2;          // spring + damping
      const front = sweepFront;
      const ripples = rings.filter((r) => r.age < RIPPLE_LIFE);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        let fx = (n.hx - n.x) * k, fy = (n.hy - n.y) * k, fz = (n.hz - n.z) * k;
        // gentle ambient float, phase-shifted per node
        fx += Math.sin(t * 0.5 + i * 1.7) * 0.18;
        fy += Math.cos(t * 0.43 + i * 2.3) * 0.18;

        let glow = 0;
        const dx = n.x - px, dy = n.y - py;
        const dd = dx * dx + dy * dy;
        if (dd < R2) {
          const d = Math.sqrt(dd) + 1e-4;
          const f = (1 - d / R); const f2 = f * f;
          const push = f2 * 11 * S;
          fx += (dx / d) * push; fy += (dy / d) * push;
          fz += f2 * 9 * S;           // lift toward camera
          glow = Math.max(glow, f * S);
        }

        // ripple rings: a travelling wave that pushes nodes outward and lights them
        for (let r = 0; r < ripples.length; r++) {
          const rp = ripples[r];
          const rx = n.x - rp.x, ry = n.y - rp.y;
          const rd = Math.sqrt(rx * rx + ry * ry) + 1e-4;
          const wave = rp.age * RIPPLE_SPEED();
          const g = Math.exp(-(((rd - wave) / 0.55) ** 2)) * (1 - rp.age / RIPPLE_LIFE);
          if (g > 0.01) {
            fx += (rx / rd) * g * 14; fy += (ry / rd) * g * 14; fz += g * 8;
            glow = Math.max(glow, g);
          }
        }

        // forward-pass sweep through the layers
        if (front >= 0) {
          const g = Math.exp(-(((n.u - front) / 0.055) ** 2)) * 0.85;
          if (g > 0.02) glow = Math.max(glow, g);
        }

        n.vx += (fx - n.vx * damp) * dt;
        n.vy += (fy - n.vy * damp) * dt;
        n.vz += (fz - n.vz * damp) * dt;
        n.x += n.vx * dt; n.y += n.vy * dt; n.z += n.vz * dt;
        n.glow += (glow - n.glow) * Math.min(1, dt * (glow > n.glow ? 14 : 3.2));

        nodePos[i * 3] = n.x; nodePos[i * 3 + 1] = n.y; nodePos[i * 3 + 2] = n.z;
        nodeGlow[i] = n.glow;
      }
      nodeGeo.attributes.position.needsUpdate = true;
      nodeGeo.attributes.aGlow.needsUpdate = true;

      // edges follow their nodes; brightness = a calm base + the glow of both ends
      for (let e = 0; e < edges.length; e++) {
        const a = nodes[edges[e][0]], b = nodes[edges[e][1]];
        const o = e * 6;
        edgePos[o] = a.x; edgePos[o + 1] = a.y; edgePos[o + 2] = a.z;
        edgePos[o + 3] = b.x; edgePos[o + 4] = b.y; edgePos[o + 5] = b.z;
        const g = Math.max(a.glow, b.glow);
        const vis = (a.vis + b.vis) * 0.5;
        const base = (0.46 + 0.08 * Math.sin(t * 0.6 + e)) * vis;
        const lit = Math.min(1, g);
        col.copy(C.base).multiplyScalar(base).lerp(C.hot, lit * 0.7).multiplyScalar(0.7 + lit * 1.1);
        edgeCol[o] = col.r; edgeCol[o + 1] = col.g; edgeCol[o + 2] = col.b;
        edgeCol[o + 3] = col.r; edgeCol[o + 4] = col.g; edgeCol[o + 5] = col.b;
      }
      edgeGeo.attributes.position.needsUpdate = true;
      edgeGeo.attributes.color.needsUpdate = true;

      // ripple ring visuals
      for (let r = 0; r < rings.length; r++) {
        const rp = rings[r];
        if (rp.age >= RIPPLE_LIFE) { rp.mesh.visible = false; continue; }
        rp.age += dt;
        const rad = Math.max(0.01, rp.age * RIPPLE_SPEED());
        rp.mesh.position.set(rp.x, rp.y, 0.2);
        rp.mesh.scale.set(rad, rad, 1);
        rp.mesh.material.opacity = Math.max(0, (1 - rp.age / RIPPLE_LIFE)) * 0.45;
      }

      // schedule the next forward pass
      if (front >= 0) {
        sweepFront += dt * 0.3;
        if (sweepFront > 1.15) { sweepFront = -1; sweepWait = rnd(2.2, 4.2); }
      } else {
        sweepWait -= dt;
        if (sweepWait <= 0) sweepFront = -0.08;
      }
    }

    /* ---------- camera / parallax ---------- */
    let scrollP = 0;
    function onScroll() {
      const r = heroEl.getBoundingClientRect();
      scrollP = Math.min(Math.max(1 - r.bottom / (r.height + window.innerHeight * 0.4), 0), 1);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const camGoal = new THREE.Vector3();
    const lookAtP = new THREE.Vector3();
    function updateCamera(t) {
      const rect = canvas.getBoundingClientRect();
      let mx = 0, my = 0;
      if (ptr.has && ptr.kind !== "touch") {
        mx = ((ptr.cx - rect.left) / rect.width) * 2 - 1;
        my = ((ptr.cy - rect.top) / rect.height) * 2 - 1;
        mx = Math.max(-1, Math.min(1, mx)); my = Math.max(-1, Math.min(1, my));
      }
      tilt.x += (tilt.tx - tilt.x) * 0.05; tilt.y += (tilt.ty - tilt.y) * 0.05;
      mx += tilt.x * 0.8; my += tilt.y * 0.8;

      camGoal.set(mx * 0.55 + Math.sin(t * 0.13) * 0.25, -my * 0.35 + Math.cos(t * 0.11) * 0.15, CAM_Z - scrollP * 1.6);
      camera.position.lerp(camGoal, 0.045);
      lookAtP.set(mx * 0.18, -my * 0.1, 0);
      camera.lookAt(lookAtP);
      group.rotation.y += ((mx * 0.1) - group.rotation.y) * 0.04;
      group.rotation.x += ((my * 0.06) - group.rotation.x) * 0.04;
    }

    /* ---------- loop, visibility, adaptive quality ---------- */
    const clock = new THREE.Clock();
    let raf = 0, running = false, onScreen = true, slowFrames = 0;

    function frame() {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      if (dt > 0.034) slowFrames++; else slowFrames = Math.max(0, slowFrames - 1);
      if (slowFrames > 70 && dpr > 1) {            // struggling device: drop resolution once
        dpr = 1; renderer.setPixelRatio(1); renderer.setSize(width, height, false); updateScale(); slowFrames = 0;
      }

      simulate(t, dt);
      updateCamera(t);
      renderer.render(scene, camera);
    }
    function start() { if (!running && onScreen && !document.hidden) { running = true; clock.getDelta(); raf = requestAnimationFrame(frame); } }
    function stop() { running = false; cancelAnimationFrame(raf); }

    new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting;
      onScreen ? start() : stop();
    }, { threshold: 0 }).observe(heroEl);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

    // resize with ResizeObserver (ignores mobile URL-bar jitter by comparing real size)
    resize();
    new ResizeObserver(() => resize()).observe(heroEl);
    window.addEventListener("orientationchange", () => setTimeout(resize, 250));

    if (prefersReducedMotion) {
      // one calm, static frame — no physics loop
      simulate(0, 0.016); updateCamera(0); renderer.render(scene, camera);
      new ResizeObserver(() => { resize(); simulate(0, 0.016); renderer.render(scene, camera); }).observe(heroEl);
    } else {
      start();
    }
  } catch (err) {
    // contained: a 3D problem can never break the nav, cards or contact form
    console.error("Hero 3D scene failed to initialize:", err);
  }
})();

/* Contact form logic lives in contact.js (classic script, works over file:// too). */

/* =========================================================
   SCROLL PARALLAX — decorative section blobs drift at a
   different rate than the page scroll, giving a sense of depth
   layering as you move through the site (not just on hover).
========================================================= */
if (!prefersReducedMotion) {
  const parallaxSections = document.querySelectorAll(".section");
  let parallaxRaf = null;

  function updateParallax() {
    parallaxRaf = null;
    const viewportCenter = window.innerHeight / 2;

    parallaxSections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      const sectionCenter = rect.top + rect.height / 2;
      const distance = sectionCenter - viewportCenter;
      // map distance-from-center to a gentle -24px..24px drift
      const offset = Math.max(-24, Math.min(24, distance * 0.04));
      section.style.setProperty("--parallax-y", `${offset.toFixed(1)}px`);
    });
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!parallaxRaf) parallaxRaf = requestAnimationFrame(updateParallax);
    },
    { passive: true }
  );
  updateParallax();
}
