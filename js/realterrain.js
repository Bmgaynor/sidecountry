// A real slope: a strip of USGS elevation data, with that day's wind and snow on top. Ground and trees come from lidar.
import { Terrain, CELL, smooth, clamp, rng } from './terrain.js';
import { compass } from './days.js';
import { weather } from './weather.js';
import { Thaw, dropTimes, sunOn, surface, wetness } from './corn.js';
const seedOf = (meta, day) => { let s = +day.replaceAll('-', ''); for (const c of meta.id) s = Math.imul(s, 31) + c.charCodeAt(0); return s >>> 0; };
export class RealTerrain extends Terrain {
  // hour: when you drop in, on days where the sun matters. 0 is an ordinary morning
  // old: slab left from the day before, on the second of two days in a row (weekend.js). Null on an ordinary day
  constructor(meta, grid, day, trees, hour = 0, old = null) {
    super(seedOf(meta, day.day));
    this.real = true; this.meta = meta; this.grid = grid; this.fine = grid.fine || null; this.drifts = new Map(); this.dayInfo = day;
    this.length = meta.length; this.half = Math.floor((meta.half - 60) / CELL) * CELL; this.azimuth = meta.azimuth; this.zero = 0; this.zeroFt = 0;
    this.stand = trees ? stand(trees, meta) : EMPTY;
    this.kickers = []; this.pillows = []; this.chute = null; this.cliffs = []; this.calm = [35, 50]; this.rope = 0;
    this.danger = { ...day.danger, k: day.k }; this.weather = weather(day); const when = dropTimes(day, this.weather); this.corn = when.corn; this.late = when.late; this.times = when.list;
    this.hour = this.corn ? clamp(hour || 10, 6, 21) : hour && this.late ? this.late : 0; if (this.hour) this.sun = sunOn(day.day, this.hour, meta.azimuth);
    this.thaw = this.corn ? new Thaw(day, this.weather, meta.azimuth, this.hour) : null;
    const to = (day.windFrom + 180 - meta.azimuth) * Math.PI / 180;
    this.wind = { x: -Math.sin(to), z: Math.cos(to), side: Math.sin(to) > 0 ? -1 : 1 };
    this.old = old; if (old) { const a = (old.windFrom + 180 - meta.azimuth) * Math.PI / 180; this.oldS = Math.floor(rng(seedOf(meta, old.day))() * 1e6); this.oldWind = { x: -Math.sin(a), z: Math.cos(a) }; }
  }
  // 0..1: how squarely a slope faces away from yesterday's wind
  stale(g, x, z) { return this.old ? this.sheltered(g, x, z, this.oldWind) : 0; }
  lee(g, x, z) { return this.sheltered(g, x, z, this.wind); }
  // Wind side first, then the shape of the ground: more just under a ridge and in a gully, less on a rib or low on a long open face
  sheltered(g, x, z, w) {
    const dot = (-g.x * w.x - g.z * w.z) / (Math.hypot(g.x, g.z) || 1); if (!this.fine || x == null) return smooth(0.22, 0.6, dot); if (dot < -0.1) return 0;
    const [ridge, gully] = this.drift(x, z, w), hollow = Math.max(0, gully); return Math.min(1, smooth(0.22 - 0.3 * hollow, 0.6 - 0.25 * hollow, dot) * clamp(0.68 + 0.45 * ridge + 0.4 * hollow + 0.6 * Math.min(0, gully), 0, 1));
  }
  // How close below a ridge (0 to 1) and how far into a gully (1) or out on a rib (-1), read off the ground every 8 m and blended between
  drift(x, z, w) {
    let c = this.drifts.get(w); if (!c) this.drifts.set(w, c = new Map()); const X = x / 8, Z = z / 8, i = Math.floor(X), j = Math.floor(Z), f = X - i, h = Z - j, at = (a, b) => { const k = (a + 4096) * 8192 + b + 1024; let v = c.get(k); if (!v) c.set(k, v = this.shape(a * 8, b * 8, w)); return v; };
    const p = at(i, j), q = at(i + 1, j), r = at(i, j + 1), s = at(i + 1, j + 1); return [0, 1].map(n => (p[n] * (1 - f) + q[n] * f) * (1 - h) + (r[n] * (1 - f) + s[n] * f) * h);
  }
  shape(x, z, w) {
    const at = (a, b) => this.raw(x + a, z + b), up = d => at(-w.x * d, -w.z * d), h = up(0), near = (up(24) - h) / 24, beyond = (up(120) - up(55)) / 65, gx = at(12, 0) - at(-12, 0), gz = at(0, 12) - at(0, -12), m = Math.hypot(gx, gz) || 1, sx = -gz / m, sz = gx / m;
    const side = ((at(sx * 16, sz * 16) + at(-sx * 16, -sz * 16)) / 2 - h) * 0.6 + ((at(sx * 32, sz * 32) + at(-sx * 32, -sz * 32)) / 2 - h) * 0.4; return [smooth(0.12, 0.5, near - beyond) * smooth(0.1, 0.4, near), clamp(side / 3, -1, 1)];
  }
  // Steep enough that this is a cliff on the map: 55 degrees and up, measured over 4 m
  cliff(x, z) { if (!this.fine) return false; const a = (this.raw(x + 2, z) - this.raw(x - 2, z)) / 4, b = (this.raw(x, z + 2) - this.raw(x, z - 2)) / 4; return a * a + b * b > 2.04; }
  // Yesterday's slab sits where yesterday left it, thin patches and all
  prime(g, x, z) { const now = super.prime(g, x, z), o = this.old && this.stale(g, x, z); return o ? Math.max(now, o * this.old.k * this.patch(x, z, this.oldS)) : now; }
  forecast() { return { danger: this.danger, windFrom: compass(this.dayInfo.windFrom), faces: compass(this.dayInfo.windFrom + 180), loadedSide: this.wind.side < 0 ? 'right' : 'left' }; }
  // Cubic B-spline over the 2 m grid, or the 5 m one where that is all there is: smooth enough to ski, true to the shape of the hill
  raw(x, z) {
    const o = this.meta, m = this.fine || o, G = this.fine ? m.q : this.grid, gx = clamp((x + o.half) / m.step, 1, m.w - 3), gz = clamp((z + o.pre) / m.step, 1, m.h - 3), i = Math.floor(gx), j = Math.floor(gz);
    const w = t => { const u = 1 - t; return [u * u * u / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (3 * u * u * u - 6 * u * u + 4) / 6, t * t * t / 6]; };
    const a = w(gx - i), b = w(gz - j); let y = 0;
    for (let q = 0; q < 4; q++) { const row = (j - 1 + q) * m.w + i - 1; y += b[q] * (a[0] * G[row] + a[1] * G[row + 1] + a[2] * G[row + 2] + a[3] * G[row + 3]); }
    return this.fine ? m.base + y * m.unit : y / 10;
  }
  // Trees in one 48 m tile
  tile(tx, tz) {
    const k = tx + ',' + tz; let t = this.trees.get(k); if (t) return t;
    t = (this.stand.tiles.get(k) || []).filter(q => Math.hypot(q.x, q.z) > 14).map(q => ({ ...q, y: this.height(q.x, q.z) })).concat(this.crags(tx, tz)); this.trees.set(k, t); return t;
  }
  // Rocks along the top edge of a measured cliff, so you can see it coming from above
  crags(tx, tz) {
    const out = []; if (!this.fine) return out; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {
      const x = tx * 48 + a * 6 + 3, z = tz * 48 + b * 6 + 3; if (Math.hypot(x, z) < 40 || !this.cliff(x, z)) continue; const g = this.grad(x, z), m = Math.hypot(g.x, g.z) || 1, X = x + g.x / m * 6, Z = z + g.z / m * 6; if (this.cliff(X, Z) || Math.floor(X / 48) !== tx || Math.floor(Z / 48) !== tz) continue;
      const v = Math.abs(Math.sin(x * 12.99 + z * 78.23) * 43758.5) % 1; if (v < 0.5) out.push({ rock: true, x: X, z: Z, y: this.height(X, Z), h: 1 + v * 1.6, r: 0.7 + v, rot: v * 60 });
    } return out;
  }
  // 0..1: how much of the ground around here is under trees
  cover(x, z) { const s = this.stand, i = Math.floor((x + 600) / 24), j = Math.floor((z + 200) / 24); return s.cover[j * 50 + i] || 0; }
  // Thick timber breaks up wind slab
  load(x, z, g = this.grad(x, z)) {
    const l = super.load(x, z, g), c = this.cover(x, z), slab = l && l * (1 - smooth(0.3, 0.65, c)); if (!this.thaw) return slab;
    // A hard freeze locks the snow in place. Once the sun has soaked a steep slope, it is the wet snow that slides
    const s = this.thaw.at(g, c), a = Math.atan(Math.hypot(g.x, g.z)) * 180 / Math.PI, wet = wetness(s) && this.patch(x, z) * smooth(29, 36, a) * (1 - smooth(46, 54, a)); return Math.max(slab * (s < 0 ? 0.35 : 1), wet * wetness(s) * (1 - smooth(0.3, 0.65, c)));
  }
  // How soft the sun has made the snow here: below 0 frozen, up to 1.2 corn, then mush. Null on days when it is just winter snow
  soft(x, z, g = this.grad(x, z)) { return this.thaw && this.thaw.at(g, this.cover(x, z)); }
  snow(x, z) { return this.thaw && surface(this.soft(x, z)); }
}
// One line's trees, sorted into tiles once and shared by every day skied on it
const cache = new WeakMap(), EMPTY = { tiles: new Map(), cover: [] };
function stand(buf, m) {
  if (cache.has(buf)) return cache.get(buf);
  const n = Math.floor(buf.byteLength / 5), X = new Uint16Array(buf, 0, n), Z = new Uint16Array(buf, n * 2, n), H = new Uint8Array(buf, n * 4, n), tiles = new Map(), cover = new Float32Array(50 * 120);
  // Tallest first, at least 5 m apart: clumps thinner than that cannot be skied and read as noise
  const order = Uint32Array.from({ length: n }, (_, i) => i).sort((a, b) => H[b] - H[a]), near = new Map();
  for (const i of order) {
    const x = X[i] / 10 - m.half, z = Z[i] / 10 - m.pre, h = H[i] / 4 - 1; if (h < 2.5) continue;   // the snowpack hides the small ones
    const gx = Math.floor(x / 5), gz = Math.floor(z / 5); let tight = false;
    for (let a = -1; a <= 1 && !tight; a++) for (let b = -1; b <= 1; b++) { const o = near.get((gx + a) * 4096 + gz + b); if (o && (o.x - x) ** 2 + (o.z - z) ** 2 < 25) { tight = true; break; } }
    if (tight) continue; near.set(gx * 4096 + gz, { x, z });
    const k = Math.floor(x / 48) + ',' + Math.floor(z / 48); let t = tiles.get(k); if (!t) tiles.set(k, t = []);
    t.push({ x, z, h, r: 0.14 + h * 0.008, crown: 0.7 + h * 0.045, rot: (i * 2.399) % 6.283 });
    const c = Math.floor((z + 200) / 24) * 50 + Math.floor((x + 600) / 24), w = 1.2 + h * 0.075; cover[c] += w * w * Math.PI / 576;
  }
  const out = { tiles, cover, n }; cache.set(buf, out); return out;
}
