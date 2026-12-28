// Send a friend the morning, not the answer: one day, one run and your own call on it, packed into a link. Pure.
// There is no server. The friend's page keeps your call covered until theirs is in. Links come from strangers: open() refuses anything odd.
import { RATINGS, shift } from './days.js';
import { MOST, SIDES, TOP, record, step } from './call.js';
import { loadedSides } from './runs.js';
const V = 1, ZERO = '2020-01-01', PLAIN = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g;
const clean = s => [...String(s || '').replace(PLAIN, '').trim()].slice(0, 16).join(''), sum = a => a.reduce((h, c) => (h * 31 + c) & 0xffff, 7);
export const mask = picks => picks.reduce((m, i) => m | 1 << i, 0), unmask = m => SIDES.map((_, i) => i).filter(i => m >> i & 1);
const b64 = u => btoa(String.fromCharCode(...u)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''), un64 = s => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
export function seal({ day, line, level, p, name }) {
  const n = Math.round((Date.parse(day) - Date.parse(ZERO)) / 864e5), l = new TextEncoder().encode(line), a = [V, n >> 8, n & 255, level, p, l.length, ...l, ...new TextEncoder().encode(clean(name))], c = sum(a); return b64([...a, c >> 8, c & 255]);
}
// Back to { day, line, level, p, name }, or null for anything cut short, changed or made up
export function open(code, lines, list) {
  try {
    if (typeof code !== 'string' || code.length > 200 || !/^[\w-]+$/.test(code)) return null; const all = [...un64(code)], c = all.splice(-2), [v, hi, lo, level, p, len] = all; if (v !== V || all.length < 7 || sum(all) !== c[0] * 256 + c[1]) return null;
    const text = a => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(a)), day = shift(ZERO, hi * 256 + lo), line = text(all.slice(6, 6 + len)), name = clean(text(all.slice(6 + len))), k = unmask(p).length;
    return level >= 1 && level <= TOP && k >= 1 && k <= MOST && lines.includes(line) && list.includes(day) ? { day, line, level, p, name } : null;
  } catch { return null; }
}
// What goes with the link. It must say nothing about the day, the run or the call
export const DARE = "Here's a real morning from a past winter in Sidecountry. Read it and call the danger yourself. I've made mine, and you'll see it after yours.";
export const REFUSED = "That shared morning didn't come through whole. Ask your friend to send it again. Here's another day to play.";
export const hello = d => ({ title: `${d.name || 'A friend'} sent you a morning`, text: `Read it and make your own call. Then you'll see both, beside the game's estimate.` });
const steps = n => (n === 1 ? 'one step' : `${['', '', 'two', 'three', 'four'][n]} steps`), who = d => d.name || 'Your friend', Cap = n => RATINGS[n - 1], sidesOf = p => unmask(p).map(i => SIDES[i]).join(', ');
// Both calls and the game's estimate as columns, and one plain line. `mine` is your record for the day, if you made a call
export function duel(b, mine, d) {
  const g = b.danger, theirs = record(b, d.level, unmask(d.p)), cols = [mine && { name: 'You', level: Cap(mine.l), sides: mine.p ? sidesOf(mine.p) : '' }, { name: who(d), level: Cap(d.level), sides: sidesOf(d.p) }, { name: 'The game', level: Cap(g.level), sides: loadedSides(b.windFrom).map(i => SIDES[i]).join(', ') }].filter(Boolean);
  if (!mine) return { cols, title: `${who(d)}'s call`, text: `You'd already seen this day, so there was nothing left to guess. ${gap(theirs.d, who(d))}` };
  const n = mine.l - d.level, a = Math.abs(step(mine.l, g)), t = Math.abs(theirs.d), two = `${steps(Math.abs(n))} ${n > 0 ? 'higher' : 'lower'} than ${d.name || 'your friend'}`;
  return { cols, title: n ? `You called it ${two}` : 'You both said the same', text: a === t ? a ? "You're both as far from the game's estimate." : "Both calls are fair next to the game's estimate." : `${a < t ? 'Yours is' : `${who(d)}'s is`} closer to the game's estimate this time. Talk about why.` };
}
const gap = (d, name) => (d ? `${name} was ${steps(Math.abs(d))} ${d < 0 ? 'lower' : 'higher'} than the game's estimate.` : `${name} was level with the game's estimate.`);
