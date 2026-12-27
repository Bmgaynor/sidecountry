// Last winter, one morning at a time. Pure. Snow readings are dated at 00:00 as the day begins, so days[D] is fair game for the
// morning brief of D and days[D+1] is what happened. The brief also uses the National Weather Service forecast issued that morning;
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
const DIRS = { north: 0, northeast: 45, east: 90, southeast: 135, south: 180, southwest: 225, west: 270, northwest: 315 };
const num = t => ({ one: 1, two: 2, three: 3, four: 4, five: 5, an: 1 }[t] ?? parseFloat(t));
// Pull the numbers a skier would underline out of the forecast text. Anything unclear comes back empty.
export function parseForecast(f) {
  if (!f) return null;
  const snow = t => {
    if (/little or no snow|no snow accumulation/i.test(t)) return [0, 0];
    const s = t.replace(/Total snow\s+accumulation[^.]*\./gi, ''); let m = s.match(/Snow accumulation (?:of |around )?(\d+) to (\d+) inch/i); if (m) return [+m[1], +m[2]];
    m = s.match(/Snow accumulation (?:of )?up to (\w+) inch/i); if (m) return [0, num(m[1]) || 1];
    m = s.match(/Snow accumulation (?:of |around )*(\w+) inch/i); return m && num(m[1]) ? [num(m[1]), num(m[1])] : null;
  };
  const wind = t => {
    const m = t.match(/\b(north|south|east|west)(east|west)?\b(?: to \w+)? wind/i) || t.match(/wind[^.]*?becoming (north|south|east|west)(east|west)?\b/i);
    const g = [...t.matchAll(/(\d+) (?:to (\d+) )?mph/g)].map(q => +(q[2] || q[1]));
    return { from: m ? DIRS[(m[1] + (m[2] || '')).toLowerCase()] : null, mph: g.length ? Math.max(...g) : 5 };
  };
  const p = f.periods, day = p[0]?.[1] || '', night = p[1]?.[1] || '', a = snow(day), b = snow(night), w = wind(day), n = wind(night);
  return { day: a, night: b, wind: w.from == null ? { from: n.from, mph: w.mph } : w, warm: /snow level near ([5-9]|1\d)\d00 feet/i.test(day) && /rain/i.test(day) };
}

// `mine` is a 1-5 rating the player entered for that day; it replaces the game's estimate. `nws` is that morning's forecast.
export function read(days, day, mine = 0, nws = null) {
  const d = days[day], y = days[shift(day, -1)], next = shift(day, 1), r = rng(+day.replaceAll('-', '')), fc = parseForecast(nws);
  const recent = [0, -1, -2].map(n => shift(day, n)), sum = k => recent.reduce((s, q) => s + gain(days, q, k), 0);
  const new24 = gain(days, day, 'SNWD'), new72 = sum('SNWD'), water72 = sum('WTEQ'), rain = y.TMAX > 35 && gain(days, day, 'PREC') > 0.4 && new24 < 1;
  let level = water72 >= 2.5 ? 4 : water72 >= 1.2 ? 3 : water72 >= 0.4 ? 2 : r() < 0.35 ? 2 : 1;
  const due = fc?.day?.[1] ?? 0; if (rain || fc?.warm || due >= 4) level = Math.min(4, level + 1); if (due >= 10) level = Math.min(4, level + 1);
  if (LEVEL[mine]) level = mine;
  // No direction in the forecast: fall back to the usual west side, and say so
  const p = r(), guess = p < 0.72 ? 225 + r() * 80 : p < 0.88 ? 150 + r() * 45 : 20 + r() * 70, windFrom = fc?.wind.from ?? guess;
  const fell = gain(days, next, 'SNWD'), water = gain(days, next, 'WTEQ'), lo = fc?.day?.[0] ?? 0, hi = (fc?.day?.[1] ?? 0) + (fc?.night?.[1] ?? 0);
  const actual = Math.min(Math.max(4, level), level + (water >= 0.8 && due < 4 || d.TMAX > 38 && level > 1 && !fc?.warm ? 1 : 0));
  return {
    day, depth: d.SNWD, new24, new72, rain, hi: Math.round(y.TMAX), lo: Math.round(y.TMIN), windFrom, windReal: fc?.wind.from != null, windMph: fc?.wind.mph ?? null,
    danger: { level, name: LEVEL[level][0], mine: !!LEVEL[mine] }, forecast: fc && { ...fc, issued: nws.issued, headline: nws.headline, periods: nws.periods }, k: LEVEL[actual][1],
    reveal: { fell, hi: Math.round(d.TMAX), lo: Math.round(d.TMIN), worse: actual > level, level: actual, name: LEVEL[actual][0], missed: !fc ? null : fell > hi + 1 ? 'more' : fell < lo - 1 ? 'less' : '' },
  };
}
