// The ten days before: how this snow got here. Pure. Every number is from the Stevens Pass SNOTEL station and was on record before 7 AM.
// A date's snow and water are the change between its midnight and the next, so the newest date here is yesterday, read at midnight this morning.
// The weather is real. What it left in the snow is a guess, and the words must say so.
import { shift } from './days.js';
export const SPAN = 10;
const has = (...v) => v.every(Number.isFinite), HARD = 29, COLD = 30, BASE = 6;   // rain or a thaw only leaves a crust where there was snow to soak
export function tenDays(days, day) {
  return Array.from({ length: SPAN }, (_, i) => {
    const date = shift(day, i - SPAN), a = days[date] || {}, b = days[shift(date, 1)] || {}, snow = has(a.SNWD, b.SNWD) ? Math.max(0, b.SNWD - a.SNWD) : null, water = has(a.PREC, b.PREC) ? Math.max(0, b.PREC - a.PREC) : null;
    // The station weighs water but cannot say what fell. Warm, wet and little deeper means it was mostly rain
    const rained = has(water, a.TMAX) && (a.TMAX > 35 && water > 0.4 && (snow ?? 0) < 1 || (a.TAVG ?? 0) >= 33 && water - 0.15 * (snow ?? 0) >= 0.2);
    return { date, snow, water, deep: b.SNWD ?? null, rain: rained ? Math.round((water - 0.1 * (snow ?? 0)) * 10) / 10 : 0, hi: has(a.TMAX) ? Math.round(a.TMAX) : null, lo: has(a.TMIN) ? Math.round(a.TMIN) : null };
  });
}
const fmt = o => { const f = new Intl.DateTimeFormat('en-US', { ...o, timeZone: 'UTC' }); return d => f.format(new Date(d + 'T00:00:00Z')); }, short = fmt({ month: 'short', day: 'numeric' }), full = fmt({ weekday: 'short', month: 'short', day: 'numeric' });
const spell = (list, a, b) => { const [p, q] = [short(list[a].date), short(list[b].date)]; return a === b ? p : p.slice(0, 3) === q.slice(0, 3) ? `${p} to ${q.slice(4)}` : `${p} to ${q}`; };
// Runs of neighbouring days that pass a test, as [first, last]
const spells = (list, f) => list.reduce((out, d, i) => { if (f(d)) { const l = out[out.length - 1]; if (l && l[1] === i - 1) l[1] = i; else out.push([i, i]); } return out; }, []);
export const sum = (list, a, b) => list.slice(a, b + 1).reduce((s, d) => s + (d.snow || 0), 0);
const ago = n => (n === 1 ? 'one day' : `${n} days`);
// The days that matter, newest first: at most one of each kind
export function daysThatMatter(list) {
  const out = [], end = list.length - 1, freeze = b => list.findIndex((d, i) => i >= b && d.lo != null && d.lo <= HARD), add = (kind, a, b, head, text) => out.push({ kind, a, b, when: spell(list, a, b), head, text });
  const wet = spells(list, d => d.rain > 0).filter(([, b]) => list[b].deep >= BASE).pop(), warm = spells(list, d => d.lo != null && d.lo > 32).filter(([a, b]) => b > a && list[b].deep >= BASE).pop(), soft = wet || warm;
  if (soft) {
    const [a, b] = soft, f = freeze(b), on = sum(list, b + 1, end), top = on >= 1 ? ` About ${Math.round(on)} in. has landed since, and it may not grip that well.` : ' Little has landed on it since.', high = wet ? ' Higher up it may have been snow.' : '';
    if (f >= 0) add('crust', a, b, wet ? 'Rain, then a freeze' : 'A thaw, then a freeze', `That often leaves a hard, slick crust.${top}${high}`);
    else add('wet', a, b, wet ? 'Rain, and no hard freeze since' : 'Warm, and no hard freeze since', `Snow that stays wet is weak. A cold night would lock it up.${high}`);
  }
  const cold = spells(list, d => d.hi != null && d.hi <= COLD && (d.snow ?? 0) < 3).filter(([a, b]) => b - a >= 3).pop();
  if (cold) { const on = sum(list, cold[1] + 1, end); add('cold', ...cold, 'A long cold spell', `Days of cold can turn the top of the snow to loose sugar.${on >= 1 ? ` About ${Math.round(on)} in. now sits on it.` : ' If it did, that sugar is still on top, waiting for the next storm.'}`); }
  // The biggest one to three days of snowfall
  let big = null; for (let i = 0; i <= end; i++) for (let j = i; j <= Math.min(end, i + 2); j++) { const n = sum(list, i, j); if ((j === i ? n >= 10 : n >= 15) && list[i].snow && list[j].snow && (!big || n > big.n)) big = { a: i, b: j, n }; }
  if (big) { const n = end - big.b; add('dump', big.a, big.b, `A big dump, ${Math.round(big.n)} in. deeper`, n < 3 ? `That is a lot of weight${n ? ` only ${ago(n)} old` : ', and it only just stopped piling up'}. It may not have bonded to what's under it.` : `It has had ${ago(n)} to settle. Mild days speed that up. Cold ones slow it down.`); }
  return out.sort((p, q) => q.b - p.b || q.a - p.a);
}
export const headline = notes => (notes.length ? notes.map(n => ({ crust: 'a likely crust', wet: 'warm and wet', cold: 'a cold spell', dump: 'a big dump' }[n.kind])).join(', ') : 'nothing big');
export const QUIET = 'Nothing stands out. No big storm, no rain, no long cold spell. Older layers can still be down there.';
export const GUESS = "Real readings from the Stevens Pass SNOTEL station, 3,940 ft. The layers are a guess: they change from slope to slope, and the game's danger estimate looks at the last three days only.";
export function dayText(d) {
  const n = d.snow == null ? 'No snow reading' : d.snow >= 1 ? `${Math.round(d.snow)} in. deeper` : 'No new snow', r = d.rain ? `, likely ${d.rain.toFixed(1)} in. of rain` : '', t = d.hi == null || d.lo == null ? 'No temperature reading.' : `${d.lo}° to ${d.hi}°.`; return `${full(d.date)}: ${n}${r}. ${t}`;
}
// Three small rows on one set of dates: new snow, rain, and each day's low to high around freezing
export function chart(list, notes = []) {
  const W = 400, w = W / list.length, x = i => i * w + w / 2, top = Math.max(6, ...list.map(d => d.snow || 0)), wet = Math.max(1, ...list.map(d => d.rain)), T = list.flatMap(d => [d.hi, d.lo]).filter(Number.isFinite), hot = Math.max(38, ...T), low = Math.min(26, ...T);
  const S = [30, 86], R = [124, 160], C = [194, 254], y = t => C[1] - (t - low) / (hot - low) * (C[1] - C[0]), text = (px, py, s, more = '') => `<text x="${px}" y="${py}"${more}>${s}</text>`, mid = ' text-anchor="middle"', most = (k, min) => { const v = Math.max(...list.map(d => d[k] || 0)); return v >= min ? list.findIndex(d => d[k] === v) : -1; }, si = most('snow', 1), ri = most('rain', 0.1), F = y(32).toFixed(1);
  const bar = (i, h, base, fill) => { const b = Math.max(3, h), l = (x(i) - 9).toFixed(1); return `<path d="M${l} ${base}v${(-b + 3).toFixed(1)}q0-3 3-3h12q3 0 3 3V${base}z" fill="${fill}"/>`; }, lit = new Set(notes.flatMap(n => list.map((_, i) => i).filter(i => i >= n.a && i <= n.b)));
  const temp = (d, i) => { if (d.hi == null || d.lo == null) return ''; const a = y(d.hi), b = y(d.lo), f = +F, part = (p, q, fill) => (q - p > 0.1 ? `<path d="M${x(i)} ${p.toFixed(1)}V${q.toFixed(1)}" stroke="${fill}" stroke-width="9"/>` : ''); return a === b ? `<path d="M${x(i) - 4.5} ${a.toFixed(1)}h9" stroke="${d.hi > 32 ? '#d8432a' : '#2f5fc4'}" stroke-width="4"/>` : part(a, Math.min(b, f), '#d8432a') + part(Math.max(a, f), b, '#2f5fc4'); };
  const said = `${list.map(dayText).join(' ')}`;
  return `<svg viewBox="0 0 ${W} 280" role="img" aria-label="${said}"><g fill="#fbe9a8">${[...lit].map(i => `<path d="M${i * w} 22h${w}v258h-${w}z"/>`).join('')}</g><path d="M0 ${S[1]}H${W}M0 ${R[1]}H${W}" stroke="#14202e" stroke-width="1.5"/><path d="M0 ${F}H${W}" stroke="#14202e" stroke-width="1.5" stroke-dasharray="2 5"/>${list.map((d, i) => (d.snow >= 0.5 ? bar(i, d.snow / top * (S[1] - S[0] - 14), S[1], '#2f5fc4') : '') + (d.rain ? bar(i, d.rain / wet * (R[1] - R[0] - 14), R[1], '#14202e') : '') + temp(d, i)).join('')}<g font-size="17" font-weight="700" fill="#14202e">${text(0, 14, 'New snow')}${text(0, 106, 'Likely rain')}${text(0, 184, 'Low to high, 32° dotted')}${si >= 0 ? text(x(si), (S[1] - list[si].snow / top * (S[1] - S[0] - 14) - 5).toFixed(1), `${Math.round(list[si].snow)} in.`, mid) : ''}${ri >= 0 ? text(x(ri), (R[1] - list[ri].rain / wet * (R[1] - R[0] - 14) - 4).toFixed(1), `${list[ri].rain.toFixed(1)} in.`, mid) : ''}${list.map((d, i) => text(x(i), 274, +d.date.slice(8), mid)).join('')}</g></svg>`;
}
