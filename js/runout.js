// How far would it run? Five real slopes, a start marked on each, and a flag where you think a slide would run out. Pure.
// Marked with the angle from the flag back up to the start, on the lidar ground alone: no wind, no snow, and never where the slab really is.
// The angles are the game's own estimate, with a wide edge on purpose. No published limit is behind them, and no words here may call a spot safe.
import { FT, grade, spot } from './plan.js';
export { TRIES, deal, swap } from './stops.js';
export const ROUNDS = 5, FULL = ROUNDS * 2, KEEP = 60, NEARLY = 27, FAR = 20, FAINT = 9, STEP = 6, CELL = 10;   // NEARLY: many would still be moving here. FAR: few get past here. FAINT: how far on the dashes go
const RAD = Math.PI / 180, SHORT = NEARLY + 0.4;
// The way a slide would go: down the fall line, but with some way on it, so a small dip doesn't turn it. Each point knows the angle back up to the start and how far out it is
export function path(t, x, z, end = FAINT) {
  const h0 = t.height(x, z), at = { x, z }, out = [{ x, z, deg: 90, far: 0, drop: 0 }]; let dx = 0, dz = 0, edge = false;
  for (let n = 0; n < 200; n++) {
    const g = grade(t, x, z, 12), m = Math.hypot(g.x, g.z); if (m > 0.02) { const keep = n ? Math.max(0.5, 0.9 - m) : 0; dx = dx * keep - g.x / m * (1 - keep); dz = dz * keep - g.z / m * (1 - keep); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
    x += dx * STEP; z += dz * STEP; if (Math.abs(x) > t.half - 14 || z < 4 || z > t.length - 14) { edge = true; break; }
    const far = Math.hypot(x - at.x, z - at.z), drop = h0 - t.height(x, z), deg = Math.atan2(drop, far) / RAD; out.push({ x, z, deg, far, drop }); if (deg < end || n > 12 && far < out[n - 8].far) break;
  } return { pts: out, edge };
}
// How far down the path the angle last stands at this many degrees
const reach = (p, deg) => p.findLastIndex(q => q.deg >= deg);
// The snow comes from a stretch of slope, not a point, so the answer is a fan: squares of ground with the steepest angle back up from each
export function fan(t, a) {
  const g = grade(t, a.x, a.z, 12), m = Math.hypot(g.x, g.z) || 1, cells = new Map();
  for (let s = -42; s <= 42; s += 7) { const x = a.x - g.z / m * s, z = a.z + g.x / m * s, q = spot(t, x, z); if (q.slope < 25 || q.cover > 0.55) continue; for (const p of path(t, x, z, FAR).pts) for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const i = Math.round(p.x / CELL) + u, j = Math.round(p.z / CELL) + v, k = `${i},${j}`; if (p.deg >= FAR && (cells.get(k)?.deg ?? 0) < p.deg) cells.set(k, { x: i * CELL, z: j * CELL, deg: p.deg }); } }
  return [...cells.values()];
}
// One slope to ask about: open and steep at the start, and room on the map for a flag that goes too far. Null when this run has none
// Small slopes and big ones come up as often as each other, and the dashes go on past the edge by a different amount each time, so no fixed distance and no fixed share of the dashes does the job
const SIZES = [[110, 190], [190, 290], [290, 480]];
export function find(t, r = Math.random, tries = 900, wide = 540) {
  const size = SIZES[Math.floor(r() * 3)]; for (let i = 0; i < tries; i++) {
    let x = (r() * 2 - 1) * (t.half - 60), z = 40 + r() * (t.length - 300); const s = spot(t, x, z); if (s.slope < 31 || s.slope > 47 || s.cover > 0.35) continue;
    // Up to where the steep part begins, because that is where slabs tend to break
    for (let n = 0; n < 16; n++) { const g = grade(t, x, z), m = Math.hypot(g.x, g.z), a = x + g.x / m * STEP, b = z + g.z / m * STEP; if (Math.abs(a) > t.half - 40 || b < 24) break; const q = spot(t, a, b); if (q.slope < 31 || q.slope > 48 || q.cover > 0.4) break; x = a; z = b; }
    const { pts } = path(t, x, z), near = reach(pts, NEARLY), far = reach(pts, FAR), end = pts.at(-1); if (near < 8 || far < 0 || end.deg > 18.5) continue;
    const [lo0, hi0] = i < tries * 0.7 ? size : [110, 480]; if (pts[far].far < lo0 || pts[far].far > hi0 || pts[near].drop < 30 || pts[far].far - pts[near].far < 25) continue; if (pts.slice(5, near).some(p => p.deg < NEARLY - 1)) continue;   // one clear edge, not two
    const most = pts[far].far * (r() < 0.5 ? 1.08 + r() * 0.3 : 1.8 + r() * 1.4), cut = pts.findIndex(p => p.far > most); if (cut > 0) pts.length = cut;
    const xs = pts.map(p => p.x), zs = pts.map(p => p.z), lo = Math.min(...xs), hi = Math.max(...xs); wide = Math.min(wide, t.half * 2); if (hi - lo > wide - 90) continue;
    return { a: { x, z }, ft: spot(t, x, z).ft, pts, near: pts[near], far: pts[far], left: Math.max(-t.half, Math.min(t.half - wide, (lo + hi - wide) / 2)), from: Math.max(0, Math.min(...zs) - 40), to: Math.min(t.length, Math.max(...zs) + 30) };
  } return null;
}
// A tap puts the flag on the nearest part of the dashed way down. Null right at the start
export function flag(q, x, z) { const p = q.pts.reduce((b, p) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(b.x - x, b.z - z) ? p : b)); return p.far < 20 ? null : p; }
const feet = (m, to = 10) => `${(Math.round(m * FT / to) * to).toLocaleString('en-US')} ft`;
export const ASK = { title: 'How far would it run?', text: 'Say the slope at the dot slides. Tap the dashes where you think the last of the snow would stop.' };
export const flagText = p => `Your flag is ${feet(p.drop)} below the start. Is it far enough out? Use the bar on the map.`;
export const RULE = "The game's guess: a slide runs out about twice as far as it drops, sometimes nearly three times.";
export function judge(q, p) {
  // Close to the start the angle can be low because the steep part is still to come, so going far enough is asked first
  const deg = Math.round(p.deg), short = p.deg > SHORT || p.far < q.near.far, long = p.deg < FAR - 0.5 && !short, dips = short && q.pts.some(o => o.far > p.far && o.deg > p.deg + 0.8), points = short ? (p.far >= q.near.far * 0.75 ? 1 : 0) : long ? (p.deg >= 17 ? 1 : 0) : 2, ratio = (p.far / p.drop).toFixed(1).replace('.0', '');
  const title = points === 2 ? 'About there' : short ? points ? 'A bit short' : 'It would run right past' : points ? 'On the careful side' : 'Further than most ever go';
  const text = points === 2 ? 'Your flag is in the fuzzy edge, where most would have stopped and some would not.' : short ? `Snow keeps going after the slope eases off. ${points ? 'Some' : 'Many'} slides would reach your flag and keep moving.` : points ? 'Few would get this far. If you have to guess wrong, guess this way.' : 'Hardly any would get this far. Too careful is the better mistake, but this leaves you nowhere to be.';
  return { deg: p.deg, points, short, long, good: points === 2 ? true : points ? null : false, title, text, rows: [
    { ok: points === 2 ? 'yes' : points ? 'near' : 'no', text: `${deg}° from your flag back up to the start: ${ratio} times as far out as down${dips ? ', and it gets steeper below' : ''}` }, { ok: 'near', text: `Fuzzy edge: ${NEARLY}° down to ${FAR}°, or ${feet(q.near.far, 50)} to ${feet(q.far.far, 50)} out` }] };
}
export const NOTE = "Red: likely in its way. Fading: it could get there. The angles are the game's own estimate, and big slides go further, through trees too. Outside the red is not a promise.";
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), short = all.filter(v => v.short).length, long = all.filter(v => v.long).length;
  const tip = !short && !long ? 'You left it room to run.' : short >= long ? 'You stopped them too soon. Count the drop first, then go more than twice that far out.' : 'You sent them a long way. Count the drop, then go out a bit more than twice as far.';
  return { sum, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'You know where it ends' : sum >= FULL * 0.4 ? 'Closer each time' : 'Give it more room', text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${FULL}. ${tip}` };
}
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isFinite(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${Math.max(...a)} out of ${FULL}.` : '');
