// One run, three kinds of day: the same run drawn for a storm, for a windy day after new snow and for a spring corn day. Pure.
// Judged from the map, the wind side and the sun only, never from where the slab really is and never on how a day turned out. No line reads as safe.
import { compass } from './days.js';
import { dropTimes } from './corn.js';
import { FT, GATE, spot, walk } from './plan.js';
import { weather } from './weather.js';
export const KINDS = ['storm', 'wind', 'corn'], KEEP = 200, HOUR = 12, TRIES = 6;
export const NAME = { storm: 'Storm day', wind: 'Windy day', corn: 'Corn day' };
const STEP = 12, ROW = 15, due = b => b.forecast?.day?.[1] ?? 0, blow = b => Math.max(b.windMph ?? 0, b.obs?.air?.[1] ?? 0), inch = v => `${Math.round(v)} in.`;
// Which kind a morning is, or '' for all the ones in between
export function kindOf(b) {
  const w = weather(b); if (dropTimes(b, w).corn) return 'corn'; if (w.kind === 'storm' && b.new24 + due(b) >= 8) return 'storm';
  return b.windBy !== 'guess' && b.new72 >= 5 && blow(b) >= 20 && w.fall < 0.25 && !w.wet && !b.rain ? 'wind' : '';
}
// One of each kind. `kind` reads one day, `skip` is a day already seen
export function deal(days, kind, r = Math.random, skip = () => false) {
  const out = KINDS.map(k => { const all = days.filter(d => kind(d) === k), fresh = all.filter(d => !skip(d)), from = fresh.length ? fresh : all; return from.length ? from[Math.floor(r() * from.length)] : null; }); return out.every(Boolean) ? out : null;
}
// Ground to stay off on that kind of day. A storm loads every steep open slope, wind loads one side, and the sun soaks another
export function trouble(kind, s) { return kind === 'storm' ? s.slope >= 30 && s.slope <= 50 && s.cover < 0.55 : s.suspect; }
// How much of a line crosses it, in meters, and where
export function cross(t, kind, pts) {
  const all = walk(pts).map(p => { const s = spot(t, p.x, p.z); return { x: p.x, z: p.z, bad: trouble(kind, s), wet: s.wet, slope: s.slope }; }); let bad = 0, length = 0, max = 0;
  for (let i = 1; i < all.length; i++) { const d = Math.hypot(all[i].x - all[i - 1].x, all[i].z - all[i - 1].z); length += d; if (all[i].bad) bad += d; max = Math.max(max, all[i].slope); } return { all, bad, length, max };
}
export const done = (t, pts) => pts.length > 1 && pts[pts.length - 1].z >= t.length - 1;
// The trouble on the whole run, on a grid, for the stripes and for finding a line around it
export function survey(t, kind) {
  const nx = Math.floor((t.half - 6) / STEP), nz = Math.floor((t.length - GATE.z) / ROW), rows = [];
  for (let j = 0; j <= nz; j++) { const row = []; for (let i = -nx; i <= nx; i++) { const x = i * STEP, z = GATE.z + j * ROW, s = spot(t, x, z); row.push({ x, z, bad: trouble(kind, s), cost: trouble(kind, s) ? 7 : s.slope > 50 ? 9 : s.cover > 0.7 ? 1.8 : 1 }); } rows.push(row); } return { rows, nx, kind };
}
// The way down with the least of it. Knows the map and nothing else
export function best(t, g) {
  const { rows, nx } = g, W = nx * 2 + 1; let was = rows[0].map((c, i) => (i === nx ? 0 : Infinity)); const from = [];
  for (let j = 1; j < rows.length; j++) { const now = new Array(W).fill(Infinity), back = new Array(W).fill(0); for (let i = 0; i < W; i++) for (let d = -2; d <= 2; d++) { const k = i + d; if (k < 0 || k >= W || was[k] === Infinity) continue; const v = was[k] + Math.hypot(d * STEP, ROW) * (rows[j][i].cost + rows[j - 1][k].cost) / 2; if (v < now[i]) { now[i] = v; back[i] = k; } } from.push(back); was = now; }
  let i = was.indexOf(Math.min(...was)); const pts = []; for (let j = rows.length - 1; j >= 0; j--) { pts.push({ x: rows[j][i].x, z: rows[j][i].z }); if (j) i = from[j - 1][i]; } pts.reverse(); pts[0] = { ...GATE }; pts.push({ x: pts[pts.length - 1].x, z: t.length }); return pts;
}
// The same trouble in squares of `size` meters, for the map to stripe
export function stripes(t, kind, size) { const out = [], n = Math.floor(t.half / size); for (let z = size / 2; z < t.length; z += size) for (let i = -n; i < n; i++) { const x = (i + 0.5) * size; if (trouble(kind, spot(t, x, z))) out.push({ x, z }); } return out; }
// How far apart two lines run, on average, in meters across the hill
export function apart(t, a, b) { const at = (pts, z) => { const i = Math.max(1, pts.findIndex(p => p.z >= z)), p = pts[i - 1], q = pts[i]; return p.x + (q.x - p.x) * Math.max(0, Math.min(1, (z - p.z) / (q.z - p.z || 1))); }; let sum = 0, n = 0; for (let z = GATE.z + 40; z < t.length; z += 20, n++) sum += Math.abs(at(a, z) - at(b, z)); return sum / n; }
// Worth asking: going straight down is a poor line on two of the days, and no single line does well on all three
export function fair(ts, bests) {
  const own = ts.map((t, i) => cross(t, KINDS[i], bests[i]).bad), down = ts.map((t, i) => cross(t, KINDS[i], [GATE, { x: 0, z: t.length }]).bad);
  return down.filter((v, i) => v - own[i] >= 60).length >= 2 && ts.some((t, i) => bests.some((b, j) => i !== j && cross(t, KINDS[i], b).bad - own[i] >= 80));
}
const feet = m => `${(Math.round(m * FT / 50) * 50).toLocaleString('en-US')} ft`, tiny = 12, WHAT = { storm: 'steep, open ground', wind: 'steep ground on the wind side', corn: 'ground gone soft in the sun or on the wind side' };
// What to know before you draw. Facts of the morning only: what they mean for the line is the question
export function ask(kind, b, hour = HOUR) {
  const from = b.windBy === 'guess' ? `No wind on record, so the game guesses ${compass(b.windFrom)}.` : `Wind from the ${compass(b.windFrom)}${b.windMph >= 10 || b.obs?.air?.[1] >= 10 ? `, up to ${Math.round(blow(b))} mph` : ''}.`, now = b.new24 >= 1 ? `${inch(b.new24)} new overnight` : 'nothing new overnight', d = due(b);
  if (kind === 'storm') return `Snowing. ${now[0].toUpperCase() + now.slice(1)}${d >= 1 ? `, and up to ${inch(d)} more on the way` : ''}. ${from}`;
  if (kind === 'wind') return `${inch(b.new72)} new in three days, and the snowfall is over. ${from}`;
  return `${b.new72 >= 1 ? `Only ${inch(b.new72)} new in three days` : 'Nothing new in three days'}. It froze overnight, down to ${Math.round(Math.min(b.lo, b.obs?.temp ?? 99))}°, and now it's sunny. You drop in at ${hour === 12 ? 'noon' : `${hour} o'clock`}. ${from}`;
}
export const RULE = { storm: 'New snow is landing on every side at once, so any open slope over 30° has a fresh load.', wind: 'Wind strips one side and loads the other. Steep slopes facing away from it hold the slab.', corn: 'Sun goes round with the clock. By noon, slopes facing east and south have had hours of it, and steep ones can slide wet.' };
// One day's line against the least trouble the map could find
export function judge(t, kind, pts, way) {
  const mine = cross(t, kind, pts), least = cross(t, kind, way), over = mine.bad - least.bad, grade = over <= Math.max(40, mine.length * 0.05) ? 'good' : over <= mine.length * 0.2 ? 'fair' : 'poor';
  const said = mine.bad < tiny ? `None of your line is on ${WHAT[kind]}.` : `${feet(mine.bad)} of your line is on ${WHAT[kind]}.`, less = grade === 'good' ? mine.bad >= tiny ? " That's about as little as the map can find." : '' : ` The dashed blue way has ${least.bad < tiny ? 'none' : feet(least.bad)}.`;
  return { kind, grade, bad: mine.bad, least: least.bad, all: mine.all, text: said + less };
}
// The three together: did the line change when the snow did, and did it need to?
export function endSay(ts, lines, says) {
  const good = says.filter(v => v.grade === 'good').length, moves = [[0, 1], [1, 2], [0, 2]].map(([a, b]) => apart(ts[0], lines[a], lines[b])), moved = Math.max(...moves), same = moved < 25;
  // The day another day's line would have been the worst mistake
  let far = null; ts.forEach((t, i) => lines.forEach((p, j) => { if (i === j) return; const bad = cross(t, KINDS[i], p).bad, more = bad - says[i].bad; if (!far || more > far.more) far = { i, j, bad, more }; })); const nm = k => NAME[KINDS[k]].toLowerCase();
  const change = same ? good === 3 ? 'You drew nearly the same line three times, and here it held up.' : 'You drew nearly the same line three times. The snow changed, and the line did not.'
    : far.more >= 60 ? `Your line moved, and it mattered: your ${nm(far.j)} line on the ${nm(far.i)} puts ${feet(far.bad)} on ground to stay off. The one you drew has ${says[far.i].bad < tiny ? 'none' : feet(says[far.i].bad)}.` : `Your line moved by up to ${feet(moved)} from day to day.${good < 3 ? ' It did not dodge much more that way.' : ''}`;
  return { good: good === 3 ? true : good ? null : false, sum: good, same, title: good === 3 ? same ? 'One line for all three' : 'You moved with the snow' : good === 2 ? 'Two out of three' : good ? 'One out of three' : 'The same hill, three problems', text: `${change} A line with no stripes on it is still not a promise.` };
}
// Rounds finished, oldest first: on how many of the three days the line was a good one
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isInteger(v) && v >= 0 && v <= 3).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `All three days in ${a.filter(v => v === 3).length} of ${a.length} ${a.length === 1 ? 'round' : 'rounds'}.` : '');
