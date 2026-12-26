// Last winter, one morning at a time. Pure. The brief only uses what was known at the start of that day;
// `reveal` is what the station recorded afterwards. Danger here is the game's own estimate, never a published rating.
import { rng, clamp } from './terrain.js';
const LEVEL = { 1: ['Low', 0.45], 2: ['Moderate', 0.75], 3: ['Considerable', 1.0], 4: ['High', 1.3], 5: ['Extreme', 1.6] };
export const RATINGS = [1, 2, 3, 4, 5].map(n => LEVEL[n][0]);
export const COMPASS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
export const compass = deg => COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
export const shift = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const gain = (days, day, k) => { const a = days[shift(day, -1)]?.[k], b = days[day]?.[k]; return a == null || b == null ? 0 : Math.max(0, b - a); };

// Days you can ski: enough snow, a full record around them, and at least a month old so nobody mistakes one for today
export function playable(days, now) {
  const last = shift(now, -30);
  return Object.keys(days).filter(d => d <= last && (days[d].SNWD ?? 0) >= 10 && days[shift(d, 1)]?.SNWD != null && days[shift(d, -3)]?.SNWD != null && days[shift(d, -1)]?.TMAX != null).sort();
}
// The same date a year ago, or the nearest playable day to it
export function sameDayLastYear(list, now) {
  const want = `${+now.slice(0, 4) - 1}${now.slice(4)}`, t = Date.parse(want);
  return list.reduce((a, b) => (Math.abs(Date.parse(b) - t) < Math.abs(Date.parse(a) - t) ? b : a));
}
// `mine` is a 1-5 rating the player entered for that day. It replaces the game's estimate.
export function read(days, day, mine = 0) {
  const d = days[day], y = days[shift(day, -1)], next = days[shift(day, 1)], r = rng(+day.replaceAll('-', ''));
  const recent = [0, -1, -2].map(n => shift(day, n)), new72 = recent.reduce((s, k) => s + gain(days, k, 'SNWD'), 0), water72 = recent.reduce((s, k) => s + gain(days, k, 'WTEQ'), 0);
  const new24 = gain(days, day, 'SNWD'), rain = y.TMAX > 35 && gain(days, day, 'PREC') > 0.4 && new24 < 1;
  let level = water72 >= 2.5 ? 4 : water72 >= 1.2 ? 3 : water72 >= 0.4 ? 2 : r() < 0.35 ? 2 : 1; if (rain) level = Math.min(4, level + 1);
  if (LEVEL[mine]) level = mine;
  const fell = gain(days, shift(day, 1), 'SNWD'), water = gain(days, shift(day, 1), 'WTEQ');
  // A forecast is close, not perfect
  const mid = Math.max(0, fell + (r() + r() - 1) * (3 + fell * 0.45)), lo = Math.floor(Math.max(0, mid - 1.5)), hi = Math.ceil(mid + 1.5);
  const p = r(), windFrom = p < 0.72 ? 225 + r() * 80 : p < 0.88 ? 150 + r() * 45 : 20 + r() * 70;
  const actual = Math.min(Math.max(4, level), level + (water >= 0.8 || (d.TMAX > 36 && level > 1) ? 1 : 0));
  return {
    day, depth: d.SNWD, new24, new72, rain, hi: Math.round(y.TMAX), lo: Math.round(y.TMIN), windFrom,
    danger: { level, name: LEVEL[level][0], mine: !!LEVEL[mine] }, outlook: { lo, hi: Math.max(hi, 1), dry: mid < 0.8 }, k: LEVEL[actual][1],
    reveal: { fell, hi: Math.round(d.TMAX), lo: Math.round(d.TMIN), worse: actual > level, name: LEVEL[actual][0], missed: fell > Math.max(hi, 1) ? 'more' : fell < lo ? 'less' : '' },
  };
}
