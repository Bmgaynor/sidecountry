// The rest of the day: the climb, what you notice on it, and how good the calls were. Pure.
import { rng } from './terrain.js';
import { spot, walk } from './plan.js';
import { packed as onTrack, plan as breaking } from './trail.js';
const FT = 3.2808;

// Follow the fall line uphill from a point: is there a slope above that could reach you?
export function above(t, x, z, reach = 170) {
  let worst = { load: 0, suspect: false, old: false }, steep = 0;
  for (let d = 0; d < reach; d += 12) {
    const g = t.grad(x, z), m = Math.hypot(g.x, g.z); if (m < 0.12) break;
    if (d) { x += g.x / m * 12; z += g.z / m * 12; }
    if (Math.abs(x) > t.half - 10 || z < -60) break;
    const s = spot(t, x, z), load = t.load(x, z); if (s.slope >= 30) steep += 12;
    if (s.suspect) worst.suspect = true; if (s.old) worst.old = true; if (load > worst.load) worst = { ...worst, load, x, z };
  }
  return { ...worst, old: worst.old && steep >= 24, exposed: worst.suspect && steep >= 24 };
}
export const upStart = t => ({ x: 0, z: t.length });
export function addUp(t, pts, x, z) {
  const a = pts[pts.length - 1], d = Math.hypot(x - a.x, z - a.z);
  if (Math.abs(x) > t.half || z < -20 || d < 10 || reached(pts)) return false;
  pts.push(Math.hypot(x, z - 6) < 45 ? { x: 0, z: 6 } : { x, z }); return true;
}
export const reached = pts => pts.length > 1 && Math.hypot(pts[pts.length - 1].x, pts[pts.length - 1].z - 6) < 1;

// pace: over 1 for a heavy setup, under 1 for a light one. snow: { inches, crew, old }, when there is trail to break (trail.js), and the old skin track if there is one (oldtrack.js)
export function analyseUp(t, pts, pace = 1, snow = null) {
  const s = walk(pts, 12).map(p => ({ ...spot(t, p.x, p.z), ...pick(above(t, p.x, p.z)), h: t.height(p.x, p.z) })); let len = 0, gain = 0, exposed = 0, grade = 0; const steep = [];
  for (let i = 1; i < s.length; i++) {
    const d = Math.hypot(s[i].x - s[i - 1].x, s[i].z - s[i - 1].z), dh = s[i].h - s[i - 1].h; len += d; gain += Math.max(0, dh); if (s[i].exposed || s[i].suspect) exposed += d;
    const k = Math.max(0, i - 3), run = Math.hypot(s[i].x - s[k].x, s[i].z - s[k].z); if (run > 20) { const a = Math.atan((s[i].h - s[k].h) / run) * 180 / Math.PI; grade = Math.max(grade, a); if (a > 24) steep.push(i); }
  }
  const miles = t.meta?.walk || 0;
  // The usual touring rule of thumb: 4 km an hour, plus an hour for every 400 m climbed. Kick turns on steep track cost extra.
  const packed = snow?.old ? onTrack(s, snow.old) : null, easy = packed ? packed.filter(Boolean).length / packed.length * len : 0, move = (len / 4000 + gain / 400 + steep.length * 12 / 900) * pace, trail = snow && breaking(move, len, snow.inches, snow.crew, easy), hours = miles * 1.609 / 4 + move + (trail ? trail.extra : 0);
  return { samples: s, length: len, gain, exposed, grade, tooSteep: steep.length * 12, steepAt: steep, trail, packed, hours, done: reached(pts) };
}
const pick = ({ exposed, load, x, z }) => ({ exposed, overload: load, hx: x, hz: z });

// A sensible-looking track that knows about effort and nothing about avalanches. Judging that is the player's job.
export const suggest = t => route(t, upStart(t), { x: 0, z: 6 });
// `extra` can make some ground cost more: metres of effort for each metre there, for a track that keeps off it. `limit` is how steep a step can be before it costs extra
export function route(t, from, to, extra = null, limit = 0.27) {
  const G = 18, nx = Math.floor(t.half / G) * 2 + 1, nz = Math.ceil(t.length / G) + 1, ox = (nx - 1) / 2, id = (i, j) => j * nx + i;
  const H = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[id(i, j)] = t.height((i - ox) * G, j * G);
  // Full precision: a cost rounded to 32 bits no longer matches the one in the queue, which skips good steps and repeats others
  const D = new Float64Array(nx * nz).fill(1e9), P = new Int32Array(nx * nz).fill(-1), cell = p => id(Math.round(p.x / G) + ox, p.z >= t.length ? nz - 1 : Math.round(p.z / G)), start = cell(from), goal = cell(to), heap = [[0, start]]; D[start] = 0;
  const push = e => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
  const M = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2], [3, 1], [3, -1], [-3, 1], [-3, -1]].map(([a, b]) => [a, b, Math.hypot(a, b) * G]);
  while (heap.length) {
    const [d, u] = pop(); if (u === goal) break; if (d > D[u]) continue; const i = u % nx, j = (u - i) / nx;
    for (const [a, b, run] of M) {
      const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= nx || q >= nz) continue;
      const v = id(p, q), dh = H[v] - H[u], over = Math.abs(dh) / run - limit, c = d + run + Math.max(0, dh) * 6 + (over > 0 ? run * 84 * over ** 1.2 : 0) + (dh < 0 ? -dh * 5 : 0) + (extra ? run * (extra((p - ox) * G, q * G) + (run > G * 1.9 ? extra((i + a / 2 - ox) * G, (j + b / 2) * G) : 0)) : 0);
      if (c < D[v]) { D[v] = c; P[v] = u; push([c, v]); }
    }
  }
  const out = []; for (let u = goal; u >= 0; u = P[u]) out.push({ x: (u % nx - ox) * G, z: Math.floor(u / nx) * G });
  out.reverse(); out[0] = { ...from }; if (out.length > 1) out[out.length - 1] = { ...to };
  return out.filter((p, i, a) => { if (!i || i === a.length - 1) return true; const u = a[i - 1], v = a[i + 1]; return Math.abs((p.x - u.x) * (v.z - p.z) - (p.z - u.z) * (v.x - p.x)) > 1; });
}

