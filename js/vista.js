// Pictures for "Which view is this map?": three stills of the real hill, and the piece of topo map. Drawn once a round. The choosing and marking is in whichview.js.
// For "Say it over the radio" (radio.js): what you can see from your stop, and where Robin is.
// And for "Where are you on the map?" (whereami.js): the whole way round in one long picture, and a wide stretch of map.
import * as T from '../vendor/three.min.js';
import { clamp, smooth } from './terrain.js';
import { FT, band, datum } from './plan.js';
import { slopes, squares } from './turnback.js';
import { BANDS } from './settings.js';
import { Scope, tree } from './scope.js';
import { EYE, NAMES as SHAPES, SIZE, WIDE } from './whichview.js';
import { NAMES as THINGS, SIZE as SPAN } from './radio.js';
import { LETTERS, NAMES as BITS, SIZE as SQUARE } from './whichtrack.js';
import { PARTS } from './sketch.js';
import { CELL as TEN, LETTERS as SPOTS, SIDE, VIEW, shade } from './sunup.js';
const NAMES = { ...SHAPES, ...THINGS }, CELL = 5, FAR = 25, OUT = 450, INK = '#14202e', ROPE = '#f4c430', SUN = [-0.62, 0.58, 0.53], TREES = 14000, R = 560, HIGH = 0.95, TURN = Math.PI * 2;
// Grid lines: close together on the survey, wide apart past its edge
const lines = (lo, hi) => { const a = []; for (let v = lo - OUT; v < lo; v += FAR) a.push(v); for (let v = lo; v < hi; v += CELL) a.push(v); for (let v = hi; v <= hi + OUT; v += FAR) a.push(v); return a; };
export class Vista {
  // `rock` draws the steepest ground as bare rock, for when a cliff is the thing to see
  constructor(gl, t, rock = false) {
    this.rock = rock; this.gl = gl; this.t = t; this.scene = new T.Scene(); this.haze = new T.Color(0xc3d3ea); this.scene.background = this.haze; this.scene.fog = new T.Fog(this.haze, 350, 2600); this.cam = new T.PerspectiveCamera(30, 1, 0.5, 5000); this.cam.rotation.order = 'YXZ'; this.sky(); this.ground(); this.trees();
  }
  sky() {
    const g = this.dome = new T.SphereGeometry(4000, 24, 12), p = g.attributes.position, c = new Float32Array(p.count * 3), hi = new T.Color(0x4f83cc), k = new T.Color(); for (let i = 0; i < p.count; i++) { k.copy(this.haze).lerp(hi, smooth(0.02, 0.5, p.getY(i) / 4000)); c.set([k.r, k.g, k.b], i * 3); }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); this.dome = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); this.dome.renderOrder = -2; this.scene.add(this.dome);
  }
  // Low light from one side, with hollows a little darker and rolls a little lighter, so the shape shows on every face
  ground() {
    const t = this.t, X = lines(-t.half, t.half), Z = lines(0, t.length), nx = X.length, nz = Z.length, P = new Float32Array(nx * nz * 3), C = new Float32Array(P.length), I = new Uint32Array((nx - 1) * (nz - 1) * 6), lo = new T.Color(0x6f8cc6), hi = new T.Color(0xfaf9f4), stone = new T.Color(0x5d5a63), k = new T.Color(); let i = 0, n = 0;
    for (const z of Z) for (const x of X) {
      const over = Math.max(0, Math.abs(x) - t.half, -z, z - t.length), g = t.grad(x, z), l = 1 / Math.hypot(1, g.x, g.z), s = (-g.x * SUN[0] + SUN[1] - g.z * SUN[2]) * l; P.set([x, t.height(x, z) - over * 0.2, z], i * 3); const bow = over ? 0 : clamp((t.height(x + 15, z) + t.height(x - 15, z) + t.height(x, z + 15) + t.height(x, z - 15) - t.height(x, z) * 4) / 9, -1, 1); k.copy(lo).lerp(hi, clamp(smooth(0, 1.15, s) - bow * 0.3, 0, 1)); if (this.rock && !over) k.lerp(stone, smooth(42, 49, t.slopeOf(g)) * (0.72 + 0.28 * Math.sin(x * 0.9 + t.height(x, z) * 1.3))); if (over) k.lerp(this.haze, smooth(0, 300, over) * 0.8); C.set([k.r, k.g, k.b], i * 3); i++;
    }
    for (let j = 0; j < nz - 1; j++) for (let q = 0; q < nx - 1; q++) { const a = j * nx + q; I.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], n); n += 6; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1)); this.scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true })));
  }
  trees() {
    const t = this.t, list = []; for (let i = Math.floor(-t.half / 48); i <= t.half / 48; i++) for (let j = 0; j <= t.length / 48; j++) for (const k of t.tile(i, j)) if (!k.rock) list.push(k); list.sort((p, q) => q.h - p.h); list.length = Math.min(list.length, TREES);
    const m = new T.InstancedMesh(tree(), new T.MeshBasicMaterial({ vertexColors: true }), list.length), M = new T.Matrix4(); m.frustumCulled = false; list.forEach((k, i) => m.setMatrixAt(i, M.makeScale(k.h, k.h, k.h).setPosition(k.x, k.y - 0.5, k.z))); this.scene.add(m);
  }
  // A still from where you stand, w by h, and where in it the thing to notice ended up. The camera tips part of the way with the ground, so uphill still looks uphill
  shot(v, w, h) {
    const { gl, cam, t } = this, ratio = gl.getPixelRatio(), y = t.height(v.x, v.z) + EYE, c = document.createElement('canvas'); c.width = w; c.height = h; gl.setPixelRatio(1); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = 2 * Math.atan(Math.tan((v.wide || WIDE) / 360 * Math.PI) / (v.wide ? Math.max(1, cam.aspect) : cam.aspect)) * 180 / Math.PI; cam.updateProjectionMatrix();
    const up = Math.atan2(t.height(v.tell.x, v.tell.z) - y, v.tell.d) * 180 / Math.PI, room = cam.fov / 2 - 8, tip = clamp(clamp(v.pitch * 0.62, -24, 24), up - room, up + room); cam.position.set(v.x, y, v.z); this.dome.position.copy(cam.position); cam.rotation.set(tip * Math.PI / 180, v.yaw + Math.PI, 0); cam.updateMatrixWorld(); gl.render(this.scene, cam); c.getContext('2d').drawImage(gl.domElement, 0, 0, w, h); gl.setPixelRatio(ratio);
    const p = new T.Vector3(v.tell.x, t.height(v.tell.x, v.tell.z) + 1, v.tell.z).project(cam); return { c, at: { x: (p.x + 1) / 2, y: (1 - p.y) / 2 } };
  }
  // Everything you can see from one spot, all the way round, on one long strip: R pixels a radian, with the eye level half way down. Six level pictures, bent to fit a column at a time
  pano(v) {
    const { gl, cam, t } = this, ratio = gl.getPixelRatio(), W = Math.round(R * Math.PI / 3), h = Math.round(R * HIGH * 2), fw = Math.ceil(R * Math.tan(Math.PI / 6) * 2), fh = Math.ceil(h / Math.cos(Math.PI / 6)), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W * 6; c.height = h;
    gl.setPixelRatio(1); gl.setSize(fw, fh, false); cam.aspect = fw / fh; cam.fov = 2 * Math.atan(fh / fw * Math.tan(Math.PI / 6)) * 180 / Math.PI; cam.updateProjectionMatrix(); cam.position.set(v.x, t.height(v.x, v.z) + EYE, v.z); this.dome.position.copy(cam.position);
    for (let f = 0; f < 6; f++) {
      cam.rotation.set(0, Math.PI - (f + 0.5) * Math.PI / 3, 0); cam.updateMatrixWorld(); gl.render(this.scene, cam);
      for (let x = 0; x < W; x += 3) { const n = Math.min(3, W - x), a = (x + n / 2) / W * Math.PI / 3 - Math.PI / 6, tall = h / Math.cos(a), wide = n / Math.cos(a) ** 2; g.drawImage(gl.domElement, Math.max(0, fw / 2 + Math.tan(a) * fw / 2 / Math.tan(Math.PI / 6) - wide / 2), (fh - tall) / 2, wide, tall, f * W + x, 0, n, h); }
    } gl.setPixelRatio(ratio); return c;
  }
  // Things on the hill, made up by the game: a drift lip and slide debris as the binoculars draw them, and two skiers with the track they are leaving
  put(q, r, to) {
    if (q.kind === 'lip' || q.kind === 'debris') Scope.prototype[q.kind].call(this, q, r); if (q.kind !== 'people') return; const t = this.t, L = Math.hypot(to.x, to.z), ux = to.x / L, uz = to.z / L, P = [], idx = [];
    for (let i = 0; i < 30; i++) { const s = 4 - i * 3, w = Math.sin(i * 0.5) * 2; for (const o of [-0.5, 0.5]) { const x = q.x + ux * s - uz * (w + o), z = q.z + uz * s + ux * (w + o); P.push(x, t.height(x, z) + 0.4, z); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } } this.add(P, idx, 0x6f8cc6);
    for (const [s, c] of [[3, 0xd8432a], [-7, 0x23406f]]) { const x = q.x + ux * s, z = q.z + uz * s, y = t.height(x, z), bit = (g, col, up) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col })); m.position.set(x, y + up, z); this.scene.add(m); return m; }; bit(new T.CylinderGeometry(0.42, 0.5, 1.2, 8), 0x14202e, 0.7); bit(new T.CylinderGeometry(0.62, 0.55, 1.3, 8), c, 1.8); bit(new T.SphereGeometry(0.46, 10, 8), 0xf5f1e6, 2.8); bit(new T.BoxGeometry(0.5, 0.15, 3.4), 0x14202e, 0.3).rotation.y = Math.atan2(ux, uz); }
  }
  add(...a) { return Scope.prototype.add.apply(this, a); }
  pin() {}
  free() { this.scene.traverse(k => { k.geometry?.dispose(); k.material?.dispose(); if (k.isInstancedMesh) k.dispose(); }); }
}
const word = (g, s, x, y, size, a = 'center') => { g.font = `800 ${size}px "Barlow Condensed",sans-serif`; g.textAlign = a; g.lineJoin = 'round'; g.lineWidth = size * 0.34; g.strokeStyle = '#f3f7ff'; g.strokeText(s, x, y); g.fillStyle = INK; g.fillText(s, x, y); };
// A ring with its name beside it, in the picture or on the map. The name goes wherever it fits
function mark(g, x, y, kind, w, h, s) {
  const r = 17 * s; x = clamp(x, r + 4, w - r - 4); y = clamp(y, r + 4, h - r - 4); g.beginPath(); g.ellipse(x, y, r * 1.25, r, 0, 0, 7); for (const [c, l] of [[INK, 8], [ROPE, 4]]) { g.strokeStyle = c; g.lineWidth = l * s; g.stroke(); } word(g, NAMES[kind], x, y - r - 9 * s > 46 * s ? y - r - 9 * s : y + r + 24 * s, 22 * s);
}
// The picture on its button. `tell` rings what gives it away, and a number is how big to draw the ring
export function drawView(c, shot, v, tell) { const w = c.width = shot.c.width, h = c.height = shot.c.height, g = c.getContext('2d'); g.drawImage(shot.c, 0, 0); if (tell) mark(g, shot.at.x * w, shot.at.y * h, v.tell.kind, w, h, typeof tell === 'number' ? tell : w / (w > 800 ? 640 : 370)); }
// Trees and 40 ft lines for a square of ground, w pixels wide. Gives back where the thick lines run, by height
function topo(g, t, o, size, w, S = size > 500 ? 5 : 4, every = 40) {
  const n = Math.round(size / S), k = w / size, D = datum(t), step = every / FT, H = [], small = size > 500, X = x => (x - o.x) * k, Z = z => (z - o.z) * k, thin = new Path2D(), bold = new Path2D(), tags = new Map(), px = S * k; g.lineCap = g.lineJoin = 'round';
  g.fillStyle = '#eef3fc'; g.fillRect(0, 0, w, w); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) H.push(t.height(o.x + i * S, o.z + j * S)); g.fillStyle = small ? '#2f5a504d' : '#2f5a5066';
  for (let i = -1; i <= size / 48 + 1; i++) for (let j = -1; j <= size / 48 + 1; j++) for (const e of t.tile(Math.floor(o.x / 48) + i, Math.floor(o.z / 48) + j)) { g.beginPath(); g.arc(X(e.x), Z(e.z), (1 + e.h * 0.06) * k, 0, 7); g.fill(); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const at = j * (n + 1) + i, a = H[at], b = H[at + 1], e = H[at + n + 1], f = H[at + n + 2], lo = Math.ceil((Math.min(a, b, e, f) - D.h) / step), hi = Math.floor((Math.max(a, b, e, f) - D.h) / step);
    for (let m = lo; m <= hi; m++) {
      const y = D.h + m * step, P = [], cut = (u, s, x0, z0, x1, z1) => { if ((u < y) !== (s < y)) { const r = (y - u) / (s - u); P.push([(i + x0 + (x1 - x0) * r) * px, (j + z0 + (z1 - z0) * r) * px]); } }; cut(a, b, 0, 0, 1, 0); cut(b, f, 1, 0, 1, 1); cut(e, f, 0, 1, 1, 1); cut(a, e, 0, 0, 0, 1);
      const path = m % 5 ? thin : bold; for (let s = 0; s + 1 < P.length; s += 2) { path.moveTo(...P[s]); path.lineTo(...P[s + 1]); } if (m % 5 === 0 && P.length) { const ft = Math.round(D.ft + m * every); if (!tags.has(ft)) tags.set(ft, []); tags.get(ft).push(P[0]); }
    }
  }
  g.strokeStyle = '#4b3c33'; g.globalAlpha = 0.6; g.lineWidth = small ? 0.8 : 1; g.stroke(thin); g.globalAlpha = 0.9; g.lineWidth = small ? 1.7 : 2; g.stroke(bold); g.globalAlpha = 1; return tags;
}
// A height on each thick line, near `at` across the map, wherever ok() says there is room, and clear of each other
function heights(g, tags, w, at, ok) {
  const put = []; for (const [ft, P] of [...tags].sort((p, q) => p[0] - q[0])) { const free = P.filter(([u, s]) => u > 24 && u < w - 24 && s > 16 && s < w - 12 && ok(u, s) && put.every(q => Math.hypot(q[0] - u, q[1] - s) > 44)); if (!free.length) continue; const p = free.reduce((b, e) => (Math.abs(e[0] - at) < Math.abs(b[0] - at) ? e : b)); put.push(p); word(g, ft.toLocaleString('en-US'), p[0], p[1] + 5, 14); }
}
// A dot and an arrow: somebody standing there, looking that way
function stand(g, x, z, a, col, s = 1) {
  g.save(); g.translate(x, z); g.scale(s, s); g.rotate(a); for (const [c, l] of [['#fff', 11], [INK, 6]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(0, 0); g.lineTo(44, 0); g.stroke(); } g.beginPath(); g.moveTo(64, 0); g.lineTo(42, -13); g.lineTo(42, 13); g.closePath(); g.fillStyle = INK; g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.fill();
  g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fillStyle = col; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.restore();
}
// The piece of topo map, up the hill at the top like the plan map, 40 ft between lines
export function drawPatch(c, t, q, tell) {
  const v = q.views[q.right], o = q.patch, w = c.clientWidth || 300, d = Math.min(devicePixelRatio || 1, 2), k = w / SIZE, g = c.getContext('2d'), X = x => (x - o.x) * k, Z = z => (z - o.z) * k; c.width = c.height = Math.round(w * d); g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = g.lineJoin = 'round';
  const tags = topo(g, t, o, SIZE, w);
  // The way you look, as a wedge, then the arrow and the dot
  const x = X(v.x), z = Z(v.z), sx = Math.sin(v.yaw), sz = Math.cos(v.yaw), a = Math.atan2(sz, sx), half = WIDE / 360 * Math.PI, L = 175 * k; g.beginPath(); g.moveTo(x, z); g.arc(x, z, L, a - half, a + half); g.closePath(); g.fillStyle = '#f4c43038'; g.fill(); g.strokeStyle = '#8a6a06'; g.lineWidth = 1.6; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
  // A height on each thick line, clear of the dot, the arrow and each other
  heights(g, tags, w, w * 0.2, (u, s) => Math.hypot(u - x, s - z) > 40 && Math.hypot(u - x - sx * 45, s - z - sz * 45) > 38 && !(tell && Math.hypot(u - X(v.tell.x), s - Z(v.tell.z)) < 58));
  stand(g, x, z, a, '#d8432a'); if (tell) mark(g, X(v.tell.x), Z(v.tell.z), v.tell.kind, w, w, 0.95);
}
// The view out of the strip, turned to face `yaw` and tipped part of the way with the ground, like the stills. `tell` is { tell, pitch } to ring
export function drawAround(c, strip, yaw, pitch, wide, tell) {
  const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth || 360, h = c.clientHeight || 220, g = c.getContext('2d'), k = w / (wide * Math.PI / 180), z = k / R, len = TURN * k, eye = h / 2 + Math.tan(pitch * Math.PI / 180) * k; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } g.setTransform(d, 0, 0, d, 0, 0);
  const wrap = a => ((a % TURN) + TURN) % TURN, left = wrap(-yaw) * k - w / 2, top = eye - strip.height / 2 * z; g.fillStyle = '#c3d3ea'; g.fillRect(0, 0, w, h); for (const n of [-1, 0, 1]) { const x = n * len - left; if (x < w && x + len > 0) g.drawImage(strip, x, top, len, strip.height * z); }
  if (tell) { const off = Math.atan2(Math.sin(yaw - tell.yaw), Math.cos(yaw - tell.yaw)), x = w / 2 + off * k, y = eye - tell.rise * k; if (x > -10 && x < w + 10) mark(g, x, y, tell.kind, w, h, 1); }
}
// The wide stretch of map, once a round. drawSelf() lays the marks on a copy of it
export function drawStretch(t, o, size, w) {
  const d = Math.min(devicePixelRatio || 1, 2), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = Math.round(w * d); g.setTransform(d, 0, 0, d, 0, 0); heights(g, topo(g, t, o, size, w), w, w * 0.16, () => true); c.wide = w; return c;
}
// `mine` is the player's dot and arrow, `real` where they were and which way they looked, with the line between
export function drawSelf(c, base, o, size, mine, real, tell) {
  const w = base.wide, g = c.getContext('2d'), d = base.width / w, k = w / size, X = x => (x - o.x) * k, Z = z => (z - o.z) * k, a = yaw => Math.atan2(Math.cos(yaw), Math.sin(yaw)); c.width = c.height = base.width; g.drawImage(base, 0, 0); g.setTransform(d, 0, 0, d, 0, 0);
  if (mine && real) { g.setLineDash([3, 7]); g.lineCap = 'round'; for (const [col, l] of [['#fff', 7], [INK, 3]]) { g.strokeStyle = col; g.lineWidth = l; g.beginPath(); g.moveTo(X(mine.x), Z(mine.z)); g.lineTo(X(real.x), Z(real.z)); g.stroke(); } g.setLineDash([]); }
  if (tell) mark(g, X(tell.x), Z(tell.z), tell.kind, w, w, 0.85); if (mine) stand(g, X(mine.x), Z(mine.z), a(mine.yaw), ROPE, 0.8); if (real) stand(g, X(real.x), Z(real.z), a(real.yaw), '#d8432a', 0.8);
}
// Turn around here? The track behind you, the two ways on, and how steep it is. `said` adds stripes on what the map calls suspect. The ground is drawn once a round and kept in `q.base`
let hatch = null; const striped = g => hatch ||= (() => { const c = document.createElement('canvas'), h = c.getContext('2d'); c.width = c.height = 14; h.strokeStyle = INK; h.lineWidth = 3; for (const o of [-14, 0, 14]) { h.beginPath(); h.moveTo(o - 2, 16); h.lineTo(o + 16, -2); h.stroke(); } return g.createPattern(c, 'repeat'); })();
export function drawTurn(c, t, q, said, alt = false) {
  const w = Math.round(c.clientWidth || 340), d = Math.min(devicePixelRatio || 1, 2), k = w / q.size, g = c.getContext('2d'), o = q.patch, X = x => (x - o.x) * k, Z = z => (z - o.z) * k, s = clamp(w / 380, 0.8, 1.15), px = Math.round(w * d), col = alt ? BANDS.alt : BANDS.stock;
  const tiles = (g, list, f) => { for (const p of list) { const l = Math.round(X(p.x - 5) * d) / d, u = Math.round(Z(p.z - 5) * d) / d; g.fillStyle = f(p); g.fillRect(l, u, Math.round(X(p.x + 5) * d) / d - l, Math.round(Z(p.z + 5) * d) / d - u); } };
  if (q.base?.width !== px || q.base.alt !== alt) { const b = q.base = document.createElement('canvas'), h = b.getContext('2d'); b.width = b.height = px; b.alt = alt; h.setTransform(d, 0, 0, d, 0, 0); const tags = topo(h, t, o, q.size, w), all = [...q.ahead.pts, ...q.gentle.pts]; h.globalAlpha = 0.5; h.globalCompositeOperation = 'multiply'; tiles(h, slopes(t, q), p => col[band(p.v)]); h.globalAlpha = 1; h.globalCompositeOperation = 'source-over'; heights(h, tags, w, w * 0.12, (u, v) => all.every(p => Math.hypot(u - X(p.x), v - Z(p.z)) > 26) && Math.hypot(u - X(q.here.x), v - Z(q.here.z) - 26 * s) > 48 && Math.hypot(u - X(all.at(-1).x) - 30 * s, v - Z(all.at(-1).z)) > 48 && !(u > w - 74 * s && v > w - 76 * s)); }
  c.width = c.height = px; g.drawImage(q.base, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = g.lineJoin = 'round'; if (said) { g.globalAlpha = 0.85; tiles(g, q.bad ||= squares(t, q), () => striped(g)); g.globalAlpha = 1; }
  const line = (pts, c2, dash = []) => { for (const [color, l] of [[INK, 8], [c2, 4.5]]) { g.setLineDash(color === INK ? [] : dash); g.strokeStyle = color; g.lineWidth = l * s; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p.x), Z(p.z))); g.stroke(); } g.setLineDash([]); };
  line(q.past, '#fff'); line(q.gentle.pts, '#6fb0ff'); line(q.ahead.pts, ROPE); const top = q.ahead.pts.at(-1), x = X(top.x), z = Z(top.z); g.fillStyle = '#d8432a'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x, z); g.lineTo(x, z - 24 * s); g.lineTo(x + 17 * s, z - 17 * s); g.lineTo(x, z - 10 * s); g.fill(); g.stroke(); word(g, 'Top', x + (x > w - 60 ? -10 : 22) * s, z + 2, 17 * s, x > w - 60 ? 'right' : 'left');
  const me = q.here; g.beginPath(); g.arc(X(me.x), Z(me.z), 9 * s, 0, 7); g.fillStyle = '#d8432a'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); word(g, 'You', clamp(X(me.x), 24, w - 24), clamp(Z(me.z) + 28 * s, 20, w - 6), 20 * s);
  // Which way the wind blew, when somebody measured or forecast it
  if (t.dayInfo.windBy !== 'guess') { const L = Math.hypot(t.wind.x, t.wind.z), cx = w - 34 * s, cy = w - 38 * s; g.save(); g.fillStyle = '#ffffffe8'; g.beginPath(); g.arc(cx, cy, 27 * s, 0, 7); g.fill(); g.translate(cx, cy - 5 * s); g.rotate(Math.atan2(t.wind.z / L, t.wind.x / L)); g.strokeStyle = g.fillStyle = INK; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(-15 * s, 0); g.lineTo(6 * s, 0); g.stroke(); g.beginPath(); g.moveTo(17 * s, 0); g.lineTo(4 * s, -8 * s); g.lineTo(4 * s, 8 * s); g.fill(); g.restore(); g.font = `700 ${13 * s}px "Barlow Condensed",sans-serif`; g.textAlign = 'center'; g.fillStyle = INK; g.fillText('Wind', cx, cy + 20 * s); }
}
// For the radio: you, Robin facing you, the thing you can see, and where Robin goes with what you said
export function drawRadio(c, t, q, ways = []) {
  const w = c.clientWidth || 300, d = Math.min(devicePixelRatio || 1, 2), k = w / SPAN, g = c.getContext('2d'), o = q.patch, X = x => (x - o.x) * k, Z = z => (z - o.z) * k, s = Math.min(1, Math.max(0.72, w / 330)); c.width = c.height = Math.round(w * d); g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = g.lineJoin = 'round'; const tags = topo(g, t, o, SPAN, w), dots = [q.me, q.pal, q.tell];
  heights(g, tags, w, w * 0.14, (u, v) => dots.every(p => Math.hypot(u - X(p.x), v - Z(p.z)) > 46 * s));
  for (const { pts, end } of ways) {
    const line = () => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p.x), Z(p.z))); g.stroke(); }, e = pts.at(-1), x = X(e.x), z = Z(e.z), r = 8 * s; g.setLineDash(end === 'there' ? [] : [7, 7]); for (const [col, l] of [['#fff', 8], ['#1f6fd1', 4.5]]) { g.strokeStyle = col; g.lineWidth = l * s; line(); } g.setLineDash([]);
    if (end === 'stop') for (const [col, l] of [['#fff', 9], ['#d8432a', 5]]) { g.strokeStyle = col; g.lineWidth = l * s; g.beginPath(); g.moveTo(x - r, z - r); g.lineTo(x + r, z + r); g.moveTo(x + r, z - r); g.lineTo(x - r, z + r); g.stroke(); } if (end === 'ask') word(g, '?', x, z + 9 * s, 28 * s);
  }
  mark(g, X(q.tell.x), Z(q.tell.z), q.tell.kind, w, w, s * 0.82); stand(g, X(q.pal.x), Z(q.pal.z), Math.atan2(q.me.z - q.pal.z, q.me.x - q.pal.x), '#1f6fd1', 0.62 * s); stand(g, X(q.me.x), Z(q.me.z), Math.atan2(Math.cos(q.me.yaw), Math.sin(q.me.yaw)), '#d8432a', 0.62 * s);
  // Names go on the far side from the arrows, and off the edge of nothing
  for (const [n, p, up] of [['Robin', q.pal, -1], ['You', q.me, 1]]) word(g, n, clamp(X(p.x), 26, w - 26), clamp(Z(p.z) + (up < 0 ? -14 : 27) * s, 18, w - 6), 20 * s);
}
// When does it turn to corn? A ring on the slope and which way north is. `said` adds the way it faces
export function drawFacing(c, t, q, said) {
  const w = c.clientWidth || 300, d = Math.min(devicePixelRatio || 1, 2), k = w / SPAN, g = c.getContext('2d'), o = q.patch, x = (q.x - o.x) * k, z = (q.z - o.z) * k, s = clamp(w / 340, 0.75, 1.15), nx = w - 32 * s, nz = 32 * s; c.width = c.height = Math.round(w * d); g.setTransform(d, 0, 0, d, 0, 0);
  heights(g, topo(g, t, o, SPAN, w), w, w * 0.14, (u, v) => Math.hypot(u - x, v - z) > (said ? 84 : 52) * s && Math.hypot(u - nx, v - nz) > 62 * s); g.lineCap = g.lineJoin = 'round';
  if (said) stand(g, x, z, Math.atan2(q.down.z, q.down.x), ROPE, s); g.beginPath(); g.arc(x, z, 24 * s, 0, 7); for (const [col, l] of [[INK, 9], [ROPE, 5]]) { g.strokeStyle = col; g.lineWidth = l * s; g.stroke(); }
  g.fillStyle = '#ffffffe8'; g.beginPath(); g.arc(nx, nz, 27 * s, 0, 7); g.fill(); g.save(); g.translate(nx, nz); g.rotate(Math.atan2(q.north.x, -q.north.z)); g.fillStyle = INK; g.beginPath(); g.moveTo(0, -23 * s); g.lineTo(8 * s, -5 * s); g.lineTo(-8 * s, -5 * s); g.fill(); g.font = `800 ${19 * s}px "Barlow Condensed",sans-serif`; g.textAlign = 'center'; g.fillText('N', 0, 14 * s); g.restore();
}
// Count heads: Robin's line down to you, dashed where you can't see it, the ring where you last did, and another place to look from. `said` adds the way that helps
export function drawHeads(c, t, q, said) {
  const w = c.clientWidth || 340, d = Math.min(devicePixelRatio || 1, 2), k = w / q.size, g = c.getContext('2d'), o = q.patch, X = x => (x - o.x) * k, Z = z => (z - o.z) * k, s = clamp(w / 380, 0.8, 1.2); c.width = c.height = Math.round(w * d); g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = g.lineJoin = 'round';
  const tags = topo(g, t, o, q.size, w), { dots, seen, me, look, last } = q, spots = [...dots, look]; heights(g, tags, w, w * 0.12, (u, v) => spots.every(p => Math.hypot(u - X(p.x), v - Z(p.z)) > 34 * s) && [last, look].every(p => Math.abs(v - Z(p.z)) > 22 * s || Math.abs(u - X(p.x)) > 112 * s));
  const go = (pts, col, l, dash = []) => { g.setLineDash(dash); g.strokeStyle = col; g.lineWidth = l * s; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p.x), Z(p.z))); g.stroke(); g.setLineDash([]); };
  // Runs of the line that look the same: in view, hidden, or, once you've answered, in view from the blue spot
  const kind = i => (seen[i] ? 'in' : said && q.kind === 'move' && look.seen[i] ? 'blue' : 'out'); for (let a = 0; a < dots.length - 1;) { let b = a + 1; while (b < dots.length - 1 && kind(b) === kind(a)) b++; const pts = dots.slice(a, b + 1), how = kind(a); if (how === 'out') { go(pts, '#fff', 8); go(pts, INK, 3.5, [2 * s, 8 * s]); } else { go(pts, INK, 8); go(pts, how === 'in' ? ROPE : '#6fb0ff', 4.5); } a = b; }
  if (said && q.kind === 'move') for (const [col, l] of [['#fff', 8], ['#1f6fd1', 4.5]]) go([me, look], col, l, [9 * s, 9 * s]); if (said && q.kind === 'back') { const off = dots.slice(q.at).map(p => ({ x: p.x + 9 * s / k, z: p.z })); for (const [col, l] of [['#fff', 8], ['#1f6fd1', 4.5]]) go(off, col, l, [9 * s, 9 * s]); }
  const ring = (p, r, fill, line) => { g.beginPath(); g.arc(X(p.x), Z(p.z), r * s, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } g.strokeStyle = line; g.lineWidth = 3 * s; g.stroke(); }; ring(last, 14, null, '#fff'); ring(last, 11, null, '#d8432a'); ring(look, 9, '#1f6fd1', '#fff'); ring(me, 9, '#d8432a', '#fff');
  // Each name goes beside its mark, on the side with room and away from the line
  const side = p => { if (p === look && X(p.x) > 90 * s && X(p.x) < w - 90 * s) return p.x > me.x ? 1 : -1; if (p === look) return X(p.x) < w / 2 ? 1 : -1; const at = X(p.x), mean = dots.reduce((n, v) => n + (Math.abs(v.z - p.z) < 40 ? Math.sign(v.x - p.x) : 0), 0); return at < 100 * s ? 1 : at > w - 100 * s ? -1 : mean > 0 ? -1 : 1; }; for (const [n, p] of [['Last seen', last], ['Blue spot', look]]) { const e = side(p); word(g, n, X(p.x) + e * 21 * s, Z(p.z) + 6 * s, 18 * s, e > 0 ? 'left' : 'right'); } { const under = Math.abs(look.z - me.z) * k < 46 * s && look.z > me.z && Math.abs(look.x - me.x) * k < 130 * s, e = look.x > me.x ? -1 : 1; if (under && X(me.x) + e * 60 * s > 0 && X(me.x) + e * 60 * s < w) word(g, 'You', X(me.x) + e * 18 * s, Z(me.z) + 7 * s, 20 * s, e > 0 ? 'left' : 'right'); else word(g, 'You', clamp(X(me.x), 24, w - 24), clamp(Z(me.z) + (under ? -18 : 28) * s, 20, w - 6), 20 * s); }
}
// For "Which track is this profile?" (whichtrack.js): three ways up on one piece of map. Letters at the bottom of each, an arrow at the top. `pick` is null until the answer is in
export const TINTS = ['#c8321f', '#1a57b8', '#6b2c91'];
export function drawTracks(c, t, q, pick = null) {
  const w = c.clientWidth || 340, d = Math.min(devicePixelRatio || 1, 2), k = w / SQUARE, g = c.getContext('2d'), o = q.patch, X = p => (p.x - o.x) * k, Z = p => (p.z - o.z) * k, said = pick != null, s = clamp(w / 420, 0.85, 1.15); c.width = c.height = Math.round(w * d); g.setTransform(d, 0, 0, d, 0, 0);
  const dots = q.tracks.flatMap(a => a.S.filter((_, i) => i % 4 === 0)); heights(g, topo(g, t, o, SQUARE, w), w, w * 0.12, (u, y) => dots.every(p => Math.hypot(X(p) - u, Z(p) - y) > 27)); g.lineCap = g.lineJoin = 'round';
  const line = (S, col, l) => { g.beginPath(); S.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p), Z(p))); g.strokeStyle = col; g.lineWidth = l * s; g.stroke(); }, order = q.tracks.map((_, i) => i).sort((a, b) => (a === q.right) - (b === q.right));
  for (const i of order) {
    const a = q.tracks[i], S = a.S, e = S.at(-1), b = S.at(-5), turn = Math.atan2(Z(e) - Z(b), X(e) - X(b)); g.globalAlpha = said && i !== q.right && i !== pick ? 0.35 : 1; if (said && i === q.right) { const cut = S.slice(a.tell.from, a.tell.to + 1); line(cut, INK, 20); line(cut, ROPE, 16); }
    line(S, '#fff', 8); line(S, TINTS[i], 4.5); g.save(); g.translate(X(e), Z(e)); g.rotate(turn); g.beginPath(); g.moveTo(12 * s, 0); g.lineTo(-5 * s, -9 * s); g.lineTo(-5 * s, 9 * s); g.closePath(); g.strokeStyle = '#fff'; g.lineWidth = 5 * s; g.stroke(); g.fillStyle = TINTS[i]; g.fill(); g.restore();
    g.beginPath(); g.arc(X(S[0]), Z(S[0]), 14 * s, 0, 7); g.fillStyle = TINTS[i]; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3 * s; g.stroke(); g.font = `400 ${17 * s}px "Bagel Fat One",sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(LETTERS[i], X(S[0]), Z(S[0]) + 6 * s); g.globalAlpha = 1;
  }
}
// The climb from the side. A line across every 40 ft, like the lines on the map. After the answer, the stretch that gave it away, and your own pick in dashes when it was another one
export function drawClimb(c, q, pick = null) {
  const w = c.clientWidth || 340, h = c.clientHeight || 150, d = Math.min(devicePixelRatio || 1, 2), g = c.getContext('2d'), a = q.tracks[q.right], b = pick != null && pick !== q.right ? q.tracks[pick] : null, far = Math.max(a.len, b?.len || 0), high = Math.max(a.gain, b?.gain || 0) * 1.12, L = 46, B = 25, X = m => L + m / far * (w - L - 14), Y = m => h - B - m / high * (h - B - 10); c.width = Math.round(w * d); c.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0); g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  g.font = '600 15px "Barlow Condensed",sans-serif'; for (let n = 0; n * 40 / FT < high; n++) { const y = Y(n * 40 / FT), big = n % 5 === 0; g.beginPath(); g.moveTo(L, y); g.lineTo(w - 14, y); g.strokeStyle = '#4b3c33'; g.globalAlpha = big ? 0.55 : 0.2; g.lineWidth = big ? 1.4 : 1; g.stroke(); g.globalAlpha = 1; if (big || high * FT <= 200 && (n + 1) * 40 / FT >= high) { g.fillStyle = INK; g.textAlign = 'right'; g.fillText(n ? `+${n * 40} ft` : 'Start', L - 6, y + 5); } }
  const gap = far * FT > 1400 ? 500 : 250; g.textAlign = 'center'; for (let f = gap; X(f / FT) < w - 34; f += gap) { g.fillStyle = INK; g.fillText(`${f.toLocaleString('en-US')} ft`, X(f / FT), h - 7); g.fillRect(X(f / FT) - 0.5, h - B, 1, 5); }
  const path = (S, shut) => { g.beginPath(); S.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p.d), Y(p.h))); if (shut) { g.lineTo(X(S.at(-1).d), Y(0)); g.lineTo(X(S[0].d), Y(0)); g.closePath(); } }; if (pick != null) { g.fillStyle = '#f4c43066'; g.fillRect(X(a.S[a.tell.from].d), 0, X(a.S[a.tell.to].d) - X(a.S[a.tell.from].d), h - B); } path(a.S, true); g.fillStyle = '#c9d9f3'; g.fill();
  if (pick != null) { path(a.S.slice(a.tell.from, a.tell.to + 1), true); g.fillStyle = ROPE; g.fill(); } path(a.S); g.strokeStyle = pick == null ? INK : TINTS[q.right]; g.lineWidth = 4; g.stroke();
  if (b) { path(b.S); g.setLineDash([7, 7]); g.strokeStyle = TINTS[pick]; g.lineWidth = 3; g.stroke(); g.setLineDash([]); }
  if (pick != null) { const p = a.S[Math.round((a.tell.from + a.tell.to) / 2)], s = BITS[a.tell.kind]; g.font = '800 19px "Barlow Condensed",sans-serif'; const half = g.measureText(s).width / 2 + 5; const x = clamp(X(p.d), L + half, w - 14 - half), roof = Math.min(...[a, b].flatMap(v => (v ? v.S.filter(e => Math.abs(X(e.d) - x) < half + 4).map(e => Y(e.h)) : []))); word(g, s, x, roof < 36 ? h - B - 9 : 24, 19); }
}

// For "Sketch the profile" (sketch.js): one way up on the map with a dot at every line of the chart, and the chart to draw on. `v` is null until the answer is in
const BOX = { l: 48, r: 16, t: 14, b: 26 }, partX = (w, i) => BOX.l + i / PARTS * (w - BOX.l - BOX.r), partY = (h, q, m) => h - BOX.b - m / q.gain * (h - BOX.b - BOX.t);
export const plotAt = (c, q, i, m) => [partX(c.clientWidth, i), partY(c.clientHeight, q, m)], plotPart = (c, x) => (x - BOX.l) / (c.clientWidth - BOX.l - BOX.r) * PARTS, plotHeight = (c, q, y) => (c.clientHeight - BOX.b - y) / (c.clientHeight - BOX.b - BOX.t) * q.gain;
const MINE = '#c8321f', REAL = '#1a57b8';
function pin(g, x, y, r, s, fill) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = r * 0.2; g.stroke(); g.font = `800 ${r * 1.5}px "Barlow Condensed",sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(s, x, y + r * 0.52); }
export function drawSketch(c, t, q, v = null) {
  const w = c.clientWidth || 340, d = Math.min(devicePixelRatio || 1, 2), k = w / SQUARE, g = c.getContext('2d'), o = q.patch, X = p => (p.x - o.x) * k, Z = p => (p.z - o.z) * k, s = clamp(w / 420, 0.85, 1.15); c.width = c.height = Math.round(w * d); g.setTransform(d, 0, 0, d, 0, 0);
  const near = [...q.S.filter((_, i) => i % 4 === 0), ...q.dots]; heights(g, topo(g, t, o, SQUARE, w), w, w * 0.12, (u, y) => near.every(p => Math.hypot(X(p) - u, Z(p) - y) > 30)); g.lineCap = g.lineJoin = 'round';
  const line = (S, col, l) => { g.beginPath(); S.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p), Z(p))); g.strokeStyle = col; g.lineWidth = l * s; g.stroke(); }, S = q.S, e = S.at(-1), b = S.at(-5), turn = Math.atan2(Z(e) - Z(b), X(e) - X(b));
  if (v && !v.spotOn) { const cut = S.filter(p => p.d >= q.len * v.worst / PARTS - 3 && p.d <= q.len * (v.worst + 1) / PARTS + 3); line(cut, INK, 22); line(cut, ROPE, 18); } line(S, '#fff', 8); line(S, REAL, 4.5);
  g.save(); g.translate(X(e), Z(e)); g.rotate(turn); g.beginPath(); g.moveTo(13 * s, 0); g.lineTo(-5 * s, -9 * s); g.lineTo(-5 * s, 9 * s); g.closePath(); g.strokeStyle = '#fff'; g.lineWidth = 5 * s; g.stroke(); g.fillStyle = REAL; g.fill(); g.restore();
  g.beginPath(); g.arc(X(S[0]), Z(S[0]), 7 * s, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = REAL; g.lineWidth = 4 * s; g.stroke(); q.dots.forEach((p, i) => pin(g, X(p), Z(p), 9.5 * s, i + 1, REAL)); word(g, 'Start', X(S[0]), Z(S[0]) + 26 * s, 18 * s);
}
export function drawPlot(c, q, mine, v = null) {
  const w = c.clientWidth || 340, h = c.clientHeight || 190, d = Math.min(devicePixelRatio || 1, 2), g = c.getContext('2d'), X = i => partX(w, i), Y = m => partY(h, q, m); c.width = Math.round(w * d); c.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0); g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  if (v && !v.spotOn) { g.fillStyle = '#f4c43066'; g.fillRect(X(v.worst), 0, X(v.worst + 1) - X(v.worst), h - BOX.b); }
  if (v) { g.beginPath(); q.S.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p.d / q.len * PARTS), Y(p.h))); g.strokeStyle = REAL; g.lineWidth = 4; const real = new Path2D(); q.S.forEach((p, i) => real[i ? 'lineTo' : 'moveTo'](X(p.d / q.len * PARTS), Y(p.h))); real.lineTo(X(PARTS), Y(0)); real.lineTo(X(0), Y(0)); g.fillStyle = '#c9d9f3aa'; g.fill(real); g.stroke(); }
  g.font = '600 15px "Barlow Condensed",sans-serif'; g.fillStyle = INK; for (let n = 0; n * 40 / FT <= q.gain; n++) { const y = Y(n * 40 / FT), big = n % 5 === 0; g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(PARTS), y); g.strokeStyle = '#4b3c33'; g.globalAlpha = big ? 0.55 : 0.25; g.lineWidth = big ? 1.4 : 1; g.stroke(); g.globalAlpha = 1; g.textAlign = 'right'; if (n % 2 === 0) g.fillText(n ? `+${n * 40} ft` : 'Start', BOX.l - 7, y + 5); }
  for (let i = 1; i < PARTS; i++) { g.beginPath(); g.moveTo(X(i), Y(q.gain)); g.lineTo(X(i), Y(0)); g.strokeStyle = REAL; g.globalAlpha = 0.25; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1; pin(g, X(i), h - 11, 9, i, REAL); }
  g.beginPath(); mine.forEach((m, i) => g[i ? 'lineTo' : 'moveTo'](X(i), Y(m))); if (v) g.setLineDash([7, 7]); g.strokeStyle = MINE; g.lineWidth = v ? 3 : 4; g.stroke(); g.setLineDash([]);
  if (!v) mine.forEach((m, i) => { const fix = i === 0 || i === PARTS; g.beginPath(); g.arc(X(i), Y(m), fix ? 5 : 9, 0, 7); g.fillStyle = fix ? INK : MINE; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke(); });
}

