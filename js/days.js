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
// `obs` is what was measured nearby: `obs.am` was known before 7 AM and may shape the brief, `obs.pm` only ever reaches the reveal.
export function read(days, day, mine = 0, nws = null, obs = null) {
  const d = days[day], y = days[shift(day, -1)], next = shift(day, 1), r = rng(+day.replaceAll('-', '')), fc = parseForecast(nws);
  const recent = [0, -1, -2].map(n => shift(day, n)), sum = k => recent.reduce((s, q) => s + gain(days, q, k), 0);
  const new24 = gain(days, day, 'SNWD'), new72 = sum('SNWD'), water72 = sum('WTEQ'), rain = y.TMAX > 35 && gain(days, day, 'PREC') > 0.4 && new24 < 1;
  const am = obs?.am || {}, wet = water72 + (am.water || 0), blown = (am.air?.[1] ?? 0) >= 30 && new72 >= 6;   // a strong wind with snow to move builds slab
  const due = fc?.day?.[1] ?? 0, up1 = rain || fc?.warm || due >= 4, coin = wet < 0.4, start = wet >= 2.5 ? 4 : wet >= 1.2 ? 3 : wet >= 0.4 ? 2 : r() < 0.35 ? 2 : 1;
  const raise = n => Math.min(4, (blown ? Math.max(n, 3) : n) + (up1 ? 1 : 0) + (due >= 10 ? 1 : 0)); let level = raise(start);
  // What moved the estimate, and the range that was fair: with next to no new load it could have been Low or Moderate
  const why = [!coin && 'water', blown && start < 3 && 'blown', rain && 'rain', fc?.warm && 'warm', due >= 4 && 'due'].filter(Boolean), span = coin ? [raise(1), raise(2)] : [level, level];
  if (LEVEL[mine]) level = mine;
  // No direction in the forecast: use the wind the dawn balloon measured. Without that, fall back to the usual west side, and say so
  const p = r(), guess = p < 0.72 ? 225 + r() * 80 : p < 0.88 ? 150 + r() * 45 : 20 + r() * 70, up = am.air?.[1] >= 8 ? am.air[0] : null, windFrom = fc?.wind.from ?? up ?? guess, windBy = fc?.wind.from != null ? 'forecast' : up != null ? 'balloon' : 'guess';
  const fell = gain(days, next, 'SNWD'), water = gain(days, next, 'WTEQ'), lo = fc?.day?.[0] ?? 0, hi = (fc?.day?.[1] ?? 0) + (fc?.night?.[1] ?? 0);
  const actual = Math.min(Math.max(4, level), level + (water >= 0.8 && due < 4 || d.TMAX > 38 && level > 1 && !fc?.warm ? 1 : 0));
  return {
    day, depth: d.SNWD, new24, new72, rain, hi: Math.round(y.TMAX), lo: Math.round(y.TMIN), windFrom, windBy, obs: am, windMph: fc?.wind.mph ?? null,
    danger: { level, name: LEVEL[level][0], mine: !!LEVEL[mine], why, span }, water: wet, forecast: fc && { ...fc, issued: nws.issued, headline: nws.headline, periods: nws.periods }, k: LEVEL[actual][1],
    reveal: { fell, hi: Math.round(d.TMAX), lo: Math.round(d.TMIN), worse: actual > level, level: actual, name: LEVEL[actual][0], missed: !fc ? null : fell > hi + 1 ? 'more' : fell < lo - 1 ? 'less' : '', wind: obs?.pm?.wind || null, air: obs?.pm?.air || null },
  };
}
// The numbers on the instruments before 7 AM, as [what, reading] rows for the brief
export function dawn(am = {}) {
  const out = [], inch = n => (n >= 1 ? `${Math.round(n)} in.` : 'none'), w = am.wind, a = am.air, n = am.new || {};
  if (a) out.push(['Up high', `${a[1] < 8 ? 'light wind' : `${a[1]} mph from the ${compass(a[0])}`} at 5,500 ft.${a[1] >= 30 ? ' Strong enough to move a lot of snow.' : ''}`]);
  if (w) out.push(['At Stampede Pass', w[1] < 5 && w[2] < 15 ? 'calm or light wind overnight.' : `${w[0] == null ? 'shifting wind' : `wind from the ${compass(w[0])}`} overnight, ${w[1] < 5 ? 'mostly light' : `averaging ${w[1]} mph`}, gusts to ${w[2]}.`]);
  if (n.pass != null && (n.high != null || n.east != null)) out.push(['New snow by midnight', !Math.max(n.pass, n.high ?? 0, n.east ?? 0) ? 'none here, at Lyman Lake or at Fish Lake.' : [['pass', 'here'], ['high', 'higher up at Lyman Lake'], ['east', 'east at Fish Lake']].filter(([k]) => n[k] != null).map(([k, at]) => `${inch(n[k])} ${at}`).join(', ') + '.']);
  if (am.water >= 0.1) out.push(['Since midnight', `${am.water} in. of water has fallen here${am.temp > 34 ? ', likely as rain' : am.temp <= 31 ? `, about ${Math.max(1, Math.round(am.water * 10))} in. of snow` : ''}.`]);
  if (am.temp != null && am.high != null) out.push(['At 5 AM', `${Math.round(am.temp)}° here, ${Math.round(am.high)}° at 5,990 ft.${am.high >= am.temp + 2 ? ' Warmer up high than down low.' : ''}`]);
  return out;
}
// The same instruments, after the fact
export function dusk(rv) {
  const s = [], w = rv.wind, a = rv.air; if (w && w[2] >= 15) s.push(`Gusts hit ${w[2]} mph at Stampede Pass.`);
  if (a) s.push(a[1] < 8 ? 'Up high the wind was light by 4 PM.' : `By 4 PM it blew ${a[1]} mph from the ${compass(a[0])} up high.`); return s.join(' ');
}
