// Doorway · 3/27 Wren Mews, a contemporary Australian townhouse, built from the floor plan
// (internal 14.0 × 8.0 m = 112 m², single level, 2 bed, 1 bath, 1 car; lot 11 × 15 m = 165 m²).
// Raster while the camera moves; path-traced (three-gpu-pathtracer) once it rests, on desktop.
// Decorative: every fact also lives in the page HTML. The canvas is aria-hidden.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WebGLPathTracer, DenoiseMaterial } from 'three-gpu-pathtracer';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const canvas = document.getElementById('scene');
const wrap = document.querySelector('.stage');
if (canvas && wrap) init();

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    document.documentElement.classList.add('no-webgl');
    return;
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = matchMedia('(pointer: fine)').matches && !reduce;
  renderer.setPixelRatio(Math.min(devicePixelRatio, desktop ? 1.25 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const SUN = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 27), THREE.MathUtils.degToRad(-38));
  scene.background = skyTexture(SUN, 1.0);
  scene.environment = skyTexture(SUN, 0.55);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);

  const sun = new THREE.DirectionalLight('#ffcf98', 4.6);
  sun.position.copy(SUN).multiplyScalar(60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 140 });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // ---------- Materials ----------
  const tex = {
    brick: canvasTex(512, 256, brickPaint), wood: canvasTex(256, 512, woodPaint), grass: canvasTex(256, 256, grassPaint),
    paver: canvasTex(512, 512, paverPaint), aggregate: canvasTex(256, 256, aggregatePaint), render: canvasTex(256, 256, renderPaint),
    floor: canvasTex(512, 512, floorPaint), mulch: canvasTex(256, 256, mulchPaint),
  };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    render: std({ color: '#ece8e0', map: tex.render, roughness: 0.92 }),
    renderWarm: std({ color: '#e3d9cb', map: tex.render, roughness: 0.92 }),
    renderDark: std({ color: '#5b5955', map: tex.render, roughness: 0.9 }),
    inner: std({ color: '#f3efe8', roughness: 0.95 }),
    brick: std({ map: tex.brick, roughness: 0.88 }),
    timber: std({ map: tex.wood, color: '#d7a77c', roughness: 0.72 }),
    backing: std({ color: '#1d1c1b', roughness: 0.9 }),
    alu: std({ color: '#1f2022', roughness: 0.38, metalness: 0.65 }),
    colorbond: std({ color: '#3a3b3d', roughness: 0.42, metalness: 0.35 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#1c2226', metalness: 0, roughness: 0.04, ior: 1.52, clearcoat: 1, clearcoatRoughness: 0.03 }),
    sheer: std({ color: '#f4efe6', roughness: 1, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
    linen: std({ color: '#e9e2d6', roughness: 1 }),
    lamp: std({ color: '#fff3dc', emissive: '#ffd59a', emissiveIntensity: 3.2 }),
    floor: std({ map: tex.floor, roughness: 0.55 }),
    slab: std({ color: '#b8b2a8', roughness: 0.9 }),
    grass: std({ map: tex.grass, roughness: 1 }),
    paver: std({ map: tex.paver, roughness: 0.85 }),
    aggregate: std({ map: tex.aggregate, roughness: 0.95 }),
    mulch: std({ map: tex.mulch, roughness: 1 }),
    kerb: std({ color: '#cfcac1', roughness: 0.9 }),
    sofa: std({ color: '#8d8476', roughness: 1 }),
    stone: std({ color: '#efece6', roughness: 0.35 }),
    joinery: std({ color: '#d9cfc0', roughness: 0.7 }),
    leafA: std({ color: '#4b5a3c', roughness: 0.95 }), leafB: std({ color: '#62704a', roughness: 0.95 }), leafC: std({ color: '#7d8a5c', roughness: 0.95 }),
    olive: std({ color: '#8a9479', roughness: 0.95 }), trunk: std({ color: '#6a5a4c', roughness: 1 }),
  };

  const house = new THREE.Group(); scene.add(house);
  const site = new THREE.Group(); scene.add(site);
  const roof = new THREE.Group(); house.add(roof);

  const geoBox = (w, h, d) => new THREE.BoxGeometry(Math.max(w, 0.001), Math.max(h, 0.001), Math.max(d, 0.001));
  function box(x1, x2, y1, y2, z1, z2, mat, parent = house, cast = true) {
    const m = new THREE.Mesh(geoBox(Math.abs(x2 - x1), Math.abs(y2 - y1), Math.abs(z2 - z1)), mat);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    m.castShadow = cast; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  // Textured box with world-scaled UVs (repeat = size / tile).
  function tbox(x1, x2, y1, y2, z1, z2, base, tile, parent = house, cast = true) {
    const mat = base.clone();
    mat.map = base.map.clone(); mat.map.needsUpdate = true;
    const flat = Math.abs(y2 - y1) < 0.1;
    const w = flat ? Math.abs(x2 - x1) : Math.max(Math.abs(x2 - x1), Math.abs(z2 - z1));
    const h = flat ? Math.abs(z2 - z1) : Math.abs(y2 - y1);
    mat.map.repeat.set(w / tile[0], h / tile[1]);
    return box(x1, x2, y1, y2, z1, z2, mat, parent, cast);
  }

  // ---------- House (plan → world: x = py − 4, z = 7 − px; front faces +z) ----------
  const H = 3.0, T = 0.25, t = 0.12;
  const yRoof = (z) => 3.0 + ((z + 7) / 14) * 1.3; // skillion: 3.0 m at the back, 4.3 m at the front
  const pz = (px) => 7 - px, wx = (py) => py - 4;
  const pitch = Math.atan2(1.3, 14);

  function wall({ axis, at, from, to, th, mat, openings = [] }) {
    const seg = (a, b, y1, y2, m = mat, ds = 1) => axis === 'px'
      ? box(wx(a), wx(b), y1, y2, pz(at) - (th * ds) / 2, pz(at) + (th * ds) / 2, m)
      : box(wx(at) - (th * ds) / 2, wx(at) + (th * ds) / 2, y1, y2, pz(b), pz(a), m);
    let cur = from;
    for (const o of [...openings].sort((p, q) => p.a - q.a)) {
      if (o.a > cur) seg(cur, o.a, 0, H);
      if (o.bottom > 0) seg(o.a, o.b, 0, o.bottom);
      if (o.top < H) seg(o.a, o.b, o.top, H);
      if (o.kind === 'glass') windowUnit(axis, at, o, th);
      if (o.kind === 'door') seg(o.a + 0.02, o.b - 0.02, 0, o.top, M.timber, 0.4);
      cur = o.b;
    }
    if (cur < to) seg(cur, to, 0, H);
  }
  function windowUnit(axis, at, o, th) {
    const f = 0.05, d = th * 0.7;
    const seg = (a, b, y1, y2, m, dd) => axis === 'px'
      ? box(wx(a), wx(b), y1, y2, pz(at) - dd / 2, pz(at) + dd / 2, m, house, false)
      : box(wx(at) - dd / 2, wx(at) + dd / 2, y1, y2, pz(b), pz(a), m, house, false);
    seg(o.a, o.a + f, o.bottom, o.top, M.alu, d);
    seg(o.b - f, o.b, o.bottom, o.top, M.alu, d);
    seg(o.a, o.b, o.top - f, o.top, M.alu, d);
    seg(o.a, o.b, o.bottom, o.bottom + f, M.alu, d);
    const n = Math.max(1, Math.round((o.b - o.a) / 1.25));
    for (let i = 1; i < n; i++) { const m = o.a + ((o.b - o.a) * i) / n; seg(m - 0.025, m + 0.025, o.bottom, o.top, M.alu, d); }
    seg(o.a + f, o.b - f, o.bottom + f, o.top - f, M.glass, 0.012);
    if (o.sheer) {
      const inset = axis === 'px' ? (at === 0 ? -0.18 : 0.18) : (at === 0 ? 0.18 : -0.18);
      const end = o.a + (o.b - o.a) * o.sheer;
      const c = axis === 'px'
        ? box(wx(o.a + 0.1), wx(end), o.bottom + 0.05, o.top, pz(at) + inset - 0.01, pz(at) + inset + 0.01, M.sheer, house, false)
        : box(wx(at) + inset - 0.01, wx(at) + inset + 0.01, o.bottom + 0.05, o.top, pz(end), pz(o.a + 0.1), M.sheer, house, false);
      c.receiveShadow = false;
    }
  }

  // Exterior walls (openings follow the floor plan)
  wall({ axis: 'px', at: 0, from: -0.12, to: 8.12, th: T, mat: M.render, openings: [
    { a: 0.6, b: 4.0, bottom: 0.6, top: 2.7, kind: 'glass', sheer: 0.3 },
    { a: 5.0, b: 6.4, bottom: 0, top: 2.7, kind: 'glass' },
  ] });
  wall({ axis: 'px', at: 14, from: -0.12, to: 8.12, th: T, mat: M.render, openings: [{ a: 1.5, b: 6.5, bottom: 0, top: 2.4, kind: 'glass' }] });
  wall({ axis: 'py', at: 0, from: 0, to: 14, th: T, mat: M.render, openings: [
    { a: 1.6, b: 4.4, bottom: 0.9, top: 2.4, kind: 'glass' }, { a: 7.2, b: 8.8, bottom: 0.9, top: 2.4, kind: 'glass', sheer: 1 }, { a: 11.2, b: 12.8, bottom: 0.9, top: 2.4, kind: 'glass', sheer: 1 },
  ] });
  wall({ axis: 'py', at: 8, from: 0, to: 14, th: T, mat: M.render, openings: [
    { a: 1.4, b: 2.6, bottom: 0, top: 2.5, kind: 'door' }, { a: 11, b: 13, bottom: 1.6, top: 2.3, kind: 'glass' },
  ] });
  // Interior walls
  wall({ axis: 'px', at: 6, from: 0, to: 8, th: t, mat: M.inner, openings: [{ a: 5.4, b: 6.6, bottom: 0, top: 2.2 }] });
  wall({ axis: 'px', at: 10, from: 0, to: 4, th: t, mat: M.inner });
  wall({ axis: 'py', at: 4, from: 6, to: 14, th: t, mat: M.inner, openings: [{ a: 7.2, b: 8.2, bottom: 0, top: 2.2 }, { a: 11.2, b: 12.2, bottom: 0, top: 2.2 }] });
  wall({ axis: 'px', at: 10, from: 5, to: 8, th: t, mat: M.inner, openings: [{ a: 6.2, b: 7.2, bottom: 0, top: 2.2 }] });
  wall({ axis: 'py', at: 5, from: 10, to: 14, th: t, mat: M.inner });
  // Slab and timber floor
  box(-4.25, 4.25, -0.3, 0, -7.25, 7.25, M.slab, house, false);
  tbox(-3.94, 3.94, 0, 0.012, -6.94, 6.94, M.floor, [1.2, 1.2], house, false);

  // Front facade layers: brick plinth, timber batten pier, aluminium window hood
  tbox(-4.2, 0.95, 0, 0.6, 7.12, 7.24, M.brick, [1, 0.5]);
  tbox(2.45, 4.2, 0, 0.6, 7.12, 7.24, M.brick, [1, 0.5]);
  battens(2.55, 4.12, 0.6, 4.3, 7.13, house);
  box(-3.5, 0.15, 2.7, 2.78, 7.12, 7.62, M.alu); box(-3.5, 0.15, 0.52, 0.6, 7.12, 7.62, M.alu);
  box(-3.5, -3.42, 0.52, 2.78, 7.12, 7.62, M.alu); box(0.07, 0.15, 0.52, 2.78, 7.12, 7.62, M.alu);

  // Upper walls follow the skillion (in the roof group, so the cutaway lifts them too)
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape([new THREE.Vector2(-7.12, H), new THREE.Vector2(7.12, H), new THREE.Vector2(7.12, yRoof(7.12)), new THREE.Vector2(-7.12, yRoof(-7.12))]);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }), M.render);
    m.rotation.y = -Math.PI / 2;
    m.position.set(s * 4 + T / 2, 0, 0);
    m.castShadow = true; m.receiveShadow = true;
    roof.add(m);
  }
  // Front clerestory band (the high window)
  box(-4.12, 4.12, H, 3.18, 6.88, 7.12, M.render, roof);
  box(-4.12, -3.6, 3.18, 4.3, 6.88, 7.12, M.render, roof);
  box(2.45, 4.12, 3.18, 4.3, 6.88, 7.12, M.render, roof);
  box(-3.6, 2.45, 3.95, 4.3, 6.88, 7.12, M.render, roof);
  for (let x = -3.6; x < 2.44; x += 1.21) box(x, x + 0.05, 3.18, 3.95, 6.9, 7.1, M.alu, roof, false);
  box(-3.6, 2.45, 3.18, 3.23, 6.9, 7.1, M.alu, roof, false); box(-3.6, 2.45, 3.9, 3.95, 6.9, 7.1, M.alu, roof, false);
  box(-3.55, 2.4, 3.23, 3.9, 6.995, 7.005, M.glass, roof, false);
  // Skillion roof sheet, fascia and box gutter
  const sheet = new THREE.Mesh(geoBox(8.9, 0.14, 15.4), M.colorbond);
  sheet.rotation.x = -pitch; sheet.position.set(0, yRoof(0) + 0.12, 0.15);
  sheet.castShadow = true; sheet.receiveShadow = true; roof.add(sheet);
  box(-4.45, 4.45, 4.2, 4.62, 7.62, 7.86, M.alu, roof);
  box(-4.45, -4.3, 2.85, 4.62, -7.6, 7.86, M.alu, roof);
  box(4.3, 4.45, 2.85, 4.62, -7.6, 7.86, M.alu, roof);

  // Interior lights, joinery, furniture (seen through glass and in the cutaway)
  const lamp = (x, z, w = 0.6) => box(x - w / 2, x + w / 2, 2.93, 2.96, z - w / 2, z + w / 2, M.lamp, roof, false);
  lamp(wx(2.5), pz(2), 0.7); lamp(wx(5.5), pz(4), 0.7); lamp(wx(2), pz(8)); lamp(wx(2), pz(12)); lamp(wx(6.5), pz(12)); lamp(wx(6), pz(8));
  box(wx(6.6), wx(7.6), 0, 0.92, pz(4.6), pz(1.6), M.joinery);
  box(wx(6.55), wx(7.65), 0.92, 0.96, pz(4.65), pz(1.55), M.stone);
  box(wx(7.4), wx(7.88), 0, 2.4, pz(5.6), pz(0.6), M.joinery);
  box(wx(0.6), wx(3.4), 0, 0.42, pz(4.6), pz(3.7), M.sofa);
  box(wx(0.6), wx(3.4), 0.42, 0.8, pz(4.6), pz(4.4), M.sofa);
  box(wx(1.4), wx(2.6), 0, 0.38, pz(3.2), pz(2.3), M.joinery);
  for (const px of [8, 12]) box(wx(1.0), wx(3.0), 0, 0.5, pz(px + 1.1), pz(px - 1.1), M.linen);

  // Room labels (shown in the cutaway). Sizes from the floor plan.
  const labelText = [['LIVING / KITCHEN', '6.0 × 8.0 m', 3, 4], ['BED 1', '4.0 × 4.0 m', 8, 2], ['BED 2', '4.0 × 4.0 m', 12, 2], ['HALL', '', 8, 6.5], ['BATH / LDRY', '4.0 × 3.0 m', 12, 6.6]];
  const labels = new THREE.Group(); house.add(labels); labels.visible = false;
  labelText.forEach(([a, b, px, py]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 1.95), std({ map: labelTex(a, b), transparent: true, roughness: 1, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(wx(py), 1.05, pz(px));
    labels.add(m);
  });

  // ---------- Carport and side entry ----------
  box(6.45, 6.55, 0, 2.75, 7.0, 7.1, M.alu); box(6.45, 6.55, 0, 2.75, 0.1, 0.2, M.alu);
  box(4.13, 6.65, 2.75, 2.95, -0.1, 7.35, M.alu);
  tbox(4.13, 6.7, 0, 0.02, -0.2, 8.0, M.aggregate, [1.5, 1.5], site, false);
  tbox(4.13, 6.7, 0, 0.02, -7.0, -0.2, M.paver, [1.2, 1.2], site, false);

  // ---------- Lot, mews driveway, neighbours ----------
  tbox(-60, 60, -0.31, -0.29, -60, 60, M.grass, [3, 3], site, false);
  tbox(-30, 30, -0.02, 0.005, 8.0, 15.5, M.aggregate, [1.6, 1.6], site, false);
  box(-30, 30, 0, 0.12, 7.85, 8.0, M.kerb, site, false);
  tbox(0.95, 2.45, 0, 0.03, 7.25, 7.85, M.paver, [0.6, 0.6], site, false);
  tbox(-4.3, 0.95, 0, 0.08, 7.25, 7.85, M.mulch, [1, 1], site, false);
  tbox(2.45, 4.13, 0, 0.08, 7.25, 7.85, M.mulch, [1, 1], site, false);
  box(3.2, 3.62, 0, 1.15, 7.4, 7.82, M.renderDark, site);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), std({ map: numberTex('3'), roughness: 0.6 }));
  plate.position.set(3.41, 0.85, 7.825); site.add(plate);
  for (const x of [-4.4, 6.75]) slatFence(x, -7.2, 7.2);
  const rng = mulberry(11);
  for (let i = 0; i < 9; i++) shrub(-4.0 + i * 0.6 + rng() * 0.2, 7.55, 0.26 + rng() * 0.12, [M.leafA, M.leafB, M.olive][i % 3]);
  for (let i = 0; i < 3; i++) grassClump(2.75 + i * 0.45, 7.55, 0.55);
  tree(-9.2, 9.6, 1.25); tree(9.6, 10.6, 1.05); tree(-17, 9.8, 1.1); tree(21, 10, 1.2);
  for (let x = -26; x <= 28; x += 3.4) { if (Math.abs(x - 1) < 7) continue; grassClump(x, 15.2, 0.6); }
  neighbour(-11.4, M.renderWarm, true);
  neighbour(15.2, M.renderDark, false);
  neighbour(-22.6, M.render, false);
  for (const x of [-14, -2, 10, 22]) {
    box(x - 4, x + 4, 0, 3.6, 34, 42, M.render, site);
    box(x - 4.3, x + 4.3, 3.6, 3.8, 33.6, 42.2, M.colorbond, site);
  }

  // ---------- Camera shots (one per chapter). cut = roof off ----------
  const shots = [
    { pos: [13.5, 1.75, 24], tgt: [-3.2, 2.2, 3.5] },
    { pos: [-8.5, 1.7, 19.5], tgt: [1.2, 2.2, 5.5] },
    { pos: [5.5, 1.6, 16.5], tgt: [-1.2, 2.9, 6.5] },
    { pos: [0.01, 30, 8.6], tgt: [0, 0, 0.6], cut: 1 },
    { pos: [-15, 6.5, 22], tgt: [1, 1.8, 1] },
  ];

  // ---------- Interaction ----------
  let yaw = 0, yawTarget = 0, dragging = false, lastX = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); wrap.classList.add('dragging'); });
  canvas.addEventListener('pointermove', (e) => { if (!dragging) return; yawTarget = THREE.MathUtils.clamp(yawTarget + (e.clientX - lastX) * 0.005, -0.9, 0.9); lastX = e.clientX; });
  const end = () => { dragging = false; wrap.classList.remove('dragging'); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  function progress() {
    const r = wrap.getBoundingClientRect();
    const span = r.height - innerHeight;
    return (span > 0 ? Math.min(Math.max(-r.top / span, 0), 1) : 0) * (shots.length - 1);
  }

  // ---------- Path tracer (desktop only) ----------
  let pt = null;
  if (desktop) {
    const warn = console.warn;
    try {
      console.warn = () => {};
      pt = new WebGLPathTracer(renderer);
      pt.bounces = 5; pt.transmissiveBounces = 6; pt.filterGlossyFactor = 0.5;
      pt.multipleImportanceSampling = true;
      pt.minSamples = 2; pt.renderDelay = 180; pt.fadeDuration = 700;
      pt.tiles.set(2, 2);
      pt.renderScale = 0.85;
      // Edge-aware denoise on the accumulated image; eases off as samples build up.
      const dn = new DenoiseMaterial({ transparent: true });
      const dq = new FullScreenQuad(dn);
      pt.renderToCanvasCallback = (target, r, quad) => {
        const n = pt.samples;
        dn.uniforms.map.value = target.texture;
        dn.uniforms.opacity.value = quad.material.opacity;
        dn.uniforms.sigma.value = Math.max(1.2, 5 - n * 0.04);
        dn.uniforms.threshold.value = Math.max(0.012, 0.09 - n * 0.0012);
        dn.uniforms.kSigma.value = 1.0;
        dn.blending = quad.material.opacity < 1 ? THREE.NormalBlending : THREE.NoBlending;
        const ac = r.autoClear; r.autoClear = false; dq.render(r); r.autoClear = ac;
      };
      pt.setScene(scene, camera);
    } catch { pt = null; } finally { console.warn = warn; }
  }
  let cutState = false;
  function setCut(on) {
    if (on === cutState) return;
    cutState = on;
    roof.visible = !on; labels.visible = on;
    if (pt) pt.setScene(scene, camera);
  }

  let k = progress();
  const v = new THREE.Vector3(), tg = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
  const lastPos = new THREE.Vector3(1e9, 0, 0), lastTgt = new THREE.Vector3();
  let visible = true, lastW = 0, lastH = 0, drawn = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) tick(); }).observe(wrap);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w === lastW && h === lastH) return false;
    lastW = w; lastH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 46 : 30;
    camera.updateProjectionMatrix();
    return true;
  }

  let lastT = performance.now();
  let raf = 0;
  function tick() {
    cancelAnimationFrame(raf);
    if (!visible) return;
    raf = requestAnimationFrame(tick);
    const now = performance.now(); const raw = Math.min((now - lastT) / 1000, 1); lastT = now;
    const resized = resize();
    const goal = progress();
    k = reduce ? goal : k + (goal - k) * (1 - Math.exp(-raw * 4));
    if (Math.abs(goal - k) < 0.0008) k = goal;
    yaw += (yawTarget - yaw) * (1 - Math.exp(-raw * 6));
    if (Math.abs(yawTarget - yaw) < 0.0005) yaw = yawTarget;
    const i = Math.min(Math.floor(k), shots.length - 2), f = smooth(k - i);
    const s0 = shots[i], s1 = shots[i + 1];
    A.fromArray(s0.pos); B.fromArray(s1.pos); v.lerpVectors(A, B, f);
    A.fromArray(s0.tgt); B.fromArray(s1.tgt); tg.lerpVectors(A, B, f);
    const cut = (s0.cut || 0) + ((s1.cut || 0) - (s0.cut || 0)) * f;
    v.sub(tg).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(tg);
    if (camera.aspect < 0.8) { v.sub(tg).multiplyScalar(1.2).add(tg); const lift = 1.6 * (1 - cut); v.y -= lift * 0.3; tg.y -= lift; tg.z += 4 * cut; v.z += 4 * cut; }
    setCut(cut > 0.5);
    const moved = resized || v.distanceToSquared(lastPos) > 1e-8 || tg.distanceToSquared(lastTgt) > 1e-8;
    if (moved) {
      camera.position.copy(v); camera.lookAt(tg); camera.updateMatrixWorld();
      lastPos.copy(v); lastTgt.copy(tg);
      if (pt) pt.updateCamera();
    }
    if (pt) {
      if (moved) pt.renderSample();
      else if (pt.samples < 900) for (let n = 0; n < 4; n++) pt.renderSample(); // one full sample (2×2 tiles) per frame at rest
    } else if (moved || !drawn) {
      renderer.render(scene, camera);
      drawn = true;
    }
  }
  addEventListener('resize', () => tick());
  document.fonts?.ready.then(() => {
    labels.children.forEach((l, n) => { l.material.map = labelTex(labelText[n][0], labelText[n][1]); l.material.needsUpdate = true; });
    if (pt && cutState) pt.updateMaterials();
  });
  wrap.classList.add('scene-ready');
  tick();

  // ---------- Builders ----------
  function battens(x1, x2, y1, y2, z, parent) {
    box(x1, x2, y1, y2, z - 0.01, z + 0.002, M.backing, parent);
    const geos = [];
    for (let x = x1 + 0.03; x < x2 - 0.02; x += 0.085) { const g = geoBox(0.042, y2 - y1, 0.035); g.translate(x, (y1 + y2) / 2, z + 0.02); geos.push(g); }
    const m = new THREE.Mesh(mergeGeometries(geos), M.timber);
    m.castShadow = true; m.receiveShadow = true; parent.add(m);
  }
  function slatFence(x, z1, z2) {
    const geos = [];
    for (let y = 0.1; y < 1.8; y += 0.11) { const g = geoBox(0.025, 0.085, z2 - z1); g.translate(x, y, (z1 + z2) / 2); geos.push(g); }
    for (let z = z1; z <= z2; z += 2.4) { const g = geoBox(0.08, 1.85, 0.08); g.translate(x, 0.92, z); geos.push(g); }
    const m = new THREE.Mesh(mergeGeometries(geos), M.timber); m.castShadow = true; m.receiveShadow = true; site.add(m);
  }
  function blob(r, detail, amp, seed) {
    const g = mergeVertices(new THREE.IcosahedronGeometry(r, detail).deleteAttribute('normal').deleteAttribute('uv'));
    const p = g.attributes.position, r2 = mulberry(seed);
    const o = [r2() * 9, r2() * 9, r2() * 9];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = Math.sin(x * 3.1 / r + o[0]) * Math.cos(y * 2.7 / r + o[1]) * Math.sin(z * 3.3 / r + o[2]) + 0.22 * Math.sin((x * 5.3 + y * 4.1) / r + o[1]) * Math.cos(z * 4.7 / r + o[0]);
      const s = 1 + amp * n; p.setXYZ(i, x * s, y * s, z * s);
    }
    g.computeVertexNormals();
    return g;
  }
  function shrub(x, z, r, mat) {
    const m = new THREE.Mesh(blob(r, 3, 0.22, Math.floor(x * 100 + 500)), mat);
    m.scale.y = 0.8; m.position.set(x, r * 0.7, z); m.castShadow = true; m.receiveShadow = true; site.add(m);
  }
  function grassClump(x, z, h) {
    const geos = []; const r = mulberry(Math.floor(x * 37 + z * 11 + 1000));
    for (let i = 0; i < 26; i++) {
      const g = new THREE.ConeGeometry(0.018, h * (0.7 + r() * 0.5), 3);
      g.translate(0, h / 2, 0); g.rotateZ((r() - 0.5) * 0.9); g.rotateY(r() * Math.PI * 2);
      g.translate(x + (r() - 0.5) * 0.12, 0.05, z + (r() - 0.5) * 0.12); geos.push(g);
    }
    const m = new THREE.Mesh(mergeGeometries(geos), M.leafC); m.castShadow = true; site.add(m);
  }
  function tree(x, z, s) {
    const g = new THREE.Group(); const r = mulberry(Math.floor(x * 13 + z + 2000));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * s, 0.16 * s, 3.2 * s, 8), M.trunk);
    trunk.position.y = 1.6 * s; trunk.rotation.z = (r() - 0.5) * 0.12; trunk.castShadow = true; g.add(trunk);
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.07 * s, 1.6 * s, 6), M.trunk);
      b.position.set(0, 2.9 * s, 0); b.rotation.set((r() - 0.5) * 1.4, r() * 6, (r() - 0.5) * 1.4); b.translateY(0.6 * s); b.castShadow = true; g.add(b);
    }
    for (let i = 0; i < 30; i++) {
      const m = new THREE.Mesh(blob((0.32 + r() * 0.3) * s, 3, 0.25, Math.floor(r() * 1e6)), [M.leafA, M.leafB, M.olive][i % 3]);
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 1.5 * s, hgt = (3.0 + r() * 1.9) * s;
      m.position.set(Math.cos(a) * d * (1 - (hgt / s - 3) / 4), hgt, Math.sin(a) * d * (1 - (hgt / s - 3) / 4));
      m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    g.position.set(x, 0, z); site.add(g);
  }
  function neighbour(cx, cladding, carportLeft) {
    const g = new THREE.Group(); site.add(g);
    const x1 = cx - 4, x2 = cx + 4;
    box(x1, x2, 0, 3.0, -7, 7, cladding, g);
    const sh = new THREE.Shape([new THREE.Vector2(-7, 3), new THREE.Vector2(7, 3), new THREE.Vector2(7, 4.3)]);
    for (const x of [x1 + 0.2, x2]) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }), cladding); m.rotation.y = -Math.PI / 2; m.position.set(x, 0, 0); m.castShadow = true; g.add(m); }
    box(x1, x2, 3.0, 4.3, 6.9, 7.0, cladding, g);
    const s = new THREE.Mesh(geoBox(8.9, 0.14, 15.4), M.colorbond); s.rotation.x = -pitch; s.position.set(cx, yRoof(0) + 0.12, 0.15); s.castShadow = true; g.add(s);
    box(x1 - 0.45, x2 + 0.45, 4.2, 4.62, 7.62, 7.86, M.alu, g);
    box(x1 + 0.6, x1 + 4.2, 0.6, 2.7, 6.99, 7.06, M.alu, g, false);
    box(x1 + 0.66, x1 + 4.14, 0.66, 2.64, 7.06, 7.07, M.glass, g, false);
    box(x1 + 0.4, x2 - 0.4, 3.2, 3.95, 6.99, 7.06, M.alu, g, false);
    tbox(x1, x2, 0, 0.6, 7.0, 7.12, M.brick, [1, 0.5], g);
    const c = carportLeft ? x1 - 1.4 : x2 + 1.4;
    box(c - 1.3, c + 1.3, 2.75, 2.95, 0, 7.35, M.alu, g);
    box(c + (carportLeft ? -1.2 : 1.1), c + (carportLeft ? -1.1 : 1.2), 0, 2.75, 7.0, 7.1, M.alu, g);
  }
}