// For "When does the sun get there?" (sunup.js): a wide piece of topo map with north at the top, drawn once a round, then the slopes and, after the answer, the shade at one hour
export function drawHill(h, q, w) {
  const d = Math.min(devicePixelRatio || 1, 2), c = document.createElement('canvas'), g = c.getContext('2d'), at = (x, z) => h[Math.min(SIDE - 1, Math.round(z / TEN)) * SIDE + Math.min(SIDE - 1, Math.round(x / TEN))]; c.width = c.height = Math.round(w * d); g.setTransform(d, 0, 0, d, 0, 0);
  const k = w / VIEW, dots = q.spots.map(p => [(p.i - q.x) * k, (p.j - q.y) * k]); heights(g, topo(g, { real: true, height: at, tile: () => [] }, { x: q.x * TEN, z: q.y * TEN }, VIEW * TEN, w, TEN, 80), w, w * 0.2, (u, y) => dots.every(e => Math.hypot(e[0] - u, e[1] - y) > 40) && !(u > w - 50 && y < 56)); c.wide = w; return c;
}
// `mine` is the order tapped so far. `hour` is null until the answer is in, and `sun` is where it stands then
export function drawSunup(c, h, q, base, mine, hour = null, sun = null) {
  const w = base.wide, d = Math.min(devicePixelRatio || 1, 2), k = w / VIEW, g = c.getContext('2d'), s = clamp(w / 420, 0.9, 1.15); c.width = c.height = Math.round(w * d); g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = g.lineJoin = 'round'; const dark = hour == null ? null : shade(h, q, hour);
  if (dark) {
    g.fillStyle = '#ffe9a6'; g.fillRect(0, 0, w, w); g.globalCompositeOperation = 'multiply'; g.drawImage(base, 0, 0, w, w); const m = document.createElement('canvas'), e = m.getContext('2d'), I = e.createImageData(VIEW, VIEW); m.width = m.height = VIEW;
    for (let i = 0; i < dark.length; i++) { I.data[i * 4] = 62; I.data[i * 4 + 1] = 92; I.data[i * 4 + 2] = 158; I.data[i * 4 + 3] = dark[i] * 175; } e.putImageData(I, 0, 0); g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'source-over'; g.drawImage(m, -k / 2, -k / 2, w, w);
  } else g.drawImage(base, 0, 0, w, w);
  q.spots.forEach((p, i) => { const x = (p.i - q.x) * k, y = (p.j - q.y) * k, n = mine.indexOf(i), lit = dark ? dark[(p.j - q.y) * VIEW + p.i - q.x] < 0.5 : n >= 0; g.beginPath(); g.arc(x, y, 15 * s, 0, 7); g.fillStyle = lit ? ROPE : INK; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3 * s; g.stroke(); g.font = `400 ${17 * s}px "Bagel Fat One",sans-serif`; g.textAlign = 'center'; g.fillStyle = lit ? INK : '#fff'; g.fillText(SPOTS[i], x, y + 6 * s); });
  g.save(); g.translate(w - 24, 32); g.beginPath(); g.moveTo(0, -24); g.lineTo(8, -8); g.lineTo(-8, -8); g.closePath(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.fillStyle = INK; g.fill(); word(g, 'N', 0, 13, 21); g.restore();
  if (sun && sun.high > 0) { const a = (sun.bearing - 90) * Math.PI / 180, R0 = w / 2 - 26, m = Math.min(R0 / Math.abs(Math.cos(a) || 1e-6), R0 / Math.abs(Math.sin(a) || 1e-6)); g.save(); g.translate(w / 2 + Math.cos(a) * m, w / 2 + Math.sin(a) * m); g.rotate(a); for (const [col, l] of [['#fff', 7], ['#b06f00', 3.5]]) { g.strokeStyle = col; g.lineWidth = l; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(Math.cos(i * Math.PI / 4) * 14, Math.sin(i * Math.PI / 4) * 14); g.lineTo(Math.cos(i * Math.PI / 4) * 19, Math.sin(i * Math.PI / 4) * 19); g.stroke(); } } g.beginPath(); g.arc(0, 0, 10, 0, 7); g.fillStyle = '#ffb800'; g.fill(); g.strokeStyle = '#b06f00'; g.lineWidth = 2; g.stroke(); g.restore(); }
}
