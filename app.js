// Farmity Business Lounge · Recorrido 3D
// Maqueta de la sede sobre su huella catastral, con clips reales por espacio.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SPACES, LINKS } from './spaces.js?v=091fe32a';
import { THETA, COS, E0, MID, LOT, E2C, seam, wallSegments } from './plan-core.js?v=091fe32a';

const $ = (s, r = document) => r.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPACE = Object.fromEntries(SPACES.map((s) => [s.id, s]));

// ───────────────────────── Marca ─────────────────────────
const C = {
  navy: 0x2B2450, purple: 0x483D8B, lavender: 0xEDEAFA, white: 0xFDFDFD,
  dark: 0x150E39, lilac: 0xB4A8FE, cream: 0xFCF8F7,
  wood: 0xE6CDAE, woodDark: 0xCFAB86, green: 0x7DB592, greenDark: 0x5C9877, stone: 0xEDE3DA,
  floor: 0xF3F0FC, circ: 0xFBFAFF, hover: 0xD9D2FD, sel: 0xB4A8FE, lilacSoft: 0xD3CBFD,
  lot: 0xE4E0F3, block: 0xEAE7F8,
};
const WALL_H = 1.3, WALL_T = 0.12, SLAB = 0.3, RAISE = 0.45;
const HALF = Math.PI / 2, FRONT = Math.PI; // FRONT: mirando hacia la calle
const NORTH = 0, SOUTH = Math.PI, WEST = HALF, EAST = -HALF; // hacia dónde mira un mueble

// La planta vive en plan.json y se edita en editor.html; plan-core.js explica sus dos marcos de coordenadas.
const TINT = { wood: C.wood, stone: C.stone, circ: C.circ, navy: C.navy, green: C.greenDark };
// Tamaño con el que se dibujó el mobiliario de cada espacio: si el espacio cambia de tamaño, sus muebles se ajustan.
const DESIGN = { granja: [12.1, 9.1], g1b: [4.7, 2], lobby: [5, 4.4], recepcion: [6.1, 3.2], hall: [6.1, 3.2], banos: [2.9, 3.7],
  reuniones1: [6.1, 5.1], oficina: [4.4, 3.4], oficinas: [2.1, 3.7], atrio: [2.1, 3.4], p1c: [2.1, 5.7], podcast: [3.8, 2.7],
  gym: [4.4, 2.7], patio: [8.2, 3], catzone: [4.4, 3.7], sw2: [4, 3.7], esc2: [3.7, 3.7], reuniones2: [4.5, 7.4],
  comedor: [7.6, 5.4], p2s: [4.2, 3.2], rellano: [6.1, 3.2], cafe: [6.1, 1.9], coworking: [6.1, 3.2], p2c: [2.1, 4.9],
  oficina2: [4.4, 3.4], p2x: [4.2, 1.3], vacio: [2.1, 2.5], poseidon: [8.2, 4.6], p2n: [2.1, 4], deck: [6.1, 3.1] };
let PLAN = [], TOUR = SPACES;
function loadPlan(raw) {
  // Cada espacio pasa a coordenadas locales del modelo: x = −este, z = norte.
  PLAN = raw.rooms.map((p) => {
    const [w, s, e, n] = p.c;
    return { ...p, doors: p.doors || {}, r: [-e, s, -w, n], lift: p.raise ? RAISE : 0 };
  });
  // El recorrido solo incluye los espacios que están en la planta, en el piso donde quedaron.
  const at = Object.fromEntries(PLAN.map((p) => [p.id, p]));
  TOUR = SPACES.filter((sp) => at[sp.id]);
  for (const sp of TOUR) sp.floor = at[sp.id].f;
}
const FLOORS = {
  1: { home: new THREE.Vector3(), sub: 'Recepción · oficinas · aulas · La Granja Gourmet' },
  2: { home: new THREE.Vector3(), sub: 'Coworking · aulas · Cat Zone' },
};

// ───────────────────────── Escena ─────────────────────────
const stage = $('#stage'), canvas = $('#scene'), labelsEl = $('#labels');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 900);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, {
  enableDamping: true, dampingFactor: 0.08, minPolarAngle: 0.12, maxPolarAngle: 1.32,
  minDistance: 7, maxDistance: 300, screenSpacePanning: false, rotateSpeed: 0.7,
});
// Insertado en otra página (iframe), la rueda sigue bajando por esa página y la maqueta se acerca con
// Ctrl + rueda o pellizcando: así el recorrido no atrapa el scroll de quien solo va de paso.
// El editor de plano lo abre con ?borrador y ahí la rueda acerca como siempre.
const EMBED = window.top !== window && !new URLSearchParams(location.search).has('borrador');
if (EMBED) {
  stage.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); }, { capture: true, passive: true });
  $('#hint').lastChild.textContent = ' Arrastra para girar · acerca con Ctrl + rueda o con dos dedos · toca un espacio ';
}

scene.add(new THREE.HemisphereLight(0xffffff, 0xd6cff5, 1.95));
const sun = new THREE.DirectionalLight(0xfff5ea, 2.0);
sun.position.set(26, 38, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -84, right: 84, top: 56, bottom: -56, near: 1, far: 200 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ color: C.navy, opacity: 0.13 }));
ground.rotation.x = -HALF; ground.position.y = -SLAB; ground.receiveShadow = true;
scene.add(ground);

