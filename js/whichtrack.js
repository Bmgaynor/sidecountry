// Which track is this profile? One climb drawn from the side, and three ways up on the topo map. Which one climbs like that? Pure.
// From lidar height only: no slab, no wind and no day. A profile says how hard a track climbs and nothing about the slopes around it, so no words here may call one safe.
import { FT } from './plan.js';
import { route } from './tour.js';
import { deal as dealRuns } from './whichview.js';
export const ROUNDS = 5, KEEP = 60, SIZE = 560, STEP = 6, N = 48, APART = 0.11, LETTERS = 'ABC';
export const deal = dealRuns;
const DEG = 180 / Math.PI, mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// A track as evenly spaced steps: where it is, how far along, and how high above its start
export function trace(t, pts) {
  const out = []; let len = 0, carry = 0; const base = t.height(pts[0].x, pts[0].z), put = (x, z, d) => out.push({ x, z, d, h: t.height(x, z) - base }); put(pts[0].x, pts[0].z, 0);
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.z - a.z); for (let s = STEP - carry; s <= d; s += STEP) put(a.x + (b.x - a.x) * s / d, a.z + (b.z - a.z) * s / d, len + s); carry = (carry + d) % STEP; len += d; }
  const e = pts[pts.length - 1]; if (len - out.at(-1).d > 1) put(e.x, e.z, len); return out;
}
const at = (s, f) => { const i = f * (s.length - 1), a = Math.floor(i), b = Math.min(s.length - 1, a + 1); return s[a].h + (s[b].h - s[a].h) * (i - a); };
// How different two climbs look once both fill the same box: 0 is the same shape
export const gap = (a, b) => { let sum = 0; for (let i = 1; i < N; i++) sum += (at(a.S, i / N) / a.gain - at(b.S, i / N) / b.gain) ** 2; return Math.sqrt(sum / (N - 1)); };
// The stretch that stands out: flat on flat ground (a bench), flat across a slope (a traverse), or a lot steeper than the rest (a step). Null when it climbs the same all the way
export function telltale(t, S) {
  const total = S.at(-1), avg = total.h / total.d; let best = null;
  for (const span of [72, 96, 132, 168]) { const w = Math.round(span / STEP); if (span > total.d * 0.45) continue;
    for (let i = 0; i + w < S.length; i += 2) {
      const a = S[i], b = S[i + w], grade = (b.h - a.h) / (b.d - a.d), rest = (total.h - b.h + a.h) / (total.d - b.d + a.d); let kind = '', score = 0;
      if (grade < 0.09 && rest > 0.17) { let lie = 0; for (let k = i; k <= i + w; k++) lie += t.slopeOf(t.grad(S[k].x, S[k].z)); lie /= w + 1; kind = lie < 13 ? 'bench' : lie > 18 ? 'traverse' : ''; score = (rest - grade) / 0.13 * Math.sqrt(span / 96); }
      else if (grade > 0.3 && grade > rest * 1.75) { kind = 'step'; score = (grade - rest) / 0.16 * Math.sqrt(span / 96); }
      if (kind && score > (best?.score || 0)) best = { kind, score, from: i, to: i + w, grade, rest, mid: (a.d + b.d) / 2 / total.d };
    } } return best && best.score >= 1.15 ? { ...best, avg } : null;
}
export function climb(t, pts) { const S = trace(t, pts), e = S.at(-1); let dip = 0, top = 0; for (const p of S) { top = Math.max(top, p.h); dip = Math.max(dip, top - p.h); } return { pts, S, len: e.d, gain: e.h, dip, tell: telltale(t, S) }; }
const box = a => { const X = a.flatMap(c => c.S.map(p => p.x)), Z = a.flatMap(c => c.S.map(p => p.z)); return { l: Math.min(...X), r: Math.max(...X), t: Math.min(...Z), b: Math.max(...Z) }; };
const clear = (a, b) => { for (let i = 0; i < a.S.length; i += 3) for (let j = 0; j < b.S.length; j += 3) if (Math.hypot(a.S[i].x - b.S[j].x, a.S[i].z - b.S[j].z) < 26) return false; return true; };
const alike = (a, b) => Math.abs(a.len / b.len - 1) < 0.18 && Math.abs(a.gain / b.gain - 1) < 0.18;
// The kinds of giveaway for a set, so it is not a steep step every time
export const kinds = (r = Math.random) => { const all = ['bench', 'traverse', 'step']; return mix([...all, ...mix(all, r).slice(0, ROUNDS - all.length)], r); };
// One round: three tracks on one piece of map, clear of each other. One of the wrong ones is about as long and climbs about as much, so the numbers alone won't do it
export function find(t, want = 'step', r = Math.random) {
  const h = SIZE / 2; let next = null; for (let go = 0; go < 9 && !(next && go > 3); go++) {
    const mid = { x: (r() * 2 - 1) * Math.max(0, t.half - h), z: h + r() * Math.max(0, t.length - SIZE) }, pool = [], ox = mid.x, oz = mid.z - h;
    // Only the ground on this piece of map, which is a lot quicker, and no track can leave the paper
    const small = { half: h, length: SIZE, height: (x, z) => t.height(x + ox, z + oz) }, way = (a, b, limit) => route(small, { x: a.x - ox, z: a.z - oz }, { x: b.x - ox, z: b.z - oz }, null, limit).map(p => ({ x: p.x + ox, z: p.z + oz }));
    for (let i = 0; i < 65 && pool.length < 22; i++) {
      const b = { x: mid.x + (r() * 2 - 1) * (h - 40), z: mid.z - h + 40 + r() * SIZE * 0.5 }, turn = (r() * 2 - 1) * 1.1, d = 230 + r() * 170, a = { x: b.x + Math.sin(turn) * d, z: b.z + Math.cos(turn) * d };
      if (Math.abs(a.x - mid.x) > h - 40 || a.z > mid.z + h - 40) continue; const rise = t.height(b.x, b.z) - t.height(a.x, a.z); if (rise < 50 || rise > d * 0.6) continue;
      const c = climb(t, way(a, b, 0.2 + r() * 0.3)); if (c.dip > 3 || c.gain < 50 || c.len > 720) continue; const q = box([c]); if (q.l < mid.x - h + 26 || q.r > mid.x + h - 26 || q.t < mid.z - h + 26 || q.b > mid.z + h - 26) continue; pool.push(c);
    }
    const told = mix(pool.filter(c => c.tell), r); pool.sort((p, q) => !!q.tell - !!p.tell);   // a wrong one with something of its own to say makes the better question
    pick: for (const a of told.filter(c => c.tell.kind === want || !next)) for (const b of pool) {
      if (b === a || !alike(a, b) || gap(a, b) < APART || !clear(a, b)) continue; const c = pool.find(c => c !== a && c !== b && gap(a, c) >= APART && Math.abs(c.len / a.len - 1) < 0.5 && clear(a, c) && clear(b, c)); if (!c) continue;
      const tracks = mix([a, b, c], r); next = { tracks, right: tracks.indexOf(a), patch: { x: mid.x - h, z: mid.z - h } }; if (a.tell.kind === want) return next; continue pick;
    }
  } return next;
}
export const NAMES = { bench: 'Bench', traverse: 'Traverse', step: 'Steep step' };
export const feet = m => (Math.round(m * FT / 50) * 50).toLocaleString('en-US');
const where = f => (f < 0.36 ? 'near the bottom' : f > 0.64 ? 'near the top' : 'about half way'), cap = s => s[0].toUpperCase() + s.slice(1);
const CLUE = { bench: 'the climb goes flat. On the map, the lines spread apart there: a bench', traverse: 'the climb goes flat. On the map, the track runs along the lines there instead of across them', step: 'the climb gets steep. On the map, the track cuts straight across a tight bunch of lines there' };
const DOES = { bench: 'goes flat on a bench', traverse: 'goes flat across the slope', step: 'gets steep' };
export function judge(q, i) {
  const a = q.tracks[q.right], b = q.tracks[i], good = i === q.right, clue = `${cap(where(a.tell.mid))}, ${CLUE[a.tell.kind]}.`; if (good) return { good, picked: i, title: "That's the track", text: clue };
  const flat = k => k !== 'step', near = !!b.tell && flat(b.tell.kind) === flat(a.tell.kind), more = b.len - a.len, much = Math.abs(more) > a.len * 0.2 ? ` It's also about ${feet(Math.abs(more))} ft ${more > 0 ? 'longer' : 'shorter'}.` : '';
  return { good, picked: i, near, title: near && where(b.tell.mid) !== where(a.tell.mid) ? 'Right idea, wrong spot' : `It was track ${LETTERS[q.right]}`, text: `${clue} Yours ${b.tell ? `${DOES[b.tell.kind]} ${where(b.tell.mid)}` : 'climbs about the same all the way'}.${much}` };
}
export function endSay(all) {
  const sum = all.filter(v => v.good).length, near = all.filter(v => v.near).length, miss = all.length - sum;
  const tip = !miss ? 'You can read a climb off a map.' : near * 2 >= miss ? 'You knew what to look for. Next, check where along the track it comes.' : 'Follow each track with a finger and count the lines you cross. Many at once is steep, and none at all is flat.';
  return { sum, good: sum >= 4 ? true : sum < 2 ? false : null, title: sum >= 4 ? 'You see the climb in the lines' : sum >= 2 ? 'Getting the lay of the land' : 'Count the lines', text: `${sum} out of ${all.length}. ${tip}` };
}
export { add, parse, tallyText } from './whichview.js';