// ---------- Textures ----------
function smooth(x) { return x * x * (3 - 2 * x); }
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function canvasTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h, mulberry(w * 7 + h));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function noise(g, w, h, r, alpha, n = 4000, size = 2) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${alpha * r()})`; g.fillRect(r() * w, r() * h, size, size); } }
function brickPaint(g, w, h, r) {
  g.fillStyle = '#b9b3aa'; g.fillRect(0, 0, w, h);
  const bw = w * 0.23, bh = h * 0.152, j = w * 0.01;
  for (let row = 0, y = 0; y < h; row++, y += bh + j * 2) for (let x = row % 2 ? -bw / 2 : 0; x < w; x += bw + j) {
    const v = 52 + r() * 22; g.fillStyle = `rgb(${v + 6},${v + 3},${v})`; g.fillRect(x, y, bw, bh);
  }
  noise(g, w, h, r, 0.12, 6000);
}
function woodPaint(g, w, h, r) {
  g.fillStyle = '#b07c52'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '90,55,30' : '210,160,115'},${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 3; const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 20, h / 3, x + (r() - 0.5) * 20, (2 * h) / 3, x + (r() - 0.5) * 10, h); g.stroke(); }
}
function grassPaint(g, w, h, r) { g.fillStyle = '#5f6e45'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = r(); g.fillStyle = v > 0.6 ? '#7a8a55' : v > 0.3 ? '#4f5d39' : '#6b7a4c'; g.fillRect(r() * w, r() * h, 1.5, 3); } }
function paverPaint(g, w, h, r) { g.fillStyle = '#8f8a82'; g.fillRect(0, 0, w, h); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const v = 196 + r() * 14; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect((x * w) / 2 + 3, (y * h) / 2 + 3, w / 2 - 6, h / 2 - 6); } noise(g, w, h, r, 0.1, 5000); }
function aggregatePaint(g, w, h, r) { g.fillStyle = '#a8a39b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { const v = 80 + r() * 140; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }
function renderPaint(g, w, h, r) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); noise(g, w, h, r, 0.05, 6000, 2); }
function floorPaint(g, w, h, r) { for (let i = 0; i < 6; i++) { const v = 170 + r() * 25; g.fillStyle = `rgb(${v},${v - 28},${v - 62})`; g.fillRect(0, (i * h) / 6, w, h / 6 - 2); } g.fillStyle = 'rgba(60,40,20,0.4)'; for (let i = 0; i < 6; i++) g.fillRect(0, (i * h) / 6 + h / 6 - 2, w, 2); noise(g, w, h, r, 0.08, 3000); }
function mulchPaint(g, w, h, r) { g.fillStyle = '#3b2e24'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 40 + r() * 60; g.fillStyle = `rgb(${v + 20},${v + 5},${v - 5})`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 1 + r() * 2); } }
function labelTex(a, b) {
  const c = document.createElement('canvas'); c.width = 720; c.height = 360;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(22, 23, 27, 0.82)'; g.beginPath(); g.roundRect(40, 90, 640, b ? 190 : 120, 18); g.fill();
  g.textAlign = 'center'; g.fillStyle = '#f6f1e8';
  g.font = '600 56px "Manrope Variable", system-ui, sans-serif'; g.fillText(a, 360, 172);
  if (b) { g.font = '400 46px "Manrope Variable", system-ui, sans-serif'; g.fillStyle = '#d9c3a2'; g.fillText(b, 360, 244); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function numberTex(n) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#2b2a28'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#efeae2'; g.font = '300 92px Georgia, serif'; g.textAlign = 'center'; g.fillText(n, 64, 98);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Sky: warm horizon, soft blue zenith, a glow around the sun (the sun itself is the directional light).
function skyTexture(sunDir, gain = 1) {
  const W = 512, Hh = 256, data = new Float32Array(W * Hh * 4);
  const d = new THREE.Vector3();
  for (let j = 0; j < Hh; j++) {
    const el = (0.5 - (j + 0.5) / Hh) * Math.PI;
    for (let i = 0; i < W; i++) {
      const az = ((i + 0.5) / W) * Math.PI * 2 - Math.PI;
      d.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
      let r, g, b;
      if (el >= 0) {
        const tt = Math.pow(el / (Math.PI / 2), 0.28);
        r = 1.2 * (1 - tt) + 0.36 * tt; g = 0.86 * (1 - tt) + 0.52 * tt; b = 0.62 * (1 - tt) + 0.95 * tt;
        const glow = Math.pow(Math.max(0, d.dot(sunDir)), 12) * 1.6;
        r += glow; g += glow * 0.72; b += glow * 0.42;
      } else { r = 0.32; g = 0.3; b = 0.26; }
      const o = (j * W + i) * 4; data[o] = r * gain; data[o + 1] = g * gain; data[o + 2] = b * gain; data[o + 3] = 1;
    }
  }
  const t = new THREE.DataTexture(data, W, Hh, THREE.RGBAFormat, THREE.FloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}
