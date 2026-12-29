// Plan your stops: up to four places beside your line where you wait for each other, checked on the map and then skied one at a time. Pure.
// Judged from the map and the wind side alone, never from where the slab really is. The words may never call a stop safe.
import { FT, spot, walk } from './plan.js';
import { CELL, hangs, key, reach, sees } from './stops.js';
export const MAX = 4, OFF = 80, APART = 50, RADIUS = 20;
const EDGE = 60, VIEW = 300, feet = m => `${(Math.round(m * FT / 50) * 50).toLocaleString('en-US')} ft`;
// The line as short steps, each with how far down it you are
const steps = line => { let s = 0, l = null; return walk(line, 6).map(p => { if (l) s += Math.hypot(p.x - l.x, p.z - l.z); l = p; return { ...p, s }; }); };
const beside = (way, x, z) => way.reduce((b, p) => { const d = Math.hypot(p.x - x, p.z - z); return d < b.d ? { d, s: p.s } : b; }, { d: Infinity, s: 0 });
// The stops that belong to this line, from the top down. A line can change after they were picked
export function fits(line, list) {
  if (!line || line.length < 2 || !list?.length) return []; const way = steps(line), end = way[way.length - 1].s;
  return list.slice(0, MAX).map(q => ({ q, ...beside(way, q.x, q.z) })).filter(o => o.d <= OFF && o.s >= EDGE && o.s <= end - EDGE).sort((a, b) => a.s - b.s).map(o => o.q);
}
// The longest stretch of the line with no stop on it, in metres
export function longest(line, list) { if (!line || line.length < 2) return 0; const way = steps(line), at = [0, ...fits(line, list).map(q => beside(way, q.x, q.z).s), way[way.length - 1].s]; return at.slice(1).reduce((m, s, i) => Math.max(m, s - at[i]), 0); }
// Why a tap can't be a stop, or nothing when it can
export function refuse(line, list, x, z) {
  const way = steps(line), at = beside(way, x, z), have = fits(line, list); if (at.d > OFF) return 'Too far from your line to ski to. Tap closer to it.'; if (at.s < EDGE) return "That's nearly the top. Pick a place further down."; if (at.s > way[way.length - 1].s - EDGE) return "That's nearly the end of the run. Pick a place further up.";
  if (have.length >= MAX) return 'Four is plenty. Tap one and take it out first.'; return have.some(q => Math.abs(beside(way, q.x, q.z).s - at.s) < APART) ? 'Too close to another stop.' : '';
}
// Everywhere a slide on the suspect slopes you cross could run. Worked out once for each line
let memo = null; const zoneOf = (t, line) => { const k = JSON.stringify(line); if (memo?.t !== t || memo.k !== k) memo = { t, k, zone: reach(t, walk(line, 40), 2400).zone }; return memo.zone; };
// How much of the suspect ground on a stretch you can see from a stop. Nobody sees far through timber, so the rest isn't held against you. Null when nothing on it is suspect
const seen = (t, at, way, from, to) => { const p = way.filter((q, i) => i % 2 === 0 && q.s >= from && q.s <= to && Math.hypot(q.x - at.x, q.z - at.z) > 8 && spot(t, q.x, q.z).suspect); return p.length > 1 ? p.filter(q => sees(t, at, q)).length / p.length : null; };
// What the map says about one stop. `who` is your partner's name, or nothing when you ski alone
export function check(t, line, list, at, who = '') {
  const way = steps(line), me = beside(way, at.x, at.z).s, others = fits(line, list).filter(q => q !== at).map(q => beside(way, q.x, q.z).s), end = way[way.length - 1].s, last = Math.max(0, ...others.filter(s => s < me)), next = Math.min(end, ...others.filter(s => s > me));
  const s = spot(t, at.x, at.z), hit = s.suspect || zoneOf(t, line).has(key(at.x, at.z)), over = hangs(t, at.x, at.z), steep = s.slope > 30, to = Math.min(next, me + VIEW), ahead = seen(t, at, way, me, to), back = seen(t, at, way, Math.max(last, me - VIEW), me), grade = v => (v === null || v >= 0.7 ? 'yes' : v >= 0.35 ? 'near' : 'no');
  const a = grade(ahead), b = who ? grade(back) : 'yes', gentle = s.slope <= 23 ? 'yes' : steep ? 'no' : 'near', bad = hit || over || steep, good = bad ? false : a === 'yes' && b === 'yes' && gentle === 'yes' ? true : null, far = next - me > VIEW ? `the next ${feet(VIEW)}` : next < end ? 'the way to your next stop' : 'the way to the bottom';
  const title = hit ? 'In the way' : over ? 'Look above you' : steep ? 'Too steep to wait on' : good ? 'Good place to stop' : a === 'no' || b === 'no' ? 'Out of sight' : 'Nearly';
  const text = hit ? 'A slide on the slopes you cross could run through here, with you standing in it.' : over ? 'The slopes you cross would miss you, but another one could come down on you.' : steep ? 'Ground this steep can slide by itself, and a waiting skier is weight on it.' : good ? 'Out of the way, gentle, and no suspect slope out of sight. The map can be wrong, so look again when you get there.' : a === 'no' || b === 'no' ? 'Out of the way, but if something went wrong you might not see it.' : 'Out of the way. It could be gentler, or have a better view.';
  return { ...s, hit, over, bad, good, title, text, rows: [
    { ok: hit ? 'no' : 'yes', text: s.suspect ? 'You would be standing on suspect slope' : hit ? 'A slide on your line could run through here' : 'Off to the side of a slide on your line' },
    { ok: over ? 'no' : 'yes', text: over ? 'Suspect slope hangs above' : 'No suspect slope hangs above' },
    { ok: gentle, text: `${Math.round(s.slope)}°, ${gentle === 'yes' ? 'gentle enough to wait on' : gentle === 'near' ? 'steep to stand around on' : 'steep enough to slide itself'}` },
    ...(who ? [{ ok: b, text: back === null ? 'Nothing suspect on the way down to you' : { yes: `You can watch ${who} on the suspect part above`, near: `You would lose sight of ${who} on some suspect slope`, no: `You could not see ${who} on the suspect slope above` }[b] }] : []),
    { ok: a, text: ahead === null ? `Nothing suspect on ${far}` : { yes: `You can see the suspect part of ${far}`, near: `You can see some of the suspect slope on ${far}`, no: `You can hardly see the suspect slope on ${far}` }[a] }] };
}
// The nearest place that does better, if there is one a short way off. Cheap questions first
export function better(t, line, list, at, who = '') {
  const rest = list.filter(q => q !== at), zone = zoneOf(t, line), near = [], mid = v => Math.round(v / CELL) * CELL; let fair = null;
  for (let a = -14; a <= 14; a++) for (let b = -14; b <= 14; b++) { const x = mid(at.x) + a * CELL, z = mid(at.z) + b * CELL; if (Math.abs(x) < t.half - 30 && z > 20 && z < t.length - 20) near.push({ x, z, d: Math.hypot(x - at.x, z - at.z) }); }
  for (const { x, z } of near.sort((p, q) => p.d - q.d)) { if (zone.has(key(x, z)) || refuse(line, rest, x, z) || spot(t, x, z).slope > 30) continue; const q = { x, z }, v = check(t, line, [...rest, q], q, who); if (v.good) return q; if (v.good === null && !fair) fair = q; }
  return check(t, line, list, at, who).bad ? fair : null;
}
// On the way down: which stop is next, and whether your partner is holding back. `pal` is a Partner, or null when you ski alone
export class Relay {
  constructor(list) { this.list = list.map(q => ({ x: q.x, z: q.z, done: false, missed: false })); this.came = null; this.early = this.asked = false; this.unsure = 0; }
  get next() { return this.list.find(q => !q.done && !q.missed) || null; }
  start(pal) { if (this.next) pal?.hold(); }
  // True while your partner is waiting for you to reach a stop, and stopping anywhere else won't bring them down
  get holding() { return !!this.next; }
  // `early`, `unsure` and `asked` come from skipping part of the talk at the top (topcheck.js)
  step(sim, pal, dt = 1 / 60) {
    if (sim.over || sim.nearest < 200) return ''; const { p } = sim, q = this.next, slow = sim.speed < 2.5 && sim.tumble <= 0;
    if (q && slow && Math.hypot(q.x - p.x, q.z - p.z) < RADIUS) { if (pal?.waiting && this.unsure > 0) { this.unsure -= dt; if (this.asked) return ''; this.asked = true; return 'unsure'; } q.done = true; if (!pal?.waiting) { if (pal && this.early) { this.early = false; this.came = q; } return 'stop'; } this.came = q; pal.release(); return 'call'; }
    if (q && p.z > q.z + RADIUS * 2) { q.missed = true; if (this.next) return 'past'; if (pal?.waiting) pal.release(); return 'last'; }   // nobody waits forever
    if (this.came && q && pal && !pal.waiting && slow && pal.pull > 0.95) { this.came = null; pal.hold(); return 'hold'; } return '';
  }
}
// What the end of the day says. Null when there were no stops, or when someone was caught or buried
export function said(relay, how, marks, who = '') {
  if (!relay || how !== 'road' || !relay.list.length) return null; const n = relay.list.length, k = relay.list.filter(q => q.done).length, poor = relay.list.filter((q, i) => q.done && marks[i]?.bad).length, all = k === n, each = n === 1 ? 'the stop' : n === 2 ? 'both stops' : `all ${n === 3 ? 'three' : 'four'} stops`;
  if (all && poor) return { good: null, title: 'You stopped where you planned', text: `You made ${each}, but the map had a warning about ${poor === n ? n === 1 ? 'it' : 'every one' : poor === 1 ? 'one of them' : `${poor} of them`}. Keeping to a plan is worth more when the plan is a good one.` };
  if (all) return { good: true, title: 'You stopped where you planned', text: `You made ${each}${who ? `, and ${who} came down once you were out of the way` : ''}. ${who ? 'One at a time means one person at risk, and someone watching.' : 'A stop is a chance to look again before the next pitch.'} The spots were only as good as the map.` };
  if (k) return { good: null, title: 'You skied past a stop', text: `You made ${k} of ${n}. ${who ? `${who} was up there waiting for you to pull over.` : 'Stops are easy to miss at speed.'} Slow down early, and look for the blue flag.` };
  return { good: false, title: 'Your stops stayed on the map', text: `You planned ${n === 1 ? 'a stop' : `${n} stops`} and skied by ${n === 1 ? 'it' : 'them all'}. ${who ? `Then nobody is watching, and ${who} doesn't know where you are.` : 'That was your chance to look again before the next pitch.'}` };
}
// Saved with the plan. Anything odd is dropped
export const parse = a => (Array.isArray(a) ? a.filter(q => Number.isFinite(q?.x) && Number.isFinite(q?.z)).slice(0, MAX).map(({ x, z }) => ({ x, z })) : []);
