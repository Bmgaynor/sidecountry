// One winter on one page: how deep the snow was, when it came, rain, thaws and corn, and any morning a tap away. Pure.
// Everything about a morning was on the instruments before 7 AM that day, so its bar is the snow that was new that morning. How a day turned out is never said, and the picture stops at the last day you can play.
import { shift } from './days.js';
import { tenDays } from './tendays.js';
export const KINDS = { snow: 'New snow', rain: 'Rain', thaw: 'Thaw', corn: 'Corn', mine: 'Your days' }, BIG = 6, LEAD = 7;
const BASE = 6, H = 246, L = 44, R = 8, TOP = 16, DEEP = 118, BARS = 172, ROW = { rain: 181, thaw: 196, corn: 211 }, TALL = 8, INK = '#14202e';
// A winter goes by the year it starts in: anything before August belongs to the one before
export const winterOf = day => +day.slice(0, 4) - (+day.slice(5, 7) < 8 ? 1 : 0);
export const winters = list => [...new Set(list.map(winterOf))].sort();
export const nameOf = id => `${id}-${String(id + 1).slice(2)}`;
// `list` is every day you can play, `corn` says whether a morning was a corn day, `mine` the days in the season log
export function winter(days, list, id, corn = () => false, mine = new Set()) {
  const ski = new Set(list.filter(d => winterOf(d) === id)), all = [...ski].sort(), out = []; if (!all.length) return out;
  for (let day = shift(all[0], -LEAD); day <= all.at(-1); day = shift(day, 1)) {
    const y = tenDays(days, day).at(-1), deep = days[day]?.SNWD ?? null, soak = (deep ?? 0) >= BASE;   // yesterday, midnight to midnight: the newest thing on record that morning
    out.push({ day, deep, snow: y.snow, rain: soak ? y.rain : 0, thaw: soak && y.lo != null && y.lo > 32, hi: y.hi, lo: y.lo, corn: ski.has(day) && corn(day), mine: mine.has(day), ski: ski.has(day) });
  } return out;
}
// Another winter laid over this one: how deep it was on the same dates, up to the last day you can play. The one before, or the one after when this is the first
export const other = (list, id) => { const all = winters(list); return all.filter(v => v < id).at(-1) ?? all.find(v => v > id) ?? null; };
export function beside(days, list, W, id, than) { const last = list.filter(d => winterOf(d) === than).at(-1); return W.map(d => { const day = shift(`${+d.day.slice(0, 4) + than - id}${d.day.slice(4)}`, 0); return { day, deep: day <= last ? days[day]?.SNWD ?? null : null }; }); }
export function besideSay(d, o) { if (o.deep == null || d.deep == null) return `No reading to compare on that date in ${o.day.slice(0, 4)}.`; const n = Math.round(d.deep - o.deep); return `Same date in ${o.day.slice(0, 4)}: ${Math.round(o.deep)} in. deep, ${n ? `${Math.abs(n)} ${n > 0 ? 'less' : 'more'}` : 'just the same'}.`; }
const is = { snow: d => d.snow >= BIG, rain: d => d.rain > 0, thaw: d => d.thaw, corn: d => d.corn, mine: d => d.mine };
export const count = (W, kind) => W.filter(d => d.ski && is[kind](d)).length;
// The next morning of a kind, round and round. A wet week or a run of corn days counts once, from its first morning
export function next(W, at, kind) {
  const on = i => W[i]?.ski && is[kind](W[i]), first = i => on(i) && (kind === 'snow' || kind === 'mine' || !on(i - 1)); for (let n = 1; n <= W.length; n++) { const i = (at + n) % W.length; if (first(i)) return i; } return at;
}
// The nearest morning you can ski, and one step along
export function near(W, i) { for (let n = 0; n < W.length; n++) for (const k of [i - n, i + n]) if (W[k]?.ski) return k; return -1; }
export function step(W, at, n) { const by = Math.sign(n); let i = at, left = Math.abs(n), best = at; while (left > 0 && W[i + by]) { i += by; left--; if (W[i].ski) best = i; } while (best === at && W[i + by]) { i += by; if (W[i].ski) best = i; } return best; }
// What was known that morning, in a line or two
export function say(d) {
  const s = d.snow == null ? 'No snow reading' : d.snow >= 1 ? `${Math.round(d.snow)} in. new since yesterday` : 'Nothing new since yesterday', marks = [d.rain && `about ${d.rain.toFixed(1)} in. of rain yesterday`, d.thaw && 'no freeze yesterday', d.corn && 'a likely corn day'].filter(Boolean), t = marks.join(', ');
  return `${Math.round(d.deep)} in. deep. ${s}.${t ? ` ${t[0].toUpperCase()}${t.slice(1)}.` : ''}${d.hi == null || d.lo == null ? '' : ` Yesterday ran ${d.lo}° to ${d.hi}°.`}`;
}
const month = d => new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'));
// Where a morning sits across a picture `w` wide, and which one a finger is on
export const xOf = (W, i, w) => L + (i + 0.5) * (w - L - R) / W.length;
export const atX = (W, x, w) => near(W, Math.max(0, Math.min(W.length - 1, Math.floor((x - L) / (w - L - R) * W.length))));
// Drawn at its real width, so the words stay the same size on a phone
export function chart(W, w = 340, over = null) {
  const X = i => xOf(W, i, w), each = (w - L - R) / W.length, top = Math.max(20, ...W.map(d => d.deep || 0), ...(over || []).map(d => d.deep || 0)), most = Math.max(BIG, ...W.map(d => d.snow || 0)), Y = v => DEEP - v / top * (DEEP - TOP), n = v => v.toFixed(1), text = (x, y, s, more = '') => `<text x="${n(x)}" y="${y}"${more}>${s}</text>`, end = ' text-anchor="end"';
  const pts = W.map((d, i) => (d.deep == null ? '' : `${n(X(i))} ${n(Y(d.deep))}`)).filter(Boolean), mark = top >= 60 ? [30, 60, 90].filter(v => v <= top) : [Math.round(top / 20) * 10];
  const spells = k => { const out = []; W.forEach((d, i) => { if (!is[k](d)) return; const l = out.at(-1); if (l && l[1] === i - 1) l[1] = i; else out.push([i, i]); }); return out; }, row = (k, fill) => spells(k).map(([a, b]) => { const wide = Math.max(3, (b - a + 1) * each); return `<rect x="${n((X(a) + X(b) - wide) / 2)}" y="${ROW[k]}" width="${n(wide)}" height="${TALL}" fill="${fill}"/>`; }).join('');
  const firsts = W.map((d, i) => [d, i]).filter(([d]) => d.day.endsWith('-01')), roomy = 30 * each > 27;
  return `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" aria-hidden="true"><g stroke="${INK}" stroke-opacity=".18">${firsts.map(([, i]) => `<path d="M${n(X(i) - each / 2)} ${TOP - 6}V${H - 18}"/>`).join('')}${mark.map(v => `<path d="M${L} ${n(Y(v))}H${w - R}" stroke-dasharray="2 5"/>`).join('')}</g>`
    + `<path d="M${n(X(W.findIndex(d => d.deep != null)))} ${DEEP}L${pts.join('L')}V${DEEP}Z" fill="#c9d9f3"/><path d="M${pts.join('L')}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>${over ? `<path class="over" d="${over.map((d, i) => (d.deep == null ? '' : `${over[i - 1]?.deep == null ? 'M' : 'L'}${n(X(i))} ${n(Y(d.deep))}`)).join('')}" fill="none" stroke="#8a3fb0" stroke-width="2.5" stroke-dasharray="1 5" stroke-linecap="round"/>` : ''}<path d="M${L} ${DEEP}H${w - R}M${L} ${BARS}H${w - R}" stroke="${INK}" stroke-width="1.5"/>`
    + W.map((d, i) => (d.snow >= 1 ? `<rect x="${n(X(i) - Math.max(1.2, each * 0.8) / 2)}" y="${n(BARS - d.snow / most * (BARS - DEEP - 10))}" width="${n(Math.max(1.2, each * 0.8))}" height="${n(d.snow / most * (BARS - DEEP - 10))}" fill="${d.snow >= BIG ? '#1a57b8' : '#7ea3dd'}"/>` : '')).join('')
    + row('rain', INK) + row('thaw', '#d8432a') + row('corn', '#e0a800') + W.map((d, i) => (d.mine && d.deep != null ? `<circle cx="${n(X(i))}" cy="${n(Y(d.deep))}" r="5" fill="#f4c430" stroke="${INK}" stroke-width="2"/>` : '')).join('')
    + `<g font-size="14" font-weight="700" fill="${INK}">${mark.map(v => text(L - 6, n(Y(v) + 5), `${v} in.`, end)).join('')}${text(L - 6, BARS - 2, 'New', end)}${text(L - 6, ROW.rain + 8, 'Rain', end)}${text(L - 6, ROW.thaw + 8, 'Thaw', end)}${text(L - 6, ROW.corn + 8, 'Corn', end)}${firsts.filter(([, i]) => X(i) < w - 26).map(([d, i]) => text(X(i), H - 3, roomy ? month(d.day) : month(d.day)[0])).join('')}</g></svg>`;
}
