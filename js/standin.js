// Dig in the right place: how well one spot stands in for the slope you really want to know about. Pure.
// Judged on the map only (facing, height, steepness, trees, what is above), never on where the slab really is. Even a perfect match never makes a slope safe.
import { spot } from './plan.js';
import { above } from './tour.js';
import { read, strength } from './windsign.js';
const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180), n = v => Math.round(v).toLocaleString('en-US'), BIG = 60;
export function aspectOf(t, x, z) { const e = 6; return t.azimuth + Math.atan2(t.height(x + e, z) - t.height(x - e, z), t.height(x, z - e) - t.height(x, z + e)) * 180 / Math.PI; }
// Metres of ground steep enough to slide, up and down the fall line without a break
export function pitch(t, x, z) {
  let long = 0; for (const up of [1, -1]) { let X = x, Z = z; for (let d = 6; d < 200; d += 6) { const g = t.grad(X, Z), m = Math.hypot(g.x, g.z); if (m < 0.1) break; X += g.x / m * 6 * up; Z += g.z / m * 6 * up; if (Math.abs(X) > t.half || Z < -20 || Z > t.length || spot(t, X, Z).slope < 29) break; long += 6; } } return long;
}
// A slope worth asking about is one that could slide
export const worth = s => s.slope >= 30 && s.slope <= 52;
export function match(t, want, x, z) {
  const s = spot(t, x, z), rows = [], add = (kind, ok, text) => rows.push({ kind, ok, text }), rate = (v, a, b) => (v <= a ? 'yes' : v <= b ? 'near' : 'no');
  const turn = apart(aspectOf(t, x, z), aspectOf(t, want.x, want.z)), side = s.slope < 5 ? 'no' : rate(turn, 32, 58); add('side', side, side === 'yes' ? 'Faces the same way' : s.slope < 5 ? 'Flat, so it faces nowhere' : s.aspect === want.aspect ? `Turned ${Math.round(turn)}° from yours` : `Faces ${s.aspect}. Yours faces ${want.aspect}`);
  const dh = s.ft - want.ft, height = rate(Math.abs(dh), 400, 900); add('height', height, height === 'yes' ? 'About the same height' : `${n(Math.round(Math.abs(dh) / 50) * 50)} ft ${dh > 0 ? 'higher' : 'lower'}`);
  // Ground too gentle to hold a slab gives a quiet test on any day, so it can never stand in for a slope that does
  const da = s.slope - want.slope, mild = Math.min(s.slope, t.slopeOf(t.grad(x, z))) < 28, angle = mild ? 'no' : rate(Math.abs(da), 5, 9); add('angle', angle, mild ? 'Too gentle to hold a slab' : angle === 'yes' ? 'About as steep' : `${Math.round(Math.abs(da))}° ${da > 0 ? 'steeper' : 'gentler'}`);
  let tree = 99; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of t.tile(Math.floor((x + i * 8) / 48), Math.floor((z + j * 8) / 48))) tree = Math.min(tree, Math.hypot(k.x - x, k.z - z));
  const drift = strength(t) > 0 && read(t, x, z).kind === 'drift', clear = drift || tree < 2.5 ? 'no' : tree < 4.5 ? 'near' : 'yes'; add('clear', clear, drift ? 'In the drift behind a tree' : { yes: 'Clear of trees', near: 'Trees close by', no: 'Right beside a tree' }[clear]);
  const over = above(t, x, z).exposed, big = s.suspect && pitch(t, x, z) > BIG; add('above', over || big ? 'no' : 'yes', big ? 'In the middle of a big suspect slope' : over ? 'Suspect slope hangs above' : 'Nothing suspect hangs above');
  const like = rows.slice(0, 4), grade = like.some(r => r.ok === 'no') ? 'poor' : like.filter(r => r.ok === 'near').length < 2 ? 'good' : 'fair'; return { x, z, rows, grade, stop: over || big, text: said(rows, grade, over, big) };
}
const WHY = { side: 'Wind and sun treat each side of a mountain differently.', height: 'Snow changes with height: colder and windier up high, wetter down low.', angle: 'A gentler or steeper slope holds its snow differently.', clear: 'Trees catch snow, drop it in lumps and make their own drifts.' };
function said(rows, grade, over, big) {
  if (big) return "You'd be digging in the slope you're worried about. Find a small one like it, with no big pitch above or below."; if (over) return 'It could come down on you while you dig. Pick a spot with nothing hanging over it.';
  if (grade === 'good') return 'A good stand-in. What you find here says something about your slope.'; const r = rows.find(q => q.ok === 'no') || rows.find(q => q.ok === 'near'); return `${grade === 'fair' ? 'A fair stand-in, not a perfect one.' : 'A poor stand-in.'} ${WHY[r.kind]}`;
}
export const TITLE = { good: 'Good spot', fair: 'Fair spot', poor: 'Wrong kind of spot' }, STOP = "Don't dig there";
// The best spot on a coarse grid, for someone who has looked and not found one. Null when this map has none worth digging
export function best(t, want) {
  let q = null, top = 5; const v = { yes: 2, near: 1, no: -4 }; for (let z = 24; z < t.length - 40; z += 14) for (let x = 20 - t.half; x < t.half - 20; x += 14) { if (Math.abs(spot(t, x, z).slope - want.slope) > 9) continue; const m = match(t, want, x, z), s = m.rows.reduce((a, r) => a + v[r.ok], 0) - Math.hypot(x - want.x, z - want.z) / 2000; if (!m.stop && s > top) { top = s; q = m; } } return q;
}
// Said after the test, whatever it showed
export const afterText = m => ({ good: 'The spot was a good match for the slope you asked about. It still can\'t speak for every corner of it.', fair: 'The spot was only a fair match for the slope you asked about, so give it less weight.', poor: 'The spot was nothing like the slope you asked about, so this says next to nothing about it.' }[m.grade]);
