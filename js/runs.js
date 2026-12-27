// Matching a run to a day: the aspect dial, and the danger weighed against the terrain. Pure.
import { COMPASS } from './days.js';
export const RATING = { simple: 'Simple', challenging: 'Challenging', complex: 'Complex' };
const HARD = { simple: 0, challenging: 1, complex: 2 }, SHORT = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
// The directions slab builds on: straight downwind and one step either side
export const loadedSides = windFrom => { const o = Math.round((((windFrom + 180) % 360) + 360) % 360 / 45) % 8; return [(o + 7) % 8, o, (o + 1) % 8]; };
export const loadedShare = (faces, windFrom) => loadedSides(windFrom).reduce((s, i) => s + faces[i], 0);
export function facing(faces) {
  const a = faces.map((v, i) => [v, i]).filter(q => q[0] >= 0.2).sort((p, q) => q[0] - p[0]).slice(0, 2).map(q => COMPASS[q[1]]); return a.join(' and ');
}
// Day danger plus terrain. Our own simple rule, not a published chart.
export function weigh(level, rating) {
  const n = level + HARD[rating]; return n >= 5 ? 'no' : n >= 3 ? 'care' : 'fits';
}
export function weighText(danger, run, windFrom) {
  const w = weigh(danger.level, run.rating), share = loadedShare(run.faces, windFrom), pct = Math.round(share * 10) * 10;
  const side = pct >= 90 ? 'Nearly all of it faces the loaded side' : pct >= 20 ? `About ${pct}% of it faces the loaded side` : 'It mostly faces away from the loaded side';
  const what = { fits: 'A reasonable match for the day', care: 'Worth a careful plan', no: 'Too much terrain for this danger. Pick something simpler, or stay home' }[w];
  return { fit: w, mood: { fits: 'happy', care: 'side', no: 'nope' }[w], text: `${RATING[run.rating]} terrain on a ${danger.name} day. ${what}. ${side}.` };
}
export function dial(faces, windFrom = null, size = 92) {
  const load = windFrom == null ? [] : loadedSides(windFrom), R = 34, p = (r, d) => { const a = (d - 90) * Math.PI / 180; return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`; };
  const wedge = (i, r0, r1) => `M${p(r0, i * 45 - 21)}L${p(r1, i * 45 - 21)}A${r1} ${r1} 0 0 1 ${p(r1, i * 45 + 21)}L${p(r0, i * 45 + 21)}Z`;
  const on = faces.map(v => v >= 0.12), said = `Faces ${facing(faces)}.${load.length ? ` Loaded today: ${load.map(i => COMPASS[i]).join(', ')}.` : ''}`;
  return `<svg class="dial" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${said}">${faces.map((v, i) => `<path d="${wedge(i, 3, R)}" fill="${on[i] ? load.includes(i) ? '#d8432a' : '#14202e' : '#fff'}"/>${load.includes(i) ? `<path d="${wedge(i, R + 1.5, R + 6)}" fill="#f4c430"/>` : ''}`).join('')}<g font-size="11" font-weight="700" text-anchor="middle" fill="#14202e">${[0, 2, 4, 6].map(i => { const [x, y] = p(46, i * 45).split(' '); return `<text x="${x}" y="${+y + 4}">${SHORT[i]}</text>`; }).join('')}</g></svg>`;
}
