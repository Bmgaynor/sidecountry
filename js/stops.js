// Where would you stop? Five real slopes on the topo map: you ski first, then pick a place to wait and watch your partner come down. Pure.
// Judged from the map and the wind side alone, never from where the slab really is. The words may never call a spot safe.
import { FT, spot, walk } from './plan.js';
import { above } from './tour.js';
import { runout } from './below.js';
export const ROUNDS = 5, FULL = ROUNDS * 2, KEEP = 60;
export const CELL = 12; const STEP = 8, EYE = 1.7, NEAR = 170, FAR = 280, mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const key = (x, z) => `${Math.round(x / CELL)},${Math.round(z / CELL)}`;
// Five different runs, each on a past morning of its own when there are enough of them
export function deal(runs, days, r = Math.random) {
  if (!runs.length || !days.length) return null; let ids = [], left = []; return Array.from({ length: ROUNDS }, () => { if (!ids.length) ids = mix(runs, r); if (!left.length) left = mix(days, r); return { line: ids.pop(), day: left.pop() }; });
}
// Not every run has a fair slope for every wind. After a miss, try one more morning, then move on to a run this set hasn't used. Twice round all of them is plenty
export const TRIES = 40;
export function swap(set, i, n, runs, days, r = Math.random) { const day = days[Math.floor(r() * days.length)], { line } = set[i]; if (n % 2) return { line, day }; const from = runs.indexOf(line), next = runs.map((_, k) => runs[(from + 1 + k) % runs.length]); return { line: next.find(l => !set.some((q, k) => k <= i && q.line === l)) || next[0], day }; }
// The line your partner will ski: from gentler ground above a suspect slope, down its fall line to where it eases off. Null when it isn't a fair one
function pitch(t, x, z) {
  const go = (x, z, s) => { const g = t.grad(x, z), m = Math.hypot(g.x, g.z); return m < 0.05 ? null : { x: x + g.x / m * STEP * s, z: z + g.z / m * STEP * s }; }, room = p => p && Math.abs(p.x) < t.half - 36 && p.z > 24 && p.z < t.length - 24;
  let p = { x, z }, easy = 0; for (let i = 0; i < 14 && easy < 2; i++) { const q = go(p.x, p.z, 1); if (!room(q)) break; p = q; easy = spot(t, p.x, p.z).slope < 27 ? easy + 1 : 0; }
  const raw = [p]; easy = 0; while (raw.length < 42) { const q = go(p.x, p.z, -1); if (!room(q)) break; raw.push(p = q); easy = spot(t, p.x, p.z).slope < 22 ? easy + 1 : 0; if (easy > 2 && raw.length > 14) break; } if (raw.length < 16 || raw[0].z < 60 || p.z - raw[0].z < raw.length * STEP * 0.35) return null;   // clear of the top edge, and down the map
  const pts = raw.map((_, i) => { const a = raw.slice(Math.max(0, i - 2), i + 3); return { x: a.reduce((s, v) => s + v.x, 0) / a.length, z: a.reduce((s, v) => s + v.z, 0) / a.length }; }), s = pts.map(q => spot(t, q.x, q.z)), sus = s.filter(q => q.suspect).length;
  return sus * STEP < 40 || s.some(q => q.slope > 50) || s.reduce((n, q) => n + q.cover, 0) / s.length > 0.4 ? null : pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1);
}
// All the suspect ground that hangs together with the line, and everywhere a slide on it could run. Trees are no shelter from that
export function reach(t, pts, most = 700) {
  const todo = walk(pts, 6).map(p => [Math.round(p.x / CELL), Math.round(p.z / CELL)]), seen = new Set(), slab = [], zone = new Set(), close = (x, z) => pts.some(p => Math.hypot(p.x - x, p.z - z) < 150);
  while (todo.length && slab.length < most) { const [i, j] = todo.pop(), k = `${i},${j}`, x = i * CELL, z = j * CELL; if (seen.has(k)) continue; seen.add(k); if (Math.abs(x) > t.half - 12 || z < 0 || z > t.length || !close(x, z) || !spot(t, x, z).suspect) continue; slab.push({ x, z }); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) todo.push([i + a, j + b]); }
  for (const s of slab) for (const p of runout(t, s.x, s.z, true).path) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) zone.add(key(p.x + a * CELL, p.z + b * CELL)); return { slab, zone };
}
// Can you see a standing skier from here? The ground gets in the way, and so does a thick stand of trees
export function sees(t, a, b) {
  const ya = t.height(a.x, a.z) + EYE, yb = t.height(b.x, b.z) + EYE, d = Math.hypot(b.x - a.x, b.z - a.z); let wood = 0;
  for (let s = 6; s < d - 3; s += 6) { const f = s / d, x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f; if (t.height(x, z) > ya + (yb - ya) * f) return false; if (t.cover && t.cover(x, z) > 0.35 && (wood += 6) > 30) return false; } return true;
}
const sight = (t, q, x, z) => { const on = q.watch.map(p => sees(t, { x, z }, p)); return { on, part: on.filter(Boolean).length / on.length }; };
export const hangs = (t, x, z) => [[0, 0], [10, 0], [-10, 0]].some(([a, b]) => above(t, x + a, z + b).exposed);
const gap = (q, x, z) => Math.min(...q.watch.map(p => Math.hypot(p.x - x, p.z - z)));
// What the map says about one place to wait
export function check(t, q, x, z) {
  const s = spot(t, x, z), hit = s.suspect || q.zone.has(key(x, z)), over = hangs(t, x, z), look = sight(t, q, x, z), far = gap(q, x, z), high = t.height(x, z) > q.top + 1, deg = Math.round(s.slope), feet = `${(Math.round(far * FT / 10) * 10).toLocaleString('en-US')} ft`, bad = hit || over || s.slope > 30 || high;
  const gentle = s.slope <= 23 ? 'yes' : s.slope <= 30 ? 'near' : 'no', seen = look.part >= 0.7 ? 'yes' : look.part >= 0.35 ? 'near' : 'no', close = far <= NEAR ? 'yes' : far <= FAR ? 'near' : 'no', off = { yes: 0, near: 0.5, no: 1 };
  return { x, z, hit, over, high, bad, slope: s.slope, seen: look.on, part: look.part, far, gentle, sight: seen, close, points: bad ? 0 : Math.max(0.5, 2 - off[gentle] - off[seen] - off[close]), rows: [
    ...(high ? [{ ok: 'no', text: "Uphill of where you started, and you've already skied down" }] : []),
    { ok: hit ? 'no' : 'yes', text: s.suspect ? 'You would be standing on suspect slope' : hit ? 'A slide on their slope could run through here' : 'Off to the side of a slide on their slope' },
    { ok: over ? 'no' : 'yes', text: over ? 'Suspect slope hangs above' : 'No suspect slope hangs above' },
    { ok: gentle, text: `${deg}°, ${gentle === 'yes' ? 'gentle enough to wait on' : gentle === 'near' ? 'steep to stand around on' : 'steep enough to slide itself'}` },
    { ok: seen, text: { yes: 'You can see most of their run', near: 'You would lose sight of them for part of it', no: 'You would hardly see them' }[seen] },
    { ok: close, text: close === 'yes' ? `${feet} from their line, close enough to help` : `${feet} from their line, a long way to go to help` }] };
}
// Everywhere on the map that gets full marks. Cheap questions first, because this looks at a lot of ground
function good(t, q) {
  const out = [], xs = q.pts.map(p => p.x), zs = q.pts.map(p => p.z), lo = v => Math.ceil(v / CELL) * CELL;
  for (let x = lo(Math.max(-t.half + 30, Math.min(...xs) - NEAR)); x <= Math.min(t.half - 30, Math.max(...xs) + NEAR); x += CELL) for (let z = lo(Math.max(20, Math.min(...zs) - 60)); z <= Math.min(t.length - 20, Math.max(...zs) + NEAR); z += CELL) {
    if (q.zone.has(key(x, z)) || gap(q, x, z) > NEAR) continue; const s = spot(t, x, z); if (s.slope > 22 || s.suspect || t.height(x, z) > q.top || t.cover && t.cover(x, z) > 0.5 || sight(t, q, x, z).part < 0.75 || hangs(t, x, z)) continue; out.push({ x, z });
  } return out;
}
// One slope to ask about, with at least a few good answers on it but not wherever you tap
export function find(t, r = Math.random, tries = 900) {
  const room = t.half - 60; for (let i = 0, full = 0; i < tries && full < 8; i++) {
    const x = (r() * 2 - 1) * room, z = 60 + r() * (t.length - 220); if (!spot(t, x, z).suspect) continue; const pts = pitch(t, x, z); if (!pts) continue; full++;
    const q = { pts, watch: walk(pts, 14), top: t.height(pts[0].x, pts[0].z), ...reach(t, pts) }; q.good = good(t, q); if (q.good.length >= 4 && q.slab.length >= 6) return q;
  } return null;
}
export const better = (q, x, z) => q.good.reduce((b, p) => (!b || Math.hypot(p.x - x, p.z - z) < Math.hypot(b.x - x, b.z - z) ? p : b), null);
export const ASK = { title: 'Where would you stop?', text: 'You ski first. Your partner follows on the yellow line. Tap where you would stop and watch.' };
export function judge(t, q, x, z) {
  const v = check(t, q, x, z), full = v.points === 2, b = full ? null : better(q, x, z), d = b && Math.hypot(b.x - x, b.z - z), ft = b && `${(Math.round(d * FT / 10) * 10).toLocaleString('en-US')} ft`;
  const title = full ? 'Good place to wait' : v.high ? 'Wrong end of the run' : v.hit ? 'In the way' : v.over ? 'Look above you' : v.slope > 30 ? 'Too steep to wait on' : v.sight === 'no' ? 'Out of sight' : v.points > 1 ? 'Nearly' : 'Out of the way, but';
  const first = full ? `Off to the side, gentle, nothing suspect above, and you can watch them ${v.part > 0.97 ? 'the whole way' : 'most of the way'}.` : v.high ? 'You go first here, so you need a spot part way down or at the bottom.' : v.hit ? 'If your partner set that slope off, it could take you too. Then nobody is left to help.' : v.over ? 'Their slope would miss you, but another one could come down on you.' : v.slope > 30 ? 'Ground this steep can slide by itself, and a waiting skier is weight on it.' : v.sight === 'no' ? "If you can't see them, you can't say where they were last seen. That is where a search begins." : 'A slide on their slope would likely miss you. That is the big thing.';
  return { ...v, better: b, title, good: full ? true : v.bad ? false : null, text: `${first} ${full ? 'The map can be wrong, so keep watching.' : b ? `A better spot is ringed, ${ft} away.` : ''}`.trim() };
}
const n = v => String(Math.round(v * 2) / 2).replace('.5', '½').replace(/^0½/, '½');
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), c = f => all.filter(f).length, hit = c(v => v.hit), over = c(v => v.over && !v.hit), blind = c(v => !v.bad && v.sight !== 'yes'), slow = c(v => !v.bad && v.close !== 'yes'), times = k => (k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`);
  const tip = hit ? `You stopped where a slide could reach you ${times(hit)}. Go further to the side, not just further down.` : over ? `Another suspect slope hung above you ${times(over)}. Look up as well as across.` : blind ? `You lost sight of your partner ${times(blind)}. Pick a spot that looks back up the line.` : slow ? 'You kept well away. A little closer, and help comes sooner.' : 'You kept out of the way and in sight.';
  return { sum, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'Good partner' : sum >= FULL * 0.4 ? 'Getting there' : 'Stand somewhere else', text: `${n(sum)} points out of ${FULL}. ${tip}` };
}
// Finished sets on this device, oldest first
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isFinite(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${n(Math.max(...a))} out of ${FULL}.` : '');
