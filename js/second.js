// A second look: the line you took on a day you got wrong, and where it crossed or passed under suspect slopes. Pure.
// Judged from the map and that morning's wind side only, the same things the player had, so there is always something to have noticed.
import { FT, spot, walk } from './plan.js';
import { above } from './tour.js';
const STEP = 6, MAX = 90;
// Drops the points that do not change the shape, so a whole run fits in a line of the season log
export function thin(pts, tol = 2.5) {
  if (pts.length < 3) return pts.map(p => ({ x: p.x, z: p.z }));
  const keep = new Set([0, pts.length - 1]), todo = [[0, pts.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), p = pts[a], q = pts[b], dx = q.x - p.x, dz = q.z - p.z, n = dx * dx + dz * dz; let far = tol, at = -1;
    for (let i = a + 1; i < b; i++) { const u = n ? Math.min(1, Math.max(0, ((pts[i].x - p.x) * dx + (pts[i].z - p.z) * dz) / n)) : 0, d = Math.hypot(pts[i].x - p.x - dx * u, pts[i].z - p.z - dz * u); if (d > far) { far = d; at = i; } }
    if (at > 0) { keep.add(at); todo.push([a, at], [at, b]); }
  }
  const out = pts.filter((_, i) => keep.has(i)).map(p => ({ x: p.x, z: p.z })); return out.length > MAX && tol < 40 ? thin(pts, tol * 1.6) : out;
}
export const flat = pts => thin(pts).flatMap(p => [Math.round(p.x), Math.round(p.z)]);
// Back into points. The log can come from a backup file, so anything odd is no line at all
export function unflat(a, t) {
  if (!Array.isArray(a) || a.length > MAX * 4 || a.length % 2 || !a.every(Number.isFinite)) return []; const out = []; for (let i = 0; i < a.length; i += 2) out.push({ x: a[i], z: a[i + 1] });
  return out.length > 1 && out.every(p => Math.abs(p.x) <= t.half + 80 && p.z >= -80 && p.z <= t.length + 80) ? out : [];
}
// Metres on or under suspect slopes, the stretches where that was, and the steepest suspect spot. `reach` is how far uphill to look
export function exposure(t, pts, reach = 90) {
  const s = pts.length > 1 ? walk(pts, STEP) : [], parts = []; let metres = 0, worst = null, run = null;
  s.forEach((p, i) => {
    const q = spot(t, p.x, p.z), bad = q.suspect || above(t, p.x, p.z, reach).exposed, d = i ? Math.hypot(p.x - s[i - 1].x, p.z - s[i - 1].z) : 0;
    if (!bad) { run = null; return; } metres += d; if (q.suspect && !(worst?.slope >= q.slope)) worst = q; if (run) run.push(p); else parts.push(run = i ? [s[i - 1], p] : [p]);
  });
  return { metres, parts: parts.filter(p => p.length > 1), worst };
}
const feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`;
// Everything the map needs for one entry in the season log
export function lookBack(t, e) {
  const down = unflat(e.way, t), up = unflat(e.up, t), a = exposure(t, down), b = exposure(t, up, 170), slid = (down.length || up.length) && Array.isArray(e.slid) && e.slid.length === 2 && e.slid.every(Number.isFinite) ? { x: e.slid[0], z: e.slid[1] } : null;
  return { title: String(e.title || ''), how: e.how, down, up, slid, parts: [...b.parts, ...a.parts], metres: Number.isFinite(e.m) ? Math.max(0, e.m) : a.metres + b.metres, climb: b.metres > a.metres, worst: a.worst || b.worst };
}
export function lookText(p) {
  if (!p.down.length && !p.up.length) return 'This day was logged before lines were kept, so there is none to show. You can still plan a better one.';
  const w = p.worst, far = p.metres * FT >= 5, broke = p.slid ? ' The cross is where the slope let go.' : '';
  if (!far && !w) return `Nothing you skied looked suspect on the map.${broke || ' It slid anyway.'} The map can be wrong, so leave room for that.`;
  return `The striped parts were on or under suspect slopes: ${feet(p.metres)}${p.climb ? ', most of it on the way up' : ''}.${w ? ` The steepest was ${Math.round(w.slope)}°, facing ${w.aspect}, near ${(Math.round(w.ft / 50) * 50).toLocaleString('en-US')} ft.` : ''}${broke}`;
}
// This time against last time. Null when there is nothing fair to compare
export function better(then, now) {
  if (!Number.isFinite(then) || then < 15) return ''; const a = feet(then), b = now < 3 ? 'none' : feet(now);
  return `${now < then * 0.5 ? 'Much better' : now < then * 0.9 ? 'Better' : now > then * 1.1 ? 'Worse' : 'About the same'}. Last time ${a} on or under suspect slopes, this time ${b}.`;
}
