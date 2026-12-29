// Turn around here? Five moments part way up a real run on past mornings: where you are, the clock against your own turnaround time, what you've met and what is still above. Pure.
// Judged only on what was in front of you: the map, the wind side, the clock and the signs. Never on where the slab really is or how the day turned out. The signs are made up, and the page must say so.
// Turning around always earns something, and no choice may read as safe.
import { FT, grade, spot, walk } from './plan.js';
import { above, analyseUp, clock, route, suggest } from './tour.js';
import { COMPASS } from './days.js';
export const ROUNDS = 5, FULL = ROUNDS * 2, KEEP = 60, WHO = 'Robin', MOST = 900;   // metres of map across, at most
const OVER = 80, CLEAN = 24, TOP = { x: 0, z: 6 };   // metres on or under a suspect slope that settle it, and that hardly count
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, pick = (a, r) => a[Math.floor(r() * a.length)], near = (v, a, b) => Math.max(a, Math.min(b, v)), five = h => Math.round(h * 12) / 12;
// What makes each moment what it is: `best` is the call, `why` are the things that could fairly have decided it
export const KINDS = {
  clock: { best: 'down', why: ['clock'] },
  way: { best: 'way', why: ['above'] },
  stuck: { best: 'down', why: ['above'] },
  fine: { best: 'on', why: ['none'] },
};
export const CHOICES = { on: 'Go on', way: 'Go gentler', down: 'Head down' };
export const REASONS = { clock: 'The clock', sign: 'What we met', above: "What's above us", none: 'Nothing says stop' }, BAIT = { close: 'The top is so close', others: 'Other people went up', keen: `${WHO} really wants it` };
const SIGNS = ['Cracks shot out from your skis.', 'The snow dropped with a deep whumpf.', 'A fresh slide on a slope like the ones above.'];
const QUIET = ['No cracks, no whumpfs. One stuck zipper.', 'Nothing but a loose skin.', 'The snow has been quiet. The sandwich was good.', 'No signs yet. A gray jay wants your crumbs.'];
export const deal = (r = Math.random) => mix(['clock', 'way', 'stuck', 'fine', pick(['fine', 'way', 'clock'], r)], r);
const measure = (t, pts) => { const up = analyseUp(t, pts); return { pts, exposed: up.exposed, steep: up.samples.filter(s => s.slope >= 30).length * 12, gain: up.gain, hours: up.hours - (t.meta?.walk || 0) * 1.609 / 4 }; };
// How far apart two ways are at the most, so they can be told apart on the map
const apart = (a, b) => { const A = walk(a, 20); return Math.max(...walk(b, 20).map(p => Math.min(...A.map(q => Math.hypot(p.x - q.x, p.z - q.z))))); };
// One moment of the kind asked for. Null when this run and wind have none
export function find(t, kind, r = Math.random) {
  const main = suggest(t), up = analyseUp(t, main), S = up.samples, memo = new Map(), bad = kind === 'way' || kind === 'stuck';
  const cost = (line, low, mid) => (x, z) => { if (z > low || Math.abs(x - mid) > MOST / 2) return 4; const k = `${Math.round(x / 9)},${Math.round(z / 9)}`; if (!memo.has(k)) { const s = spot(t, x, z); memo.set(k, (s.suspect || above(t, x, z).exposed ? 30 : 0) + (s.slope > 27 ? 3 : 0)); } return memo.get(k) + (line.some(p => Math.hypot(p.x - x, p.z - z) < 34) ? 1.2 : 0); };
  for (const f of mix([0.35, 0.42, 0.5, 0.57, 0.64, 0.7], r)) {
    const i = Math.round(f * S.length), here = { x: S[i].x, z: S[i].z }; if (S[i].exposed || S[i].suspect || S[i].slope > 32) continue;
    const ahead = measure(t, rest(main, S, i)); if (bad ? ahead.exposed < OVER : ahead.exposed > CLEAN) continue; if (kind === 'clock' && ahead.hours < 0.65) continue;
    const gentle = measure(t, route(t, here, TOP, cost(walk(ahead.pts, 24).slice(3, -3), here.z + 70, here.x / 2))); if (kind === 'stuck' ? gentle.exposed < OVER : gentle.exposed > CLEAN) continue; if (gentle.exposed > ahead.exposed || gentle.steep > ahead.steep + 36 || gentle.hours > ahead.hours * 1.9 || apart(ahead.pts, gentle.pts) < 40) continue;
    const all = [...ahead.pts, ...gentle.pts, S[Math.max(0, i - 8)]], xs = all.map(p => p.x), zs = all.map(p => p.z), lo = Math.min(...xs), hi = Math.max(...xs), z0 = Math.max(0, Math.min(...zs)), z1 = Math.max(...zs), size = Math.max(420, hi - lo + 130, z1 - z0 + 100); if (size > Math.min(MOST, t.half * 2, t.length)) continue;
    const a = five(ahead.hours), b = five(gentle.hours), turn = pick([11, 11.5, 12, 12.5, 13, 13.5, 14], r), slow = Math.max(a, b), quick = Math.min(a, b), now = five(kind === 'clock' ? Math.min(turn - 1 / 6, turn - quick + 0.35 + r() * 0.35) : turn - slow - 0.4 - r() * 0.5); if (kind === 'clock' && now + quick - turn < 0.3) continue;
    const sign = bad && r() < (kind === 'stuck' ? 0.7 : 0.5) ? pick(SIGNS, r) : '', why = [...KINDS[kind].why, ...(sign ? ['sign'] : [])];
    return { kind, best: KINDS[kind].best, why, sign, met: sign || pick(QUIET, r), here, past: S.slice(0, i + 1).map(p => ({ x: p.x, z: p.z })), ahead: { ...ahead, top: now + a }, gentle: { ...gentle, top: now + b }, now, turn, gain: Math.round((t.height(TOP.x, TOP.z) - t.height(here.x, here.z)) * FT / 50) * 50, ft: Math.round(spot(t, here.x, here.z).ft / 10) * 10, size, patch: { x: near((lo + hi - size) / 2, -t.half, t.half - size), z: near(z0 - 60, -60, t.length - size) }, reasons: [...Object.entries(REASONS), pick(Object.entries(BAIT), r)] };
  } return null;
}
// The rest of the track you drew, from here
function rest(main, S, i) { const all = walk(main, 12), out = [{ x: S[i].x, z: S[i].z }]; let n = 0; for (const p of main.slice(0, -1)) { const at = all.findIndex((q, k) => k >= n && Math.hypot(q.x - p.x, q.z - p.z) < 0.01); if (at >= 0) n = at; if (at > i + 1) out.push(p); } return [...out, main.at(-1)]; }
// Ground the map calls suspect, for the stripes once the answer is in, and how steep each patch is, for the colors. `S` metres a square
export function squares(t, q, S = 10, f = (x, z) => spot(t, x, z).suspect) { const out = [], n = Math.ceil(q.size / S); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = q.patch.x + (i + 0.5) * S, z = q.patch.z + (j + 0.5) * S, v = f(x, z); if (v) out.push({ x, z, v }); } return out; }
export const slopes = (t, q) => squares(t, q, 10, (x, z) => { const a = t.slopeOf(grade(t, x, z)); return a >= 30 ? a : 0; });
// What is in front of you, in four short lines
export function facts(t, q) {
  const b = t.dayInfo, w = b.windBy === 'guess' ? '' : ` Wind: ${COMPASS[Math.round(b.windFrom / 45) % 8]}${b.windMph > 5 ? `, ${b.windMph} mph` : ''}.`;
  return [['Clock', `${clock(q.now)}. Your turnaround time: ${clock(q.turn)}.`], ['To go', `${q.gain.toLocaleString('en-US')} ft. Top at ${clock(q.ahead.top).slice(0, -3)}, or ${clock(q.gentle.top).slice(0, -3)} on blue.`], ['So far', q.met], ['New snow', `${b.new72 >= 1 ? `${Math.round(b.new72)} in. in three days.` : 'None in three days.'}${w}`]];
}
const feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`;
// One point for the call and one for the reason. Heading down always earns the first, going on into trouble earns nothing
export function judge(q, go, why) {
  const { kind } = q, reason = q.why.includes(why), call = go === q.best || go === 'down' || kind === 'fine' && go === 'way', push = kind !== 'fine' && go === 'on' || kind === 'clock' && go === 'way', points = push ? 0 : (call ? 1 : 0) + (reason ? 1 : 0), bait = why in BAIT, over = feet(q.ahead.exposed), late = Math.round((Math.min(q.ahead.top, q.gentle.top) - q.turn) * 60), one = kind === 'fine' ? 'Here, nothing said stop.' : `Here it was ${q.why.map(k => REASONS[k].toLowerCase()).join(' or ')}.`;
  const title = points === 2 ? { on: 'Fair enough, on you go', way: 'A better way up', down: 'A good time to turn' }[go] : push ? kind === 'clock' ? 'Past your own time' : 'Straight under it' : go === 'down' ? kind === 'fine' ? 'You never need a reason' : 'Right call, other reason' : kind === 'stuck' ? 'Gentler, but not enough' : reason ? 'You saw it' : 'Good call, other reason';
  const said = {
    clock: go === 'down' ? `Either way, the top was at least ${late} minutes past the time you picked at the car.` : `You'd be on top about ${clock(go === 'on' ? q.ahead.top : q.gentle.top)}, and you said ${clock(q.turn)}. You picked that time with a clear head, before you could see the top.`,
    way: go === 'on' ? `${over} of the yellow track runs on or under a suspect slope, and there was a way around it.` : go === 'way' ? `${over} of the yellow track runs on or under a suspect slope. The blue one keeps ${q.gentle.exposed < 12 ? 'off them' : `all but ${feet(q.gentle.exposed)} off them`} and still beats your turnaround time.` : `${over} of the yellow track runs on or under a suspect slope. The blue one goes around, if you ever want it. Down is always open.`,
    stuck: go === 'on' ? `${over} of the yellow track runs on or under a suspect slope, and going around did not fix it. That leaves one good way: back.` : go === 'way' ? `The blue track still has ${feet(q.gentle.exposed)} on or under a suspect slope. Gentler is not the same as out from under it.` : `Both ways up run on or under a suspect slope, ${over} of it on the yellow one. With no way around, down is the way.`,
    fine: go === 'on' ? `No signs, ${Math.round((q.turn - q.ahead.top) * 60)} minutes in hand, and the map shows ${q.ahead.exposed < 12 ? 'no suspect slope' : 'hardly any suspect slope'} over the track. The map can be wrong, so keep asking.` : go === 'way' ? 'Nothing called for it, and you had the time. Asking less of the snow is never a mistake.' : `Turning around is always allowed. For the record: no signs, ${Math.round((q.turn - q.ahead.top) * 60)} minutes in hand, and little on the map to worry about over the track.`,
  }[kind];
  const names = q.why.map(k => REASONS[k].toLowerCase()), missed = reason ? '' : push || kind === 'fine' && go === 'down' ? bait ? ` "${BAIT[why]}" is a wish, not a reason.` : '' : bait ? ` "${BAIT[why]}" is a wish, not a reason. ${one}` : kind === 'fine' ? ` You picked "${REASONS[why].toLowerCase()}", but there was no trouble there today.` : ` What should decide it: ${names.join(' or ')}.`;
  return { points, go, why, push, bait, kind, reason: reason && !push, good: points === 2 ? true : points ? null : false, title, text: said + missed + (q.sign && go !== 'on' && kind !== 'fine' ? ' And the snow had already told you something.' : q.sign ? ' The snow had already told you something, too.' : '') };
}
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), n = f => all.filter(f).length, late = n(v => v.push && v.kind === 'clock'), under = n(v => v.push && v.kind !== 'clock' || v.kind === 'stuck' && v.go === 'way'), bait = n(v => v.bait), off = n(v => !v.reason && !v.push), top = Math.max(late, under, bait, off);
  const tip = !top ? 'You looked at the clock, the snow and the slope above, in that order or any other.' : under === top ? 'Look at what hangs over the rest of the track, on the side away from the wind.' : late === top ? 'Your turnaround time only works if you keep it.' : bait === top ? 'A close top, a keen partner and other tracks say nothing about the snow.' : 'The call is half of it. Being able to say why is the other half.';
  return { sum, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'Good at changing your mind' : sum >= FULL * 0.4 ? 'Asking the right questions' : 'Summit fever', text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${FULL}. ${tip}` };
}
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isInteger(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${Math.max(...a)} out of ${FULL}.` : '');