// What you meet on the way. Signs come from the snow that is really there, so they are worth more than the brief.
export function events(t, up) {
  const out = [], day = t.dayInfo, r = rng(t.seed ^ 0x2f6e2b1); let i = 1;
  if (day.reveal.missed === 'more' || (day.forecast?.day?.[1] ?? 0) >= 4) out.push({ at: Math.floor(up.samples.length * 0.3), text: day.reveal.missed === 'more' ? 'It is snowing harder than anyone forecast.' : 'Snow is stacking up on your jacket, as forecast.', sign: day.reveal.missed === 'more' ? 1 : 0 });
  while (i < up.samples.length && out.length < 4) {
    if (!(up.samples[i].exposed || up.samples[i].suspect)) { i++; continue; }
    let j = i, load = 0; while (j < up.samples.length && (up.samples[j].exposed || up.samples[j].suspect)) { load = Math.max(load, up.samples[j].overload, t.load(up.samples[j].x, up.samples[j].z)); j++; }
    if (j - i >= 3) out.push({ at: i, end: j, load, cross: true, sign: load > 0.6 ? 2 : load > 0.3 ? 1 : 0, slides: load > 0.6 && r() < (load - 0.35) * 0.9,
      text: `A loaded slope hangs over the next ${(Math.round((j - i) * 12 * FT / 10) * 10).toLocaleString('en-US')} ft. ${load > 0.6 ? 'Cracks shoot out from your ski tips.' : load > 0.3 ? 'The snow sounds hollow under your skis.' : 'The snow feels solid here.'}` });
    i = j + 8;
  }
  return out.sort((a, b) => a.at - b.at);
}

// Judges the decision, not the luck. `suspect` is metres spent on or under suspect slopes, up and down.
export function verdict(day, how, suspect = 0, slides = 0, fit = '') {
  const L = day.reveal.level, name = day.reveal.name, ft = Math.round(suspect * FT / 10) * 10, risk = suspect * [0, 0, 0.3, 1, 2, 3][L];
  if (how === 'buried' || how === 'caught') return { good: false, title: 'The slope decided', text: `The day turned out ${name}. That slope was the wrong place to be.` };
  if (how === 'home' || how === 'turned') {
    const w = how === 'home' ? 'Staying home' : 'Turning around';
    if (L >= 4) return { good: true, title: 'Right call', text: `${w} was the best decision of the day. It turned out ${name}.` };
    if (L === 3) return { good: true, title: 'Sound call', text: `It turned out ${name}. A mellow line would have gone, but nobody gets hurt by waiting.` };
    return { good: null, title: 'It would have gone', text: `It turned out ${name}. No harm done. The mountain will be there tomorrow.` };
  }
  if (slides) return { good: false, title: 'Too close', text: `You set off a slide and skied out of it. The day was ${name}.` };
  if (risk > 130) return { good: false, title: 'You got away with it', text: `You spent ${ft.toLocaleString()} ft on or under suspect slopes, and it turned out ${name}. Clean runs like this one teach the wrong lesson.` };
  return { good: true, title: 'Good plan', text: suspect > 150 && L < 3 ? `You spent ${ft.toLocaleString()} ft on or under suspect slopes, but the day turned out ${name} and there was little there to let go. On a loaded day that same line is a different story.` : suspect > 20 ? `Only ${ft.toLocaleString()} ft of suspect slope, on a day that turned out ${name}.` : `You kept off suspect slopes. The day turned out ${name}.` + (fit === 'no' ? ' It was still a lot of terrain for the danger in the brief, with little room for a misread.' : '') };
}
export const clock = h => { const m = Math.round(h * 60), a = Math.floor(m / 60) % 24; return `${a % 12 || 12}:${String(m % 60).padStart(2, '0')} ${a < 12 ? 'AM' : 'PM'}`; };
