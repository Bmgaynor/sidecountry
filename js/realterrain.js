// A real slope: a strip of USGS elevation data, with that day's wind and snow on top. Trees are invented.
import { Terrain, CELL, smooth, clamp } from './terrain.js';
import { compass } from './days.js';
export class RealTerrain extends Terrain {
  constructor(meta, grid, day) {
    let s = +day.day.replaceAll('-', ''); for (const c of meta.id) s = Math.imul(s, 31) + c.charCodeAt(0);
    super(s >>> 0);
    this.real = true; this.meta = meta; this.grid = grid; this.dayInfo = day;
    this.length = meta.length; this.half = Math.floor((meta.half - 60) / CELL) * CELL; this.azimuth = meta.azimuth; this.zero = 0; this.zeroFt = 0;
    this.kickers = []; this.cliffs = []; this.calm = [35, 50];
    this.danger = { ...day.danger, k: day.k };
    const to = (day.windFrom + 180 - meta.azimuth) * Math.PI / 180;
    this.wind = { x: -Math.sin(to), z: Math.cos(to), side: Math.sin(to) > 0 ? -1 : 1 };
  }
  forecast() { return { danger: this.danger, windFrom: compass(this.dayInfo.windFrom), faces: compass(this.dayInfo.windFrom + 180), loadedSide: this.wind.side < 0 ? 'right' : 'left' }; }
  // Cubic B-spline over the 5 m grid: smooth enough to ski, true to the shape of the hill
  raw(x, z) {
    const m = this.meta, gx = clamp((x + m.half) / m.step, 1, m.w - 3), gz = clamp((z + m.pre) / m.step, 1, m.h - 3), i = Math.floor(gx), j = Math.floor(gz);
    const w = t => { const u = 1 - t; return [u * u * u / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (3 * u * u * u - 6 * u * u + 4) / 6, t * t * t / 6]; };
    const a = w(gx - i), b = w(gz - j); let y = 0;
    for (let q = 0; q < 4; q++) { const row = (j - 1 + q) * m.w + i - 1; y += b[q] * (a[0] * this.grid[row] + a[1] * this.grid[row + 1] + a[2] * this.grid[row + 2] + a[3] * this.grid[row + 3]); }
    return y / 10;
  }
  // No survey of the trees yet: thin near the ridge, thicker below, none on very steep ground
  treeDensity(x, z, n) { const ft = this.node(Math.round(x / 3), Math.round(z / 3)) * 3.2808; return clamp(n * 0.55 + 0.34 * (1 - smooth(4300, 5350, ft)) - 0.02, 0.01, 0.42); }
}
