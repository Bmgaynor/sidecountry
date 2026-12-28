// Call the danger yourself: you read the morning first, then see the game's own estimate beside your call. Pure.
// Everything compared here was known before 7 AM. The estimate is the game's, never a published rating, and the words must say so.
import { RATINGS, compass } from './days.js';
import { loadedSides } from './runs.js';
export const SIDES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], MOST = 3, TOP = 4, KEEP = 300;   // the game's estimate never goes past High
const name = n => RATINGS[n - 1], list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`), STEPS = ['', 'One step', 'Two steps', 'Three steps'];
// How far a call was from the estimate, in steps. On a quiet morning two levels are both fair, and either one counts as level with it
export const step = (level, d) => (level < d.span[0] ? level - d.span[0] : level > d.span[1] ? level - d.span[1] : 0);
export function side(picks, windFrom) { const l = loadedSides(windFrom); return picks.includes(l[1]) ? 'yes' : picks.some(p => l.includes(p)) ? 'near' : 'no'; }
// What goes in the record: your level, how far off, and whether you had the side
export const record = (b, level, picks) => ({ l: level, g: b.danger.level, d: step(level, b.danger), s: side(picks, b.windFrom), p: picks.reduce((m, i) => m | 1 << i, 0) });
const PUSH = {
  water: b => `the weight of ${b.water.toFixed(1)} in. of water in three days`, blown: b => `${b.obs.air[1]} mph up high with fresh snow to move`,
  rain: () => 'rain fell on the snow yesterday', warm: () => "rain is in today's forecast", due: b => `up to ${b.forecast.day[1]} in. of snow is forecast today`,
};
export function whyText(b) { const w = b.danger.why.map(k => PUSH[k](b)); return w.length ? `What moved it: ${list(w)}.` : 'There is little new weight on the snow. Old slab can linger, so the game lands on Low or Moderate.'; }
export function callSaid(b, r) {
  const n = Math.abs(r.d), both = !r.d && r.l !== r.g, to = compass(b.windFrom + 180), from = compass(b.windFrom);
  return {
    title: !r.d ? both ? 'Close enough' : 'You and the game agree' : `${STEPS[n]} ${r.d < 0 ? 'lower' : 'higher'} than the game`,
    text: `You said ${name(r.l)}. The game's estimate is ${name(r.g)}.${both ? ' On a morning like this, both are fair.' : ''} ${whyText(b)}`,
    side: `${b.windBy === 'guess' ? 'The game assumed wind' : 'Wind'} from the ${from} loads ${to}-facing slopes most. ${{ yes: 'You picked that side.', near: 'You were one side off.', no: 'Snow piles up on the far side from the wind.' }[r.s]}`,
  };
}
// The same call, looked back on at the end of the day
export const afterText = (r, reveal) => `This morning you called it ${name(r.l)}. The game's estimate was ${name(r.g)}, and it turned out ${reveal.name}.`;
const ok = r => r && Number.isInteger(r.l) && r.l >= 1 && r.l <= TOP && Number.isInteger(r.g) && r.g >= 1 && r.g <= 5 && Number.isInteger(r.d) && Math.abs(r.d) <= 4 && ['yes', 'near', 'no'].includes(r.s);
// The sides you picked, one bit each. Calls made before these were kept have none
const picked = p => { const n = Number.isInteger(p) && p > 0 && p < 256 ? SIDES.filter((_, i) => p >> i & 1).length : 0; return n > 0 && n <= MOST; };
// { day: record }, oldest call first. A day whose answer you asked to see is kept as 0, so it is not asked again
export function parse(s) {
  let o = null; try { o = JSON.parse(s); } catch { /* nothing yet */ } if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
  return trim(Object.fromEntries(Object.entries(o).filter(([d, r]) => /^\d{4}-\d\d-\d\d$/.test(d) && (r === 0 || ok(r))).map(([d, r]) => [d, r && { l: r.l, g: r.g, d: r.d, s: r.s, ...(picked(r.p) && { p: r.p }) }])));
}
const trim = o => Object.fromEntries(Object.entries(o).slice(-KEEP));
// The first answer for a day is the one that counts
export const add = (all, day, r) => (day in all ? all : trim({ ...all, [day]: r }));
export const merge = (a, b) => trim({ ...Object.fromEntries(Object.entries(b).filter(([d]) => !(d in a))), ...a });
export function tally(all) {
  const c = Object.values(all).filter(Boolean), n = f => c.filter(f).length; return { n: c.length, same: n(r => !r.d), low: n(r => r.d < 0), high: n(r => r.d > 0), side: n(r => r.s === 'yes'), steps: c.map(r => r.d) };
}
export function tallyText(t) {
  if (!t.n) return ''; const lean = t.n < 5 ? '' : t.low > t.high && t.low >= t.n * 0.3 ? ' You lean low, which is the miss that hurts. Give new water and wind more weight.' : t.high > t.low && t.high >= t.n * 0.3 ? ' You lean high. That costs you some good days, and little else.' : t.same >= t.n * 0.7 ? ' You and the game read a morning much the same way.' : '';
  return `${t.n} ${t.n === 1 ? 'morning' : 'mornings'} called. ${t.same} level with the game's estimate, ${t.low} too low, ${t.high} too high. You picked the loaded side ${t.side} ${t.side === 1 ? 'time' : 'times'}.${lean}`;
}
// The last calls as dots above or below the game's estimate
export function strip(steps, most = 11) {
  const s = steps.slice(-most), W = 92 + most * 22, y = d => 45 - Math.max(-2, Math.min(2, d)) * 16;
  return `<svg viewBox="0 0 ${W} 90" role="img" aria-label="Your last ${s.length} calls, oldest first: ${s.map(d => (d ? `${Math.abs(d)} ${d < 0 ? 'low' : 'high'}` : 'level')).join(', ')}"><path d="M84 45H${W}" stroke="#14202e" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round"/><g font-size="17" font-weight="700" fill="#14202e"><text y="19">Too high</text><text y="51">The game</text><text y="83">Too low</text></g>${s.map((d, i) => `<circle cx="${98 + i * 22}" cy="${y(d)}" r="7.5" fill="${d < 0 ? '#d8432a' : d ? '#f4c430' : '#fff'}" stroke="#14202e" stroke-width="3"/>`).join('')}</svg>`;
}
