// When does it turn to corn? Five real slopes on real spring mornings after a freeze. Read which way the slope faces off the map, then slide the clock to the hour you'd drop in, or say it stays ice. Pure.
// From the morning brief, the date, the clock and lidar only, with the same thaw the game skis on (corn.js). The hours are the game's own estimate, shade from ridges isn't counted, and no hour may read as safe.
import { spot } from './plan.js';
import { Thaw, cornDay, dropTimes, sun } from './corn.js';
import { measure } from './steep.js';
import { clock } from './tour.js';
export { add, parse, tallyText } from './briefing.js';
export const ROUNDS = 5, SIZE = 300, FROM = 8, TO = 17, STEP = 0.5, START = 11, KINDS = ['early', 'mid', 'late', 'cold'], FIRST = 7, LAST = 18;
const DT = 0.25, mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const cornWorthy = (b, w) => cornDay(b, w) && !!dropTimes(b, w).late;
// The thaw at every quarter hour of one day, on a hill whose fall line points at `azimuth`
export const clocks = (b, w, azimuth) => Array.from({ length: (LAST - FIRST) / DT + 1 }, (_, i) => new Thaw(b, w, azimuth, FIRST + i * DT));
// When a slope goes soft and when it goes to slush, as hours. Null when it hasn't by six in the evening
export function hours(all, g, cover) {
  const v = all.map(t => t.at(g, cover)), cross = y => { const i = v.findIndex(x => x >= y); return i < 0 ? null : i ? FIRST + (i - 1 + (y - v[i - 1]) / (v[i] - v[i - 1])) * DT : FIRST; }; return { a: cross(0), b: cross(1.2), top: Math.max(...v) };
}
// What sort of slope that makes, or '' when it sits between two and would be a coin toss
export function kindOf({ a, b, top }) {
  if (a === null) return top < -0.12 ? 'cold' : ''; const end = b ?? LAST; if (end - a < 1.5 || a >= 15.5) return '';
  return end <= 12.25 ? 'early' : a >= 13 ? 'late' : a >= 10.5 && a <= 12 && end >= 13 && end <= 15.25 ? 'mid' : '';
}
// What a day has on offer, on an open slope of 33° facing every way
export function offers(b, w) { const all = clocks(b, w, 180), m = Math.tan(33 * Math.PI / 180), out = new Set(); for (let i = 0; i < 24; i++) out.add(kindOf(hours(all, { x: Math.sin(i * Math.PI / 12) * m, z: Math.cos(i * Math.PI / 12) * m }, 0))); out.delete(''); return out; }
// Five kinds of slope, each on its own morning and run. One of them comes up twice, so the last can't be worked out
export function deal(runs, mornings, offer, r = Math.random, seen = () => false) {
  const kinds = mix([...KINDS, ['early', 'late'][Math.floor(r() * 2)]], r), left = mix(mornings, r).sort((a, b) => seen(a) - seen(b)); let ids = []; const out = [];
  for (const kind of kinds) { const i = left.findIndex(d => offer(d).has(kind)); if (i < 0 || !runs.length) return null; if (!ids.length) ids = mix(runs, r); out.push({ kind, day: left.splice(i, 1)[0], line: ids.pop() }); } return out;
}
// An even patch of the wanted kind, steep enough to matter, that faces one way all over
export function find(t, b, w, kind, r = Math.random, tries = 5000) {
  const all = clocks(b, w, t.azimuth), edge = 60; for (let n = 0; n < tries; n++) {
    const x = (r() * 2 - 1) * (t.half - edge), z = edge + r() * (t.length - edge * 2), g = t.grad(x, z), slope = t.slopeOf(g); if (slope < 24 || slope > 40) continue; const cover = t.cover(x, z); if (cover > 0.15) continue; const h = hours(all, g, cover); if (kindOf(h) !== kind) continue;
    if (!measure(t, x, z)) continue; if ([[14, 0], [-14, 0], [0, 14], [0, -14]].some(([p, q]) => { const o = t.grad(x + p, z + q), turn = Math.abs(Math.atan2(g.x * o.z - g.z * o.x, g.x * o.x + g.z * o.z)); return turn > 0.35 || kindOf(hours(all, o, t.cover(x + p, z + q))) !== kind; })) continue;
    // It has to be a real side of the hill, not a bump the 40 ft lines can't show
    if ([[32, 0], [-32, 0], [0, 32], [0, -32], [22, 22], [-22, -22], [22, -22], [-22, 22]].some(([p, q]) => { const o = t.grad(x + p, z + q); return t.slopeOf(o) < 19 || Math.abs(Math.atan2(g.x * o.z - g.z * o.x, g.x * o.x + g.z * o.z)) > 0.6; })) continue;
    const s = spot(t, x, z), m = Math.hypot(g.x, g.z); const patch = { x: Math.max(-t.half, Math.min(t.half - SIZE, x - SIZE / 2)), z: Math.max(0, Math.min(t.length - SIZE, z - SIZE / 2)) }; if (x - patch.x > SIZE - 90 && z - patch.z < 90) continue;   // the north arrow sits there
    return { x, z, kind, a: h.a, b: h.b, slope: Math.round(slope), side: s.aspect, ft: Math.round(s.ft / 100) * 100, down: { x: -g.x / m, z: -g.z / m }, north: north(t), patch };
  }
  return null;
}
// Which way is north on a map with up the run at the top
export const north = t => { const a = t.azimuth * Math.PI / 180; return { x: Math.sin(a), z: Math.cos(a) }; };
const near = h => clock(Math.round(h * 4) / 4), side = q => q.side;
// `hour` is the time picked, or null for "it stays ice". Half an hour of slush is close. So is an hour of ice, because you can sit and wait for it
export function judge(q, hour) {
  const { a, b } = q, when = b === null || b >= TO + 0.5 ? `corn from about ${near(a ?? 0)} until the day cools` : `corn from about ${near(a)} to ${near(b)}`, tell = `It faces ${side(q)}: ${when}.`;
  if (q.kind === 'cold') return hour === null ? { points: 2, good: true, miss: '', title: 'It stays ice', text: `It faces ${side(q)}, so the sun only skims it. It never goes soft that day.` } : { points: 0, good: false, miss: 'side', title: 'Still ice', text: `It faces ${side(q)}, so the sun only skims it. No hour works that day.` };
  if (hour === null) return { points: 0, good: false, miss: 'side', title: 'This one does go', text: tell };
  if (hour < a) return a - hour <= 1 ? { points: 1, good: null, miss: 'early', title: 'A bit early', text: `${tell} Sit in the sun and wait for it.` } : { points: 0, good: false, miss: 'early', title: 'Still ice', text: tell };
  if (b !== null && hour > b) return hour - b <= 0.5 ? { points: 1, good: null, miss: 'wet', title: 'Just past it', text: `${tell} Soaked snow slides, so be off it by then.` } : { points: 0, good: false, miss: 'wet', title: 'Slush by then', text: `${tell} Soaked snow slides. Be long gone.` };
  return { points: 2, good: true, miss: '', title: 'Corn', text: tell };
}
const TIP = { side: 'Work out which way the slope faces before you touch the clock. North is not always up on this map.', early: 'You go too soon. South takes until late morning, and west until the afternoon.', wet: 'You go too late. East is done by noon, and soaked snow slides.' };
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), n = k => all.filter(v => v.miss === k).reduce((s, v) => s + 2 - v.points, 0), worst = ['wet', 'side', 'early'].reduce((b, k) => (n(k) > n(b) ? k : b), 'wet');
  return { sum, good: sum >= all.length * 1.6 ? true : sum < all.length * 0.8 ? false : null, title: sum >= all.length * 1.6 ? 'You follow the sun' : sum >= all.length * 0.8 ? 'You get some good laps' : 'Icy, or soaked', text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${all.length * 2}. ${sum < all.length * 2 ? TIP[worst] : 'East, south, west and north, right on time.'}` };
}
const sky = c => (c <= 0.1 ? 'clear' : c <= 0.3 ? 'mostly clear' : 'some cloud'), rise = day => { let h = 4; while (sun(day, h).high < 0) h += 1 / 60; return h; };
export const morning = (b, w) => `Low ${Math.round(Math.min(b.lo, b.obs?.temp ?? 99))}°, high ${Math.round(b.hi)}°, ${sky(w.cloud)}. No new snow to speak of. Sun up at ${clock(Math.round(rise(b.day) * 12) / 12)}.`;
export const place = q => `${q.slope}° in the ring, at ${q.ft.toLocaleString('en-US')} ft, out in the open.`;
// The day on this slope from eight to five: ice, corn, slush, and where you came in
export const COLORS = { ice: '#a9c8f0', corn: '#f4c430', slush: '#d8432a' };
export function strip(q, hour) {
  const W = 340, L = 8, X = h => L + (Math.max(FROM, Math.min(TO, h)) - FROM) / (TO - FROM) * (W - L * 2), a = q.a ?? 99, b = q.b ?? 99, parts = [['ice', FROM, a], ['corn', a, b], ['slush', b, TO]].map(([k, p, e]) => [k, X(p), X(e)]).filter(([, p, e]) => e - p > 0.5);
  const words = { ice: 'Ice', corn: 'Corn', slush: 'Slush' }, text = parts.map(([k, p, e]) => `<rect x="${p.toFixed(1)}" y="26" width="${(e - p).toFixed(1)}" height="34" fill="${COLORS[k]}"/>${e - p > 40 ? `<text x="${((p + e) / 2).toFixed(1)}" y="49" text-anchor="middle" font-size="18"${k === 'slush' ? ' fill="#fff"' : ''}>${words[k]}</text>` : ''}`).join('');
  const marks = [8, 11, 14, 17].map(h => `<text x="${X(h).toFixed(1)}" y="78" font-size="15" text-anchor="${h === 8 ? 'start' : h === 17 ? 'end' : 'middle'}">${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}</text>`).join(''), you = hour === null ? '' : `<path d="M${X(hour).toFixed(1)} 27l-8-12h16zM${(X(hour) - 1.5).toFixed(1)} 22h3v40h-3z"/><text x="${Math.max(18, Math.min(W - 18, X(hour))).toFixed(1)}" y="12" font-size="15" text-anchor="middle">You</text>`;
  const said = q.a === null ? 'Ice all day' : `Ice until about ${near(q.a)}, then corn${q.b === null ? '' : ` until about ${near(q.b)}, then slush`}`; return `<svg viewBox="0 0 ${W} 82" role="img" aria-label="${said}" font-family="Barlow Condensed,sans-serif" font-weight="700" fill="#14202e">${text}${marks}${you}</svg>`;
}
