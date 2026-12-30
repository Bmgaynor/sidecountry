// Sketch the profile: one track on the topo map, and an empty chart to draw its climb on. Pure.
// From lidar height only: no slab, no wind and no day. A profile says how hard a track climbs and nothing about the slopes around it, so no words here may call one safe.
import { FT } from './plan.js';
import { route } from './tour.js';
import { climb, kinds } from './whichtrack.js';
export { deal, SIZE } from './whichtrack.js';
export { FULL, add, parse, tallyText } from './briefing.js';
export { kinds };
export const ROUNDS = 5, PARTS = 8, BEND = 0.09, CLOSE = 0.055, LINE = 40 / FT;   // the chart is cut in eight, with a dot on the map at every cut
// How high the track is above its start, part of the way along
export function heightAt(S, d) { let i = 1; while (i < S.length - 1 && S[i].d < d) i++; const a = S[i - 1], b = S[i]; return a.h + (b.h - a.h) * Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d || 1))); }
export function spot(S, d) { let i = 1; while (i < S.length - 1 && S[i].d < d) i++; const a = S[i - 1], b = S[i], f = Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d || 1))); return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }; }
const rms = (a, b) => Math.sqrt(a.slice(1, -1).reduce((s, v, i) => s + (v - b[i + 1]) ** 2, 0) / (a.length - 2));
export const straight = gain => Array.from({ length: PARTS + 1 }, (_, i) => gain * i / PARTS);
// One round: a track with a bench, a traverse or a steep step in it, far enough from a straight ramp that leaving the line alone never pays
export function find(t, want = 'step', r = Math.random, size = 560) {
  const h = size / 2; let spare = null; for (let go = 0; go < 260 && !(spare && go > 130); go++) {
    const ox = (r() * 2 - 1) * Math.max(0, t.half - h), oz = r() * Math.max(0, t.length - size), small = { half: h, length: size, height: (x, z) => t.height(x + ox, z + oz) };
    const b = { x: (r() * 2 - 1) * (h - 50), z: 50 + r() * size * 0.35 }, turn = (r() * 2 - 1) * 0.9, d = 270 + r() * 200, a = { x: b.x + Math.sin(turn) * d, z: b.z + Math.cos(turn) * d };
    if (Math.abs(a.x) > h - 50 || a.z > size - 50) continue; const rise = small.height(b.x, b.z) - small.height(a.x, a.z); if (rise < 70 || rise > d * 0.6) continue;
    const c = climb(t, route(small, a, b, null, 0.2 + r() * 0.3).map(p => ({ x: p.x + ox, z: p.z + oz }))); if (!c.tell || c.dip > 3 || c.gain < 70 || c.len > 800 || c.S.some(p => Math.abs(p.x - ox) > h - 26 || p.z < oz + 26 || p.z > oz + size - 26)) continue;
    const real = Array.from({ length: PARTS + 1 }, (_, i) => heightAt(c.S, c.len * i / PARTS)), bend = rms(real, straight(c.gain)) / c.gain; if (bend < BEND) continue;
    const q = { ...c, real, bend, dots: real.slice(1, -1).map((_, i) => spot(c.S, c.len * (i + 1) / PARTS)), patch: { x: ox - h, z: oz } }; if (c.tell.kind === want) return q; spare ||= q;
  } return spare;
}
// Move one dot. The others give way, because the track climbs all the way: lift one and the later ones come up with it
export function pull(mine, i, h) { const gain = mine.at(-1), v = Math.max(0, Math.min(gain, h)); return mine.map((m, k) => (k === 0 || k === PARTS ? m : k === i ? v : k < i ? Math.min(m, v) : Math.max(m, v))); }
export const feet = m => Math.round(m * FT / 10) * 10;
const place = i => (i === 0 ? 'the start' : i === PARTS ? 'the top' : `dot ${i}`);
export const stretch = i => (i === 0 ? 'From the start to dot 1' : i === PARTS - 1 ? `From dot ${i} to the top` : `From ${place(i)} to ${place(i + 1)}`);
const lines = ft => { const n = Math.round(ft / 40); return n < 1 ? 'You hardly cross a line there' : `You cross about ${n} ${n === 1 ? 'line' : 'lines'} there`; };
export function judge(q, mine) {
  const off = rms(mine, q.real) / q.gain, rel = off / q.bend, points = off <= CLOSE || rel <= 0.5 ? 2 : off <= CLOSE * 1.6 || rel <= 0.75 ? 1 : 0;
  let worst = 0, miss = 0; for (let i = 0; i < PARTS; i++) { const e = Math.abs(mine[i + 1] - mine[i] - q.real[i + 1] + q.real[i]); if (e > miss) { miss = e; worst = i; } }
  const drew = Math.max(0, feet(mine[worst + 1] - mine[worst])), real = Math.max(0, feet(q.real[worst + 1] - q.real[worst])), steep = real > drew, spotOn = feet(miss) < 20 || real === drew;
  return { good: points === 2 ? true : points ? null : false, points, off, worst, spotOn, steep, title: ['The lines say otherwise', 'Part of the way there', 'You drew the hill'][points],
    text: spotOn ? 'Never 20 ft out on any stretch.' : `${points === 2 ? 'Furthest off: ' : ''}${points === 2 ? stretch(worst).replace('From', 'from') : stretch(worst)}. You drew ${drew} ft of climb and it's ${real}. ${lines(real)}, so it's ${steep ? 'steeper' : 'flatter'} than you drew it.` };
}
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), out = all.filter(v => v.points < 2), steep = out.filter(v => v.steep).length;
  const tip = !out.length ? 'You can see a climb without walking it.' : out.length === 1 ? `The one that got away was ${steep ? 'steeper' : 'flatter'} than you drew it.` : steep * 2 > out.length ? 'You draw steep parts too gentle. Where lines bunch up, push the line up harder.' : 'You draw flat parts too steep. Where the track crosses no lines, keep it level.';
  return { sum, good: sum >= 8 ? true : sum < 4 ? false : null, title: sum >= 8 ? 'You can draw a hill off a map' : sum >= 4 ? 'The shape is coming' : 'Count the lines', text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${all.length * 2}. ${tip}` };
}
