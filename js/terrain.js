// Pure terrain model: no rendering, so it can be tested in Node.
// Axes: +z is downhill, +y is up, +x is skier's LEFT when facing downhill.
export const CELL = 3;          // metres between height samples
export const LENGTH = 2200;     // z of the road
export const HALF_WIDTH = 270;  // skiable half width before the side walls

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

const DANGER = [
  { level: 2, name: 'Moderate', k: 0.75 },
  { level: 3, name: 'Considerable', k: 1.0 },
  { level: 4, name: 'High', k: 1.3 },
];

export class Terrain {
  constructor(seed) {
    this.seed = seed >>> 0;
    const r = rng(this.seed);
    this.s = Math.floor(r() * 1e6);
    this.phase = r() * 6.28;
    // Wind blows TOWARD this bearing, measured from straight downhill.
    const side = r() < 0.5 ? -1 : 1;
    const ang = (62 + r() * 24) * side * Math.PI / 180;
    this.wind = { x: Math.sin(ang), z: Math.cos(ang), side };
    this.danger = DANGER[[0, 1, 1, 1, 2][Math.floor(r() * 5)]];
    this.cliffs = [];
    for (let z = 330; z < LENGTH - 300; z += 190 + r() * 170) this.cliffs.push({ z, h: 5 + r() * 5, n: Math.floor(r() * 9999) });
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
  raw(x, z) {
    const s = this.s;
    const z1 = LENGTH - 130;
    const zz = z < 40 ? z * 0.5 + 20 : z < z1 ? z : z1 + 50 * (1 - Math.exp(-(z - z1) / 50));
    const amp = smooth(-10, 160, z) * (1 - smooth(z1 - 60, LENGTH - 15, z));
    let y = -0.5 * zz + amp * 13 * Math.sin(z / 135 + this.phase);
    y += amp * 34 * noise(x / 190, z / 230, s + 1);
    // Ridges and gullies running down the face
    const u = x / 92 + 0.55 * noise(x / 210, z / 260, s + 2);
    y += amp * 15 * Math.sin(u * Math.PI) * (0.65 + 0.35 * noise(x / 160, z / 210, s + 3));
    y += amp * 3.2 * noise(x / 34, z / 40, s + 4);
    y += amp * 0.55 * noise(x / 11, z / 11, s + 5);
    for (const c of this.cliffs) {
      if (z < c.z - 60) continue;
      const line = c.z + 32 * noise(x / 75, 0.5, s + c.n);
      const h = c.h * smooth(0.05, 0.4, noise(x / 60, 9.5, s + c.n + 7));
      y -= h * smooth(line - 3, line + 4, z) - h * smooth(line + 10, line + 90, z) * 0.6;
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
  // 0..1: how primed the wind slab is here.
  load(x, z, g = this.grad(x, z)) {
    if (z < 120 || z > LENGTH - 130) return 0;
    const m = Math.hypot(g.x, g.z);
    if (m < 0.5) return 0;
    const deg = Math.atan(m) * 180 / Math.PI;
    const angle = smooth(29, 35, deg) * (1 - smooth(46, 54, deg));
    if (!angle) return 0;
    const lee = smooth(0.22, 0.6, (-g.x * this.wind.x - g.z * this.wind.z) / m);
    const patch = smooth(-0.45, 0.25, noise(x / 75, z / 85, this.s + 11));
    return clamp(angle * lee * patch * this.danger.k, 0, 1);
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
      if (z < 45 || z > LENGTH - 22 || Math.abs(x) > HALF_WIDTH + 60) continue;
      if (Math.abs(x) < 16 && z < 190) continue;
      const dens = clamp(noise(x / 85, z / 125, this.s + 21) * 0.75 + (z / LENGTH) * 0.3 - 0.13, 0.012, 0.46);
      if (p > dens) continue;
      const g = this.grad(x, z);
      if (this.slopeOf(g) > 43 || this.load(x, z, g) > 0.3) continue;
      t.push({ x, z, y: this.height(x, z), h: 4.5 + size * 6.5, r: 0.55 + size * 0.35, rot: p * 40 });
    }
    this.trees.set(k, t);
    return t;
  }
}
