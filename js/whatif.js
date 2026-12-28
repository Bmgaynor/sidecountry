// What if the wind had turned? The plan map's suspect slopes and your line, under any wind you like. Pure.
// From the map and slope angle only, never from where the slab really is. It changes nothing about the day, and no wind may ever make a line read as safe.
import { compass } from './days.js';
import { FT, grade, spot, walk } from './plan.js';
export const STEP = 10, GRID = 10, ALL = Array.from({ length: 360 / STEP }, (_, i) => i * STEP);
export const norm = deg => ((deg % 360) + 360) % 360;
export const nearest = deg => norm(Math.round(deg / STEP) * STEP);
// A compass wind as the direction it blows across the map: +z is downhill, +x is the skier's left
export const blows = (t, from) => { const a = (from + 180 - t.azimuth) * Math.PI / 180; return { x: -Math.sin(a), z: Math.cos(a) }; };
// The day's own wind, as a bearing
export const today = t => norm(Math.atan2(-t.wind.x, t.wind.z) * 180 / Math.PI + t.azimuth - 180);
// Where a bearing sits on the map, in degrees clockwise from the top of the screen, and back again
export const onMap = (t, deg) => norm(deg - t.azimuth + 180);
export const offMap = (t, turn) => norm(turn + t.azimuth - 180);
// What a spot brings to the question: how it tips, whether it could hold a slab, and what is suspect about it whatever the wind does
const patch = (t, x, z) => { const s = spot(t, x, z); return { x, z, g: grade(t, x, z), steep: s.slope >= 30 && s.slope <= 50 && s.cover < 0.55, always: s.wet || s.old }; };
const bad = (t, p, w) => p.always || p.steep && t.lee(p.g, w) > 0.4;
// Every steep open patch on the map, worked out once. Only these can ever change
export function hill(t) {
  const out = []; for (let z = GRID / 2; z < t.length; z += GRID) for (let x = -t.half + GRID / 2; x < t.half; x += GRID) { const p = patch(t, x, z); if (p.steep) out.push(p); } return out;
}
export const suspects = (t, list, from) => { const w = blows(t, from); return list.filter(p => bad(t, p, w)); };
// The line the same way, each piece with its length
export function pieces(t, line) { let l = null; return line?.length > 1 ? walk(line).map(q => { const p = patch(t, q.x, q.z); p.d = l ? Math.hypot(q.x - l.x, q.z - l.z) : 0; l = q; return p; }) : []; }
export const along = (t, list, from) => { const w = blows(t, from); return list.reduce((s, p) => s + (bad(t, p, w) ? p.d : 0), 0); };
// How much of the line is suspect for each wind around the compass, and the worst of them. Null when there is no line
export function rose(t, list) {
  if (!list.length) return null; const all = ALL.map(from => ({ from, m: along(t, list, from) })), top = Math.max(...all.map(q => q.m)), ties = all.filter(q => q.m > top - 1);
  return { all, top, worst: top < 1 ? null : ties[Math.floor(ties.length / 2)].from, always: list.reduce((s, p) => s + (p.always ? p.d : 0), 0) };
}
const cap = s => s[0].toUpperCase() + s.slice(1), feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`;
// `day` is the day's own bearing, `at` is where the dial points, or null when it has swung back
export function say(t, list, r, day, at = null, which = 'line') {
  if (at != null) {
    const tag = 'What if', head = `${cap(compass(at))} wind`; if (!r) return { tag, head, text: 'Striped slopes would be suspect. Draw a line to see how much of it they cover.' }; const m = along(t, list, at);
    return { tag, head, text: m * FT < 5 ? `None of your ${which} would be loaded. That doesn't make it safe.` : `${feet(m)} of your ${which} would be suspect.${m > r.top - 1 ? ' No wind is worse for it.' : ''}` };
  }
  const tag = 'Today', head = `${cap(compass(day))} wind`, guess = t.dayInfo?.windBy === 'guess' ? " Today's wind is the game's guess, so try others." : '';
  if (!r) return { tag, head, text: `Turn the dial and watch the stripes move.${guess}` }; const m = along(t, list, day), some = m * FT < 5 ? `None of your ${which} is loaded, which doesn't make it safe` : `${feet(m)} of your ${which} is suspect`;
  if (r.worst == null) return { tag, head, text: `No wind loads this ${which}. What hangs above it can still reach you.` };
  const worst = m > r.top - Math.max(1, r.top * 0.05) ? ' Hardly any wind is worse.' : ` The worst wind for it is ${compass(r.worst)}: ${feet(r.top)}.`, stay = r.always * FT >= 5 ? ` ${feet(r.always)} stays suspect in any wind.` : '';
  return { tag, head, text: `${some}.${worst}${stay}${guess}` };
}
// The dial, drawn the way the map lies. Petals are how much of the line is suspect for each wind, so a long one points at a bad wind
export function dial(t, r, day, at) {
  const C = 100, on = (deg, d) => { const a = onMap(t, deg) * Math.PI / 180; return [C + Math.sin(a) * d, C - Math.cos(a) * d].map(v => v.toFixed(1)); };
  const petals = r?.top >= 1 ? r.all.map(q => { const d = 24 + 29 * q.m / r.top, a = on(q.from - STEP / 2 + 1, d), b = on(q.from + STEP / 2 - 1, d); return `<path d="M${on(q.from - STEP / 2 + 1, 22)}L${a}A${d} ${d} 0 0 1 ${b}L${on(q.from + STEP / 2 - 1, 22)}z" fill="${q.from === nearest(at) ? '#d8432a' : '#9db4da'}"/>`; }).join('') : '';
  const names = [['N', 0], ['E', 90], ['S', 180], ['W', 270]].map(([n, d]) => { const [x, y] = on(d, 64); return `<text x="${x}" y="${+y + 6}" text-anchor="middle" font-size="19" font-weight="800" fill="#14202e">${n}</text>`; }).join(''), [hx, hy] = on(at, 88), [dx, dy] = on(day, 88), turn = onMap(t, at);
  return `<circle cx="100" cy="100" r="88" fill="#e4ecf9" stroke="#fff" stroke-width="20"/><circle cx="100" cy="100" r="88" fill="none" stroke="#c3d2ec" stroke-width="5"/>${petals}${names}<circle cx="${dx}" cy="${dy}" r="8" fill="#fff" stroke="#14202e" stroke-width="3"/>
    <g transform="rotate(${turn.toFixed(1)} 100 100)" fill="none" stroke="#14202e" stroke-linecap="round" stroke-linejoin="round"><path d="M100 82V116M89 106l11 12 11-12" stroke="#fff" stroke-width="12"/><path d="M100 82V116M89 106l11 12 11-12" stroke-width="6"/></g><circle cx="${hx}" cy="${hy}" r="12" fill="#f4c430" stroke="#14202e" stroke-width="3.5"/>`;
}
