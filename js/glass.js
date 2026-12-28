// Look before you climb: a minute with binoculars near the bottom of the run. Where to stand, what is up there to notice, and what it says. Pure.
// Signs come from that morning's wind, snow and sun and the shape of the hill, never from where the slab really is. They are made up and always labelled so, and seeing nothing never means safe.
import { rng } from './terrain.js';
import { compass } from './days.js';
import { FT, spot } from './plan.js';
import { strength } from './windsign.js';
import { sunOn } from './corn.js';
export const EYE = 6, CROWN = 0.13, HID = 0.6, NAMES = { lip: 'Drift lip', debris: 'Slide debris', plume: 'Blowing snow', sun: 'Sun on it', tracks: 'Old tracks' };
const cover = (t, x, z) => (t.cover ? t.cover(x, z) : 0), steepAt = (t, x, z) => t.slopeOf(t.grad(x, z));
// Can you see this patch of snow from down there? The ground gets in the way, and so do trees near the line of sight
export function sees(t, a, x, z, up = 2) {
  const yb = t.height(x, z) + up, d = Math.hypot(x - a.x, z - a.z); for (let s = 24; s < d - 10; s += 14) { const f = s / d, X = a.x + (x - a.x) * f, Z = a.z + (z - a.z) * f, y = a.y + (yb - a.y) * f, h = t.height(X, Z); if (h > y || s > 60 && h + 11 > y && cover(t, X, Z) > 0.35) return false; } return true;
}
// The trees right in front of you are left out: you picked a spot where they don't matter
export const infront = (a, k) => k.z > a.z - 70 || Math.abs(k.x - a.x) < 30 && k.z > a.z - 160;
// The same question asked of every tree on the way, each one a cone. Slower, so only for the few places that matter
export function open(t, a, x, z, up = 2) {
  const yb = t.height(x, z) + up, dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d, seen = new Set();
  for (let s = 40; s < d; s += 30) { const i = Math.floor((a.x + ux * s) / 48), j = Math.floor((a.z + uz * s) / 48); for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const id = `${i + p},${j + q}`; if (seen.has(id)) continue; seen.add(id); for (const k of t.tile(i + p, j + q)) { const X = k.x - a.x, Z = k.z - a.z, along = X * ux + Z * uz; if (along < 20 || along > d - 3) continue; const off = Math.abs(X * uz - Z * ux); if (off > k.h * CROWN) continue; if (a.y + (yb - a.y) * along / d < k.y + k.h * (1 - off / (k.h * CROWN)) && !infront(a, k)) return false; } } } return true;
}
// An opening near the bottom with the most of the hill in view. Closer to the middle is better, so the run itself is in front of you
export function vantage(t) {
  const top = []; for (let z = 12; z < t.length * 0.66; z += 44) for (let x = -t.half + 40; x < t.half - 30; x += 44) if (steepAt(t, x, z) > 25) top.push([x, z]);
  const all = []; for (let z = t.length * 0.62; z <= t.length - 8; z += 42) for (let x = -t.half + 60; x <= t.half - 60; x += 55) {
    if (cover(t, x, z) > 0.45) continue; const a = { x, z, y: t.height(x, z) + EYE }; let n = 0; for (const [p, q] of top) if (q < z - 220 && sees(t, a, p, q)) n++; all.push([n * (1 - Math.abs(x) / t.half * 0.35), a]);
  }
  let best = null, most = -1; for (const [n, a] of all.sort((p, q) => q[0] - p[0]).slice(0, 14)) { let k = 0, m = 0; top.forEach(([p, q], i) => { if (i % 4 || q > a.z - 220 || cover(t, p, q) > 0.35) return; m++; if (sees(t, a, p, q) && open(t, a, p, q)) k++; }); const v = n * (0.15 + k / Math.max(1, m)); if (v > most) { most = v; best = a; } }
  return best || { x: 0, z: t.length - 10, y: t.height(0, t.length - 10) + EYE };
}
// Is the sun on this patch? Its own slope first, then any ridge in the way
export function lit(t, sun, x, z) {
  if (!(sun.high > 0)) return 0; const g = t.grad(x, z), k = (-g.x * sun.x + sun.y - g.z * sun.z) / Math.hypot(1, g.x, g.z); if (k <= 0) return 0; const y = t.height(x, z) + 2, l = Math.hypot(sun.x, sun.z) || 1, up = sun.y / l;
  for (let s = 16; s < 480; s += 18) if (t.height(x + sun.x / l * s, z + sun.z / l * s) > y + up * s) return 0; return k;
}
// What there is to notice this morning. `hour` is when you'd be standing there
export function look(t, hour) {
  const b = t.dayInfo, w = t.weather, from = vantage(t), sun = sunOn(b.day, hour, t.azimuth), r = rng(t.seed ^ 0x3c6ef35f), list = [], hidden = w.flat > HID; if (hidden) return { from, hour, sun, hidden, list };
  const s = strength(t), mph = Math.max(b.windMph ?? 0, b.obs?.air?.[1] ?? 0), L = Math.hypot(t.wind.x, t.wind.z), ux = t.wind.x / L, uz = t.wind.z / L, room = t.half - 30, all = []; for (let z = 14; z < Math.min(from.z - 200, t.length * 0.8); z += 14) for (let x = -room; x <= room; x += 14) all.push({ x, z, r: r() });
  // The best of a shuffled handful, well away from what is already there
  const around = [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]], bare = p => around.filter(([a, b]) => open(t, from, p.x + a, p.z + b, 2.5)).length >= 4;
  const pick = (score, gap = 110) => { const few = []; for (const p of all) { if (list.some(q => Math.hypot(q.x - p.x, q.z - p.z) < gap)) continue; const v = score(p.x, p.z) * (0.7 + p.r * 0.3); if (v > 0) few.push([v, p]); } few.sort((a, b) => b[0] - a[0]); let n = 0; for (const [, p] of few) { if (!sees(t, from, p.x, p.z, 3)) continue; if (bare(p)) return p; if (++n > 160) break; } return null; };
  const clearOf = (x, z) => cover(t, x, z) < 0.3, add = (kind, p, more = {}) => p && list.push({ kind, x: p.x, z: p.z, name: NAMES[kind], ...more }), high = t.height(0, 6);
  if (s >= 0.5) add('lip', pick((x, z) => { if (!crest(t, x, z, ux, uz) || !clearOf(x, z)) return 0; return 1 + (t.height(x, z) - from.y) / 400; }));
  if ((b.new72 >= 5 || b.rain || mph >= 25 && b.new72 >= 2) && r() < 0.8) { const faces = new Map(); let face = ''; const p = pick((x, z) => { if (!clearOf(x, z) || steepAt(t, x, z) > 24) return 0; const g = t.grad(x, z), m = Math.hypot(g.x, g.z); if (m < 0.12) return 0; let sus = 0, X = x, Z = z; face = ''; for (let d = 0; d < 13; d++) { const q = t.grad(X, Z), l = Math.hypot(q.x, q.z); if (l < 0.05) break; X += q.x / l * 12; Z += q.z / l * 12; if (Math.abs(X) > room || Z < 0) break; const k = spot(t, X, Z); if (k.suspect) { sus++; face ||= k.aspect; } } if (sus >= 4) faces.set(`${x},${z}`, face); return sus >= 4 ? 0.5 + sus / 13 : 0; }); if (p) add('debris', p, { face: faces.get(`${p.x},${p.z}`) }); }
  if (mph >= 12 && b.new72 >= 2) add('plume', pick((x, z) => (clearOf(x, z) && t.height(x, z) > high - 160 && t.height(x, z) > t.height(x + ux * 26, z + uz * 26) + 5 && t.height(x, z) >= t.height(x - ux * 26, z - uz * 26) - 4 ? 1 + (t.height(x, z) - high) / 160 : 0), 90));
  if (sun.high > 2 && w.cloud <= 0.5) add('sun', pick((x, z) => { const a = steepAt(t, x, z); return a < 31 || a > 48 || !clearOf(x, z) ? 0 : Math.max(0, lit(t, sun, x, z) - 0.25); }));
  if (b.new24 < 3 && !b.rain && r() < 0.55) add('tracks', pick((x, z) => { const a = steepAt(t, x, z); return a < 22 || a > 36 || !clearOf(x, z) || !clearOf(x, z + 60) ? 0 : 1; }));
  return { from, hour, sun, hidden, list };
}
// Where the wind tops out: gentler on the side it came from, steep and sheltered just past it
export const crest = (t, x, z, ux, uz) => { const g = t.grad(x + ux * 14, z + uz * 14), y = t.height(x, z); return t.slopeOf(g) >= 29 && (-g.x * ux - g.z * uz) / Math.hypot(g.x, g.z) > 0.45 && y - t.height(x - ux * 16, z - uz * 16) < 8 && steepAt(t, x - ux * 12, z - uz * 12) < 29; };
export function signText(t, q) {
  const lee = compass(t.dayInfo.windFrom + 180), from = compass(t.dayInfo.windFrom), face = q.face || spot(t, q.x, q.z).aspect;
  return { lip: `A lip of drifted snow hangs off the ridge. The ${from} wind built it, and dropped more on the slope just below.`, debris: `Broken blocks at the foot of a ${face}-facing slope. Something up there slid lately, so other slopes like it might.`, plume: `Snow is streaming off the top. The wind is still at work, and that snow lands on ${lee}-facing slopes.`, sun: `The sun is already on this ${face}-facing slope. ${t.corn ? 'It softens first, and turns to mush first.' : 'If the day warms up, this is where it shows first.'}`, tracks: "Someone's old tracks. The slope held for them, that day. It says nothing about today." }[q.kind];
}
// A sunny morning lights more than one slope, and any steep one you point at will do
export const sunny = (t, o, x, z) => { const a = steepAt(t, x, z); return a >= 29 && a <= 50 && lit(t, o.sun, x, z) > 0.2; };
// Anything else you point at
export function plain(t, x, z) { const s = spot(t, x, z), a = Math.round(s.slope); return s.cover > 0.4 ? 'Trees. Nothing that stands out.' : s.slope > 50 ? 'A cliff band. Steep, but nothing new about it.' : `Plain snow, facing ${s.aspect}. Nothing that stands out from here.${a >= 30 ? ' That is no promise.' : ''}`; }
const num = n => ['none', 'one', 'two', 'three', 'four', 'five'][n] || String(n);
export function endText(o, seen) {
  if (o.hidden) return { title: 'Lost in the cloud', text: "You can't see the hill this morning. That tells you something too: the forecast is all you have until you're on it.", left: 0 };
  const left = o.list.length - seen.length; if (!o.list.length) return { title: 'Nothing stood out', text: 'From down here the hill looks quiet. Most slabs look like plain snow, so this is not good news, just no news.', left };
  return { title: !seen.length ? 'You missed something' : left ? 'Good look' : "You didn't miss a thing", text: `${seen.length ? `You noticed ${num(seen.length)} ${seen.length === 1 ? 'thing' : 'things'}, now on your map.` : 'Nothing goes on your map yet.'} ${left ? `There ${left === 1 ? 'is one more' : `are ${num(left)} more`} up there.` : "Some trouble can't be seen from here at all."}`, left };
}
export const feet = (t, a, q) => `${(Math.round(Math.hypot(q.x - a.x, q.z - a.z) * FT / 100) * 100).toLocaleString('en-US')} ft away`;
