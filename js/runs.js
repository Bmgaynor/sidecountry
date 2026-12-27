// Matching a run to a day: the aspect dial, and the danger weighed against the terrain. Pure.
import { COMPASS } from './days.js';
import { surface } from './corn.js';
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
  return `<svg class="dial" viewBox="-5 -5 110 110" width="${size}" height="${size}" role="img" aria-label="${said}">${faces.map((v, i) => `<path d="${wedge(i, 3, R)}" fill="${on[i] ? load.includes(i) ? '#d8432a' : '#14202e' : '#fff'}"/>${load.includes(i) ? `<path d="${wedge(i, R + 1.5, R + 6)}" fill="#f4c430"/>` : ''}`).join('')}<g font-size="18" font-weight="700" text-anchor="middle" fill="#14202e">${[0, 2, 4, 6].map(i => { const [x, y] = p(48, i * 45).split(' '); return `<text x="${x}" y="${+y + 6}">${SHORT[i]}</text>`; }).join('')}</g></svg>`;
}
// Two runs on the same day. Each row says which side is calmer (0 or 1), or -1 when that is a matter of taste or too close to call.
// `day` is { danger, windFrom }, `thaw` the sun so far that day, both optional. Runs carry their walk in, in miles.
const FIT = { fits: 'Fits the day', care: 'Careful plan', no: 'Too much' }, RANK = { fits: 0, care: 1, no: 2 };
const calmer = (a, b, gap) => (Math.abs(a - b) < gap ? -1 : a < b ? 0 : 1), pc = v => `${Math.round(v * 20) * 5}%`;
// Hours of sun on the ways a run faces, weighted, and what that has done to the snow on its main side
export function sunOnRun(run, thaw) {
  const m = Math.tan(run.avg * Math.PI / 180), g = i => ({ x: -Math.sin(i * Math.PI / 4) * m, z: Math.cos(i * Math.PI / 4) * m }), all = run.faces.reduce((s, v) => s + v, 0) || 1;
  return { hours: run.faces.reduce((s, v, i) => s + (v ? v * thaw.sunHours(g(i)) : 0), 0) / all, snow: surface(thaw.at(g(run.faces.indexOf(Math.max(...run.faces))), 1 - run.open)) };
}
export function versus(a, b, { day = null, thaw = null, corn = false } = {}) {
  const two = f => [f(a), f(b)], row = (name, f, say, gap = 0) => { const v = two(f); return { name, said: v.map(say), calm: gap ? calmer(...v, gap) : -1 }; }, sun = thaw && two(r => sunOnRun(r, thaw)), h = v => `${(Math.round(v * 2) / 2).toString()} h`;
  return [
    day && row('For the day', r => RANK[weigh(day.danger.level, r.rating)], v => Object.values(FIT)[v], 1), row('Terrain', r => HARD[r.rating], v => Object.values(RATING)[v], 1), row('Steepest', r => r.max, v => `${v}°`, 3), row('30° or steeper', r => r.over30, pc, 0.08),
    day && row('On the loaded side', r => loadedShare(r.faces, day.windFrom), pc, 0.15), row('In the trees', r => 1 - r.open, pc),
    sun && { name: corn ? 'Sun so far, and the snow' : 'Sun by then', said: sun.map(q => h(q.hours) + (corn ? `, ${q.snow}` : '')), calm: -1 }, row('Drop', r => r.dropFt, v => `${v.toLocaleString('en-US')} ft`), row('Walk in', r => r.walk || 0, v => (v ? `${v} miles` : 'None')),
  ].filter(Boolean);
}
// One plain line on what the choice comes down to
export function versusText(a, b, day = null) {
  const s = calmer(a.over30, b.over30, 0.08), l = day ? calmer(loadedShare(a.faces, day.windFrom), loadedShare(b.faces, day.windFrom), 0.15) : -1, n = i => [a, b][i].name;
  const both = day && [a, b].every(r => weigh(day.danger.level, r.rating) === 'no') ? ' Both are a lot of terrain for this danger. Staying home is on the list too.' : '', wind = day ? '' : ' Open this map from a day in the game to weigh the wind too.';
  const t = s < 0 && l < 0 ? 'Not much between them on angle' + (day ? ' or wind' : '') + '. Go by the trees, the light and the walk.' : s >= 0 && l >= 0 ? s === l ? `${n(s)} is gentler, and less of it faces the loaded side.` : `A real trade. ${n(s)} is gentler, but more of it faces the loaded side.`
    : s >= 0 ? `${n(s)} is gentler.${day ? ' The wind treats them about the same.' : ''}` : `About as much of each is over 30°. Less of ${n(l)} faces the loaded side.`; return t + both + wind;
}
