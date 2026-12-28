// How steep is it, by eye? Five real slopes: look at the ringed patch, guess its angle and say whether it is steep enough to slide. Pure.
// Angles are measured on our own lidar. Nothing here knows about slab, and the words may never call a slope safe.
import { band, spot } from './plan.js';
export const ROUNDS = 5, FULL = ROUNDS * 2, LOW = 10, HIGH = 55, START = 25, KEEP = 60, EYE = 1.78, SLIDES = 30;
const DEG = 180 / Math.PI, REACH = 12, VIEWS = ['up', 'up', 'down', 'across', 'across'];
// Kinds of slope to ask for. None sit right on 30°, where the answer would be a coin toss, or where the map changes color
export const BANDS = [[14, 20], [20, 26], [32, 34], [36, 39], [40, 44]];
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Five slopes on different runs. A band can come up twice, so the last one can't be worked out from the first four
export function deal(runs, days, r = Math.random) {
  if (!runs.length || !days.length) return null; const b = mix([...BANDS, ...BANDS], r), v = mix(VIEWS, r); let ids = [];
  return b.slice(0, ROUNDS).map((want, i) => { if (!ids.length) ids = mix(runs, r); return { line: ids.pop(), day: days[Math.floor(r() * days.length)], want, view: v[i] }; });
}
// The angle of a patch, up and down its fall line, or null when it bends too much for one number to be fair
export function measure(t, x, z) {
  const g = t.grad(x, z), m = Math.hypot(g.x, g.z); if (m < 0.1) return null; const ux = g.x / m, uz = g.z / m, a = Math.atan((t.height(x + ux * REACH, z + uz * REACH) - t.height(x - ux * REACH, z - uz * REACH)) / (2 * REACH)) * DEG;
  for (const [p, q] of [[0, 0], [8, 0], [-8, 0], [0, 6], [0, -6]]) if (Math.abs(spot(t, x + ux * p - uz * q, z + uz * p + ux * q).slope - a) > 3.5) return null; return { angle: Math.round(a), ux, uz };
}
const near = (t, x, z, r) => { const T = v => Math.floor(v / 48); for (let i = T(x - r); i <= T(x + r); i++) for (let j = T(z - r); j <= T(z + r); j++) for (const k of t.tile(i, j)) if (Math.hypot(k.x - x, k.z - z) < r) return true; return false; };
// Nothing between your eyes and the patch: no trunk, no roll in the ground
export function clear(t, a, b) {
  const ya = t.height(a.x, a.z) + EYE, yb = t.height(b.x, b.z) + 0.3, d = Math.hypot(b.x - a.x, b.z - a.z); for (let s = 2; s < d; s += 1.5) { const f = s / d, x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f; if (t.height(x, z) > ya + (yb - ya) * f - 0.1 || near(t, x, z, 3.2)) return false; } return true;
}
// A patch of the wanted steepness and somewhere to look at it from: below it, above it or beside it
export function find(t, want, view, r = Math.random, tries = 2500) {
  const room = t.half - 40; for (let i = 0; i < tries; i++) {
    const x = (r() * 2 - 1) * room, z = 60 + r() * (t.length - 160), s = t.slopeOf(t.grad(x, z)); if (s < want[0] - 2 || s > want[1] + 2 || near(t, x, z, 5)) continue; const m = measure(t, x, z); if (!m || m.angle < want[0] || m.angle > want[1]) continue;
    const far = view === 'down' ? 13 + r() * 8 : 20 + r() * 14, side = r() < 0.5 ? -1 : 1, [dx, dz] = view === 'up' ? [-m.ux, -m.uz] : view === 'down' ? [m.ux, m.uz] : [-m.uz * side, m.ux * side], at = { x: x + dx * far, z: z + dz * far };
    if (Math.abs(at.x) > room || at.z < 20 || at.z > t.length - 40 || t.slopeOf(t.grad(at.x, at.z)) > 45 || near(t, at.x, at.z, 3.5) || !clear(t, at, { x, z })) continue; return { x, z, angle: m.angle, view, at: { ...at, yaw: Math.atan2(x - at.x, z - at.z) } };
  } return null;
}
// How far to tip your head so the patch sits in the upper half of the screen. The camera already leans with the ground 14 m ahead (render.js)
export function aim(t, q, low = 0.12) { const y = t.height(q.at.x, q.at.z) + EYE, sx = Math.sin(q.at.yaw), cz = Math.cos(q.at.yaw), base = Math.atan(0.65 * (t.height(q.at.x + sx * 14, q.at.z + cz * 14) - y) / 14); return Math.atan((t.height(q.x, q.z) - y) / Math.hypot(q.x - q.at.x, q.z - q.at.z)) - base - low; }
const ASK = { up: 'Look up at the ring.', down: 'Look down at the ring.', across: 'Look across at the ring.' };
export const askText = view => `${ASK[view]} How steep is it there?`;
// `says` is the angle guessed, `slides` whether you called it steep enough to slide
export function judge(q, says, slides) {
  const off = says - q.angle, miss = Math.abs(off), was = q.angle >= SLIDES, right = slides === was, eye = miss <= 3 ? 1 : miss <= 7 ? 0.5 : 0, title = eye === 1 ? right ? 'Good eye' : 'Right number' : eye ? 'Close' : off > 0 ? 'Not that steep' : 'Steeper than it looks';
  const first = miss ? `It's ${q.angle}°. You said ${says}°, so ${miss}° too ${off > 0 ? 'steep' : 'gentle'}.` : `It's ${q.angle}°, and you got it on the nose.`;
  const then = right ? was ? 'You called it steep enough to slide, and it is.' : "You said it wouldn't slide by itself. Under 30°, slabs are rare. Still look at what's above." : was ? 'It is steep enough to slide. Most slab avalanches start between 30° and 45°.' : 'Slabs under 30° are rare, so this one is less likely to slide by itself. What hangs above still counts.';
  return { points: eye + (right ? 1 : 0), off, right, was, says, angle: q.angle, title, text: `${first} ${then}`, good: eye === 1 && right ? true : !right ? false : null };
}
// The slope from the side: the real angle in its map color, your guess dashed over it
export function wedge(angle, says, colors) {
  const X = 14, Y = 122, end = a => { const r = a / DEG, l = Math.min(112 / Math.cos(r), 104 / Math.sin(r)); return [X + l * Math.cos(r), Y - l * Math.sin(r)].map(v => v.toFixed(1)); }, [x, y] = end(angle), [u, v] = end(says), INK = '#14202e', a = angle / DEG, arc = [X + 38 * Math.cos(a), Y - 38 * Math.sin(a)].map(n => n.toFixed(1));
  return `<svg viewBox="0 0 140 140" role="img" aria-label="The slope is ${angle} degrees. You said ${says}."><path d="M${X} ${Y}L${x} ${y}V${Y}z" fill="${colors[band(angle)] || '#dfe8f7'}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M${X + 38} ${Y}A38 38 0 0 0 ${arc[0]} ${arc[1]}" fill="none" stroke="${INK}" stroke-width="3"/>${angle === says ? '' : `<path d="M${X} ${Y}L${u} ${v}" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M${X} ${Y}L${u} ${v}" stroke="${INK}" stroke-width="4" stroke-dasharray="1 8" stroke-linecap="round"/>`}</svg>`;
}
const n = v => String(Math.round(v * 2) / 2).replace('.5', '½').replace(/^0½/, '½'), mean = a => a.reduce((s, v) => s + v, 0) / a.length;
export function leanText(off) { const d = Math.round(off); return Math.abs(d) < 2 ? "You don't lean steep or gentle." : `On average you guess ${Math.abs(d)}° too ${d > 0 ? 'steep. Lots of people do' : 'gentle. That\'s the way that gets people in trouble'}.`; }
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), lean = mean(all.map(v => v.off)), miss = mean(all.map(v => Math.abs(v.off))), bad = all.filter(v => v.was && !v.right).length;
  return { sum, lean, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'Calibrated eyeballs' : sum >= FULL * 0.4 ? 'Getting your eye in' : 'Slopes are sneaky', text: `${n(sum)} points out of ${FULL}. You were off by ${Math.round(miss)}° a slope. ${leanText(lean)}${bad ? ` ${bad === 1 ? 'One slope' : `${bad} slopes`} steep enough to slide got past you.` : ''}` };
}
// Finished sets on this device, oldest first: points, and which way the guesses leaned
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && v[0] >= 0 && v[0] <= FULL && Math.abs(v[1]) <= HIGH).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, e) => [...all, [e.sum, Math.round(e.lean * 10) / 10]].slice(-KEEP);
export function tallyText(a) { if (!a.length) return ''; const b = Math.max(...a.map(v => v[0])), d = Math.round(mean(a.slice(-5).map(v => v[1]))); return `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${n(b)} out of ${FULL}.${a.length > 1 ? ` Lately you lean ${Math.abs(d) < 2 ? 'neither way' : `${Math.abs(d)}° too ${d > 0 ? 'steep' : 'gentle'}`}.` : ''}`; }
