// Say it over the radio: you've skied down to a stop, and you can see something Robin can't from up there. Pick what to say. Pure.
// The spot comes from the lidar, the trees and that morning's wind side only, never from where the slab really is. What you see there is made up (a cliff is the real hill), and the page must say so.
// Marked on what the message says, never on luck. Robin is never hurt by a bad one, and no way down may be called safe.
import { FT, spot } from './plan.js';
import { CROWN, crest } from './glass.js';
import { hangs } from './stops.js';
import { strength } from './windsign.js';
import { near, deal as runs } from './whichview.js';
export const ROUNDS = 5, FULL = ROUNDS * 2, KEEP = 60, SIZE = 300, WIDE = 54, EYE = 2.2, KINDS = ['cliff', 'lip', 'debris', 'people'];
export const NAMES = { cliff: 'Cliff', lip: 'Drift lip', debris: 'Slide debris', people: 'Two skiers' }, WHO = 'Robin';
export const deal = runs, cover = (t, x, z) => (t.cover ? t.cover(x, z) : 0);
const steep = (t, x, z) => t.slopeOf(t.grad(x, z)), on = (t, x, z, m) => Math.abs(x) <= t.half - m && z >= m && z <= t.length - m, mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Does the ground itself leave this patch in view? `up` is how high the thing stands
export function sees(t, a, b, up = 1) { const y0 = t.height(a.x, a.z) + EYE, y1 = t.height(b.x, b.z) + up, d = Math.hypot(b.x - a.x, b.z - a.z); for (let s = 4; s < d - 4; s += 4) { const f = s / d; if (t.height(a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f) > y0 + (y1 - y0) * f) return false; } return true; }
// Which side something is on for somebody at `a` who faces `b`. Facing down the map, your left is the map's right
export function side(a, b, q) { const dx = b.x - a.x, dz = b.z - a.z; return (q.x - a.x) * dz - (q.z - a.z) * dx > 0 ? 'left' : 'right'; }
// Could this be there? A cliff has to be one, a lip needs a ridge and wind to build it, debris needs a suspect slope above
const fits = {
  cliff: (t, x, z) => steep(t, x, z) > 47 && [[7, 0], [-7, 0]].every(([a, b]) => steep(t, x + a, z + b) > 42),
  lip: (t, x, z) => { const L = Math.hypot(t.wind.x, t.wind.z); return strength(t) >= 0.5 && crest(t, x, z, t.wind.x / L, t.wind.z / L); },
  debris: (t, x, z) => { if (steep(t, x, z) > 31) return false; let n = 0; for (let d = 0; d < 12; d++) { const g = t.grad(x, z), m = Math.hypot(g.x, g.z); if (m < 0.05) break; x += g.x / m * 9; z += g.z / m * 9; if (!on(t, x, z, 6)) break; if (spot(t, x, z).suspect) n++; } return n >= 3; },
  people: (t, x, z) => { const a = steep(t, x, z); return a > 6 && a < 30; },
};
// The way round: out to the far side from the thing, then in to you. Null when that has steep or suspect ground of its own on the way
function around(t, me, pal, q) {
  const dx = me.x - pal.x, dz = me.z - pal.z, d = Math.hypot(dx, dz), s = side(pal, me, q) === 'left' ? 1 : -1, nx = dz / d * s, nz = -dx / d * s, at = (f, o) => ({ x: pal.x + dx * f - nx * o, z: pal.z + dz * f - nz * o });
  for (const out of [18, 30, 42]) { const pts = Array.from({ length: 13 }, (_, i) => at(i / 12, Math.sin(i / 12 * Math.PI) * out)); if (pts.every((p, i) => { if (!on(t, p.x, p.z, 10)) return false; const k = spot(t, p.x, p.z); return k.slope < 38 && !k.suspect && k.cover < 0.55 && (!i || Math.hypot(p.x - q.x, p.z - q.z) > 24); })) return pts; } return null;
}
// One round. `skip` are the kinds this set has had, left for last
export function find(t, r = Math.random, skip = [], tries = 60000) {
  const room = t.half - 50; let spare = null, last = null; for (let i = 0; i < tries; i++) {
    const me = { x: (r() * 2 - 1) * room, z: 160 + r() * (t.length - 190) }; if (steep(t, me.x, me.z) > 27 || cover(t, me.x, me.z) > 0.4 || near(t, me.x, me.z, 9)) continue;
    const far = 100 + r() * 110, a = (r() - 0.5) * 1.2, pal = { x: me.x + Math.sin(a) * far, z: me.z - Math.cos(a) * far }; if (!on(t, pal.x, pal.z, 16) || t.height(pal.x, pal.z) - t.height(me.x, me.z) < 28 || steep(t, pal.x, pal.z) > 34 || spot(t, pal.x, pal.z).suspect || near(t, pal.x, pal.z, 3) || spot(t, me.x, me.z).suspect) continue;
    const dx = me.x - pal.x, dz = me.z - pal.z; for (let n = 0; n < 14; n++) {
      const f = 0.3 + r() * 0.42, o = (r() < 0.5 ? -1 : 1) * (20 + r() * 34), x = pal.x + dx * f + dz / far * o, z = pal.z + dz * f - dx / far * o; if (!on(t, x, z, 14) || cover(t, x, z) > 0.45) continue;
      const q = { x, z }, up = { cliff: 1, lip: 2, debris: 1, people: 1.7 }, can = KINDS.filter(k => fits[k](t, x, z) && !sees(t, pal, q, up[k]) && sees(t, me, q, up[k])); if (!can.length || trees(t, me, q)) continue;
      const way = around(t, me, pal, q); if (!way || hangs(t, me.x, me.z)) continue; const d = Math.hypot(x - me.x, z - me.z); if (d < 34) continue; if (can.length > 1) can.splice(can.indexOf('people') >>> 0, 1); const fresh = can.filter(k => !skip.includes(k)), list = fresh.length ? fresh : can, kind = list[Math.floor(r() * list.length)], got = round(t, me, pal, { kind, x, z, d }, way, r); if (kind !== 'people' && fresh.length) return got; if (kind !== 'people') last ||= got; else if (!spare) spare = got; break;
    }
  } return (skip.includes('people') ? last || spare : spare || last);
}
// Any tree in the way, each one a cone as it is drawn, with a little room to spare. Right in front of you even a small one fills the view
export function trees(t, a, b, up = 1.5) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, ya = t.height(a.x, a.z) + EYE, yb = t.height(b.x, b.z) + up, T = v => Math.floor(v / 48);
  for (let i = T(Math.min(a.x, b.x) - 12); i <= T(Math.max(a.x, b.x) + 12); i++) for (let j = T(Math.min(a.z, b.z) - 12); j <= T(Math.max(a.z, b.z) + 12); j++) for (const k of t.tile(i, j)) { if (k.rock) continue; const X = k.x - a.x, Z = k.z - a.z, along = X * ux + Z * uz, wide = k.h * CROWN; if (along < -1 || along > d + 1) continue; const y = ya + (yb - ya) * Math.max(0, along) / d; if (y < k.y + k.h && Math.abs(X * uz - Z * ux) < wide * Math.max(0.2, 1 - Math.max(0, y - k.y) / k.h) + 0.8 + along * 0.012) return true; } return false;
}
function round(t, me, pal, tell, way, r) {
  const yaw = Math.atan2(tell.x - me.x, tell.z - me.z) + (r() - 0.5) * 0.35, y = t.height(me.x, me.z), pitch = Math.atan2(t.height(tell.x, tell.z) - y, tell.d) * 180 / Math.PI, mid = { x: (me.x + pal.x) / 2, z: (me.z + pal.z) / 2 }, h = SIZE / 2, fit = (a, lo, hi) => Math.max(lo + h, Math.min(hi - h, a));
  const q = { me: { ...me, yaw, pitch, tell, wide: WIDE }, pal, tell, way, side: side(pal, me, tell), ft: Math.round(Math.hypot(tell.x - pal.x, tell.z - pal.z, t.height(pal.x, pal.z) - t.height(tell.x, tell.z)) * FT / 50) * 50, patch: { x: fit(mid.x, -t.half, t.half) - h, z: fit(mid.z, 0, t.length) - h } }; q.says = messages(q, r); return q;
}
const THING = { cliff: "there's a cliff", lip: "there's a drift lip", debris: "there's fresh slide debris", people: 'two skiers are cutting in' }, other = s => (s === 'left' ? 'right' : 'left');
// Every way to say it. `where`, `what` and `act` are what it tells Robin: yes, no or wrong
export function word(q, how) {
  const { kind } = q.tell, people = kind === 'people', s = how === 'mirror' ? other(q.side) : q.side, o = other(s), far = `about ${q.ft} ft below you`, thing = THING[kind], from = people ? `from your ${s}` : `on your ${s}`, act = people ? 'Hold there until I call' : `Keep ${o} and ski to me`;
  return { good: `${WHO}, ${thing} ${from}, ${far}. ${act}.`, mirror: `${WHO}, ${thing} ${from}, ${far}. ${act}.`, noact: `${WHO}, ${thing} ${from}, ${far}. Did you get that?`, nowhere: `${WHO}, ${thing} somewhere below you. ${people ? act : 'Go around and ski to me'}.`, nowhat: people ? `${WHO}, hold there until I call. Don't start down yet, whatever you do.` : `${WHO}, stay away from your ${s}, ${far}. ${act}.`,
    long: `${WHO}, great snow, bit of crust up high, I'm by some trees, and oh, ${thing} ${from}, so ${people ? 'hold there' : `keep ${o}`}.`, vague: `${WHO}, careful! It doesn't look good from down here. Really watch it, okay?`, clear: `${WHO}, I'm down and it was great. All good here, so come on down when you like!` }[how];
}
const TELLS = { good: ['yes', 'yes', 'yes'], mirror: ['wrong', 'yes', 'wrong'], noact: ['yes', 'yes', 'no'], nowhere: ['no', 'yes', 'no'], nowhat: ['yes', 'no', 'yes'], long: ['yes', 'yes', 'yes'], vague: ['no', 'no', 'no'], clear: ['no', 'no', 'wrong'] };
export function parts(q, how) { const [where, what, act] = TELLS[how], people = q.tell.kind === 'people'; return { where: people && how === 'nowhat' ? 'no' : where, what, act: people && (how === 'mirror' || how === 'nowhere') ? 'yes' : act }; }
export const worth = (q, how) => { const p = parts(q, how), n = Object.values(p).filter(v => v === 'yes').length; return how === 'good' ? 2 : how === 'long' ? 1 : n >= 2 || n && !Object.values(p).includes('wrong') && how !== 'vague' ? 1 : 0; };
// The good one, nearly always the same thing with left and right swapped, and two that leave something out. Length and polish give nothing away
export function messages(q, r = Math.random) { const half = mix(['noact', 'nowhere', 'nowhat', 'long'], r), poor = mix(['vague', 'clear'], r); return mix(['good', 'mirror', half[0], r() < 0.5 ? poor[0] : half[1]], r).map(how => ({ how, text: word(q, how), ...parts(q, how), points: worth(q, how) })); }
// What Robin does with it
export function answer(q, how) {
  const people = q.tell.kind === 'people', it = { cliff: 'the cliff', lip: 'the drift lip', debris: 'the debris', people: 'the two skiers' }[q.tell.kind], s = q.side, o = other(s);
  return { good: people ? `"Holding. Two skiers from my ${s}." ${WHO} waits for your call, then comes down with the slope empty.` : `"Copy. On my ${s}, keeping ${o}." ${WHO} goes around it and pulls up beside you.`,
    mirror: people ? `${WHO} holds, but watches the wrong side, sees nobody there and wonders why you said it.` : `${WHO} keeps ${s}, just as you asked. That is straight toward ${it}. ${WHO} sees it late and stops short.`,
    noact: `"Got that. So do I come down, or wait?" ${WHO} has to ask, and the two of you say it all again.`,
    nowhere: people ? `${WHO} holds, but has no idea which side to watch.` : `${WHO} has to pick a side. One of them leads straight to it.`,
    nowhat: people ? `${WHO} holds, and has no idea why. Are you hurt? Is it the snow?` : `${WHO} keeps ${o}, but keeps stopping to look for whatever it was you meant.`,
    long: people ? `The part that matters came last. ${WHO} was already moving, and has to stop and climb back a few steps.` : `The part that matters came last. ${WHO} had already pushed off, and has to pull up in a hurry.`,
    vague: `"Careful of what?" ${WHO} stands there and guesses.`, clear: `${WHO} comes straight down and finds ${it} without any help from you. It was good where you skied, not where ${WHO} will.` }[how];
}
// Where Robin goes, for the map: solid is what you wanted, `stop` ends short of it
export function path(q, how) {
  const { pal, me, tell } = q, people = tell.kind === 'people', to = (b, k) => [pal, { x: pal.x + (b.x - pal.x) * k, z: pal.z + (b.z - pal.z) * k }], d = Math.hypot(tell.x - pal.x, tell.z - pal.z), late = Math.max(0.3, (d - 16) / d);
  if (how === 'good') return people ? [] : [{ pts: q.way, end: 'there' }]; if (how === 'mirror') return people ? [] : [{ pts: to(tell, late), end: 'stop' }];
  if (how === 'nowhere') return people ? [] : [{ pts: to(tell, late), end: 'ask' }, { pts: q.way.slice(0, 6), end: 'ask' }]; if (how === 'nowhat') return people ? [] : [{ pts: q.way.slice(0, 8), end: 'ask' }];
  if (how === 'long') return [{ pts: to(me, 0.2), end: 'stop' }]; if (how === 'clear') return [{ pts: to(tell, late), end: 'stop' }]; return [];
}
export function judge(q, i) {
  const m = q.says[i], people = q.tell.kind === 'people', s = q.side; return { how: m.how, points: m.points, mirror: m.how === 'mirror', good: m.points === 2 ? true : m.points ? null : false, title: { good: 'Loud and clear', mirror: 'Whose left is that?', noact: 'And then what?', nowhere: 'Where, though?', nowhat: 'Watch out for what?', long: 'It came too late', vague: 'Careful of what?', clear: `Good for you, not for ${WHO}` }[m.how],
    text: { good: `Where, what, and what to do about it, from ${WHO}'s side. Nothing left to ask.`, mirror: `${WHO} looks down at you, so your ${other(s)} is ${WHO}'s ${s}. Say it from their side.`, noact: 'You said what is there and where. Add what you want them to do.', nowhere: `Left or right, and how far down? ${WHO} can't see it from there.`, nowhat: people ? 'Say why. Someone who knows what is coming can watch for it too.' : `Name it. ${WHO} can only keep off something they know about.`, long: 'Everything is in there, but the big part goes first. The snow report can wait.', vague: `${WHO} knows you are worried, and nothing else.`, clear: 'You saw it and never said it. Speak up first, then say the snow was great.' }[m.how] };
}
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), n = f => all.filter(f).length, swap = n(v => v.mirror), quiet = n(v => v.how === 'clear' || v.how === 'vague'), late = n(v => v.how === 'long'), part = n(v => ['noact', 'nowhere', 'nowhat'].includes(v.how));
  const tip = swap >= 2 || swap && swap >= part ? `Left and right got swapped. ${WHO} faces you, so say it from ${WHO}'s side.` : quiet > part ? 'Name the thing first. A worried voice is not a message.' : part ? 'Run through it before you press the button: where, what, what to do.' : late ? 'Put the big part first.' : 'Where, what, and what to do, every time.';
  return { sum, good: sum >= 8 ? true : sum < 4 ? false : null, title: sum >= 8 ? 'Easy to ski with' : sum >= 4 ? 'Say again?' : 'Mostly static', text: `${sum} points out of ${FULL}. ${tip}` };
}
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isInteger(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${Math.max(...a)} out of ${FULL}.` : '');
