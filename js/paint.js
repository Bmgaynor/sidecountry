// Color in the wind side: five real slopes on the topo map with the wind given and no slope color. Paint what is steep enough and loaded. Pure.
// Judged from the map and the wind side alone, the same rule as the plan map's stripes, never from where the slab really is. The words may never call a slope safe, painted or blank.
import { FT, spot } from './plan.js';
import { GRID } from './whatif.js';
export const ROUNDS = 5, FULL = ROUNDS * 2, KEEP = 60, WIDE = 500, TALL = 300, BRUSH = 21, SPECK = 4;
const at = (x, z) => `${Math.round((x - GRID / 2) / GRID)},${Math.round((z - GRID / 2) / GRID)}`, xy = k => { const [i, j] = k.split(',').map(Number); return { x: (i + 0.5) * GRID, z: (j + 0.5) * GRID }; }, round = ([i, j]) => { const out = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) out.push(`${i + a},${j + b}`); return out; }, by = k => round(k.split(',').map(Number));
export const inside = (q, x, z) => x >= q.left && x < q.left + WIDE && z >= q.from && z < q.to;
// Suspect ground in pieces that hang together, biggest first
function pieces(set) {
  const left = new Set(set), out = []; for (const k of set) { if (!left.has(k)) continue; left.delete(k); const todo = [k], got = []; while (todo.length) { const c = todo.pop(); got.push(c); for (const n of by(c)) if (left.delete(n)) todo.push(n); } out.push(got); } return out.sort((a, b) => b.length - a.length);
}
// One stretch of a run with enough suspect slope on it to find, plenty that isn't, and steep ground on the wrong side of the wind to tell it from. Null when no stretch is a fair one
const FOOT = 30;   // on a phone the panel covers the last strip of the map, so no stretch may end there
export function find(t, r = Math.random) {
  const all = [], fair = [], n = WIDE * TALL / GRID ** 2, west = Math.ceil(-t.half / GRID) * GRID; for (let z = GRID / 2; z < t.length; z += GRID) for (let x = west + GRID / 2; x < t.half; x += GRID) { const s = spot(t, x, z); if (s.slope >= 30 && s.slope <= 50 && s.cover < 0.55) all.push({ x, z, suspect: s.suspect }); } const lee = all.filter(p => p.suspect);
  const spans = []; for (let from = 0; from + TALL + FOOT <= t.length; from += GRID * 3) for (let left = west; left + WIDE <= t.half; left += GRID * 5) spans.push([from, left]);
  // In a random order, and a dozen fair ones are plenty to pick from: a phone shouldn't have to weigh them all
  for (let i = spans.length; i-- > 0 && fair.length < 12;) {
    const j = Math.floor(r() * (i + 1)), [from, left] = spans[j]; spans[j] = spans[i]; const o = { left, from, to: from + TALL }, here = p => inside(o, p.x, p.z), mine = lee.filter(here); if (mine.length < n * 0.08 || mine.length > n * 0.3) continue;
    const want = new Set(mine.map(p => at(p.x, p.z))), parts = pieces(want), big = new Set(parts.filter(p => p.length >= SPECK).flat()), near = new Set([...want].flatMap(k => [k, ...by(k)]).filter(k => { const p = xy(k); return inside(o, p.x, p.z); })); if (parts[0].length < 24 || big.size < want.size * 0.8 || near.size > n * 0.46) continue;
    fair.push({ ...o, want, big, near, n, bare: all.filter(p => here(p) && !near.has(at(p.x, p.z))).length });
  }
  if (!fair.length) return null; const tricky = fair.filter(q => q.bare > q.n * 0.05), list = tricky.length ? tricky : fair; return { ...list[Math.floor(r() * list.length)] };
}
// Everything a brush touches between two points, added or rubbed out. Says whether anything changed
export function stroke(q, cells, a, b, rub = false) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(d / GRID)); let did = false;
  for (let s = 0; s <= n; s++) { const x = a.x + (b.x - a.x) * s / n, z = a.z + (b.z - a.z) * s / n; for (let u = -BRUSH; u <= BRUSH; u += GRID / 2) for (let v = -BRUSH; v <= BRUSH; v += GRID / 2) { if (Math.hypot(u, v) > BRUSH || !inside(q, x + u, z + v)) continue; const k = at(x + u, z + v), p = xy(k); if (!inside(q, p.x, p.z) || cells.has(k) !== rub) continue; if (rub) cells.delete(k); else cells.add(k); did = true; } }
  return did;
}
export const spots = cells => [...cells].map(xy);
const pct = v => `${Math.round(v * 100)}%`;
// Right next to suspect ground counts neither way, and nor do cliffs and specks: a finger is not that sharp, and nor is the map
export function judge(t, q, cells) {
  const caught = [...q.big].filter(k => cells.has(k)).length, off = [...cells].filter(k => !q.near.has(k)), why = { gentle: 0, wind: 0, trees: 0 }; let stray = 0;
  for (const k of off) { const p = xy(k), s = spot(t, p.x, p.z); if (s.slope > 50) continue; stray++; why[s.slope < 30 ? 'gentle' : s.cover >= 0.55 ? 'trees' : 'wind']++; }
  const all = q.big.size, part = caught / all, fit = caught / (all + stray), points = !cells.size ? 0 : fit >= 0.6 ? 2 : fit >= 0.45 ? 1.5 : fit >= 0.32 ? 1 : fit >= 0.2 ? 0.5 : 0, most = Object.keys(why).reduce((a, b) => (why[b] > why[a] ? b : a)), lots = stray > all * 0.35, few = part < 0.6;
  const title = points === 2 ? 'You read the wind' : !cells.size ? 'Nothing painted' : lots && !few ? 'Too much paint' : lots && most === 'wind' && why.wind > stray * 0.4 ? 'Wrong side of the wind' : lots ? 'Off the mark' : few ? 'You missed some' : 'Nearly';
  const tip = lots ? { gentle: "Most of the extra paint was on ground under 30°. Look for contour lines packed tight.", wind: 'Most of the extra paint was steep, but the wind hits that side. Snow gets dropped on the side facing away.', trees: 'Most of the extra paint was in thick trees, where the wind has less to work with.' }[most] : few ? 'Look again at the stripes with no paint: steep, and facing away from the wind.' : points === 2 ? 'Steep, and facing away from the wind. That is the pattern to look for.' : 'A little more on the stripes, a little less off them.';
  return { caught, all, stray, part, fit, points, why, title, good: points === 2 ? true : points < 1 ? false : null, text: `${cells.size ? `You caught ${pct(part)} of what the map calls suspect. ` : ''}${tip}`, rows: [{ kind: 'both', text: `Caught: ${pct(part)}` }, { kind: 'missed', text: `Missed: ${pct(1 - part)}` }, { kind: 'stray', text: stray ? `Extra: ${acres(stray)}` : 'No extra paint' }] };
}
const acres = n => { const a = n * GRID * GRID * FT * FT / 43560; return a < 1 ? 'under an acre' : `${Math.round(a)} ${Math.round(a) === 1 ? 'acre' : 'acres'}`; };
const n = v => String(Math.round(v * 2) / 2).replace('.5', '½').replace(/^0½/, '½');
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), of = f => all.reduce((s, v) => s + f(v), 0), missed = of(v => v.all - v.caught), stray = of(v => v.stray), want = of(v => v.all), why = k => of(v => v.why[k]), top = ['gentle', 'wind', 'trees'].reduce((a, b) => (why(b) > why(a) ? b : a));
  const tip = sum >= FULL * 0.9 ? 'You found the steep side the wind loads, again and again.' : missed > want * 0.4 && missed >= stray ? 'You left a lot of suspect slope blank. That is the miss that matters most.' : stray > want * 0.35 ? { gentle: 'Your extra paint was mostly on gentle ground. Tight contour lines first, then the wind.', wind: 'Your extra paint was mostly on the side the wind hits. The far side is the loaded one.', trees: 'Your extra paint was mostly in thick trees.' }[top] : 'Mostly there. The edges are the hard part.';
  return { sum, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'Paint by wind' : sum >= FULL * 0.4 ? 'Getting the picture' : 'The wind is a tricky painter', text: `${n(sum)} points out of ${FULL}. ${tip}` };
}
// Finished sets on this device, oldest first
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isFinite(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${n(Math.max(...a))} out of ${FULL}.` : '');
