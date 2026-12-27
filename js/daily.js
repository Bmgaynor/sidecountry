// One day for everyone: each date picks one real past day and one run, the same for every player. The first try counts. Pure.
import { shift } from './days.js';
const HOWS = ['road', 'home', 'turned', 'caught', 'buried'], KEEP = 60;
const score = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0; };
// The highest score wins, so a new day or run joining the list hardly ever changes a pick already made
const top = (list, salt) => list.reduce((a, b) => (a == null || score(salt + b) > score(salt + a) ? b : a), null);
export const pick = (date, days, lines) => (days.length && lines.length ? { day: top(days, date + '|d|'), line: top(lines, date + '|l|') } : null);
// The first finished try of a date is kept. Later ones change nothing
export const mark = (all, date, { how, good, title }) => (all[date] ? all : trim({ ...all, [date]: { how, good, title } }));
const trim = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, KEEP));
// Good calls in a row, a date at a time. A day that would have gone neither adds nor breaks. Today only matters once it is played
export function streak(all, date) {
  let n = 0; for (let d = all[date] ? date : shift(date, -1); all[d] && all[d].good !== false; d = shift(d, -1)) if (all[d].good) n++; return n;
}
const inRow = n => (n > 1 ? `${n} good calls in a row` : '');
export function dailySay(all, date) {
  const e = all[date], n = streak(all, date); if (!e) return `The same real day and run for everyone. Your first try counts.${n ? ` You're on ${n === 1 ? 'one good call' : inRow(n)}.` : ''}`;
  return `${e.title}. ${inRow(n) ? `${inRow(n)}. ` : ''}A new one tomorrow.`;
}
// What you can send: the call, and nothing about the day, the run or what you did
export function shareSay(all, date) {
  const e = all[date]; if (!e || e.how === 'caught' || e.how === 'buried') return ''; const d = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z')), n = inRow(streak(all, date));
  return `Sidecountry, ${d}: ${e.good ? 'good call' : e.good === false ? 'one to learn from' : 'played it safe'}.${n ? ` ${n}.` : ''} Same day for everyone. What's yours?`;
}
export function parse(s) {
  let o = null; try { o = JSON.parse(s); } catch { /* nothing saved */ } if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
  return trim(Object.fromEntries(Object.entries(o).filter(([d, e]) => /^\d{4}-\d\d-\d\d$/.test(d) && e && HOWS.includes(e.how) && [true, false, null].includes(e.good) && typeof e.title === 'string' && e.title.length < 60).map(([d, { how, good, title }]) => [d, { how, good, title }])));
}
