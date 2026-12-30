// Slide the clock on the plan map: where the sun is on a run at any hour of a clear day, and when each part of your line gets it. Pure.
// The same shade as the drill "When does the sun get there?" (sunup.js), from the mountain's 10 m height grid, the date and the clock only. No trees, no slab, no snow.
// Sun is never a reason to go, and no words here may call a slope safe.
import { sun } from './corn.js';
import { sunlit } from './relief.js';
import { CELL, LAST, SIDE, SLANT, facing, first, square, way } from './sunup.js';
import { smooth } from './terrain.js';
import { clock } from './tour.js';
import { walk } from './plan.js';
import { rise, set } from './daylight.js';
export const GRID = 10, STEP = 1 / 12, BIG = 1 / 4, NOTE = "From a 10 m height map and the sun. Trees and far-off ridges aren't counted. Sun changes the snow: it can turn ice to corn, then soak it until it slides.";
const RAD = Math.PI / 180, HALF = (SIDE - 1) / 2, clear = w => w.cloud <= 0.5 && !w.fall;
// Only on days with some sun to follow
export const sunny = t => !!t?.real && clear(t.weather);
export const hours = day => ({ from: Math.ceil(rise(day) / STEP) * STEP, to: Math.floor(set(day) / STEP) * STEP });
// From the run's own map (x to the skier's left, z down the hill, from the top) to the mountain's grid (west to east, north to south). `top` is the top of the run in metres east and north of the middle
export function placed(azimuth, top) { const s = Math.sin(azimuth * RAD), c = Math.cos(azimuth * RAD); return (x, z) => ({ i: HALF + (top[0] - c * x + s * z) / CELL, j: HALF - (top[1] + s * x + c * z) / CELL }); }
const between = (a, i, j) => { const x = Math.max(0, Math.min(SIDE - 1.001, i)), y = Math.max(0, Math.min(SIDE - 1.001, j)), p = Math.floor(x), q = Math.floor(y), u = x - p, v = y - q, k = q * SIDE + p; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + SIDE] * (1 - u) + a[k + SIDE + 1] * u) * v; };
export class SunMap {
  // h: the mountain's heights. t: the run. top: where it starts on the mountain
  constructor(h, t, top) {
    this.h = h; this.day = t.dayInfo.day; this.at = placed(t.azimuth, top); this.nx = Math.round(t.half * 2 / GRID); this.nz = Math.ceil(t.length / GRID); this.half = t.half;
    this.cells = Array.from({ length: this.nx * this.nz }, (_, k) => { const p = this.at((k % this.nx + 0.5) * GRID - t.half, (Math.floor(k / this.nx) + 0.5) * GRID); return { ...p, g: facing(h, Math.round(p.i), Math.round(p.j)) }; });
  }
  // The whole mountain in the sun at one hour, kept while the hour stays put
  lit(hour) { if (this.now?.hour !== hour) { const s = sun(this.day, hour); this.now = { hour, s, all: sunlit(this.h, SIDE, CELL, s.bearing, s.high) }; } return this.now; }
  // 0 in the sun, 1 in shade
  dark({ i, j, g }, hour) { const { s, all } = this.lit(hour); return 1 - between(all, i, j) * smooth(0, SLANT * 2, square(g, s)); }
  shade(hour) { return Float32Array.from(this.cells, c => this.dark(c, hour)); }
  spot(x, z) { const p = this.at(x, z); return { x, z, ...p, g: facing(this.h, Math.round(p.i), Math.round(p.j)) }; }
  // A line as points every 10 m
  line(pts) { return pts?.length > 1 ? walk(pts, GRID).map(p => this.spot(p.x, p.z)) : null; }
  part(list, hour) { return list.filter(p => this.dark(p, hour) < 0.5).length / list.length; }
  // When the sun gets to a spot to stay: an hour, 0 when it only comes and goes, or null when it hasn't come by early afternoon
  first(p) {
    const i = Math.round(p.i), j = Math.round(p.j); for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const f = first(this.h, this.day, i + a, j + b); if (f) return f.at; }
    for (let h = rise(this.day); h <= LAST; h += BIG) if (this.dark(p, h) < 0.5) return 0; return null;
  }
  // The top, the middle and the bottom of a line, wherever it was drawn from
  times(list) { const s = [...list].sort((a, b) => a.z - b.z); return [0, 0.5, 1].map(f => this.first(s[Math.round(f * (s.length - 1))])); }
}
const five = h => clock(Math.round(h * 12) / 12);
export const timeSay = h => (h === 0 ? 'On and off' : h == null ? `Not by ${clock(LAST)}` : five(h));
const share = v => (v > 0.97 ? 'all in the sun' : v < 0.03 ? 'all in shade' : v > 0.4 && v < 0.6 ? 'about half in the sun' : v > 0.5 ? 'mostly in the sun' : 'mostly in shade');
// What the card says at one hour. `down` and `up` are how much of each is in the sun, or null when it isn't drawn
export function say(day, hour, down, up) {
  const s = sun(day, hour), where = `Sun in the ${way(s.bearing)}, ${s.high < 12 ? 'low' : `${Math.round(s.high)}° up`}.`;
  const lines = [down != null && `Your way down is ${share(down)}`, up != null && `your way up is ${share(up)}`].filter(Boolean).join(', and '); return `${where} ${lines ? `${lines[0].toUpperCase()}${lines.slice(1)}.` : 'Draw a line to see when it gets the sun.'}`;
}
export const title = hour => five(hour);
