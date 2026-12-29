// White out: ski a bearing. On a morning with cloud down on the run, your line becomes a few straight legs, each with a compass bearing and the altitude where the next one starts. Pure.
// From the ground, your own line and the morning brief only, never from where the slab really is. The words may never call a leg safe, and always say a real whiteout is a reason to turn around.
import { FT, analyse, elevation, walk } from './plan.js';
export const MOST = 6, SHORT = 60, NEAR = 45, HELD = 25, CLOSE = 60;   // legs, metres a leg must run, metres you can see a flag from, metres off on average
const DEG = 180 / Math.PI, norm = a => ((a % 360) + 360) % 360, far = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
export const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], point = deg => POINTS[Math.round(norm(deg) / 45) % 8];
// Is the cloud down on the run this morning? From the brief's weather only
export const socked = w => !!w && (w.fog >= 0.3 || w.fall >= 0.45);
// +x is the skier's left, so a compass runs the other way round from a heading
export const facing = (t, heading) => norm(t.azimuth - heading * DEG);
export const bearing = (t, a, b) => facing(t, Math.atan2(b.x - a.x, b.z - a.z));
export const apart = (a, b) => norm(a - b + 180) - 180;   // how far round from b to a, clockwise positive
export const degrees = deg => `${String(Math.round(norm(deg) / 5) * 5 % 360).padStart(3, '0')}°`;
// How far off a leg, and which side: right of it is positive
export function offLeg(q, p) {
  const { from: a, to: b } = q, dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, f = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L)), d = Math.hypot(p.x - a.x - dx * f, p.z - a.z - dz * f);
  return { d, side: Math.sign((p.z - a.z) * dx - (p.x - a.x) * dz) };
}
const thin = (pts, tol) => { let at = 0, most = 0; const a = pts[0], b = pts[pts.length - 1]; for (let i = 1; i < pts.length - 1; i++) { const { d } = offLeg({ from: a, to: b }, pts[i]); if (d > most) { most = d; at = i; } } return most <= tol ? [a, b] : [...thin(pts.slice(0, at + 1), tol).slice(0, -1), ...thin(pts.slice(at), tol)]; };
// The line as legs. A leg can only end where the ground is lower than anywhere on the line before it, or the altimeter would say it too soon. If it isn't, the leg runs on until it is
export function legs(t, line) {
  if (!line || line.length < 2) return []; const all = walk(line, 5); let low = Infinity; for (const p of all) { p.y = t.height(p.x, p.z); p.low = p.y < low - 1; low = Math.min(low, p.y); }
  let pts = null; for (let tol = 8; tol < 1000; tol *= 1.3) { const cut = thin(all, tol), end = all.length - 1; pts = [...new Set(cut.map((p, i) => { if (!i || i === cut.length - 1) return p; let k = all.indexOf(p); while (k < end && !all[k].low) k++; return all[k]; }))]; if (pts.length <= MOST + 1 && pts.every((p, i) => !i || pts.length === 2 || far(pts[i - 1], p) >= SHORT)) break; }
  return pts.slice(1).map((b, i) => {
    const a = pts[i], q = { from: { x: a.x, z: a.z }, to: { x: b.x, z: b.z }, deg: bearing(t, a, b), ft: Math.ceil(elevation(t, b.x, b.z) / 10) * 10, len: far(a, b) }, s = analyse(t, [a, b]), i0 = all.indexOf(a), i1 = all.indexOf(b);
    let cut = 0; for (let k = i0; k <= i1; k++) cut = Math.max(cut, offLeg(q, all[k]).d); return { ...q, cut, suspect: s.suspect };
  });
}
// Which leg you are on, by the altimeter alone, the way you'd do it for real. It never goes back
export class Nav {
  constructor(t, list) { this.t = t; this.legs = list; this.at = 0; this.ft = elevation(t, 0, 0); this.deg = null; }
  get leg() { return this.legs[this.at]; }
  // True when a new leg starts. The needle takes a moment to settle
  step(p, heading, dt) { this.ft = elevation(this.t, p.x, p.z); const d = facing(this.t, heading); this.deg = this.deg == null ? d : norm(this.deg + apart(d, this.deg) * Math.min(1, dt * 4)); const was = this.at; while (this.at < this.legs.length - 1 && this.ft <= this.leg.ft) this.at++; return this.at !== was; }
}
const feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`;
export const legText = (q, last) => `${degrees(q.deg)} ${point(q.deg)} for ${feet(q.len)}, ${last ? 'to the bottom' : `until ${q.ft.toLocaleString('en-US')} ft`}`;
// What is worth a second look before you trust a leg
export const legWarn = q => (q.suspect > 20 ? `Crosses ${feet(q.suspect)} of suspect slope.` : q.cut > 25 ? 'Cuts a corner on your line. Check what is there.' : '');
export const ASK = 'It looks like cloud down on the run this morning. The game thins it out so you can see. Leave it thick, and you ski by compass and altimeter.';
export const PLAN = 'Each leg is a compass bearing and the altitude where the next one starts. In the cloud there are no wands on your line, and the map cannot show where you are.';
export const REAL = 'Game practice, not navigation training. In real life, a whiteout is a good reason to turn around.';
export const altitude = (t, p) => elevation(t, p.x, p.z);
export const turnText = q => `Now ${degrees(q.deg)}, ${point(q.deg)}`;
// How close you stayed to each leg. Null when someone was caught or buried, or there is too little to go on. `past` is the bearings you gave up on when you stopped to work out where you were, as { legs, from, to, next }: places in the trail
export function judge(t, last, trail, how, past = []) {
  if (how !== 'road' || !last?.length || trail.length < 8) return null; const list = [], got = [];
  for (const o of [...past, { legs: last, from: past.at(-1)?.next || 0, to: trail.length }]) {
    const nav = new Nav(t, o.legs), all = o.legs.map(() => ({ n: 0, d: 0, s: 0 })); for (const p of trail.slice(o.from, o.to)) { nav.step(p, 0, 0); const m = offLeg(nav.leg, p), g = all[nav.at]; g.n++; g.d += m.d; g.s += m.d * m.side; }
    o.legs.forEach((q, i) => { if (o.legs === last || all[i].n >= 3) { list.push(q); got.push(all[i]); } });
  }
  const rows = list.map((q, i) => { const g = got[i]; if (g.n < 3) return { n: i + 1, off: null, good: null, text: `${degrees(q.deg)}: over before you knew it` }; const off = g.d / g.n, side = Math.abs(g.s / g.n) > off * 0.5 ? g.s > 0 ? 'right' : 'left' : ''; return { n: i + 1, off, side, good: off <= HELD ? true : off <= CLOSE ? null : false, text: `${degrees(q.deg)}: ${feet(off)} off on average${side && off > HELD ? `, to the ${side}` : ''}` }; });
  const real = rows.filter(r => r.off != null); if (!real.length) return null; const held = real.filter(r => r.good).length, lost = real.filter(r => r.good === false), mean = real.reduce((s, r) => s + r.off, 0) / real.length, first = lost[0], good = !lost.length && mean <= HELD * 1.2 ? true : lost.length * 2 > real.length ? false : null;
  // Did the slope pull you off it? The fall line across the leg, on the side you drifted to
  let pull = ''; if (first?.side) { const q = list[first.n - 1], mid = { x: (q.from.x + q.to.x) / 2, z: (q.from.z + q.to.z) / 2 }, g = t.grad(mid.x, mid.z), side = Math.sign(offLeg(q, { x: mid.x - g.x * 20, z: mid.z - g.z * 20 }).side), tilt = offLeg(q, { x: mid.x - g.x * 20, z: mid.z - g.z * 20 }).d; if (tilt > 2 && side === (first.side === 'right' ? 1 : -1)) pull = ' That is downhill from the leg: the slope pulls you off a bearing unless you hold against it.'; }
  return { rows, good, title: good ? 'You held your bearings' : good === null ? 'You wandered a little' : 'The cloud had you', text: `${held} of ${real.length} ${real.length === 1 ? 'leg' : 'legs'} held.${first ? ` You were off by leg ${first.n}, and a bearing only works from the right place.${pull}` : good ? '' : ' Look at the needle more often, and make your turns the same size on both sides.'} ${REAL}` };
}
