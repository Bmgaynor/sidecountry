// Spring corn and the sun. Pure. Snow that froze overnight thaws one slope at a time as the sun comes round: ice, then corn, then mush.
// Built from the morning brief, the date and the clock, so a player with a compass and a watch can work it out too.
import { clamp, smooth } from './terrain.js';
import { clock } from './tour.js';
const LAT = 47.75 * Math.PI / 180, LON = -121.09, RAD = Math.PI / 180;
// US daylight time: second Sunday in March to the first Sunday in November
const nth = (y, m, n) => { const d = new Date(Date.UTC(y, m, 1)).getUTCDay(); return Date.UTC(y, m, 1 + (7 - d) % 7 + (n - 1) * 7); };
const zone = day => { const t = Date.parse(day), y = +day.slice(0, 4); return t >= nth(y, 2, 2) && t < nth(y, 10, 1) ? -7 : -8; };
// Where the sun is: compass bearing it shines from, and height above the horizon, in degrees. `hour` is wall-clock time.
export function sun(day, hour) {
  const n = (Date.parse(day) - Date.UTC(+day.slice(0, 4), 0, 0)) / 864e5, B = 2 * Math.PI * (n - 81) / 364, eot = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60;
  const dec = 23.45 * RAD * Math.sin(2 * Math.PI * (284 + n) / 365), H = (hour - zone(day) + LON / 15 + eot - 12) * 15 * RAD;
  const up = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H), e = -Math.cos(dec) * Math.sin(H), no = Math.cos(LAT) * Math.sin(dec) - Math.sin(LAT) * Math.cos(dec) * Math.cos(H);
  return { bearing: (Math.atan2(e, no) / RAD + 360) % 360, high: Math.asin(up) / RAD };
}
// The same, as a unit vector on a slope whose fall line points at `azimuth` (+z downhill, +x the skier's left)
export function sunOn(day, hour, azimuth) {
  const s = sun(day, hour), c = Math.cos(s.high * RAD), a = (azimuth - s.bearing) * RAD; return { x: Math.sin(a) * c, y: Math.sin(s.high * RAD), z: Math.cos(a) * c, high: s.high };
}
// The last light: the sun a few degrees up, on its way down
export function evening(day) { let h = 21; while (sun(day, h).high < 4) h -= 0.05; return h; }

// Is this a corn day? Spring, a freeze overnight, no new snow, and a sunny forecast.
export function cornDay(b, w) {
  const m = +b.day.slice(5, 7), cold = Math.min(b.lo, b.obs?.temp ?? 99); return m >= 3 && m <= 6 && cold <= 32 && b.new72 <= 2 && w.cloud <= 0.5 && !w.fall && b.hi >= 38;
}
export const HOURS = [8, 10, 12, 14];
// The times you can drop in, as [hour, name]. On corn days the hour matters. On any clear day you can wait for the evening light. Empty when neither is on offer
export function dropTimes(b, w) {
  const corn = cornDay(b, w), late = w.cloud <= 0.5 && !w.fall ? evening(b.day) : 0; return { corn, late, list: !late ? [] : [...(corn ? HOURS.map(h => [h, clock(h)]) : [[0, 'Morning']]), [late, `${clock(Math.round(late * 4) / 4)}, last light`]] };
}
export const nearestTime = (list, hour) => list.reduce((a, b) => (Math.abs(b[0] - hour) < Math.abs(a[0] - hour) ? b : a))[0];
// How soft the snow is on every way a slope can face, at one hour: below 0 frozen, 0 to 1.2 corn, beyond that mush.
export class Thaw {
  constructor(b, w, azimuth, hour) {
    this.hour = hour; this.R = 1.6; this.N = 33; const { N, R } = this, soft = this.soft = new Float32Array(N * N), rise = this.first(b.day), dt = 0.25, steps = [];
    const frost = clamp((33 - Math.min(b.lo, b.obs?.temp ?? 99)) / 14, 0, 1), start = -0.45 - frost * 0.5;
    for (let h = rise; h < hour; h += dt) { const s = sunOn(b.day, h, azimuth), warm = Math.max(0, Math.sin((h - 8) / 14 * Math.PI)); steps.push([s, (b.hi - 34) / 30 * warm * 0.16]); }
    this.steps = steps; this.dt = dt;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const gx = (i / (N - 1) * 2 - 1) * R, gz = (j / (N - 1) * 2 - 1) * R, l = 1 / Math.hypot(1, gx, gz); let q = start;
      for (const [s, air] of steps) q = Math.max(start, q + dt * ((s.high > 0 ? Math.max(0, (-gx * s.x + s.y - gz * s.z) * l) : 0) * 0.56 * (1 - w.cloud * 0.5) + air - 0.13));
      soft[j * N + i] = q;
    }
  }
  // Hours of direct sun a slope has had so far: what you can work out from a compass and a clock
  sunHours(g) { const l = 1 / Math.hypot(1, g.x, g.z); return this.steps.filter(([s]) => s.high > 0 && (-g.x * s.x + s.y - g.z * s.z) * l > 0.25).length * this.dt; }
  first(day) { let h = 4; while (sun(day, h).high < 1) h += 0.1; return h; }
  // From the slope's gradient. Shade under trees keeps snow firm for longer.
  at(g, cover = 0) {
    const { N, R, soft } = this, u = clamp((g.x / R + 1) / 2 * (N - 1), 0, N - 1.001), v = clamp((g.z / R + 1) / 2 * (N - 1), 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i;
    return soft[k] * (1 - a) * (1 - b) + soft[k + 1] * a * (1 - b) + soft[k + N] * (1 - a) * b + soft[k + N + 1] * a * b - 0.5 * smooth(0.15, 0.7, cover);
  }
}
export const surface = s => (s < 0 ? 'ice' : s <= 1.2 ? 'corn' : 'mush');
export const wetness = s => smooth(1.2, 1.9, s);
export const SURFACE = { ice: 'Still frozen hard', corn: 'Corn: soft on top, firm underneath', mush: 'Sun-soaked mush' };
