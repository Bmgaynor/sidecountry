// When does the sun get there? Four slopes on one real mountain, one spring date, and the order the first sun reaches them. Pure.
// From the 10 m height grid, the date and the sun only: no slab, no snow and no wind. Sun is not a reason to go, and no words here may call a slope safe.
import { sun } from './corn.js';
import { lie, sunlit } from './relief.js';
import { clock } from './tour.js';
import { smooth } from './terrain.js';
export { FULL, add, parse, tallyText } from './briefing.js';
export const ROUNDS = 5, SPOTS = 4, SIDE = 381, CELL = 10, VIEW = 168, LETTERS = 'ABCD', GAP = 0.5, LAST = 14, MID = (SIDE - 1) / 2;   // VIEW: cells across the piece of map. GAP: hours between one slope and the next
const RAD = Math.PI / 180, STEP = 1 / 12, STAY = 0.75; export const SLANT = 0.07;   // SLANT: how squarely the sun has to hit. STAY: it has to last, so a quick glint between two ridges is not it
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const WAYS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'], way = b => WAYS[Math.round(((b % 360) + 360) % 360 / 45) % 8];
export const read = buf => Float32Array.from(new Uint16Array(buf), v => v / 10);
const height = (h, x, y) => { const i = Math.max(0, Math.min(SIDE - 2, Math.floor(x))), j = Math.max(0, Math.min(SIDE - 2, Math.floor(y))), a = x - i, b = y - j, k = j * SIDE + i; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + SIDE] * (1 - a) + h[k + SIDE + 1] * a) * b; };
// Which way a slope faces and how steep it is. The grid runs west to east, then north to south
export function facing(h, i, j) { const g = lie(h, SIDE, CELL, i, j); return { ...g, faces: (Math.atan2(-g.x, g.z) / RAD + 360) % 360 }; }
// How squarely the sun hits a slope: 1 head on, 0 or less when the slope turns its back on it
export const square = (g, s) => { const c = Math.cos(s.high * RAD); return (-g.x * Math.sin(s.bearing * RAD) * c + g.z * Math.cos(s.bearing * RAD) * c + Math.sin(s.high * RAD)) / Math.hypot(1, g.x, g.z); };
// The highest ground toward the sun, in degrees above a spot, and where it is
function skyline(h, i, j, bearing) {
  const e = Math.sin(bearing * RAD), s = -Math.cos(bearing * RAD), base = h[j * SIDE + i] + 2; let best = -9, at = null;
  for (let d = 2; d < SIDE; d += d < 60 ? 1 : 2) { const x = i + e * d, y = j + s * d; if (x < 0 || y < 0 || x > SIDE - 1 || y > SIDE - 1) break; const k = (height(h, x, y) - base) / (d * CELL); if (k > best) { best = k; at = { i: x, j: y }; } } return { high: Math.atan(best) / RAD, at };
}
export function rise(day) { let h = 4; while (sun(day, h).high < 0) h += STEP / 5; return h; }
// When the first sun that lasts gets to a spot, with and without the ridges around it, and the ridge that held it up
export function first(h, day, i, j) {
  const g = facing(h, i, j), from = rise(day); let bare = 0, real = 0, held = null, glint = 0; const on = t => { const s = sun(day, t); return s.high > 0 && square(g, s) > SLANT; };
  for (let t = from; t <= LAST; t += STEP) {
    if (!on(t)) continue; const ok = u => { const s = sun(day, u), k = skyline(h, i, j, s.bearing); if (k.high >= s.high) { held = { ...k.at, bearing: s.bearing }; return false; } return true; }, now = ok(t); if (now) glint ||= t; if (!on(t + STAY / 2) || !on(t + STAY)) continue; bare ||= t;
    if (now && [1, 2, 3].every(n => { const keep = held, y = ok(t + STAY * n / 3); if (!y) return false; held = keep; return true; })) { real = t; break; }
  }
  return real && real - glint < 0.2 ? { i, j, ...g, at: real, bare, wait: real - bare, by: real - bare > STEP ? held : null } : null;   // sun, shade and sun again makes no fair question
}
const order = (all, k) => all.map((_, i) => i).sort((a, b) => all[a][k] - all[b][k]);
// Pairs in the wrong order: 0 is all right, 1 is two neighbors swapped, 6 is backwards
export const wrong = (mine, real) => { let n = 0; for (let a = 0; a < mine.length; a++) for (let b = a + 1; b < mine.length; b++) if (real.indexOf(mine[a]) > real.indexOf(mine[b])) n++; return n; };
// A slope that makes a fair question: a finger's width either way makes no difference, and the shade drawn on the map says the same as the clock a quarter of an hour either side
function plain(h, q, p) {
  if ([[3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, b]) => { const n = first(h, q.day, p.i + a, p.j + b); return !n || Math.abs(n.at - p.at) > 0.34; })) return false;
  const g = facing(h, p.i, p.j), dark = t => { const s = sun(q.day, t); return 1 - sunlit(h, SIDE, CELL, s.bearing, s.high)[p.j * SIDE + p.i] * smooth(0, SLANT * 2, square(g, s)); }; return dark(p.at + 0.25) < 0.5 && (p.at - 0.25 <= q.rise || dark(p.at - 0.25) > 0.5);
}
// One round, or null. With `ridge`, going by the side each slope faces has to give the wrong order
export function find(h, day, ridge = false, r = Math.random, tries = 60) {
  const up = rise(day); let spare = null; for (let go = 0; go < tries; go++) {
    const room = SIDE - VIEW - 40, x = 20 + Math.floor(r() * room), y = 20 + Math.floor(r() * room), pool = [];
    for (let n = 0; n < 90 && pool.length < 24; n++) {
      const i = x + 12 + Math.floor(r() * (VIEW - 24)), j = y + 14 + Math.floor(r() * (VIEW - 26)), g = facing(h, i, j); if (g.slope < 18 || g.slope > 42) continue;
      const near = [[4, 0], [-4, 0], [0, 4], [0, -4]].map(([a, b]) => facing(h, i + a, j + b)); if (near.some(q => q.slope < 12 || Math.cos((q.faces - g.faces) * RAD) < 0.85)) continue;   // a plain slope, not a corner of one
      const f = first(h, day, i, j); if (!f || f.by && (f.by.i < x + 3 || f.by.i > x + VIEW - 3 || f.by.j < y + 3 || f.by.j > y + VIEW - 3)) continue;   // the ridge that decides it has to be on the map
      pool.push(f);
    }
    for (let n = 0; n < 40; n++) {
      const set = []; for (const p of mix(pool, r)) if (set.length < SPOTS && set.every(q => Math.abs(q.at - p.at) >= GAP && Math.hypot(q.i - p.i, q.j - p.j) > 26)) set.push(p); if (set.length < SPOTS) continue;
      const real = order(set, 'at'), q = { day, x, y, spots: set, real, trap: set.some(a => set.some(b => b.bare - a.bare > 0.25 && a.at > b.at)), rise: up }; if (q.trap !== ridge && spare) continue;
      const weak = set.find(p => !(p.ok ??= plain(h, q, p))); if (weak) { pool.splice(pool.indexOf(weak), 1); if (pool.length < SPOTS) break; continue; } if (q.trap === ridge) return q; spare = q;
    } if (spare && go > tries * 0.8) return spare;
  } return spare;
}
// Which kinds of round to ask for: in three of five, a ridge changes the order
export const kinds = (r = Math.random) => mix([true, true, true, false, false], r);
// Shade over the piece of map at one hour, 0 to 1 per cell: the ridges' shadows, and slopes turned away from the sun
export function shade(h, q, t) {
  const s = sun(q.day, t), lit = sunlit(h, SIDE, CELL, s.bearing, s.high), out = new Float32Array(VIEW * VIEW); for (let j = 0; j < VIEW; j++) for (let i = 0; i < VIEW; i++) out[j * VIEW + i] = 1 - lit[(q.y + j) * SIDE + q.x + i] * smooth(0, SLANT * 2, square(lie(h, SIDE, CELL, q.x + i, q.y + j), s)); return out;
}
const side = p => `Faces ${way(p.faces)}`;
export const quarter = t => clock(Math.round(t * 12) / 12);
export function why(p, q) {
  if (p.wait >= 0.3) return `${side(p)}, but the ground to the ${way(p.by.bearing)} keeps it in shade. Without that, sun at ${quarter(p.bare)}.`;
  return p.at - q.rise < 0.75 ? `${side(p)}, with nothing much in the way.` : `${side(p)}, so the sun has to come round first.`;
}
export const intro = q => `The sun comes up in the ${way(sun(q.day, q.rise).bearing)} at ${quarter(q.rise)} and swings south.`;
const long = h => { const m = Math.round(h * 12) * 5, a = Math.floor(m / 60), b = m % 60; return `${a ? `${a} h` : ''}${a && b ? ' ' : ''}${b ? `${b} min` : ''}`; };
export function judge(q, mine) {
  const n = wrong(mine, q.real), points = n ? n === 1 ? 1 : 0 : 2; let late = -1, soon = -1, off = 0;
  for (let a = 0; a < mine.length; a++) for (let b = a + 1; b < mine.length; b++) { const d = q.spots[mine[a]].at - q.spots[mine[b]].at; if (d > off) { off = d; late = mine[a]; soon = mine[b]; } }
  const last = q.spots[q.real.at(-1)], p = q.spots[late], ridge = !!p && p.wait >= 0.3;
  return { good: points === 2 ? true : points ? null : false, points, wrong: n, ridge, title: ['The sun took another way round', 'One pair swapped', 'You saw it coming'][points],
    text: n ? `${LETTERS[soon]} had sun ${long(off)} before ${LETTERS[late]}. ${ridge ? `The ground to the ${way(p.by.bearing)} holds ${LETTERS[late]} in shade.` : p.at - q.rise < 0.75 ? `${LETTERS[late]} faces ${way(p.faces)}, a bit further round from the sunrise.` : `${LETTERS[late]} faces ${way(p.faces)}, so the sun has to come round first.`}` : `${LETTERS[q.real[0]]} first, and ${LETTERS[q.real.at(-1)]} ${long(last.at - q.spots[q.real[0]].at)} later.` };
}
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), out = all.filter(v => v.points < 2), ridge = out.filter(v => v.ridge).length;
  const tip = !out.length ? 'Sides and shadows, both read right.' : ridge * 2 > out.length ? 'The side a slope faces is half of it. Then look toward the sun for higher ground.' : 'Start with the side each slope faces: east first, then south, then west. Then look for ridges in the way.';
  return { sum, good: sum >= 8 ? true : sum < 4 ? false : null, title: sum >= 8 ? 'Up before the sun' : sum >= 4 ? 'Half in the light' : 'Still in the shade', text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${all.length * 2}. ${tip}` };
}
// A mountain and a date for each round. Mountains repeat only when there are not enough of them, and dates never do when it can be helped
export function deal(hills, days, r = Math.random) { if (!hills.length || !days.length) return null; const d = mix(days, r); let ids = []; return Array.from({ length: ROUNDS }, (_, i) => { if (!ids.length) ids = mix(hills, r); return { hill: ids.pop(), day: d[i % d.length] }; }); }
