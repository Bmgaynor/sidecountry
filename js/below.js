// What's below you? What a slide on each suspect stretch of a drawn line would run into. Pure.
// Read from the ground and trees alone, never from where the slab really is. Open ground below is still not safe, and the words must never say it is.
import { spot, walk } from './plan.js';
const STEP = 8, FAR = 420, FLAT = Math.tan(12 * Math.PI / 180), STOP = Math.tan(21 * Math.PI / 180), SHORT = 12;
export const KINDS = { cliff: 'Cliff', gully: 'Gully', trees: 'Trees', open: 'Opens out' };
const HARD = { open: 0, trees: 1, gully: 2, cliff: 3 };
// Trunks within a few metres of a point. Rocks count: they hurt just as much
function trunks(t, x, z, r = 9) { let n = 0; const T = v => Math.floor(v / 48); for (let i = T(x - r); i <= T(x + r); i++) for (let j = T(z - r); j <= T(z + r); j++) for (const k of t.tile(i, j)) if (Math.hypot(k.x - x, k.z - z) < r) n++; return n; }
// Ground that rises on both sides of the fall line, so snow from a wide slope ends up in a narrow place
function gully(t, x, z, g, m) { const h = t.height(x, z), px = -g.z / m, pz = g.x / m, up = (d, s) => t.height(x + px * d * s, z + pz * d * s) - h; return Math.min(up(16, 1), up(16, -1)) > 3 && Math.min(up(30, 1), up(30, -1)) > 7; }
// Follows the fall line from a point to where a slide would run out of steam, and says the first thing in the way. `through` goes on past everything, for how far it could reach
export function runout(t, x, z, through = false) {
  const h0 = t.height(x, z), path = [{ x, z }]; let run = 0, flat = 0, thick = 0, deep = 0, edge = false;
  while (run < FAR) {
    const g = t.grad(x, z), m = Math.hypot(g.x, g.z); if (m < 0.03) break; x -= g.x / m * STEP; z -= g.z / m * STEP; run += STEP;
    if (Math.abs(x) > t.half - 12 || z > t.length || z < 0) { edge = true; break; } path.push({ x, z }); const meet = kind => ({ kind, x, z, run, path, edge });
    flat = m < FLAT ? flat + 1 : 0; if (through) { if (flat >= 3 || run > 60 && (h0 - t.height(x, z)) / run < STOP) break; continue; }
    if (spot(t, x, z).slope > 50) return meet('cliff');
    deep = gully(t, x, z, g, m) ? deep + 1 : 0; if (deep >= 3) return meet('gully');
    thick = trunks(t, x, z) >= 4 ? thick + 1 : Math.max(0, thick - 1); if (thick >= 3) return meet('trees');
    if (flat >= 3 || run > 60 && (h0 - t.height(x, z)) / run < STOP) break;
  }
  return { kind: 'open', x, z, run, path, edge };
}
// The suspect stretches of a line, each with the worst thing below any part of it. Short gaps are bridged, so one slope is one stretch
export function below(t, pts) {
  const s = walk(pts, 6).map(p => spot(t, p.x, p.z)), out = []; let run = null, gap = 0; const shut = () => { if (run && run.length * 6 >= SHORT) out.push(run); run = null; };
  for (const q of s) { if (q.suspect) { (run ||= []).push(q); gap = 0; } else if (run && ++gap > 6) shut(); } shut();
  return out.map(part => { let worst = null; for (let i = 0; i < part.length; i += 4) { const r = runout(t, part[i].x, part[i].z); if (!worst || HARD[r.kind] > HARD[worst.kind]) worst = { ...r, from: { x: part[i].x, z: part[i].z } }; } return { ...worst, metres: part.length * 6, ft: part[0].ft, slope: Math.max(...part.map(q => q.slope)) }; });
}
const TIMES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], num = n => TIMES[n] || String(n), up = s => s[0].toUpperCase() + s.slice(1);
const ORDER = ['cliff', 'gully', 'trees'], INTO = { cliff: 'over a cliff', gully: 'into a gully, where snow piles deep', trees: 'into trees' }, HAD = { cliff: 'a cliff', gully: 'a gully', trees: 'trees' };
const join = a => (a.length < 3 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const count = all => { const n = { cliff: 0, gully: 0, trees: 0, open: 0 }; for (const q of all) n[q.kind]++; return n; };
// Under the line on the map. Empty when nothing on it is suspect
export function belowText(all) {
  if (!all.length) return ''; const n = count(all), bad = ORDER.filter(k => n[k]), one = all.length === 1;
  if (!bad.length) return `What's below: ${one ? 'your suspect stretch opens out' : 'your suspect stretches open out'}. A slide there could still catch and bury you.`;
  if (one) return `What's below: a slide on your suspect stretch would carry you ${INTO[bad[0]]}.`;
  const say = bad.map((k, i) => `${num(n[k])} ${i ? '' : 'would carry you '}${INTO[k].replace(', where snow piles deep', '')}`); if (n.open) say.push(`${num(n.open)} ${n.open === 1 ? 'opens' : 'open'} out`);
  return `What's below your ${num(all.length)} suspect stretches, if they slid: ${join(say)}.${n.open ? " Opening out still isn't safe." : ''}`;
}
// At the end of the day, about the line you really skied. Null when there is nothing to say, or when someone was hurt
export function belowSaid(t, trail, how) {
  if (how !== 'road' || trail.length < 2) return null; const all = below(t, trail); if (!all.length) return null; const n = count(all), bad = ORDER.filter(k => n[k]), traps = all.length - n.open;
  if (!traps) return { traps, text: `${all.length === 1 ? 'The suspect stretch you skied opened' : `The ${num(all.length)} suspect stretches you skied all opened`} out below, with nothing to be swept into. That's a better place to be wrong. It can still bury you.` };
  return { traps, text: `${all.length === 1 ? 'The suspect stretch you skied' : traps === all.length ? `All ${num(traps)} suspect stretches you skied` : `${up(num(traps))} of the ${num(all.length)} suspect stretches you skied`} had ${join(bad.map(k => HAD[k]))} below. Even a small slide is serious when it carries you into something.` };
}
