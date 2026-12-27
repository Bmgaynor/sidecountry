// Pure terrain model: no rendering, so it can be tested in Node.
// Axes: +z is downhill, +y is up, +x is skier's LEFT when facing downhill.
export const CELL = 3;          // metres between height samples
export const LENGTH = 2200;     // z of the road
export const HALF_WIDTH = 270;  // skiable half width before the side walls
export const ROPE = 168, LANE = 18, GATE_HALF = 8, PILLOW = 9;   // practice mountain: the boundary rope, half the groomed lane, half the gap in the rope

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

function hash(ix, iz, s) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Smooth value noise in [-1, 1]
function noise(x, z, s) {
  const ix = Math.floor(x), iz = Math.floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  fz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = hash(ix, iz, s), b = hash(ix + 1, iz, s), c = hash(ix, iz + 1, s), d = hash(ix + 1, iz + 1, s);
  return (a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz) * 2 - 1;
}

// Kinds of practice mountain. Made up, with the feel of places in the Cascades and the shape of none of them.
// roll: big undulations. rib: ridges and gullies, and how wide they are. rough: small bumps. cliff: how tall the bands are. bowl: metres of extra drop up high.
export const KINDS = {
  classic: { name: 'A bit of everything', note: 'Ridges, cliff bands and scattered trees.', roll: 1, rib: 1, wide: 1, rough: 1, cliff: 1, bowl: 0 },
  volcano: { name: 'Volcano', note: 'Wide open ribs and gullies, hardly a tree until the bottom. Nowhere to hide from the wind.', roll: 0.45, rib: 1.75, wide: 1.6, rough: 0.35, cliff: 0, bowl: 0 },
  forest: { name: 'Old growth', note: 'Huge old trees with room to ski between them, on gentler ground.', roll: 0.7, rib: 0.55, wide: 1.1, rough: 0.8, cliff: 0.45, bowl: 0 },
  bowl: { name: 'Alpine bowl', note: 'A steep open headwall that eases into meadows and trees. The hard part comes first.', roll: 0.6, rib: 0.8, wide: 1.25, rough: 0.7, cliff: 0.8, bowl: 130 },
};
const DANGER = [
  { level: 2, name: 'Moderate', k: 0.75 },
  { level: 3, name: 'Considerable', k: 1.0 },
  { level: 4, name: 'High', k: 1.3 },
];

