// Set a good skin track: five real slopes, two flags, and you draw the way up between them. Then what the map says: too steep to skin, kick turns, suspect slopes and the clock. Pure.
// Judged from lidar and the wind side alone, never from where the slab really is. The words may never call a track safe.
import { FT, spot, walk } from './plan.js';
import { above, analyseUp, route } from './tour.js';
export { TRIES, deal, swap } from './stops.js';
export const ROUNDS = 5, FULL = ROUNDS * 2, KEEP = 60, WIDE = 540, NEAR = 22;   // metres of map across, metres from the top flag that count as there
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), near = (v, a, b) => Math.max(a, Math.min(b, v));
// Every kick turn a track needs: zigzags where it is too steep to skin straight, and the sharp corners you drew yourself
export function kicks(up) {
  const S = up.samples, steep = new Set(up.steepAt); let n = Math.round(steep.size / 3), last = -9;
  for (let i = 2; i < S.length - 2; i++) { if (i - last < 4 || S[i].slope < 14) continue; const a = Math.atan2(S[i].x - S[i - 2].x, S[i].z - S[i - 2].z), b = Math.atan2(S[i + 2].x - S[i].x, S[i + 2].z - S[i].z); if (Math.abs(wrap(b - a)) > 1.2) { n++; last = i; } } return n;
}
// The three things and the clock, for one track
export function measure(t, pts) {
  const up = analyseUp(t, pts), min = (up.hours - (t.meta?.walk || 0) * 1.609 / 4) * 60; return { pts, up, steep: up.tooSteep, kicks: kicks(up), exposed: up.exposed, min, length: up.length, gain: up.gain };
}
// Tracks that weigh effort against suspect slopes, from hardly at all to very much
export function tracks(t, a, b) {
  const memo = new Map(), bad = (x, z) => { const k = `${Math.round(x / 9)},${Math.round(z / 9)}`; if (!memo.has(k)) { const s = spot(t, x, z); memo.set(k, s.suspect || above(t, x, z).exposed ? 1 : 0); } return memo.get(k); };
  return [2, 8, 30].map(w => measure(t, route(t, a, b, (x, z) => bad(x, z) * w)));
}
export const clean = m => m.steep <= 36 && m.exposed <= 36;
// A pair of flags where the easy way up is the wrong one, and there is a better one to find. Null when this run and wind have none
export function find(t, r = Math.random, tries = 1300) {
  const wide = Math.min(WIDE, t.half * 2); let tried = 0;
  for (let i = 0; i < tries && tried < 6; i++) {
    const b = { x: (r() * 2 - 1) * (t.half - 60), z: 40 + r() * (t.length - 380) }, turn = (r() * 2 - 1) * 0.9, d = 230 + r() * 120, a = { x: b.x + Math.sin(turn) * d, z: b.z + Math.cos(turn) * d };
    if (Math.abs(a.x) > t.half - 50 || a.z > t.length - 30) continue; const rise = t.height(b.x, b.z) - t.height(a.x, a.z); if (rise < 55 || rise > 160) continue;
    // Flags stand on gentle ground with nothing suspect above, and a slope worth worrying about lies between them
    if ([a, b].some(p => t.slopeOf(t.grad(p.x, p.z)) > 32)) continue; if ([a, b].some(p => { const s = spot(t, p.x, p.z); return s.slope > 28 || s.cover > 0.6 || s.suspect || above(t, p.x, p.z).exposed; })) continue;
    const mid = walk([a, b], 24).filter(p => spot(t, p.x, p.z).suspect || above(t, p.x, p.z).exposed).length; if (mid < 3) continue; tried++;
    const line = measure(t, [a, b]); if (line.exposed < 80 && line.steep < 72) continue; const easy = measure(t, route(t, a, b)); if (easy.exposed < 50) continue; const ways = tracks(t, a, b), good = ways.filter(clean).sort((p, q) => p.min - q.min)[0]; if (!good || good.min > easy.min * 1.9) continue;
    const xs = [a.x, b.x, ...good.pts.map(p => p.x)], zs = good.pts.map(p => p.z), lo = Math.min(...xs), hi = Math.max(...xs), top = Math.min(...zs), foot = Math.max(...zs); if (hi - lo > wide - 50 || foot - top > 420) continue;
    return { a, b, easy, ways, good, left: near((lo + hi - wide) / 2, -t.half, t.half - wide), from: Math.max(0, top - 30), to: Math.min(t.length, foot + 30) };
  } return null;
}
// The next point of your track. Close to the top flag it goes to the flag. False when it lands where you already are
export function add(q, pts, x, z) { const l = pts[pts.length - 1]; if (there(q, pts) || Math.hypot(x - l.x, z - l.z) < 8) return false; pts.push(Math.hypot(x - q.b.x, z - q.b.z) < NEAR ? { ...q.b } : { x, z }); return true; }
export const there = (q, pts) => { const l = pts[pts.length - 1]; return l.x === q.b.x && l.z === q.b.z; };
const feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`, mins = m => `${Math.round(m)} min`, turns = n => `${n} kick ${n === 1 ? 'turn' : 'turns'}`;
const n = v => String(Math.round(v * 2) / 2).replace('.5', '½').replace(/^0½/, '½');
// Your track beside one that does at least as well on all three. If none does, yours was as good as the map can find
export function judge(t, q, pts) {
  const m = measure(t, pts), g = q.good, late = m.min > g.min * 1.3 + 2, slow = m.min > g.min * 1.15 + 1, steep = m.steep > Math.max(36, g.steep + 24), some = m.steep > Math.max(12, g.steep), under = m.exposed > Math.max(60, g.exposed + 24), edge = m.exposed > Math.max(24, g.exposed), many = m.kicks > g.kicks + 3;
  const points = under ? m.exposed > Math.max(130, g.exposed + 90) || steep || late ? 0 : 0.5 : 2 - (steep ? 1 : 0) - (late ? 0.5 : 0) - (many && !steep ? 0.5 : 0), full = points === 2;
  const beats = full ? null : [...q.ways].filter(w => w.steep <= Math.max(m.steep, 12) && w.kicks <= Math.max(m.kicks, 1) && w.exposed <= Math.max(m.exposed, 12)).sort((a, b) => a.min - b.min)[0] || g;
  const title = full ? 'A well set track' : under ? 'Under the wrong slope' : steep ? 'Too steep to skin' : late ? 'The long way round' : 'A lot of kick turns';
  const say = full ? `${m.steep > 12 ? 'Hardly any of it too steep' : 'Not too steep'}, ${m.exposed ? `only ${feet(m.exposed)} on or under a suspect slope` : 'off the suspect slopes'}, and no longer than it needs to be. The map can be wrong, so keep looking up.` : under ? `${feet(m.exposed)} of it was on or under a suspect slope. Going around beats going under.` : steep ? `Skins slip once the track climbs at more than about 24°. Cross the slope at an angle instead of heading straight up it.` : late ? `It works, but it takes ${mins(m.min)}. Time on the clock counts too.` : 'Each kick turn is slow, and it stops everyone behind you. Fewer, longer legs are easier.';
  const ok = (bad, meh) => (bad ? 'no' : meh ? 'near' : 'yes');
  return { ...m, points, title, better: beats, good: full ? true : points < 1 ? false : null, text: `${say}${beats ? ` The blue track: ${mins(beats.min)}, ${turns(beats.kicks)}, ${beats.exposed < 12 ? 'nothing' : feet(beats.exposed)} on or under suspect slopes.` : ''}`, flags: { under, steep, late, many },
    rows: [{ ok: ok(steep, some), text: m.steep ? `${feet(m.steep)} too steep` : 'Never too steep' }, { ok: ok(many, m.kicks > g.kicks + 1), text: turns(m.kicks) }, { ok: ok(under, edge), text: m.exposed ? `${feet(m.exposed)} suspect` : 'No suspect slopes' }, { ok: ok(late, slow), text: mins(m.min) }] };
}
export const ASK = { title: 'Set a good skin track', text: 'Tap your way up from the bottom flag to the top one. Not too steep, few kick turns, and off the suspect slopes. The clock counts too.' };
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), c = k => all.filter(v => v.flags[k]).length, top = ['under', 'steep', 'late', 'many'].reduce((a, b) => (c(b) > c(a) ? b : a));
  const tip = !c(top) ? 'You found the easy angle and kept off the wind side.' : { under: 'Look for steep ground on the wind side first, then draw around it, below it as well as on it.', steep: 'Count the contour lines you cross. A good track cuts across them at a slant, never straight up.', late: 'You kept clear, and paid for it in time. Look for a bench or a ridge that does the same job in fewer steps.', many: 'Plan long legs and turn where the ground eases off.' }[top];
  return { sum, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'You set a good track' : sum >= FULL * 0.4 ? 'Finding the angle' : 'Skins are slipping', text: `${n(sum)} points out of ${FULL}. ${tip}` };
}
// Finished sets on this device, oldest first
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isFinite(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const keep = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${n(Math.max(...a))} out of ${FULL}.` : '');
