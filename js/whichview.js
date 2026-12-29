// Which view is this map? A piece of topo map with a dot and an arrow, and three real views from the same run. Pick the one you'd see from there. Pure.
// From lidar height and trees only: no slab, no wind and no day. The words may never call a slope safe.
import { FT, elevation } from './plan.js';
export const ROUNDS = 5, KEEP = 60, SIZE = 340, WIDE = 86, EYE = 2.2, APART = 7;
const DEG = 180 / Math.PI, HALF = WIDE / 2 / DEG, AHEAD = 80, BEAR = [-32, -24, -16, -8, 0, 8, 16, 24, 32], OUT = [45, 60, 75, 90, 110, 130, 150, 170];
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const deal = (runs, r = Math.random) => { let ids = []; return runs.length ? Array.from({ length: ROUNDS }, () => { if (!ids.length) ids = mix(runs, r); return ids.pop(); }) : null; };
const on = (t, x, z, m = 0) => Math.abs(x) <= t.half - m && z >= m && z <= t.length - m, from = (v, bear, d) => ({ x: v.x + Math.sin(v.yaw + bear / DEG) * d, z: v.z + Math.cos(v.yaw + bear / DEG) * d });
export const near = (t, x, z, r) => { const T = v => Math.floor(v / 48); for (let i = T(x - r); i <= T(x + r); i++) for (let j = T(z - r); j <= T(z + r); j++) for (const k of t.tile(i, j)) if (Math.hypot(k.x - x, k.z - z) < r) return true; return false; };
// How far you can see along a bearing before a tree is in the way
function reach(t, v, bear, far) { for (let d = 6; d < far; d += 4) { const p = from(v, bear, d); if (near(t, p.x, p.z, 1.6)) return d; } return far; }
const seen = (t, v, x, z) => { const a = t.height(v.x, v.z) + EYE, b = t.height(x, z) + 1.5, d = Math.hypot(x - v.x, z - v.z); for (let s = 5; s < d - 4; s += 6) { const f = s / d; if (t.height(v.x + (x - v.x) * f, v.z + (z - v.z) * f) > a + (b - a) * f) return false; } return true; };
// What shape the ground is at a point: a gully, a ridge or a bench, and how plain it is. 1 is worth pointing at
export function shape(t, x, z) {
  const E = 14, R = 26, h = (a, b) => t.height(a, b), H = h(x, z), gx = (h(x + E, z) - h(x - E, z)) / (2 * E), gz = (h(x, z + E) - h(x, z - E)) / (2 * E), m = Math.hypot(gx, gz); if (m < 0.1) return null;
  const ux = gx / m, uz = gz / m, side = (h(x - uz * R, z + ux * R) + h(x + uz * R, z - ux * R)) / 2 - H, s = Math.atan(m) * DEG, up = Math.atan((h(x + ux * 48, z + uz * 48) - h(x + ux * 16, z + uz * 16)) / 32) * DEG, down = Math.atan((h(x - ux * 16, z - uz * 16) - h(x - ux * 48, z - uz * 48)) / 32) * DEG;
  const all = [{ kind: 'gully', score: side / 5 }, { kind: 'ridge', score: -side / 5 }, { kind: 'bench', score: s < 17 ? (Math.min(up, down) - s) / 11 : 0 }]; return all.reduce((a, b) => (b.score > a.score ? b : a));
}
// The one thing in this view that gives it away, or null when nothing does
export function telltale(t, v) {
  const list = []; for (const bear of BEAR) for (const d of OUT) { const p = from(v, bear, d); if (!on(t, p.x, p.z, 20) || t.cover && t.cover(p.x, p.z) > 0.5) continue; const s = shape(t, p.x, p.z); if (s && s.score >= 1) list.push({ ...s, ...p, bear, d }); }
  list.sort((a, b) => Math.min(b.score, 2.5) - b.d / 200 - Math.min(a.score, 2.5) + a.d / 200); return list.slice(0, 12).find(q => seen(t, v, q.x, q.z) && reach(t, v, q.bear, q.d) >= q.d) || null;
}
// How the ground sits around you, in degrees above or below your feet: what the map tells you, and what you'd see
export function lie(t, v) { const y = t.height(v.x, v.z); return [30, 60, 100, 150].flatMap(d => BEAR.filter((_, i) => i % 2 === 0).map(b => { const p = from(v, b, d); return Math.atan((t.height(p.x, p.z) - y) / d) * DEG; })); }
export const gap = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length);
const pitch = l => (l[7] + l[12]) / 2;   // straight ahead, 60 to 100 m out
// Somewhere to stand with open snow in front and something to recognize
export function look(t, r) {
  const v = { x: (r() * 2 - 1) * (t.half - 60), z: 50 + r() * (t.length - 100), yaw: r() * Math.PI * 2 }, end = from(v, 0, 150); if (!on(t, end.x, end.z, 10) || t.slopeOf(t.grad(v.x, v.z)) > 40 || near(t, v.x, v.z, 8)) return null;
  if (BEAR.filter(b => reach(t, v, b, 60) < 60).length > 3) return null; const tell = telltale(t, v); if (!tell) return null; const l = lie(t, v); return { ...v, tell, lie: l, pitch: pitch(l), ft: elevation(t, v.x, v.z) };
}
const other = (a, b) => a.tell.kind !== b.tell.kind || Math.abs(a.tell.bear - b.tell.bear) >= 24;
// The piece of map: the dot, what the arrow points at, and room round them, kept inside the survey
export function patch(t, v) { const c = from(v, 0, AHEAD), h = SIZE / 2, fit = (a, lo, hi) => Math.max(lo + h, Math.min(hi - h, a)); return { x: fit(c.x, -t.half, t.half) - h, z: fit(c.z, 0, t.length) - h }; }
// One round: the map, and three views from this run in a random order. One of the wrong ones tilts about the same way as the right one, so up or down alone won't do it
export function find(t, r = Math.random, tries = 5000) {
  const pool = []; for (let i = 0; i < tries && pool.length < 40; i++) {
    const v = look(t, r); if (!v) continue; pool.push(v); if (pool.length < 5) continue;
    for (const a of [v, pool[Math.floor(r() * pool.length)]]) {
      const far = pool.filter(b => b !== a && other(a, b) && gap(a.lie, b.lie) >= APART), hard = far.filter(b => Math.abs(b.pitch - a.pitch) < 12); if (!hard.length) continue; const b = hard[Math.floor(r() * hard.length)], rest = far.filter(c => c !== b && gap(b.lie, c.lie) >= 4); if (!rest.length) continue;
      const views = mix([a, b, rest[Math.floor(r() * rest.length)]], r); return { views, right: views.indexOf(a), patch: patch(t, a) };
    }
  } return null;
}
export const SIGNS = { gully: 'bend uphill', ridge: 'bulge downhill', bench: 'spread apart, with tight lines above and below' }, WAY = p => (p > 6 ? 'up' : p < -6 ? 'down' : '');
export const side = b => (b > 10 ? 'on your left' : b < -10 ? 'on your right' : 'straight ahead');
export const NAMES = { gully: 'Gully', ridge: 'Ridge', bench: 'Bench' };
export const feet = m => (Math.round(m * FT / 50) * 50).toLocaleString('en-US');
export function judge(q, i) {
  const a = q.views[q.right], b = q.views[i], good = i === q.right, { tell } = a, up = WAY(a.pitch), was = WAY(b.pitch), clue = `There's a ${tell.kind} ${side(tell.bear)}, about ${feet(tell.d)} ft out. On the map the lines there ${SIGNS[tell.kind]}.`;
  if (good) return { good, picked: i, title: 'That\'s the view', text: clue }; const way = up && was && up !== was;
  return { good, picked: i, way, title: way ? `The arrow points ${up}hill` : 'Not from there', text: `${way ? `The view you picked looks ${was}hill. ` : ''}${clue} ${tell.kind === b.tell.kind ? `Yours has a ${b.tell.kind} too, but ${side(b.tell.bear)}` : `Yours has a ${b.tell.kind} ${side(b.tell.bear)}`}${Math.abs(a.ft - b.ft) >= 100 ? `, and it's from ${feet(Math.abs(a.ft - b.ft) / FT)} ft ${b.ft > a.ft ? 'higher' : 'lower'} on the run` : ''}.` };
}
export function endSay(all) {
  const sum = all.filter(v => v.good).length, way = all.filter(v => v.way).length, miss = all.length - sum;
  const tip = !miss ? 'You can turn lines into hills.' : way * 2 >= miss ? 'Start with up or down: read the numbers on the thick lines, then look which way the arrow goes.' : 'Up or down you had. Next, look for lines that bend: uphill is a gully, downhill is a ridge.';
  return { sum, good: sum >= 4 ? true : sum < 2 ? false : null, title: sum >= 4 ? 'You see it in the lines' : sum >= 2 ? 'The hill is taking shape' : 'Flat maps are hard', text: `${sum} out of ${all.length}. ${tip}` };
}
// Finished sets on this device, oldest first
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isInteger(v) && v >= 0 && v <= ROUNDS).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${Math.max(...a)} out of ${ROUNDS}.` : '');