export class Terrain {
  constructor(seed, kind = 'classic') {
    this.seed = seed >>> 0; this.kind = Object.hasOwn(KINDS, kind) ? kind : 'classic'; this.look = KINDS[this.kind];
    // Shape of the zone. Real terrain overrides these.
    this.length = LENGTH; this.half = HALF_WIDTH; this.azimuth = 0; this.calm = [ROPE, 130]; this.rope = ROPE;
    const r = rng(this.seed);
    this.s = Math.floor(r() * 1e6);
    this.phase = r() * 6.28;
    // Wind blows TOWARD this bearing, measured from straight downhill.
    const side = r() < 0.5 ? -1 : 1;
    const ang = (62 + r() * 24) * side * Math.PI / 180;
    this.wind = { x: Math.sin(ang), z: Math.cos(ang), side };
    this.danger = DANGER[[0, 1, 1, 1, 2][Math.floor(r() * 5)]];
    this.cliffs = [];
    for (let z = 330; z < LENGTH - 300; z += 190 + r() * 170) this.cliffs.push({ z, h: 6 + r() * 6.5, n: Math.floor(r() * 9999) });
    // Wind lips: natural kickers, snapped to the grid so the takeoff edge is crisp
    this.kickers = [];
    for (let z = 210; z < LENGTH - 220; z += 55 + r() * 60) {
      if (this.cliffs.some(c => z > c.z - 70 && z < c.z + 75)) continue;
      this.kickers.push({ x: Math.round((r() * 2 - 1) * 140 / CELL) * CELL, z: Math.round(z / CELL) * CELL, h: 1.7 + r() * 1.3 });
    }
    // One couloir: a steep chute between rock walls, bending a little so you cannot see the bottom from the top
    const d = rng(this.seed ^ 0x3c0171), z0 = Math.round((1240 + d() * 240) / CELL) * CELL, len = 170 + d() * 60; this.chute = { x: Math.round((d() < 0.5 ? -1 : 1) * (70 + d() * 60)), z: z0, len, end: z0 + len, bend: (d() < 0.5 ? -1 : 1) * (10 + d() * 10) };
    this.kickers = this.kickers.filter(k => k.z < z0 - 60 || k.z > z0 + len + 60 || Math.abs(k.x - this.chute.x) > 90);
    // Pillow lines: boulders stacked down a face, buried into a staircase of soft bumps. Their own dice, so nothing else on the mountain moves
    this.pillows = []; const q = rng(this.seed ^ 0x9111c3), hill = (x, z) => Terrain.prototype.raw.call(this, x, z);
    for (let i = 0; i < 160 && this.pillows.length < 3; i++) {
      const rows = 4 + Math.floor(q() * 3), p = { x: Math.round((q() * 2 - 1) * 130 / CELL) * CELL, z: Math.round((270 + this.pillows.length * 560 + q() * 480) / CELL) * CELL, rows, h: 2.1 + q() * 0.6, end: 0 }; p.end = p.z + rows * PILLOW;
      if (this.cliffs.some(c => p.end > c.z - 60 && p.z < c.z + 70) || this.kickers.some(k => Math.abs(k.x - p.x) < 28 && p.end > k.z - 40 && p.z < k.z + 50) || p.end > z0 - 60 && p.z < z0 + len + 60 && Math.abs(p.x - this.chute.x) < 90) continue;
      // A steep, even bit of hill that does not tip you off sideways
      const at = [0, 0.5, 1].map(f => p.z + (p.end - p.z) * f), fall = (hill(p.x, p.z) - hill(p.x, p.end)) / (p.end - p.z); if (fall < 0.5 || fall > 0.85 || at.some(z => Math.abs(hill(p.x + 9, z) - hill(p.x - 9, z)) > 4)) continue;
      this.pillows.push(p);
    }
    this.cache = new Map();
    this.trees = new Map();
  }
  // Which side of a ridge collects wind-blown snow, in the skier's terms.
  forecast() {
    const right = this.wind.side < 0;
    return {
      danger: this.danger, windFrom: right ? 'west' : 'east',
      loadedSide: right ? 'right' : 'left', faces: right ? 'east' : 'west',
    };
  }
  // Metres from the middle of the couloir, or 999 when you are above or below it
  chuteAt(x, z) { const c = this.chute; return !c || z < c.z || z > c.end ? 999 : Math.abs(x - c.x - c.bend * Math.sin((z - c.z) / c.len * Math.PI)); }
  pillowAt(x, z) { return this.pillows.find(p => z >= p.z - 2 && z < p.end + 2 && Math.abs(x - p.x) < 14) || null; }
  // The groomed lane down to the boundary gate
  groomed(x, z) { return z < this.rope - 6 && Math.abs(x) < LANE; }
  cliffAt(c, x) {
    const s = this.s, u = this.chute, off = u && c.z > u.z - 120 && c.z < u.end + 60 ? smooth(60, 110, Math.abs(x - u.x)) : 1;   // no cliff bands across the couloir
    return { line: c.z + 32 * noise(x / 75, 0.5, s + c.n), h: c.h * this.look.cliff * off * smooth(-0.15, 0.3, noise(x / 60, 9.5, s + c.n + 7)) };
  }
  raw(x, z) {
    const s = this.s;
    const z1 = LENGTH - 130;
    const zz = z < 40 ? z * 0.5 + 20 : z < z1 ? z : z1 + 50 * (1 - Math.exp(-(z - z1) / 50));
    const amp = smooth(-10, 160, z) * (1 - smooth(z1 - 60, LENGTH - 15, z));
    const L = this.look; let y = -0.5 * zz + amp * L.roll * 13 * Math.sin(z / 135 + this.phase);
    y += amp * L.roll * 34 * noise(x / 190, z / 230, s + 1);
    // Ridges and gullies running down the face
    const u = x / (92 * L.wide) + 0.55 * noise(x / 210, z / 260, s + 2);
    y += amp * L.rib * 15 * Math.sin(u * Math.PI) * (0.65 + 0.35 * noise(x / 160, z / 210, s + 3));
    if (L.bowl) y += -L.bowl * (1 - Math.exp(-Math.max(0, z - 190) / 420)) + amp * Math.min(26, x * x * 0.00075) * (1 - smooth(700, 1200, z));
    y += amp * L.rough * 3.2 * noise(x / 34, z / 40, s + 4);
    y += amp * 0.55 * noise(x / 11, z / 11, s + 5);
    for (const c of this.cliffs) {
      if (z < c.z - 60) continue;
      const { line, h } = this.cliffAt(c, x);
      // Steep drop, a sloping landing, then the lost height comes back gradually
      y -= h * smooth(line - 2, line + 4, z) - h * smooth(line + 40, line + 150, z) * 0.6;
    }
    for (const k of this.kickers) {
      const dz = z - k.z, dx = Math.abs(x - k.x);
      if (dz <= -18 || dz >= 3 || dx >= 9) continue;
      const t = dz <= 0 ? (dz + 18) / 18 : 1 - dz / 3;
      y += k.h * (dz <= 0 ? t * t : t) * (1 - smooth(4.5, 9, dx));
    }
    const ch = this.chute; if (ch && z > ch.z - 30 && z < ch.end + 320 && Math.abs(x - ch.x) < 130) {
      const f = clamp((z - ch.z) / ch.len, 0, 1), a = Math.abs(x - ch.x - ch.bend * Math.sin(f * Math.PI)), env = smooth(ch.z - 20, ch.z + 26, z) * (1 - smooth(ch.end - 40, ch.end + 10, z));
      y += env * 17 * smooth(6.5, 15, a) * (1 - smooth(21, 46, a)) - 36 * (smooth(ch.z - 6, ch.end, z) - 0.85 * smooth(ch.end + 10, ch.end + 310, z)) * (1 - smooth(60, 128, Math.abs(x - ch.x)));
    }
    for (const p of this.pillows) {
      const dz = z - p.z, dx = Math.abs(x - p.x); if (dz <= 0 || dz >= p.rows * PILLOW || dx >= 14) continue;
      const f = (dz % PILLOW) / PILLOW, saw = f < 0.67 ? smooth(0, 0.6, f) : (1 - f) / 0.33; y += p.h * saw * (0.7 + 0.3 * Math.cos(dx / PILLOW * 2 * Math.PI)) * (1 - smooth(10, 14, dx));
    }
    const e = Math.max(0, Math.abs(x) - HALF_WIDTH + 40);
    return y + e * e * 0.0045;
  }
  node(ix, iz) {
    const k = (ix + 4096) * 8192 + iz + 1024;
    let v = this.cache.get(k);
    if (v === undefined) { v = this.raw(ix * CELL, iz * CELL); this.cache.set(k, v); }
    return v;
  }
  // Exactly matches the rendered triangles.
  height(x, z) {
    const gx = x / CELL, gz = z / CELL, ix = Math.floor(gx), iz = Math.floor(gz);
    const fx = gx - ix, fz = gz - iz;
    const b = this.node(ix + 1, iz), c = this.node(ix, iz + 1);
    if (fx + fz <= 1) { const a = this.node(ix, iz); return a + (b - a) * fx + (c - a) * fz; }
    const d = this.node(ix + 1, iz + 1);
    return d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }
  grad(x, z) {
    const e = 1.5;
    return { x: (this.height(x + e, z) - this.height(x - e, z)) / (2 * e), z: (this.height(x, z + e) - this.height(x, z - e)) / (2 * e) };
  }
  slopeOf(g) { return Math.atan(Math.hypot(g.x, g.z)) * 180 / Math.PI; }
  slope(x, z) { return this.slopeOf(this.grad(x, z)); }
  // 0..1: how squarely a slope faces away from the wind.
  lee(g) { return smooth(0.22, 0.6, (-g.x * this.wind.x - g.z * this.wind.z) / (Math.hypot(g.x, g.z) || 1)); }
  // 0..1: how primed the wind slab is here.
  load(x, z, g = this.grad(x, z)) {
    if (z < this.calm[0] || z > this.length - this.calm[1]) return 0;
    const m = Math.hypot(g.x, g.z);
    if (m < 0.5) return 0;
    const deg = Math.atan(m) * 180 / Math.PI;
    const angle = smooth(29, 35, deg) * (1 - smooth(46, 54, deg));
    if (!angle) return 0;
    return clamp(angle * this.prime(g, x, z), 0, 1);
  }
  // How much slab the wind has left here, before counting the angle
  prime(g, x, z) { const lee = this.lee(g, x, z); return lee && lee * this.patch(x, z) * this.danger.k; }
  // Slab is patchy, even on a slope that is all one angle
  patch(x, z, s = this.s) { return smooth(-0.45, 0.25, noise(x / 75, z / 85, s + 11)); }
  treeDensity(x, z, n) {
    if (this.kind === 'forest') return clamp(0.16 + n * 0.3, 0.05, 0.3);
    if (this.kind === 'volcano') return clamp(n * 0.5 + (z / LENGTH - 0.78) * 1.4, 0.002, 0.4);
    if (this.kind === 'bowl') return clamp(n * 0.7 + (z / LENGTH - 0.45) * 0.6, 0.004, 0.42);
    return clamp(n * 0.75 + (z / LENGTH) * 0.3 - 0.13, 0.012, 0.46);
  }
  // Trees in one 48 m tile, cached.
  tile(tx, tz) {
    const k = tx + ',' + tz;
    let t = this.trees.get(k);
    if (t) return t;
    t = [];
    const r = rng((tx * 73856093) ^ (tz * 19349663) ^ this.s);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const x = tx * 48 + (i + 0.15 + r() * 0.7) * 6, z = tz * 48 + (j + 0.15 + r() * 0.7) * 6;
      const p = r(), size = r();
      if (z > this.length - 22 || Math.abs(x) > this.half + 60 || (this.real ? Math.hypot(x, z) < 30 : z < 45)) continue;
      if (!this.real && (Math.abs(x) < LANE + 4 && z < 200 || Math.abs(z - this.rope) < 5)) continue;
      const dens = this.treeDensity(x, z, noise(x / 85, z / 125, this.s + 21));
      if (p > dens) continue;
      if (this.kickers.some(q => Math.abs(q.x - x) < 8 && z > q.z - 34 && z < q.z + 48)) continue;
      if (this.cliffs.some(c => { if (z < c.z - 45 || z > c.z + 75) return false; const q = this.cliffAt(c, x); return q.h > 2 && z > q.line - 9 && z < q.line + 38; })) continue;
      if (this.chute && z > this.chute.z - 45 && z < this.chute.end + 40 && Math.abs(x - this.chute.x) < 40) continue;
      if (this.pillows.some(q => Math.abs(q.x - x) < 18 && z > q.z - 30 && z < q.end + 30)) continue;
      const g = this.grad(x, z);
      if (this.slopeOf(g) > 43 || this.load(x, z, g) > 0.3) continue;
      if (this.kind === 'forest' && size > 0.3) { t.push({ x, z, y: this.height(x, z), h: 13 + size * 12, wide: 8 + size * 5, r: 0.5 + size * 0.45, rot: p * 40 }); continue; }
      t.push({ x, z, y: this.height(x, z), h: 4.5 + size * 6.5, r: 0.55 + size * 0.35, rot: p * 40 });
    }
    // Rocks mark takeoffs from above: a pair beside each wind lip, a broken line along each cliff
    const rock = (x, z, size) => {
      if (Math.floor(x / 48) !== tx || Math.floor(z / 48) !== tz) return;
      t.push({ rock: true, x, z, y: this.height(x, z), h: size * 1.1, r: size * 0.8, rot: size * 50 + x });
    };
    for (const q of this.kickers) for (const s of [-1, 1]) rock(q.x + s * 9, q.z - 3, 2.2);
    for (const q of this.pillows) for (let i = 0; i < q.rows; i++) for (const s of [-1, 1]) rock(q.x + s * (14.5 + (i * 7 % 3)), q.z + i * PILLOW + 6, 1.5 + (i * 5 % 4) * 0.35);   // the boulders that are not buried
    for (const c of this.cliffs) if (Math.abs(c.z - tz * 48) < 100) for (let i = Math.ceil(tx * 48 / 13); i * 13 < (tx + 1) * 48; i++) {
      const x = i * 13, q = this.cliffAt(c, x), v = hash(i, c.n, this.s);
      if (q.h > 2 && v < 0.6 && Math.abs(x) < HALF_WIDTH) rock(x + v * 6, q.line - 4, 0.8 + v * 1.3);
    }
    this.trees.set(k, t);
    return t;
  }
}
