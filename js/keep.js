// Keep up to three lines for a run: swap between them, and see them side by side for this morning. Pure.
// A line here is the whole plan: the way up, the way down, plan B and the stops. Judged from the map and the wind side only, never from where the slab really is.
// The words may say which line is calmer today, and never that one is safe.
import { FT, analyse } from './plan.js';
import { analyseUp } from './tour.js';
import { parse as stopsOf } from './meet.js';
import { safeSpots } from './safe.js';
export const MOST = 3, CLOSE = 50, GAP = 30;   // CLOSE: metres from the line to a safe spot you could ski to. GAP: metres of suspect slope that make a real difference
const flat = a => a.map(p => [Math.round(p.x), Math.round(p.z)]);
// How a plan is written down. The one in use is stored just like this, as it always was
export const pack = ({ pts, ups, alt = [], meets = [] }) => [pts, ups, ...(alt.length > 1 || meets.length ? [alt] : []), ...(meets.length ? [meets] : [])].map(flat);
// And read back for this run. It can come from a backup file, so anything odd is turned down
export function open(a, t) {
  try {
    const [p, u, b, s] = a.map(l => l.slice(0, 200).map(([x, z]) => { if (!Number.isFinite(x + z) || Math.abs(x) > t.half || z > t.length + 1 || z < -30) throw 0; return { x, z }; }));
    return p.length && u.length ? { pts: p, ups: u, ...(b?.length && { alt: b }), meets: stopsOf(s) } : null;
  } catch { return null; }
}
// The set of lines. The one on the map is `null` in the list, because the map holds it. Lines are numbered from the left, starting at one
export const fresh = () => ({ at: 0, all: [null] });
export const write = k => JSON.stringify([k.at, k.all.map(p => p && pack(p))]);
export function parse(s, t) {
  let v = null; try { v = JSON.parse(s); } catch { /* nothing kept yet */ } if (!Array.isArray(v) || !Array.isArray(v[1]) || !Number.isInteger(v[0]) || v[0] < 0 || v[0] >= Math.min(MOST, v[1].length)) return fresh();
  const all = v[1].slice(0, MOST).map((a, i) => (i === v[0] ? { here: true } : Array.isArray(a) ? open(a, t) : null)).filter(p => p && (p.here || p.pts.length > 1)), at = all.findIndex(p => p.here); return { at, all: all.map(p => (p.here ? null : p)) };
}
const drawn = p => p.pts.length > 1;
// Put another line on the map, and the one in hand back in its place. A line with nothing drawn on it is not worth keeping
export function turn(k, now, to) {
  if (to === k.at || !k.all[to]) return null; const plan = k.all[to], all = k.all.map((p, i) => (i === to ? { here: true } : i === k.at ? now : p)).filter(p => p.here || drawn(p)), at = all.findIndex(p => p.here); return { keep: { at, all: all.map(p => (p.here ? null : p)) }, plan };
}
export const room = (k, now) => k.all.length < MOST && drawn(now);
// A new, empty line. It starts with the same way up, so only the way down is left to draw
export const more = (k, now, top) => (room(k, now) ? { keep: { at: k.all.length, all: [...k.all.map((p, i) => (i === k.at ? now : p)), null] }, plan: { pts: [{ ...top }], ups: now.ups.map(p => ({ ...p })), alt: [{ ...top }], meets: [] } } : null);
// Take out the line on the map. The one before it comes back
export function out(k) { if (k.all.length < 2) return null; const all = k.all.filter((_, i) => i !== k.at), at = Math.max(0, k.at - 1), plan = all[at]; return { keep: { at, all: all.map((p, i) => (i === at ? null : p)) }, plan }; }
// What the map says about one line this morning
export function facts(t, plan, pace = 1, snow = null) {
  const a = analyse(t, plan.pts), up = plan.ups.length > 1 ? analyseUp(t, plan.ups, pace, snow) : null, near = drawn(plan) ? safeSpots(t).filter(q => a.samples.some(s => Math.hypot(s.x - q.x, s.z - q.z) <= CLOSE)).length : 0;
  return { max: a.max, steep: a.steep, suspect: a.suspect, whole: a.complete, spots: near, up: up?.done ? { hours: up.hours, exposed: up.exposed } : null };
}
const feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`;
const long = h => { const m = Math.round(h * 12) * 5; return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} m` : ''}`; };
// The lowest of the numbers when it is clearly lower than all the others, or -1. Lines that stop short don't count
const least = (v, gap) => { const s = v.map((n, i) => [n, i]).filter(q => q[0] != null).sort((a, b) => a[0] - b[0]); return s.length > 1 && s[1][0] - s[0][0] >= gap ? s[0][1] : -1; };
export function rows(all, covered = false) {
  const on = f => all.map(q => (q.whole ? f(q) : null)), row = (name, f, say, gap = 0) => ({ name, said: all.map(q => (f(q) == null ? 'Not yet' : say(f(q)))), calm: gap ? least(on(f), gap) : -1 });
  return [row('Suspect today', q => q.suspect, feet, GAP), row('30° or steeper', q => q.steep, feet, GAP), row('Steepest', q => q.max, v => `${Math.round(v)}°`, 3),
    row('Way up', q => q.up?.hours, v => (covered ? 'You guess' : long(v))), row('Suspect, way up', q => q.up?.exposed, feet, GAP), row('Safe spots near', q => q.spots, v => (v ? String(v) : 'None'))];
}
// One plain line on what the choice comes down to
export function say(all) {
  const whole = all.map((q, i) => ({ ...q, i })).filter(q => q.whole), short = all.map((q, i) => (q.whole ? 0 : i + 1)).filter(Boolean); if (all.length < 2) return short.length ? 'Carry this line to the bottom. Then draw another one to set beside it.' : 'One line so far. Draw another way down and see which asks less of the snow today.';
  if (short.length) return `Line ${short.join(' and line ')} ${short.length === 1 ? 'stops' : 'stop'} short of the bottom, so ${short.length === 1 ? "it can't" : "they can't"} be weighed yet.`;
  const s = least(whole.map(q => q.suspect), GAP), a = least(whole.map(q => q.steep), GAP), u = least(all.map(q => (all.every(o => o.up) ? q.up.exposed : null)), GAP), tail = " Calmer isn't safe.", next = s < 0 ? 0 : [...whole].sort((p, q) => p.suspect - q.suspect)[1];
  if (s >= 0) return `Line ${s + 1} is the calmer way down today: ${whole[s].suspect * FT < 5 ? 'none of it is' : `${feet(next.suspect - whole[s].suspect)} less`} on suspect slopes.${u >= 0 && u !== s ? ` Its way up is on or under more of them than line ${u + 1}'s.` : a >= 0 && a !== s ? ` Line ${a + 1} is gentler, but more of it is loaded.` : ''}${tail}`;
  return a >= 0 ? `They cross about as much suspect slope today. Line ${a + 1} has less ground over 30°.${tail}` : `Not much between them today on angle or wind side.${u >= 0 ? ` Line ${u + 1} has the calmer way up.` : ' Go by the safe spots, the trees and the way up.'}`;
}
