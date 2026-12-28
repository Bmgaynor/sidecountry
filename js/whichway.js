// Which way did it blow? Five real slopes on past mornings with the wind covered: read the marks in the snow, then point into the wind. Pure.
// Built on windsign.js: slope facing, trees and the day's wind, never from where the slab really is. The words may never call a slope safe or loaded.
import { COMPASS, compass } from './days.js';
import { clamp, rng } from './terrain.js';
import { open, read, strength } from './windsign.js';
export const ROUNDS = 5, FULL = ROUNDS * 2, KEEP = 60;
const TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
export const oct = deg => ((Math.round(deg / 45) % 8) + 8) % 8;
// Mornings worth asking about: the wind is on record, the marks are clear, and nothing in the air gives it away
export const fair = (b, w, corn = false) => b.windBy !== 'guess' && !b.rain && !corn && !w.wet && !w.fall && w.flat < 0.45 && strength({ dayInfo: b, weather: w }) >= 0.6;
// The compass bearing of a view on this slope, 0 to 360. Half the game's math runs from downhill, so this is the one place it turns into north
export const bearing = (t, yaw) => ((t.azimuth - yaw * 180 / Math.PI) % 360 + 360) % 360;
// Five mornings and runs. Every wind direction is as likely as the next, or the right answer would be "west" most days
export function deal(list, day, runs, r = Math.random, skip = () => false) {
  const by = new Map(), out = []; for (const d of list) { const b = day(d); if (!b) continue; const k = oct(b.windFrom); by.set(k, [...by.get(k) || [], d]); } if (!by.size || !runs.length) return null;
  const pull = a => a.splice(Math.floor(r() * a.length), 1)[0]; let ways = [], ids = [];
  while (out.length < ROUNDS) {
    if (!ways.length) ways = [...by.keys()]; if (!ids.length) ids = [...runs]; const all = by.get(pull(ways)), left = all.filter(d => !out.some(q => q.day === d)); if (!left.length) { if (out.length >= [...by.values()].flat().length) break; continue; }
    const fresh = left.filter(d => !skip(d)); out.push({ day: pull(fresh.length ? fresh : left), line: pull(ids) });
  }
  return out;
}
// Somewhere to stand: open snow you could stop on, with a few trees close enough to have drift tails and more than one kind of mark around
export function stand(t, seed = t.seed) {
  const r = rng(seed ^ 0x5bd1e995), s = strength(t); let best = null, top = -1;
  for (let i = 0; i < 500; i++) {
    const x = (r() * 2 - 1) * t.half * 0.8, z = 60 + r() * (t.length - 200), a = t.slopeOf(t.grad(x, z)); if (a < 5 || a > 32 || open(t, x, z) < 0.6) continue;
    const near = []; let tight = false; for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) for (const k of t.tile(Math.floor((x + q * 24) / 48), Math.floor((z + w * 24) / 48))) { if (near.some(n => n.k === k)) continue; const d = Math.hypot(k.x - x, k.z - z); if (d < 4.5) tight = true; if (d < 20 && !k.rock && open(t, k.x, k.z) * s > 0.4) near.push({ k, d }); }
    if (tight || !near.length) continue; const close = near.filter(n => n.d < 13).length, kinds = new Set(); for (let j = 0; j < 12; j++) for (const d of [5, 14]) kinds.add(read(t, x + Math.sin(j / 12 * TAU) * d, z + Math.cos(j / 12 * TAU) * d).kind); kinds.delete('timber'); kinds.delete('drift');
    const score = Math.min(4, close) * 1.2 + Math.min(4, near.length) * 0.4 + kinds.size * 1.5 - Math.max(0, near.length - 9) * 0.4 + r() * 0.5; if (score > top) { top = score; const k = near.reduce((p, q) => (Math.abs(q.d - 9) < Math.abs(p.d - 9) ? q : p)).k; best = { x, z, yaw: Math.atan2(k.x - x, k.z - z) }; }
  }
  return best;
}
// One skier standing still. Looks enough like a Hiker for everything that draws and sounds
export class Stander {
  constructor(t, at) {
    Object.assign(this, { t, hike: true, still: true, first: true, climb: { ask: null }, look: { yaw: 0, tilt: -0.16 }, time: 0, step: 0, speed: 0, yaw: 0, steer: 0, kick: 0, skidDir: 1, tumble: 0, grounded: true, snow: [], spots: [], trail: [], ev: [], swing: null, v: { x: 0, y: 0, z: 0 } });
    this.p = { x: at.x, y: t.height(at.x, at.z), z: at.z }; this.heading = this.view = at.yaw;
  }
  turn(yaw, tilt) { this.look.yaw = wrap(this.look.yaw + yaw); this.look.tilt = clamp(this.look.tilt + tilt, -0.75, 0.5); }
  get facing() { return bearing(this.t, this.view + this.look.yaw); }
}
// The late-morning sun, lifted so tree shadows stay short and the marks are easy to see. Still in the right part of the sky, for anyone steering by it
export function light(d) { const l = Math.hypot(d.x, d.z) || 1, h = Math.max(32, d.high), c = Math.cos(h * Math.PI / 180); return { x: d.x / l * c, y: Math.sin(h * Math.PI / 180), z: d.z / l * c, high: h }; }
// What a patch says, with the direction left for the player to work out
const CLUE = {
  drift: 'A drift tail. Snow settles in the shelter behind a trunk, so the tail points away from the wind. Stand at its thin end, look at the tree, and you face into the wind.',
  scour: 'Hard snow, carved into ridges. The wind hit this side of the hill head on and carried loose snow away. The ridges run the way it blew.',
  ripple: 'Ripples, like sand on a beach. They lie across the wind, so it blew over them one way or the other. A drift tail says which.',
  lee: 'Smooth, with no ripples. This side was sheltered, and blown snow settles on sides like this. So the wind came over from the far side.',
  timber: 'Plain, even snow. The wind hardly gets in among these trees. Look out in the open.',
};
export function clue(t, x, z) { const { kind } = read(t, x, z); return { kind, text: CLUE[kind] || 'Nothing to read here.' }; }
// `from` is the bearing you pointed to, `side` the side you say it loaded, 0 to 7
export function judge(b, from, side) {
  const off = apart(from, b.windFrom), to = b.windFrom + 180, sideOff = apart(side * 45, to), wind = off <= 34 ? 'yes' : off <= 68 ? 'near' : 'no', load = sideOff <= 23 ? 'yes' : sideOff <= 68 ? 'near' : 'no', fits = apart(side * 45, from + 180) <= 68, back = off >= 146;
  const said = COMPASS[oct(from)], was = compass(b.windFrom), lee = compass(to), score = { yes: 1, near: 0.5, no: 0 };
  const first = { yes: `You pointed ${said}, and it came from the ${was}.`, near: `You pointed ${said}. It came from the ${was}, so you were close.`, no: back ? `You pointed ${said}, but it came from the ${was}. That's the right line, the wrong way round. A drift tail points away from the wind, so look back along it.` : `You pointed ${said}, but it came from the ${was}. Find a tree with a drift tail and look from its thin end to the trunk.` }[wind];
  const then = `The far side from that is ${lee}, so ${lee}-facing slopes caught the most snow. ${{ yes: 'You had that.', near: `You said ${COMPASS[side]}, one side off.`, no: wind !== 'no' && !fits ? `You said ${COMPASS[side]}. Snow lands on the side away from the wind.` : `You said ${COMPASS[side]}.` }[load]}`;
  return { points: score[wind] + score[load], wind, load, good: wind === 'yes' && load !== 'no' ? true : wind === 'no' ? false : null, title: wind === 'yes' ? load === 'yes' ? 'Read it right' : 'You found the wind' : wind === 'near' ? 'Close' : back ? 'Right line, wrong way' : 'Not this time', text: `${first} ${then}` };
}
// What the morning's records said, for the reveal
export const sourceText = b => `${b.windBy === 'balloon' ? 'The dawn balloon measured' : 'The forecast that morning had'} wind from the ${compass(b.windFrom)}${b.windBy !== 'balloon' && b.windMph > 5 ? `, up to ${b.windMph} mph` : b.windBy === 'balloon' && b.obs?.air?.[1] ? `, ${Math.round(b.obs.air[1])} mph up high` : ''}.`;
// The rose at the end of a round: the wind as an arrow, the side it loaded, and where you pointed
export function rose(b, from, side) {
  const at = (deg, d) => { const a = (deg - 90) * Math.PI / 180; return `${(70 + d * Math.cos(a)).toFixed(1)} ${(70 + d * Math.sin(a)).toFixed(1)}`; }, to = b.windFrom + 180, wedge = (deg, w, d, look) => `<path d="M70 70L${at(deg - w, d)}A${d} ${d} 0 0 1 ${at(deg + w, d)}z" ${look}/>`, a = b.windFrom, INK = '#14202e';
  return `<svg viewBox="0 0 140 140" role="img" aria-label="Wind from the ${compass(a)}, loading ${compass(to)}-facing slopes. You pointed ${compass(from)} and said ${COMPASS[side]}."><circle cx="70" cy="70" r="48" fill="#fff" stroke="${INK}" stroke-width="4"/>${wedge(to, 67.5, 46, 'fill="#c9d9f5"')}${wedge(to, 22.5, 46, 'fill="#5f86cf"')}<path d="M${at(from, 46)}L70 70" stroke="#d8432a" stroke-width="5" stroke-dasharray="2 8" stroke-linecap="round"/><circle cx="${at(from, 46).replace(' ', '" cy="')}" r="6" fill="#d8432a" stroke="${INK}" stroke-width="3"/><path d="M${at(a, 44)}L${at(a, 12)}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M${at(a, 2)}L${at(a - 32, 22)}L${at(a + 32, 22)}z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><g font-size="17" font-weight="800" fill="${INK}" text-anchor="middle">${[['N', 70, 16], ['E', 130, 76], ['S', 70, 136], ['W', 10, 76]].map(([n, x, y]) => `<text x="${x}" y="${y}">${n}</text>`).join('')}</g></svg>`;
}
// The strip along the top: 120 degrees of compass, centred on where you look
export function strip(deg) {
  let s = ''; for (let i = 0; i < 24; i++) { const d = ((i * 15 - deg) % 360 + 540) % 360 - 180; if (Math.abs(d) > 62) continue; const x = (150 + d * 2.35).toFixed(1), big = i % 3 === 0; s += big ? `<text x="${x}" y="28" font-size="${i % 6 ? 21 : 27}" font-weight="800">${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i / 3]}</text>` : `<path d="M${x} 13v13" stroke="#14202e" stroke-width="2.5" opacity=".4"/>`; }
  return `<svg viewBox="0 0 300 46" aria-hidden="true"><g fill="#14202e" text-anchor="middle">${s}</g><path d="M150 32l8 11h-16z" fill="#d8432a"/></svg>`;
}
const n = v => String(Math.round(v * 2) / 2).replace('.5', '½').replace(/^0½/, '½');
export const pointsText = v => `${n(v)} of 2`;
export function endSay(all) {
  const sum = all.reduce((a, v) => a + v.points, 0), back = all.filter(v => v.title === 'Right line, wrong way').length, side = all.filter(v => v.wind !== 'no' && v.load === 'no').length;
  return { sum, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'You can read wind' : sum >= FULL * 0.4 ? 'Getting the hang of it' : 'Tricky, isn\'t it?',
    text: `${n(sum)} points out of ${FULL}. ${back > 1 ? 'You had the line right and the direction backwards more than once. Tails point away from the wind.' : side > 1 ? 'You found the wind but not the side it loaded. It is always the far side.' : sum >= FULL * 0.8 ? 'On a real tour, check the snow against the forecast. Now and then the forecast is wrong.' : 'Start with a tree. Its drift tail is the one mark that says which way, not just along which line.'}` };
}
// Scores of finished sets, oldest first
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isFinite(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${n(Math.max(...a))} out of ${FULL}.` : '');
