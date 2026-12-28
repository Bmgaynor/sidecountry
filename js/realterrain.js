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
    this.real = true; this.meta = meta; this.grid = grid; this.dayInfo = day;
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
  stale(g) { return this.old ? smooth(0.22, 0.6, (-g.x * this.oldWind.x - g.z * this.oldWind.z) / (Math.hypot(g.x, g.z) || 1)) : 0; }
  // Yesterday's slab sits where yesterday left it, thin patches and all
  prime(g, x, z) { const now = super.prime(g, x, z), o = this.old && this.stale(g); return o ? Math.max(now, o * this.old.k * this.patch(x, z, this.oldS)) : now; }
  forecast() { return { danger: this.danger, windFrom: compass(this.dayInfo.windFrom), faces: compass(this.dayInfo.windFrom + 180), loadedSide: this.wind.side < 0 ? 'right' : 'left' }; }
  // Cubic B-spline over the 5 m grid: smooth enough to ski, true to the shape of the hill
  raw(x, z) {
    const m = this.meta, gx = clamp((x + m.half) / m.step, 1, m.w - 3), gz = clamp((z + m.pre) / m.step, 1, m.h - 3), i = Math.floor(gx), j = Math.floor(gz);
    // Written out, because this runs for every grid point of the hill and small arrays add up on a phone
    const t = gx - i, u = 1 - t, a0 = u * u * u / 6, a1 = (3 * t * t * t - 6 * t * t + 4) / 6, a2 = (3 * u * u * u - 6 * u * u + 4) / 6, a3 = t * t * t / 6, s = gz - j, v = 1 - s, G = this.grid; let y = 0;
    for (let q = 0; q < 4; q++) { const row = (j - 1 + q) * m.w + i - 1, b = q === 0 ? v * v * v / 6 : q === 1 ? (3 * s * s * s - 6 * s * s + 4) / 6 : q === 2 ? (3 * v * v * v - 6 * v * v + 4) / 6 : s * s * s / 6; y += b * (a0 * G[row] + a1 * G[row + 1] + a2 * G[row + 2] + a3 * G[row + 3]); }
    return y / 10;
  }
  // Trees in one 48 m tile
  tile(tx, tz) {
    const k = tx + ',' + tz; let t = this.trees.get(k); if (t) return t;
    t = (this.stand.tiles.get(k) || []).filter(q => Math.hypot(q.x, q.z) > 14).map(q => ({ ...q, y: this.height(q.x, q.z) })); this.trees.set(k, t); return t;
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