// ───────────────────────── Primitivas ─────────────────────────
const matCache = new Map();
function mat(color, o = {}) {
  const key = `${color}|${o.opacity ?? 1}|${o.flat ? 1 : 0}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color, flatShading: !!o.flat });
    if (o.opacity !== undefined && o.opacity < 1) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
    matCache.set(key, m);
  }
  return m;
}
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 28);
const unitIco = new THREE.IcosahedronGeometry(1, 0);
const earGeo = new THREE.ConeGeometry(0.05, 0.1, 4);
const ballGeo = new THREE.SphereGeometry(1, 16, 12);

// Caja: w en x, d en z, h en y; y = base.
function B(g, x, z, w, d, h, color, y = 0, o = {}) {
  const m = new THREE.Mesh(unitBox, o.mat || mat(color, o));
  m.scale.set(w, h, d); m.position.set(x, y + h / 2, z);
  const solid = !(o.opacity < 1);
  m.castShadow = solid && !o.noShadow; m.receiveShadow = solid;
  g.add(m); return m;
}
function Cyl(g, x, z, r, h, color, y = 0, o = {}) {
  const m = new THREE.Mesh(unitCyl, mat(color, o));
  m.scale.set(r, h, r); m.position.set(x, y + h / 2, z);
  m.castShadow = !o.noShadow; m.receiveShadow = true;
  g.add(m); return m;
}
function Blob(g, x, y, z, r, color) {
  const m = new THREE.Mesh(unitIco, mat(color, { flat: true }));
  m.scale.setScalar(r); m.position.set(x, y, z); m.rotation.set(x * 7.1, z * 3.3, y * 5.7);
  m.castShadow = true; m.receiveShadow = true;
  g.add(m); return m;
}
function Sub(g, x, z, rot = 0, y = 0) {
  const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.y = rot; g.add(s); return s;
}

// ───────────────────────── Mobiliario ─────────────────────────
function chair(g, x, z, rot = 0, y = 0, color = C.navy) { // mira hacia +z
  const s = Sub(g, x, z, rot, y);
  B(s, 0, 0, 0.44, 0.44, 0.07, color, 0.42);
  B(s, 0, -0.2, 0.44, 0.06, 0.42, color, 0.5);
  Cyl(s, 0, 0, 0.035, 0.42, C.dark, 0, { noShadow: true });
  Cyl(s, 0, 0, 0.2, 0.03, C.dark);
  return s;
}
function table(g, x, z, w, d, y = 0, color = C.wood, h = 0.72) {
  B(g, x, z, w, d, 0.05, color, y + h - 0.05);
  B(g, x - w / 2 + 0.07, z, 0.05, d * 0.8, h - 0.05, C.white, y);
  B(g, x + w / 2 - 0.07, z, 0.05, d * 0.8, h - 0.05, C.white, y);
}
function roundTable(g, x, z, r, y = 0, color = C.wood) {
  Cyl(g, x, z, r, 0.05, color, y + 0.68);
  Cyl(g, x, z, 0.05, 0.68, C.dark, y, { noShadow: true });
  Cyl(g, x, z, r * 0.5, 0.03, C.dark, y);
}
function around(g, x, z, r, n, y = 0, color = C.navy, a0 = 0.5) {
  for (let k = 0; k < n; k++) {
    const a = a0 + (k / n) * Math.PI * 2;
    chair(g, x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI, y, color);
  }
}
function monitor(g, x, z, y = 0.72) {
  B(g, x, z, 0.5, 0.03, 0.3, C.dark, y + 0.18);
  B(g, x, z, 0.05, 0.05, 0.2, C.dark, y);
  B(g, x, z, 0.2, 0.14, 0.015, C.dark, y);
}
function sofa(g, x, z, len, rot = 0, y = 0, color = C.purple) { // mira hacia +z
  const s = Sub(g, x, z, rot, y);
  B(s, 0, 0.05, len, 0.75, 0.4, color);
  B(s, 0, -0.32, len, 0.2, 0.42, color, 0.38);
  B(s, -len / 2 + 0.09, 0.05, 0.18, 0.75, 0.56, color);
  B(s, len / 2 - 0.09, 0.05, 0.18, 0.75, 0.56, color);
  return s;
}
function plant(g, x, z, s = 1, y = 0) {
  Cyl(g, x, z, 0.2 * s, 0.32 * s, C.white, y);
  Blob(g, x, y + 0.62 * s, z, 0.34 * s, C.green);
  Blob(g, x + 0.14 * s, y + 0.88 * s, z - 0.08 * s, 0.26 * s, C.greenDark);
  Blob(g, x - 0.12 * s, y + 1.04 * s, z + 0.1 * s, 0.2 * s, C.green);
}
function rug(g, x, z, w, d, color, y = 0) { B(g, x, z, w, d, 0.02, color, y + 0.041, { noShadow: true }); }
function screen(g, x, z, alongX, len = 1.2, y = 0.5) {
  if (alongX) B(g, x, z, len, 0.05, 0.68, C.dark, y); else B(g, x, z, 0.05, len, 0.68, C.dark, y);
}
function board(g, x, z, n, len = 2.4, y = 0.4) { // sobre un muro paralelo a x; n = hacia dónde mira (±1 en z)
  B(g, x, z, len + 0.1, 0.04, 0.86, C.navy, y);
  B(g, x, z + n * 0.03, len, 0.03, 0.76, 0xffffff, y + 0.05);
}
function counter(g, x, z, w, d, y = 0) {
  B(g, x, z, w, d, 0.88, C.white, y);
  B(g, x, z, w + 0.05, d + 0.05, 0.05, C.navy, y + 0.88);
}
function railing(g, x0, z0, x1, z1, y = 0) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 0.6));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    Cyl(g, x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0.025, 0.95, C.white, y, { noShadow: true });
  }
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  for (const h of [0.33, 0.64]) B(g, mx, mz, alongX ? len : 0.03, alongX ? 0.03 : len, 0.03, C.white, y + h, { noShadow: true });
  B(g, mx, mz, alongX ? len + 0.08 : 0.07, alongX ? 0.07 : len + 0.08, 0.05, C.navy, y + 0.95);
}
function meeting(g, cx, cz, len, y = 0) { // mesa de juntas, larga en z
  B(g, cx, cz, 1.15, len, 0.05, C.wood, y + 0.68);
  B(g, cx, cz - len * 0.3, 0.14, 0.14, 0.68, C.white, y);
  B(g, cx, cz + len * 0.3, 0.14, 0.14, 0.68, C.white, y);
  const n = Math.max(2, Math.round(len / 0.95));
  for (let i = 0; i < n; i++) {
    const z = cz - len / 2 + ((i + 0.5) * len) / n;
    chair(g, cx - 0.95, z, HALF, y); chair(g, cx + 0.95, z, -HALF, y);
  }
  chair(g, cx, cz - len / 2 - 0.5, 0, y); chair(g, cx, cz + len / 2 + 0.5, FRONT, y);
}
// Aula: filas de mesas mirando al tablero. side = muro donde va el tablero.
function classroom(R, pcs, side = NORTH) {
  const turned = side === EAST || side === WEST;
  const w = turned ? R.d : R.w, d = turned ? R.w : R.d;
  const s = Sub(R.g, R.cx, R.cz, side, R.y);
  const cols = w > 5.4 ? 3 : 2, tw = Math.min(1.9, (w - 0.9) / cols - 0.3);
  const rows = Math.min(5, Math.max(1, Math.floor((d - 2.6) / 1.05) + 1));
  for (let i = 0; i < rows; i++) {
    const z = -d / 2 + 1.0 + i * 1.05;
    for (let c = 0; c < cols; c++) {
      const x = -w / 2 + 0.45 + ((w - 0.9) * (c + 0.5)) / cols;
      table(s, x, z, tw, 0.5);
      for (const dx of tw > 1.3 ? [-tw * 0.25, tw * 0.25] : [0]) {
        chair(s, x + dx, z - 0.5, 0, 0, pcs ? C.purple : C.navy);
        if (pcs) monitor(s, x + dx, z + 0.06, 0.72);
      }
    }
  }
  table(s, 0, d / 2 - 1.0, 1.3, 0.55, 0, C.white);
  board(s, 0, d / 2 - 0.1, -1, Math.min(2.6, w - 1));
}
// Escalera curva: abanico de un cuarto de círculo alrededor de (cx, cz), desde el ángulo a0.
function stairs(g, cx, cz, flat, y = 0, a0 = 0, sgn = 1, R = 1.7, w = 1.8) {
  const n = 12, d = ((R + w / 2) * HALF) / n;
  for (let i = 0; i < n; i++) {
    const th = a0 + sgn * ((i + 0.5) / n) * HALF;
    const s = Sub(g, cx + Math.cos(th) * R, cz + Math.sin(th) * R, -th, y);
    if (flat) B(s, 0, 0, w, d, 0.03, i % 2 ? C.lilacSoft : C.white, 0.045, { noShadow: true });
    else B(s, 0, 0, w, d, (i + 1) * 0.15, i % 2 ? C.wood : C.woodDark);
  }
  Cyl(g, cx, cz, 0.16, flat ? 1.0 : 2.0, C.white, y);
}
// Escalera recta que sube hacia el norte.
function stepRun(g, x, z, w, len, flat, n = 11) {
  for (let i = 0; i < n; i++) {
    const zz = z + ((i + 0.5) * len) / n;
    if (flat) B(g, x, zz, w, len / n, 0.03, i % 2 ? C.lilacSoft : C.white, 0.045, { noShadow: true });
    else B(g, x, zz, w, len / n, (i + 1) * 0.15, i % 2 ? C.wood : C.woodDark);
  }
}
function cafeTable(g, x, z, a0 = 0) {
  B(g, x, z, 0.95, 0.95, 0.06, C.woodDark, 0.68); Cyl(g, x, z, 0.07, 0.68, C.woodDark);
  around(g, x, z, 0.74, 4, 0, C.wood, a0);
}
// Prisma sobre un polígono dado en coordenadas del catastro [este, norte].
function Poly(g, pts, y0, h, color, o = {}) {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([e, n]) => new THREE.Vector2(-e, -n))), { depth: h, bevelEnabled: false });
  const m = new THREE.Mesh(geo, o.mat || mat(color, o));
  m.rotation.x = -HALF; m.position.y = y0;
  m.castShadow = !o.noShadow; m.receiveShadow = true;
  g.add(m); return m;
}
function cat(g, x, z, rot, y, color, o = {}) { // mira hacia +z
  const c = Sub(g, x, z, rot, y);
  if (o.sleep) {
    const b = new THREE.Mesh(ballGeo, mat(color)); b.scale.set(0.24, 0.11, 0.2); b.position.y = 0.11; b.castShadow = true; c.add(b);
    B(c, 0.15, 0.08, 0.14, 0.14, 0.12, color, 0.08);
    return c;
  }
  const sit = !!o.sit;
  if (sit) B(c, 0, -0.02, 0.2, 0.22, 0.3, color, 0);
  else {
    B(c, 0, 0, 0.18, 0.46, 0.17, color, 0.13);
    for (const [dx, dz] of [[-0.06, 0.17], [0.06, 0.17], [-0.06, -0.17], [0.06, -0.17]]) B(c, dx, dz, 0.05, 0.05, 0.13, color, 0);
  }
  const hy = sit ? 0.3 : 0.26, hz = sit ? 0.05 : 0.27;
  B(c, 0, hz, 0.2, 0.17, 0.17, color, hy);
  for (const dx of [-0.065, 0.065]) {
    const e = new THREE.Mesh(earGeo, mat(color)); e.position.set(dx, hy + 0.21, hz - 0.02); e.rotation.y = Math.PI / 4; e.castShadow = true; c.add(e);
  }
  if (o.tie) B(c, 0, sit ? 0.1 : hz + 0.02, 0.055, 0.02, 0.17, C.lilac, sit ? 0.11 : hy - 0.16);
  const tail = Sub(c, 0, sit ? -0.12 : -0.22, 0, sit ? 0.03 : 0.26);
  B(tail, 0, -0.13, 0.045, 0.28, 0.045, color, 0);
  if (sit) tail.rotation.y = 1.1; else tail.rotation.x = 0.95;
  c.userData.tail = tail; c.userData.sit = sit;
  return c;
}

// ───────────────────────── Gráficas (murales, letreros) ─────────────────────────
function tex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function plane(g, map, x, y, z, w, h, rotY, transparent = false) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent, toneMapped: false }));
  m.position.set(x, y, z); m.rotation.y = rotY; g.add(m); return m;
}
const Q = (wt, px, it = '') => `${it} ${wt} ${px}px Quicksand, sans-serif`;
const texMural = () => tex(1100, 506, (c, w, h) => {
  c.fillStyle = '#EDEAFA'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#B4A8FE'; c.beginPath(); c.moveTo(0, h * 0.72);
  c.bezierCurveTo(w * 0.22, h * 0.5, w * 0.4, h * 0.95, w * 0.62, h * 0.74); c.bezierCurveTo(w * 0.8, h * 0.58, w * 0.92, h * 0.8, w, h * 0.7);
  c.lineTo(w, h); c.lineTo(0, h); c.fill();
  c.fillStyle = '#483D8B'; c.beginPath(); c.moveTo(70, h); c.lineTo(70, 250); c.arc(230, 250, 160, Math.PI, 0); c.lineTo(390, h); c.fill();
  c.strokeStyle = '#2B2450'; c.lineWidth = 5;
  for (const r of [40, 75, 110]) { c.beginPath(); c.moveTo(230 - r, h); c.lineTo(230 - r, 330); c.arc(230, 330, r, Math.PI, 0); c.lineTo(230 + r, h); c.stroke(); }
  c.fillStyle = '#2B2450'; c.textBaseline = 'alphabetic';
  c.font = Q(700, 124, 'italic'); c.fillText('Juntos', 480, 190);
  c.font = Q(500, 84); c.fillText('creamos', 500, 290);
  c.fillStyle = '#483D8B'; c.font = Q(700, 124, 'italic'); c.fillText('futuro', 480, 410);
});
const texOffice = () => tex(560, 500, (c, w, h) => {
  c.fillStyle = '#FDFDFD'; c.fillRect(0, 0, w, h); c.textAlign = 'center';
  const lines = [['IN THIS OFFICE', 700, 56, '#2B2450'], ['WE DO TEAMWORK', 700, 40, '#483D8B'], ['we do help', 600, 42, '#8F82E8'],
    ['WE DO COFFEE', 700, 46, '#2B2450'], ['we are a team', 600, 42, '#483D8B'], ['NEVER GIVE UP', 700, 44, '#8F82E8']];
  let y = 92;
  for (const [t, wt, px, col] of lines) { c.fillStyle = col; c.font = Q(wt, px); c.fillText(t, w / 2, y); y += px + 26; }
});
const texGranja = () => tex(1000, 300, (c, w, h) => {
  c.fillStyle = '#FCF8F7'; c.fillRect(0, 0, w, h); c.textAlign = 'center';
  c.fillStyle = '#2B2450'; c.font = Q(700, 130); c.fillText('LA GRANJA', w / 2, 150);
  c.fillStyle = '#483D8B'; c.font = Q(600, 58); c.fillText('G O U R M E T', w / 2, 240);
});
const texArt = () => tex(680, 400, (c, w, h) => {
  const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2B2450'); gr.addColorStop(1, '#483D8B');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  const dots = [[140, 150, 95, '#B4A8FE'], [330, 240, 120, '#EDEAFA'], [520, 130, 90, '#B4A8FE'], [560, 320, 70, '#FCF8F7'], [90, 330, 60, '#8F82E8'], [400, 70, 50, '#8F82E8']];
  for (const [x, y, r, col] of dots) { c.globalAlpha = 0.85; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.globalAlpha = 1;
});

// ───────────────────────── Construcción ─────────────────────────
const rooms = {}, pickables = [], labels = [], cats = [];
const pickMat = new THREE.MeshBasicMaterial({ visible: false });

function buildWalls(F, n) {
  for (const s of wallSegments(PLAN.filter((p) => p.f === n))) {
    const g = F[s.fr], y = s.raise ? RAISE : 0, glass = s.glass, flat = s.axis === 'h'; // flat: muro de occidente a oriente
    const h = glass ? WALL_H : s.wallH || WALL_H, len = s.b - s.a + (glass ? 0 : WALL_T), mid = (s.a + s.b) / 2;
    const m = B(g, flat ? -mid : -s.c, flat ? s.c : mid, flat ? len : WALL_T, flat ? WALL_T : len, h,
      glass ? C.lilac : TINT[s.wall] ?? C.white, y, glass ? { opacity: 0.3 } : {});
    if (glass) B(g, m.position.x, m.position.z, flat ? len : 0.05, flat ? 0.05 : len, 0.04, C.white, y + h, { noShadow: true });
  }
}
function addLabel(g, x, y, z, html, cls, id) {
  const el = document.createElement(id ? 'button' : 'div');
  el.className = 'lbl ' + cls; el.innerHTML = html;
  if (id) { el.type = 'button'; el.dataset.id = id; }
  labelsEl.appendChild(el);
  const L = { el, g, local: new THREE.Vector3(x, y, z), id, floor: g.userData.floor };
  labels.push(L); return L;
}
function buildRoom(F, p) {
  const g = F[p.fr], toFloor = p.fr === 'E' ? F.mE : F.mW;
  const [x0, z0, x1, z1] = p.r, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = p.lift;
  const room = { ...p, g, cx, cz, w, d, y, hover: false, selected: false };
  // Mobiliario: origen en la esquina suroccidental; x = −(metros hacia el oriente), z = metros hacia el norte.
  room.fg = Sub(g, x1, z0, 0, y);
  if (DESIGN[p.id]) room.fg.scale.set(w / DESIGN[p.id][0], 1, d / DESIGN[p.id][1]);
  room.pts = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => new THREE.Vector3(x, 0, z).applyMatrix4(toFloor));
  F.pts.push(...room.pts);
  rooms[p.id] = room;
  if (p.solid) { // volumen sin detalle
    B(g, cx, cz, w, d, SLAB + y, C.navy, -SLAB);
    B(g, cx, cz, w, d, 1.0, C.block, y);
    if (p.label) addLabel(g, cx, y + 1.3, cz, p.label, 'minor');
    return;
  }
  if (!p.hole) {
    B(g, cx, cz, w, d, SLAB + y, C.navy, -SLAB);
    room.floorMat = new THREE.MeshLambertMaterial({ color: TINT[p.floor] ?? C.floor });
    room.base = room.floorMat.color.clone(); room.goal = room.base.clone();
    B(g, cx, cz, w, d, 0.04, 0, y, { mat: room.floorMat, noShadow: true });
  }
  const sp = SPACE[p.id];
  if (sp) {
    const pk = new THREE.Mesh(unitBox, pickMat);
    pk.scale.set(w, 1.5, d); pk.position.set(cx, y + 0.75, cz); pk.userData.id = p.id;
    g.add(pk); pickables.push(pk);
    const o = new THREE.Group(); o.visible = false; g.add(o);
    const t = 0.1, oy = y + 0.042, om = { noShadow: true };
    B(o, cx, z0 + t / 2, w, t, 0.05, C.purple, oy, om); B(o, cx, z1 - t / 2, w, t, 0.05, C.purple, oy, om);
    B(o, x0 + t / 2, cz, t, d, 0.05, C.purple, oy, om); B(o, x1 - t / 2, cz, t, d, 0.05, C.purple, oy, om);
    room.outline = o;
    room.tag = addLabel(g, cx, y + 1.75, cz, `<i></i><span>${sp.short}</span>`, sp.clip ? 'has-video' : '', p.id);
  } else if (p.label) {
    addLabel(g, cx, y + 0.6, cz, p.label, 'minor');
  }
}

// Mobiliario. Dentro de cada espacio las posiciones se miden desde su esquina suroccidental:
// x = −(metros hacia el oriente), z = metros hacia el norte.
const none = new THREE.Group(); // recibe los muebles de espacios que ya no están en la planta: no se dibuja
const fg = (id) => (rooms[id] && !rooms[id].kind && !rooms[id].solid ? rooms[id].fg : none);
const aula = (id, pcs, side) => { if (fg(id) !== none) classroom(rooms[id], pcs, side); };
// Mobiliario genérico, para los espacios que lo piden desde el editor.
const KINDS = {
  aula: (r) => classroom(r, false, r.d >= r.w ? NORTH : EAST),
  computo: (r) => classroom(r, true, r.d >= r.w ? NORTH : EAST),
  reuniones(r) {
    const s = Sub(r.g, r.cx, r.cz, r.d >= r.w ? 0 : HALF, r.y);
    meeting(s, 0, 0, Math.min(4.2, Math.max(1.4, Math.max(r.w, r.d) - 2.4)));
  },
  oficina(r) {
    const s = Sub(r.g, r.cx, r.cz, 0, r.y);
    table(s, 0, 0.15, 1.7, 0.8); monitor(s, 0, 0.25);
    chair(s, 0, 0.85, SOUTH); chair(s, -0.45, -0.6, NORTH); chair(s, 0.45, -0.6, NORTH);
  },
};
const FURNISH = {
  1(F, T) {
    const { W } = F;
    let g;
    // Lote y contexto
    Poly(W, LOT, -SLAB, SLAB - 0.08, C.lot, { noShadow: true });
    addLabel(W, -11, 0.2, -2.7, 'Calle 125', 'minor');
    const rc = rooms.recepcion, door = rc && rc.doors.s && rc.doors.s[0];
    if (door) { // la entrada va frente a la primera puerta de la recepción hacia la calle
      const x = -(door[0] + door[1]) / 2, z = rc.c[1];
      addLabel(rc.g, x, 0.9, z - 1.0, 'Entrada', 'minor');
      rug(rc.g, x, z - 0.6, 1.5, 0.8, C.purple, -0.12);
    }
    // Costura entre los dos marcos: La Granja llega hasta los muros del bloque oriental
    if (rooms.granja && rooms.granja.c[2] === 12.5) {
      const wedge = [[12.5, 4.3], E2C(0, 8.1), seam(8.1)];
      Poly(W, wedge, -SLAB, SLAB, C.navy);
      Poly(W, wedge, 0, 0.04, 0, { mat: rooms.granja.floorMat, noShadow: true });
      B(W, -12.5, 4.0, WALL_T, 0.9, WALL_H, C.white);
    }

    // La Granja Gourmet
    g = fg('granja');
    B(g, -7.3, 9.0, 4.6, 0.08, 1.9, C.cream);
    plane(g, T.granja, -7.3, 1.3, 8.94, 4.0, 1.2, FRONT);
    counter(g, -7.3, 8.3, 4.2, 0.6);
    B(g, -6.0, 8.3, 0.45, 0.4, 0.4, C.dark, 0.93); B(g, -8.4, 8.3, 0.6, 0.38, 0.3, C.purple, 0.93);
    for (const [x, z, a] of [[1.6, 1.5, 0], [1.6, 4.0, 0.4], [2.0, 6.6, 0], [7.4, 1.6, 0.4], [9.9, 1.6, 0], [8.2, 4.3, 0], [10.9, 4.6, 0.4], [11.2, 7.3, 0], [4.6, 6.0, 0.4]]) cafeTable(g, -x, z, a);
    stepRun(g, -4.8, 0.4, 1.2, 3.0, false);
    railing(g, -5.5, 0.4, -5.5, 3.4);
    plant(g, -0.6, 8.5, 1.1); plant(g, -11.5, 0.6, 1.1); plant(g, -6.5, 0.6, 0.9);
    g = fg('g1b');
    counter(g, -2.4, 1.5, 3.4, 0.6); B(g, -4.3, 0.9, 0.5, 1.2, 1.1, C.white);

    // Lobby
    g = fg('lobby');
    rug(g, -2.7, 1.5, 2.8, 2.1, C.lavender);
    sofa(g, -2.7, 0.5, 2.4, NORTH);
    B(g, -2.7, 1.75, 0.9, 0.55, 0.34, C.wood);
    plant(g, -0.5, 0.5, 1.1); plant(g, -4.5, 0.5, 0.9); plant(g, -0.5, 3.9, 1.0);
    // Recepción
    g = fg('recepcion');
    B(g, -2.3, 3.08, 2.3, 0.1, 2.05, C.white);
    if (T.logo) plane(g, T.logo, -2.3, 1.5, 3.02, 1.9, 1.9 / 4.29, FRONT, true);
    B(g, -2.3, 1.9, 2.2, 0.7, 1.0, C.white); B(g, -2.3, 1.54, 2.2, 0.03, 0.34, C.navy, 0.33);
    B(g, -2.3, 1.9, 2.32, 0.82, 0.04, C.lilacSoft, 1.0);
    chair(g, -2.3, 2.55, SOUTH);
    sofa(g, -5.6, 2.0, 1.8, WEST, 0, C.purple);
    plant(g, -0.5, 2.7, 1.0);
    // Hall y escalera
    g = fg('hall');
    stairs(g, -3.45, 2.85, false, 0, -HALF, -1);
    B(g, -1.5, 3.08, 2.2, 0.08, 1.95, C.white);
    plane(g, T.office, -1.5, 1.02, 3.02, 2.0, 1.78, FRONT);
    plant(g, -0.5, 0.5, 1.2);
    // Baños
    g = fg('banos');
    B(g, -1.3, 2.4, 2.4, 0.06, 1.1, C.white);
    B(g, -0.5, 3.2, 0.5, 0.4, 0.42, C.white); B(g, -1.6, 3.2, 0.5, 0.4, 0.42, C.white);
    B(g, -0.45, 0.45, 0.6, 0.45, 0.82, C.white);
    // Pasillo de oficinas
    g = fg('oficinas');
    plant(g, -0.4, 3.3, 0.9); B(g, -1.85, 0.5, 0.3, 0.3, 0.5, C.greenDark);
    // Oficina privada
    g = fg('oficina');
    B(g, -0.1, 1.7, 0.06, 3.2, WALL_H + 0.25, C.purple);
    table(g, -1.5, 2.3, 1.7, 0.8); monitor(g, -1.5, 2.4);
    chair(g, -1.5, 3.0, SOUTH); chair(g, -1.05, 1.55, NORTH); chair(g, -1.95, 1.55, NORTH);
    B(g, -3.0, 3.15, 1.8, 0.4, 1.15, C.wood); plant(g, -0.6, 0.5);
    // Sala de reuniones
    g = fg('reuniones1');
    meeting(g, -3.3, 2.55, 3.0); screen(g, -5.98, 2.55, false, 1.4);
    board(g, -3.3, 5.0, -1, 2.4); plant(g, -5.5, 0.6);
    // Atrio: muro alto de doble altura, con el paso hacia el pasillo de las aulas
    g = fg('atrio');
    Cyl(g, -1.05, 1.4, 0.8, 0.02, C.lavender, 0.041, { noShadow: true });
    plant(g, -1.05, 1.4, 1.4);
    B(g, -1.9, 2.4, 0.32, 1.5, 1.1, C.wood);
    for (const h of [0.38, 0.76]) B(g, -1.73, 2.4, 0.02, 1.4, 0.03, C.woodDark, h, { noShadow: true });
    B(g, -0.25, 3.4, 0.5, 0.16, 2.5, C.lavender); B(g, -1.85, 3.4, 0.5, 0.16, 2.5, C.lavender);
    B(g, -1.05, 3.4, 1.1, 0.16, 0.8, C.lavender, 1.7);
    // Aulas y pasillo hacia el patio
    aula('aulaB', false, NORTH);
    aula('computo1', true, EAST);
    aula('aulaC', true, EAST);
    aula('aula1', false, SOUTH);
    g = fg('p1c');
    plane(g, T.art, -0.09, 0.78, 2.0, 1.1, 0.65, EAST); plane(g, T.art, -0.09, 0.78, 3.4, 1.1, 0.65, EAST);
    plant(g, -0.45, 5.2, 0.8);
    // Gimnasio
    g = fg('gym');
    for (const x of [-0.9, -1.9]) B(g, x, 2.25, 0.1, 0.1, 1.9, C.dark);
    B(g, -1.4, 2.25, 1.1, 0.1, 0.1, C.dark, 1.8); B(g, -1.4, 2.25, 0.5, 0.3, 0.7, C.dark, 0.1);
    B(g, -1.4, 1.3, 0.38, 1.1, 0.1, C.purple, 0.42); B(g, -1.4, 0.9, 0.3, 0.08, 0.42, C.dark); B(g, -1.4, 1.7, 0.3, 0.08, 0.42, C.dark);
    for (const x of [-2.7, -3.05, -3.4]) Cyl(g, x, 2.3, 0.16, 0.06, C.dark, 0.02);
    // Sala de podcast
    g = fg('podcast');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) B(g, -(0.75 + i * 0.62), 2.61, 0.56, 0.06, 0.5, (i + j) % 2 ? 0x1b153e : 0x3b3270, 0.16 + j * 0.56);
    rug(g, -2.0, 1.3, 2.8, 2.0, C.lavender);
    sofa(g, -3.3, 1.35, 1.7, WEST, 0, C.cream);
    table(g, -1.7, 1.2, 1.3, 0.75); chair(g, -1.7, 0.45, NORTH); chair(g, -1.7, 1.95, SOUTH);
    for (const x of [-1.45, -1.95]) { Cyl(g, x, 1.2, 0.02, 0.22, C.dark, 0.72); B(g, x, 1.2, 0.07, 0.07, 0.11, C.dark, 0.92); }
    Cyl(g, -0.6, 0.45, 0.025, 1.05, C.dark); B(g, -0.6, 0.45, 0.18, 0.24, 0.15, C.dark, 1.05);
    // Patio y jardín vertical
    g = fg('patio');
    B(g, -4.1, 2.72, 7.9, 0.45, 0.36, C.white);
    for (let i = 0; i < 13; i++) {
      Blob(g, -(0.5 + i * 0.6), 0.62 + (i % 3) * 0.12, 2.68, 0.3 + (i % 2) * 0.1, i % 2 ? C.green : C.greenDark);
      Blob(g, -(0.7 + i * 0.6), 1.25 + (i % 2) * 0.3, 2.9, 0.26, i % 3 ? C.green : C.greenDark);
    }
    for (let i = 0; i < 4; i++) Blob(g, -8.05, 0.9 + (i % 2) * 0.5, 0.5 + i * 0.6, 0.26, i % 2 ? C.green : C.greenDark);
    roundTable(g, -5.6, 1.1, 0.5, 0, C.white);
    chair(g, -4.75, 1.1, EAST, 0, C.white); chair(g, -6.45, 1.1, WEST, 0, C.white);
  },
  2(F, T) {
    const { W } = F;
    let g;
    Poly(W, LOT, -SLAB, 0.06, C.lot, { opacity: 0.4, noShadow: true });
    // Costura: el piso del comedor llega hasta los muros del bloque oriental
    if (rooms.comedor && rooms.comedor.c[2] === 12.5) {
      const wedge = [[12.5, 7.3], [E2C(0, (7.3 - E0[1]) / COS)[0], 7.3], E2C(0, 6.8), seam(6.8)];
      Poly(W, wedge, -SLAB, SLAB + RAISE, C.navy);
      Poly(W, wedge, RAISE, 0.04, 0, { mat: rooms.comedor.floorMat, noShadow: true });
      B(W, -12.8, 7.3, 0.6, WALL_T, WALL_H, C.white, RAISE);
    }

    // Cat Zone
    g = fg('catzone');
    B(g, -4.3, 1.85, 0.05, 3.5, WALL_H, C.purple);
    B(g, -2.2, 0.42, 4.0, 0.5, 0.4, C.navy);
    B(g, -1.0, 0.42, 0.8, 0.44, 0.08, C.lilac, 0.4); B(g, -3.3, 0.42, 0.8, 0.44, 0.08, C.lilac, 0.4);
    B(g, -3.6, 3.0, 0.75, 0.75, 0.06, C.cream); Cyl(g, -3.6, 3.0, 0.07, 1.55, C.wood);
    B(g, -3.82, 3.0, 0.55, 0.55, 0.05, C.navy, 0.55); B(g, -3.38, 3.0, 0.55, 0.55, 0.05, C.navy, 1.05);
    B(g, -3.6, 3.0, 0.6, 0.6, 0.06, C.lilac, 1.55);
    for (let i = 0; i < 3; i++) B(g, -4.08, 0.9 + i * 0.6, 0.4, 0.5, 0.05, C.wood, 0.45 + i * 0.3);
    Cyl(g, -0.7, 3.0, 0.36, 0.1, C.lilac); Cyl(g, -0.6, 1.4, 0.12, 0.06, C.purple); Cyl(g, -0.9, 1.5, 0.12, 0.06, C.lilac);
    cats.push({ c: cat(g, -2.1, 1.9, 0, 0, 0x9d98b5), walk: [-2.1, 1.9] });
    cats.push({ c: cat(g, -2.6, 3.1, SOUTH, 0, C.navy, { sit: true, tie: true }) });
    cats.push({ c: cat(g, -3.38, 3.0, -2.3, 1.1, 0xe7d5bd, { sit: true }) });
    cat(g, -0.7, 3.0, 0.6, 0.08, C.white, { sleep: true });
    cats.push({ c: cat(g, -1.0, 0.42, 2.6, 0.48, 0x6f6a8c, { sit: true }) });
    // Escalera del ala occidental
    g = fg('esc2');
    stepRun(g, -0.8, 0.4, 1.2, 3.0, true);
    railing(g, -1.5, 0.3, -1.5, 3.4); railing(g, -0.15, 0.3, -1.5, 0.3);
    plant(g, -3.1, 0.6, 1.1);
    // Oficina del frente
    g = fg('sw2');
    table(g, -1.6, 1.3, 1.7, 0.8); monitor(g, -1.6, 1.2);
    chair(g, -1.6, 0.6, NORTH); chair(g, -1.2, 2.05, SOUTH); chair(g, -2.0, 2.05, SOUTH);
    B(g, -0.3, 2.9, 0.4, 1.2, 1.15, C.wood);
    // Sala de reuniones
    g = fg('reuniones2');
    meeting(g, -2.0, 3.6, 3.4); screen(g, -2.0, 7.28, true, 1.4); plant(g, -0.5, 0.6);
    // Comedor de La Granja, junto a la Cat Zone
    g = fg('comedor');
    B(g, -3.2, 5.3, 4.4, 0.08, 1.9, C.cream);
    plane(g, T.granja, -3.2, 1.3, 5.24, 3.8, 1.14, FRONT);
    for (const [x, z, a] of [[2.4, 1.5, 0.4], [4.6, 2.1, 0], [6.7, 1.5, 0.4]]) cafeTable(g, -x, z, a);
    B(g, -7.1, 5.3, 0.9, 0.1, 1.7, C.greenDark);
    for (let i = 0; i < 5; i++) Blob(g, -(6.75 + i * 0.18), 0.4 + (i % 3) * 0.5, 5.2, 0.2, i % 2 ? C.green : C.greenDark);
    plant(g, -0.5, 4.9, 1);

    // Aulas del frente
    aula('aula2a', false, NORTH);
    aula('aula2b', false, EAST);
    g = fg('p2s');
    roundTable(g, -2.1, 1.4, 0.42);
    for (const a of [0.3, 2.4, 4.5]) {
      const x = -2.1 + Math.sin(a) * 0.75, z = 1.4 + Math.cos(a) * 0.75;
      Cyl(g, x, z, 0.17, 0.06, C.navy, 0.56); Cyl(g, x, z, 0.03, 0.56, C.dark);
    }
    plane(g, T.art, -2.1, 0.78, 0.09, 1.7, 1.0, NORTH);
    plant(g, -0.5, 0.5, 1.0);
    // Escalera y rellano
    g = fg('rellano');
    stairs(g, -3.45, 2.85, true, 0, -HALF, -1);
    railing(g, -3.3, 0.3, -3.3, 2.05);
    plant(g, -0.6, 2.7, 0.9); plant(g, -2.6, 0.5, 0.9);
    g = fg('p2c');
    plant(g, -0.4, 0.5, 0.9);
    railing(g, -0.1, 4.9, -2.0, 4.9);
    g = fg('p2x');
    B(g, -0.2, 0.65, 0.4, 1.3, RAISE * 0.66, C.white); B(g, -0.6, 0.65, 0.4, 1.3, RAISE * 0.33, C.white);
    // Punto de café
    g = fg('cafe');
    rug(g, -3.0, 0.95, 5.4, 1.6, C.lilacSoft);
    counter(g, -1.6, 0.35, 2.6, 0.6);
    B(g, -0.8, 0.35, 0.4, 0.4, 0.36, C.dark, 0.93); B(g, -1.6, 0.35, 0.5, 0.34, 0.26, C.purple, 0.93); B(g, -2.5, 0.35, 0.6, 0.36, 0.12, C.lilac, 0.93);
    roundTable(g, -3.6, 1.15, 0.5, 0, C.navy); around(g, -3.6, 1.15, 0.8, 3, 0, C.purple);
    // Coworking
    g = fg('coworking');
    rug(g, -3.2, 1.55, 5.2, 2.7, C.lilacSoft);
    B(g, -3.3, 1.55, 4.2, 1.3, 0.05, C.white, 0.68);
    for (const x of [-1.3, -3.3, -5.3]) B(g, x, 1.55, 0.06, 1.1, 0.68, C.navy);
    B(g, -3.3, 1.55, 4.2, 0.03, 0.32, C.lilac, 0.73);
    for (const x of [-2.6, -4.0]) B(g, x, 1.55, 0.03, 1.3, 0.32, C.lilac, 0.73);
    for (const x of [-1.9, -3.3, -4.7]) {
      chair(g, x, 0.55, NORTH, 0, C.purple); chair(g, x, 2.55, SOUTH, 0, C.purple);
      B(g, x, 1.2, 0.34, 0.24, 0.02, C.dark, 0.73); B(g, x, 1.9, 0.34, 0.24, 0.02, C.dark, 0.73);
    }
    B(g, -5.85, 1.6, 0.42, 2.2, 1.2, C.white);
    railing(g, -0.1, 3.2, -6.0, 3.2);
    railing(g, 0, -0.2, 0, 2.3);
    plant(g, -0.5, 2.75, 0.9);
    // Vacío sobre el atrio y zona abierta
    g = fg('vacio');
    railing(g, -0.05, 2.5, -2.1, 2.5);
    g = fg('p2n');
    for (const [i, col] of [C.green, C.lilac, C.navy].entries()) B(g, -0.25, 2.75 + i * 0.32, 0.3, 0.26, 0.5, col);
    railing(g, -2.1, 0.9, -2.1, 4.0);
    g = fg('deck');
    B(g, -5.7, 1.55, 0.5, 2.2, 0.4, C.white);
    for (let i = 0; i < 4; i++) Blob(g, -5.7, 0.62, 0.7 + i * 0.57, 0.28, i % 2 ? C.green : C.greenDark);
    // Oficina, aulas Pegaso y Poseidón; mural frente a la zona abierta
    g = fg('oficina2');
    table(g, -1.4, 2.2, 1.7, 0.8); monitor(g, -1.4, 2.3); chair(g, -1.4, 2.9, SOUTH); chair(g, -1.4, 1.5, NORTH);
    B(g, -0.3, 1.7, 0.4, 1.8, 1.15, C.wood); plant(g, -3.9, 3.0, 0.9);
    aula('pegaso', true, NORTH);
    aula('poseidon', false, EAST);
    g = fg('poseidon');
    B(g, -5.15, -0.02, 6.0, 0.16, 2.5, C.lavender);
    plane(g, T.mural, -5.15, 1.3, -0.11, 5.0, 2.3, FRONT);
  },
};

function buildFloor(n, T) {
  const F = FLOORS[n];
  const g = new THREE.Group(); g.rotation.y = Math.PI; g.position.copy(F.home); scene.add(g);
  const W = new THREE.Group(); W.position.set(MID[0], 0, -MID[1]); g.add(W);
  const E = new THREE.Group(); E.position.set(-E0[0], 0, E0[1]); E.rotation.y = -THETA; W.add(E);
  for (const s of [g, W, E]) s.userData.floor = n;
  W.updateMatrix(); E.updateMatrix();
  Object.assign(F, { g, W, E, mW: W.matrix.clone(), mE: W.matrix.clone().multiply(E.matrix), pts: [] });
  for (const p of PLAN) if (p.f === n) buildRoom(F, p);
  buildWalls(F, n);
  FURNISH[n](F, T);
  for (const p of PLAN) if (p.f === n && KINDS[p.kind]) KINDS[p.kind](rooms[p.id]);
  addLabel(W, -MID[0], 0, -4, `Piso ${n}<small>${F.sub}</small>`, 'floor');
}

// ───────────────────────── Cámara ─────────────────────────
const v3 = new THREE.Vector3();
// Los puntos se guardan relativos a su piso: el encuadre usa la posición final aunque el piso se esté moviendo.
function boxOf(n, pts, top = 1.4) {
  const h = FLOORS[n].home, box = new THREE.Box3();
  for (const p of pts) for (const y of [0, top]) box.expandByPoint(v3.set(h.x - p.x, h.y + y, h.z - p.z));
  return box;
}
const azimuth = () => Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
// Busca la distancia mínima desde la que toda la caja cabe en pantalla con un margen.
const probe = new THREE.PerspectiveCamera();
function frame(box, az, el, fill = 0.86, minSize = 0) {
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
  const hx = Math.max(s.x, minSize) / 2, hz = Math.max(s.z, minSize) / 2;
  const corners = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [box.min.y, box.max.y]) corners.push(new THREE.Vector3(c.x + sx * hx, y, c.z + sz * hz));
  const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  probe.fov = camera.fov; probe.aspect = camera.aspect; probe.near = 0.5; probe.far = 1000; probe.updateProjectionMatrix();
  // Deja libre la franja superior, donde van el logo y los botones de vista.
  const top = 1 - Math.min(0.5, 170 / Math.max(stage.clientHeight, 1));
  const fits = (d) => {
    probe.position.copy(c).addScaledVector(dir, d); probe.lookAt(c); probe.updateMatrixWorld();
    return corners.every((p) => { v3.copy(p).project(probe); return Math.abs(v3.x) <= fill && v3.y >= -fill && v3.y <= top; });
  };
  let lo = 4, hi = 400;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
  return { target: c, pos: c.clone().addScaledVector(dir, hi) };
}
const tweens = [];
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
function tween(dur, update, done) {
  if (reduced) { update(1); done && done(); return null; }
  const t = { t0: performance.now(), dur, update, done }; tweens.push(t); return t;
}
let flight = null;
function flyTo({ pos, target }, dur = 1100) {
  if (flight) tweens.splice(tweens.indexOf(flight), 1);
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  controls.enabled = false;
  flight = tween(dur, (k) => {
    camera.position.lerpVectors(p0, pos, k); controls.target.lerpVectors(t0, target, k); camera.lookAt(controls.target);
  }, () => { flight = null; controls.enabled = true; controls.update(); });
  if (!flight) { controls.enabled = true; controls.update(); }
}
function viewBox(v) {
  if (v === 'all') return boxOf(1, FLOORS[1].pts).union(boxOf(2, FLOORS[2].pts));
  return boxOf(+v, FLOORS[v].pts);
}
// Al enfocar un piso, el otro se aparta para no tapar la vista.
function arrange(v) {
  for (const n of [1, 2]) {
    const F = FLOORS[n], goal = F.home.clone(), from = F.g.position.clone();
    if (v !== 'all' && v !== String(n)) goal.x += n === 1 ? -46 : 46;
    const i = tweens.indexOf(F.move); if (i >= 0) tweens.splice(i, 1);
    F.move = from.distanceTo(goal) < 0.01 ? null : tween(900, (k) => F.g.position.lerpVectors(from, goal, k));
  }
}
function setView(v, fly = true) {
  v = String(v); state.view = v;
  arrange(v);
  document.querySelectorAll('.views button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
  if (fly) flyTo(frame(viewBox(v), azimuth(), v === 'all' ? 0.8 : 0.9));
}
function flyToRoom(room) {
  flyTo(frame(boxOf(room.f, room.pts, 1.4 + room.y), azimuth(), 0.93, 0.8, 6));
}

// ───────────────────────── Panel ─────────────────────────
const I = {
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8 12.4l2.8 2.8L16 9.6"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>',
};
const state = { current: null, view: 'all', tour: false, timer: 0 };
const panel = $('#panel'), body = $('#panelBody'), bar = $('#bar');

function renderIntro() {
  const chips = (f) => TOUR.filter((s) => s.floor === f).map((s) => `<button type="button" class="chip" data-id="${s.id}">${s.short}</button>`).join('');
  body.innerHTML = `
    <div class="tags"><span class="tag">Recorrido 3D</span><span class="tag ghost">Usaquén, Bogotá</span></div>
    <h1>Conoce Farmity <em>por dentro</em></h1>
    <div class="rule"></div>
    <p>Explora la sede en una maqueta interactiva. Toca cualquier espacio para ver cómo es en un video real.</p>
    <div class="intro-cta"><button type="button" class="btn primary wide" data-act="tour">Iniciar recorrido ${I.arrow}</button></div>
    <h3>Piso 1</h3><div class="chips">${chips(1)}</div>
    <h3>Piso 2</h3><div class="chips">${chips(2)}</div>
    <div class="where">
      <img src="assets/gato-lila.png" alt="">
      <div><strong>Calle 125 #7C-50, Usaquén</strong>
      <span>Lun–vie 7:30–19 · Sáb 8–12<br><a href="${LINKS.visita}" target="_blank" rel="noopener">Agenda tu visita →</a></span></div>
    </div>`;
  panel.querySelector('.pager')?.remove();
  bar.style.width = '0';
  body.scrollTop = 0;
}
function renderDetail(sp) {
  const i = TOUR.indexOf(sp), n = TOUR.length;
  const prev = TOUR[(i - 1 + n) % n], next = TOUR[(i + 1) % n];
  const img = `clips/${sp.clip || sp.foto}.jpg`;
  const media = sp.clip
    ? `<video src="clips/${sp.clip}.mp4" poster="${img}" muted playsinline autoplay ${state.tour ? '' : 'loop'} controls controlslist="nodownload noplaybackrate" disablepictureinpicture preload="auto"></video><span class="badge">Video real · sin sonido</span>`
    : `<img class="still" src="${img}" alt="${sp.name}"><span class="badge">Foto real</span>`;
  body.innerHTML = `
    <button type="button" class="back" data-act="close">${I.back} Todos los espacios</button>
    <div class="tags"><span class="tag">${sp.tag}</span><span class="tag ghost">Piso ${sp.floor}</span></div>
    <h2>${sp.name}</h2>
    ${sp.price ? `<span class="price">${sp.price}</span>` : ''}
    <p>${sp.desc}</p>
    <div class="media"><div class="blur" style="background-image:url('${img}')"></div>${media}</div>
    <ul class="facts">${sp.facts.map((f) => `<li>${I.check}<span>${f}</span></li>`).join('')}</ul>
    <div class="actions">
      <a class="btn primary" href="${sp.cta[1]}" target="_blank" rel="noopener">${sp.cta[0]} ${I.arrow}</a>
      ${sp.cta[1] === LINKS.visita ? '' : `<a class="btn ghost" href="${LINKS.visita}" target="_blank" rel="noopener">Agenda tu visita</a>`}
    </div>`;
  panel.querySelector('.pager')?.remove();
  panel.insertAdjacentHTML('beforeend', `
    <nav class="pager" aria-label="Recorrido">
      ${state.tour ? `<button type="button" class="auto" data-act="stop">${I.pause} Recorrido automático · Pausar</button>` : ''}
      <button type="button" class="prev" data-id="${prev.id}" data-nav>${I.back}<span>${prev.short}</span></button>
      <span class="count">${i + 1} / ${n}</span>
      <button type="button" class="next" data-id="${next.id}" data-nav><span>${next.short}</span>${I.arrow}</button>
    </nav>`);
  bar.style.width = `${((i + 1) / n) * 100}%`;
  body.scrollTop = 0;
  clearTimeout(state.timer);
  const video = body.querySelector('video');
  if (video) {
    video.play().catch(() => {});
    video.addEventListener('ended', () => { if (state.tour) state.timer = setTimeout(advance, 700); });
  } else if (state.tour) state.timer = setTimeout(advance, 6000);
}
function advance() {
  const i = TOUR.findIndex((s) => s.id === state.current);
  if (i === TOUR.length - 1) { state.tour = false; renderDetail(TOUR[i]); return; }
  select(TOUR[i + 1].id);
}
function paint() {
  for (const r of Object.values(rooms)) {
    if (!r.floorMat) continue;
    r.goal.set(r.selected ? C.sel : r.hover ? C.hover : r.base.getHex());
    if (r.outline) r.outline.visible = r.selected;
    if (r.tag) { r.tag.el.classList.toggle("on", r.selected); r.tag.el.classList.toggle("hover", r.hover && !r.selected); }
  }
}
function select(id, o = {}) {
  const sp = SPACE[id], room = rooms[id];
  if (!sp || !room) return;
  if (o.manual) state.tour = false;
  state.current = id;
  for (const r of Object.values(rooms)) r.selected = r.id === id;
  paint();
  setView(String(sp.floor), false);
  flyToRoom(room);
  renderDetail(sp);
  history.replaceState(null, '', '#' + id);
}
function closeDetail() {
  clearTimeout(state.timer);
  state.current = null; state.tour = false;
  for (const r of Object.values(rooms)) r.selected = false;
  paint(); renderIntro(); setView('all');
  history.replaceState(null, '', location.pathname + location.search);
}
function setHover(id) {
  for (const r of Object.values(rooms)) r.hover = r.id === id;
  paint();
  canvas.classList.toggle('pointing', !!id);
  body.querySelectorAll('.chip').forEach((c) => c.classList.toggle('hover', c.dataset.id === id));
}

panel.addEventListener('click', (e) => {
  const t = e.target.closest('[data-id],[data-act]');
  if (!t) return;
  if (t.dataset.id) return select(t.dataset.id, { manual: !('nav' in t.dataset) });
  if (t.dataset.act === 'tour') { state.tour = true; select(TOUR[0].id); }
  if (t.dataset.act === 'close') closeDetail();
  if (t.dataset.act === 'stop') { state.tour = false; clearTimeout(state.timer); renderDetail(SPACE[state.current]); }
});
panel.addEventListener('pointerover', (e) => { const c = e.target.closest('.chip'); if (c) setHover(c.dataset.id); });
panel.addEventListener('pointerout', (e) => { if (e.target.closest('.chip')) setHover(null); });
labelsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) select(b.dataset.id, { manual: true }); });
labelsEl.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-id]'); if (b) setHover(b.dataset.id); });
labelsEl.addEventListener('pointerout', (e) => { if (e.target.closest('[data-id]')) setHover(null); });
document.querySelectorAll('.views button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
addEventListener('hashchange', () => { const sp = SPACE[location.hash.slice(1)]; if (sp && sp.id !== state.current) select(sp.id, { manual: true }); });
addEventListener('keydown', (e) => {
  if (!state.current || e.target.closest('input,textarea')) return;
  const i = TOUR.findIndex((s) => s.id === state.current), n = TOUR.length;
  if (e.key === 'ArrowRight') select(TOUR[(i + 1) % n].id);
  if (e.key === 'ArrowLeft') select(TOUR[(i - 1 + n) % n].id);
  if (e.key === 'Escape') closeDetail();
});

// ───────────────────────── Selección sobre la maqueta ─────────────────────────
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(pickables, false)[0]?.object.userData.id || null;
}
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; $('#hint').classList.add('gone'); });
canvas.addEventListener('pointerup', (e) => {
  if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const id = pick(e); if (id) select(id, { manual: true }); }
  down = null;
});
canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) setHover(pick(e)); });
canvas.addEventListener('pointerleave', () => setHover(null));

// ───────────────────────── Bucle ─────────────────────────
function updateLabels() {
  const w = stage.clientWidth, h = stage.clientHeight;
  labelsEl.classList.toggle('compact', camera.position.distanceTo(controls.target) / w > 0.105);
  for (const L of labels) {
    v3.copy(L.local); L.g.localToWorld(v3); v3.project(camera);
    const show = (state.view === 'all' || state.view === String(L.floor)) && v3.z < 1 && Math.abs(v3.x) < 1.15 && Math.abs(v3.y) < 1.15;
    L.el.style.display = show ? '' : 'none';
    if (show) L.el.style.transform = `translate(-50%,-50%) translate(${((v3.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-v3.y * 0.5 + 0.5) * h).toFixed(1)}px)`;
  }
}
function animateCats(now) {
  const t = now / 1000;
  for (const k of cats) {
    const { c } = k, tail = c.userData.tail;
    if (k.walk && !reduced) {
      const a = t * 0.45;
      c.position.x = k.walk[0] + Math.cos(a) * 1.0; c.position.z = k.walk[1] + Math.sin(a) * 0.85;
      c.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
      c.position.y = Math.abs(Math.sin(t * 7)) * 0.015;
    }
    if (tail && !reduced) { if (c.userData.sit) tail.rotation.y = 1.1 + Math.sin(t * 1.6 + c.position.x) * 0.35; else tail.rotation.z = Math.sin(t * 3) * 0.3; }
  }
}
// En una escena ancha los pisos van lado a lado; en una alta, el piso 2 queda detrás del piso 1.
let tall = null;
function place() {
  const t = stage.clientWidth / Math.max(stage.clientHeight, 1) < 1.2;
  if (t === tall) return false;
  tall = t;
  FLOORS[1].home.set(t ? 0 : -14.8, 0, t ? 17 : 0);
  FLOORS[2].home.set(t ? 0 : 14.8, 0, t ? -17 : 0);
  return true;
}
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  if (place() && FLOORS[1].g) {
    arrange(state.view);
    if (state.current) flyToRoom(rooms[state.current]); else flyTo(frame(viewBox(state.view), azimuth(), state.view === 'all' ? 0.8 : 0.9));
  }
}
function tick() {
  requestAnimationFrame(tick);
  const now = performance.now();
  for (let i = tweens.length - 1; i >= 0; i--) {
    const t = tweens[i], k = Math.min(1, (now - t.t0) / t.dur);
    t.update(ease(k));
    if (k === 1) { tweens.splice(i, 1); t.done && t.done(); }
  }
  if (!flight) controls.update();
  for (const r of Object.values(rooms)) if (r.floorMat) r.floorMat.color.lerp(r.goal, 0.18);
  animateCats(now);
  renderer.render(scene, camera);
  updateLabels();
}

// ───────────────────────── Inicio ─────────────────────────
async function main() {
  // El editor abre la maqueta con ?borrador y le pasa el plano tal como está, aunque no se haya guardado.
  let draft = null;
  try { if (new URLSearchParams(location.search).has('borrador')) draft = JSON.parse(sessionStorage.getItem('farmity-plan-borrador')); } catch { /* se usa el plano guardado */ }
  // En el computador donde se edita la planta, la maqueta ofrece ir al editor; publicada o dentro del editor, no.
  const edit = $('#edit'); // la copia que se publica no trae este botón
  if (edit && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && window.top === window) edit.hidden = false;
  try {
    if (draft && Array.isArray(draft.rooms)) loadPlan(draft);
    else {
      const res = await fetch('plan.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(res.status);
      loadPlan(await res.json());
    }
  } catch (err) {
    $('#loader span').textContent = 'No se pudo cargar la planta (plan.json).';
    throw err;
  }
  renderIntro();
  const fonts = Promise.all([document.fonts.load('700 48px Quicksand'), document.fonts.load('italic 700 48px Quicksand'), document.fonts.load('500 48px Quicksand')]);
  await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  const logo = await new THREE.TextureLoader().loadAsync('assets/logo-farmity.png').catch(() => null);
  if (logo) { logo.colorSpace = THREE.SRGBColorSpace; logo.anisotropy = 8; }
  const T = { logo, mural: texMural(), office: texOffice(), granja: texGranja(), art: texArt() };
  place();
  buildFloor(1, T); buildFloor(2, T);
  paint();

  resize();
  new ResizeObserver(resize).observe(stage);
  const start = frame(viewBox('all'), 0.5, 0.8);
  camera.position.copy(start.pos); controls.target.copy(start.target); camera.lookAt(start.target); controls.update();

  // El piso 2 arranca apilado sobre el piso 1 y se despliega a un lado.
  const g2 = FLOORS[2].g, home = FLOORS[2].home.clone(), stacked = FLOORS[1].home.clone().setY(3.6);
  g2.position.copy(stacked);
  tick();
  $('#loader').classList.add('done');
  const deep = SPACE[location.hash.slice(1)];
  setTimeout(() => {
    if (state.view !== 'all' || state.current) { g2.position.copy(home); arrange(state.view); return; }
    FLOORS[2].move = tween(1700, (k) => { g2.position.lerpVectors(stacked, home, k); g2.position.y += Math.sin(k * Math.PI) * 1.2; },
      () => { if (deep) select(deep.id, { manual: true }); });
  }, reduced ? 0 : 650);
  setTimeout(() => $('#hint').classList.add('gone'), 9000);
  // Para controlar el recorrido desde la página que lo aloje: farmityTour.select('podcast'), farmityTour.setView(2)…
  window.farmityTour = { select: (id) => select(id, { manual: true }), setView, close: closeDetail, camera, controls };
}
main();
