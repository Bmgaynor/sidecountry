// Where am I? You stop in thick cloud and work out where you are: the altitude, the slope under your skis, which way it faces and the way you have come leave a few places on the map. Pure.
// From the ground, the trees and your own track only, never from where the slab really is. Nothing may say which place is right until the day is over, and the words may never call a place or a way out safe.
import { FT, elevation, spot, walk } from './plan.js';
import { NEAR, apart, bearing, degrees, legs, point } from './bearing.js';
import { shape } from './whichview.js';
import { HZ, MAX } from './replay.js';
export const MOST = 4, WIDE = 90, BELOW = 60, CLIMB = 300, SKINS = 10;   // places offered, metres between two of them, metres down from the top before it is worth asking, metres climbed an hour, minutes to put skins on and take them off
const DEG = 180 / Math.PI, far = (a, b) => Math.hypot(b.x - a.x, b.z - a.z), tens = d => Math.round((((d % 360) + 360) % 360) / 10) * 10 % 360, three = d => `${String(d).padStart(3, '0')}°`;
const feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`, alt = ft => `${(Math.round(ft / 10) * 10).toLocaleString('en-US')} ft`;
// The last place you were sure of: the top, or the last flag you skied close enough to see. Points made since then stay on the hill
export class Sure {
  constructor(t, p) { this.t = t; this.at = { x: p.x, z: p.z, i: 0, score: 0, top: true, ft: elevation(t, p.x, p.z) }; }
  step(sim) { const { p } = sim; for (const q of [...sim.spots, ...(sim.meets?.list || [])]) if (far(p, q) < NEAR) { this.at = { x: p.x, z: p.z, i: Math.max(0, sim.trail.length - 1), score: sim.score, top: false, ft: elevation(this.t, p.x, p.z) }; return; } }
}
export const canAsk = sim => !!sim.nav && !!sim.sure && !sim.replay && !sim.over && sim.grounded && sim.tumble <= 0 && !(sim.nearest < 200) && far(sim.sure.at, sim.p) >= BELOW && sim.t.height(sim.p.x, sim.p.z) < sim.t.height(sim.sure.at.x, sim.sure.at.z) - 15;
const LIE = { gully: 'in a gully', ridge: 'on a ridge', bench: 'on a bench' };
// What you can tell from a place without a view: the ground underfoot, what stands or rises close by, and the way you came
export function tell(t, q, from) {
  const s = spot(t, q.x, q.z), g = t.grad(q.x, q.z), lie = shape(t, q.x, q.z); return { x: q.x, z: q.z, slope: s.slope, face: s.slope < 8 ? null : (t.azimuth + Math.atan2(g.x, -g.z) * DEG + 360) % 360, wood: s.cover > 0.45, lie: lie?.score >= 1 ? lie.kind : '', way: bearing(t, from, q) };
}
export const tellText = (v, from) => `${Math.round(v.slope)}°${v.face == null ? ', nearly flat' : `, facing ${point(v.face)}`}. ${v.wood ? 'In the trees' : 'Open snow'}${v.lie ? `, ${LIE[v.lie]}` : ''}. ${three(tens(v.way))} ${point(tens(v.way))} from the ${from.top ? 'top' : 'last flag'}.`;
// The same for where you stand, no finer than you could feel it: the map's own numbers would give the place away
export const feelText = (v, from) => `About ${Math.round(v.slope / 5) * 5}°${v.face == null ? ', nearly flat' : `, facing ${point(v.face)}`}. ${v.wood ? 'In the trees' : 'Open snow'}${v.lie ? `, ${LIE[v.lie]}` : ''}. You've come mostly ${point(v.way)} from the ${from.top ? 'top' : 'last flag'}.`;
// How different two places feel. Below 1 you could not tell them apart in cloud
const unlike = (a, b) => Math.abs(a.slope - b.slope) / 9 + (a.face == null || b.face == null ? 0 : Math.abs(apart(a.face, b.face)) / 45) + (a.wood === b.wood ? 0 : 0.5) + Math.abs(apart(a.way, b.way)) / 40;
// Every place on the map at your altitude that feels about like this one, yours among them. Left to right, so the order says nothing
export function places(t, p, from) {
  const h = t.height(p.x, p.z), me = tell(t, p, from), all = [], room = t.half - 15;
  for (let x = -room; x <= room; x += 8) { let was = t.height(x, 10) - h; for (let z = 18; z < t.length - 40; z += 8) { const d = t.height(x, z) - h; if (d === 0 || d * was < 0) { const q = { x, z: z - 8 * Math.abs(d) / (Math.abs(d) + Math.abs(was) || 1) }; if (far(q, p) >= WIDE && z > from.z + 20) { const v = tell(t, q, from), o = unlike(v, me); if (o < 2.6) all.push({ ...v, o }); } } was = d; } }
  const out = [{ ...me, me: true }]; for (const q of all.sort((a, b) => a.o - b.o)) { if (out.length >= MOST) break; if (out.every(o => far(o, q) >= WIDE)) out.push(q); }
  return out.sort((a, b) => a.x - b.x).map((q, i) => ({ x: q.x, z: q.z, tell: tell(t, q, from), name: 'ABCD'[i], me: !!q.me }));
}
// From a place back onto your line: the nearest part of it that is clearly downhill, then the rest of the line
export function rejoin(t, line, q) {
  const all = walk(line, 5), h = t.height(q.x, q.z); let best = null, cost = Infinity;
  all.forEach((p, i) => { const d = far(p, q), drop = h - t.height(p.x, p.z); if (d < 60 || drop < Math.max(15, d * 0.18)) return; if (d < cost) { cost = d; best = i; } });
  if (best === null) return [{ x: q.x, z: q.z }, all[all.length - 1]]; return [{ x: q.x, z: q.z }, ...all.slice(best)];
}
export const again = (t, line, q) => legs(t, rejoin(t, line, q));
// Going back up your own track. Minutes, from the climb and the time it takes to get the skins on and off
export const minutes = (t, p, at) => Math.round((SKINS + Math.max(0, t.height(at.x, at.z) - t.height(p.x, p.z)) / CLIMB * 60) / 5) * 5;
export const backText = (t, p, at) => `Back up your tracks to the ${at.top ? 'top' : 'last flag you saw'}: ${feet(Math.max(0, t.height(at.x, at.z) - t.height(p.x, p.z)))} up, about ${minutes(t, p, at)} min.`;
// The skier back at the last sure place, and the way there added to the track and to the recording
export function goBack(sim, rec, at) {
  const up = [...sim.trail.slice(at.i), { x: sim.p.x, z: sim.p.z }].reverse(), way = up.filter((q, i) => i % 2 === 0 || i === up.length - 1);
  for (const q of way) { sim.trail.push({ x: q.x, z: q.z }); if (rec && rec.pts.length < MAX) { rec.pts.push({ x: q.x, z: q.z, air: 0, head: Math.PI }); sim.time += 1 / HZ; } }
  const a = way[way.length - 1], t = sim.t, g = t.grad(at.x, at.z); if (far(a, at) > 1) sim.trail.push({ x: at.x, z: at.z });
  sim.p.x = at.x; sim.p.z = at.z; sim.p.y = t.height(at.x, at.z); sim.v.x = sim.v.y = sim.v.z = 0; sim.heading = Math.atan2(-g.x, -g.z); sim.steer = sim.kick = sim.skidT = sim.stress = sim.links = 0; sim.lastTurn = sim.time; sim.score = Math.min(sim.score, at.score); sim.bank = Math.min(sim.bank, sim.score);
}
export const ASK = 'Stop and work it out. These places are all at your altitude, and the slope feels about the same at each. Tap one to compare it with what is under your skis.', ONE = 'Only one place at your altitude feels like this on the map.';
export const intro = (n, me, ft, from) => ({ head: `You are at ${alt(ft)}`, under: feelText(me, from), ask: n > 1 ? ASK : ONE });
// The end of the day. `fixes` is what you did, in order: { back, right, off, mins }. Null when there is nothing to say, or someone was caught or buried
export function said(fixes, how) {
  if (how !== 'road' || !fixes?.length) return null; const back = fixes.filter(f => f.back), took = fixes.filter(f => !f.back), good = took.filter(f => f.right).length, bad = took.filter(f => !f.right), mins = back.reduce((s, f) => s + f.mins, 0), off = Math.max(0, ...bad.map(f => f.off));
  const a = !took.length ? '' : !bad.length ? took.length === 1 ? 'You stopped to work out where you were, and you had it right.' : `You worked out where you were ${took.length === 2 ? 'twice' : `${took.length} times`}, and had it right every time.` : took.length === 1 ? `You stopped to work out where you were, and picked a place ${feet(off)} from where you stood. Every bearing after that started from the wrong spot.` : `You worked out where you were ${took.length} times and had it right ${good === 0 ? 'none of them' : good === 1 ? 'once' : `${good} times`}. The worst miss was ${feet(off)}.`;
  const b = back.length ? `You went back up your own tracks${back.length > 1 ? ` ${back.length === 2 ? 'twice' : `${back.length} times`}` : ''}, about ${mins} minutes in all. It costs time, and it is the one way back to a place you were sure of.` : '';
  return { good: bad.length ? false : true, text: [a, b].filter(Boolean).join(' ') };
}
export const placeWarn = q => (q.suspect > 20 ? ` That leg crosses ${feet(q.suspect)} of suspect slope.` : ''), legSay = (q, n) => `From ${n}, your line is ${degrees(q.deg)} ${point(q.deg)} for ${feet(q.len)}.${placeWarn(q)}`;
