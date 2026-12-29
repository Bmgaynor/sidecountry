// Where are you on the map? You stand on a real run and look around, the map shows a wide stretch with nothing marked, and you put yourself on it. Pure.
// The other way round from whichview.js. From lidar height and trees only: no slab, no wind and no day. The words may never call a slope safe.
import { FT } from './plan.js';
import { ROUNDS, SIGNS, deal, feet, gap, lie, look, side } from './whichview.js';
export { ROUNDS, deal };
export const STRETCH = 640, NEAR = 60, CLOSE = 30, KEEP = 60, TOP = ROUNDS * 2, ALIKE = 5, TIP = 24;   // metres of map, metres off that still count, degrees off that still count
const DEG = 180 / Math.PI, turnOf = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// How steep the way ahead runs, in degrees, 60 to 100 m out
export const pitchAt = (t, v, yaw) => { const y = t.height(v.x, v.z), p = d => Math.atan((t.height(v.x + Math.sin(yaw) * d, v.z + Math.cos(yaw) * d) - y) / d) * DEG; return (p(60) + p(100)) / 2; };
// The ground all round a spot, turned so downhill comes first. Two spots that feel the same underfoot have a small gap between these
export function round(t, x, z) { const g = t.grad(x, z), yaw = Math.atan2(-g.x, -g.z); return [...lie(t, { x, z, yaw }), ...lie(t, { x, z, yaw: yaw + Math.PI })]; }
// How easily this spot is taken for another at the same height in the stretch. Small means nobody could tell them apart
export function alike(t, v, p) {
  const h = t.height(v.x, v.z), me = round(t, v.x, v.z); let least = Infinity;
  for (let x = p.x + 20; x < p.x + STRETCH; x += 24) for (let z = p.z + 20; z < p.z + STRETCH; z += 24) { if (Math.abs(t.height(x, z) - h) > 9 || Math.hypot(x - v.x, z - v.z) < NEAR * 1.8) continue; least = Math.min(least, gap(me, round(t, x, z))); }
  return least;
}
// Which piece of map: you are somewhere in it, never at a fixed place, and not right at its edge
export function stretch(t, v, r) {
  const fit = (a, lo, hi) => { const from = Math.max(lo, a - STRETCH + 70), to = Math.min(hi - STRETCH, a - 70); return to > from ? from + r() * (to - from) : clamp(a - STRETCH / 2, lo, Math.max(lo, hi - STRETCH)); };
  return { x: fit(v.x, -t.half, t.half), z: fit(v.z, 0, t.length) };
}
// One round: where you stand, which way you look first, and the map. Null when this run has nowhere open enough
export function find(t, r = Math.random, tries = 2500) {
  let best = null, n = 0; for (let i = 0; i < tries && n < 10; i++) {
    const v = look(t, r); if (!v) continue; n++; const p = stretch(t, v, r), sure = alike(t, v, p); if (!best || sure > best.sure) best = { v, patch: p, sure }; if (sure >= ALIKE + 3) break;
  } return best && best.sure >= ALIKE ? best : null;
}
// Your mark on the map against where you really were. `mine` is { x, z, yaw }, `yaw` the way you were looking when you locked it in
export function judge(t, q, mine, yaw) {
  const { v } = q, far = Math.hypot(mine.x - v.x, mine.z - v.z), off = Math.abs(turnOf(mine.yaw - yaw)) * DEG, spot = far <= NEAR, way = off <= CLOSE, up = (t.height(mine.x, mine.z) - t.height(v.x, v.z)) * FT, { tell } = v;
  const clue = `From there, a ${tell.kind} is about ${feet(tell.d)} ft away. On the map its lines ${SIGNS[tell.kind]}.`, high = Math.abs(up) >= 120, gone = `${feet(far)} ft`;
  const ways = way ? '' : pitchAt(t, v, yaw) * pitchAt(t, mine, mine.yaw) < -60 ? ` You were looking ${pitchAt(t, v, yaw) > 0 ? 'up' : 'down'}hill, and your arrow points the other way.` : ` Your arrow is about ${Math.round(off / 10) * 10}° off.`;
  return { far, off, spot, way, high, pts: spot + way, title: spot && way ? 'You know where you are' : spot ? 'Right place, wrong way' : way ? `Right way, ${gone} off` : `${gone} off`,
    text: `${spot ? `Your dot is within ${feet(NEAR)} ft.` : high ? `Your dot is ${feet(Math.abs(up) / FT)} ft too ${up > 0 ? 'high' : 'low'}. The altitude puts you on one line of the map.` : 'You had the height. The shape of the ground says where along that line.'}${ways} ${clue}` };
}
export const tellText = tell => side(tell.bear);
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.pts, 0), miss = all.filter(v => !v.spot), high = miss.filter(v => v.high).length, turned = all.filter(v => !v.way).length;
  const tip = sum === TOP ? 'You can find yourself on a hill you never saw before.' : miss.length && high * 2 >= miss.length ? 'Start with the altitude: find the thick lines on either side of it, and you are somewhere between them.' : miss.length >= turned && miss.length ? 'You had the height. Next, find one gully, ridge or bench from where you stand, then look along that line for the same shape.' : 'You found the spot. To face the right way, find uphill on the map first: it runs straight across the lines.';
  return { sum, good: sum >= 7 ? true : sum < 3 ? false : null, title: sum >= 7 ? 'Hard to lose' : sum >= 3 ? 'Getting your bearings' : 'A bit lost', text: `${sum} points out of ${TOP}. ${tip}` };
}
// Finished sets on this device, oldest first
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isInteger(v) && v >= 0 && v <= TOP).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${Math.max(...a)} out of ${TOP}.` : '');
