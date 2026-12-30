// Which day left the weak layer? The ten days before a real morning, with no words on the chart: tap the day that most likely left something bad in the snow, or say nothing stands out. Pure.
// From station readings up to that midnight only, marked against the game's own reading of them (tendays.js). That reading is a guess, and a quiet chart never means safe.
import { QUIET, daysThatMatter, tenDays } from './tendays.js';
export { add, parse, tallyText } from './briefing.js';
export const ROUNDS = 5, WIDE = 6, NAME = { crust: 'a crust', wet: 'wet snow', cold: 'a cold spell', dump: 'a big dump', quiet: 'nothing' };
const full = list => list.every(d => d.snow != null && d.hi != null && d.lo != null), run = (list, f) => { let n = 0, top = 0; for (const d of list) { n = f(d) ? n + 1 : 0; top = Math.max(top, n); } return top; };
const three = list => Math.max(...list.map((_, i) => list.slice(i, i + 3).reduce((s, d) => s + d.snow, 0)));
// A morning to ask about, or null when the chart could be read either way
export function sheet(days, day) {
  const list = tenDays(days, day), notes = daysThatMatter(list); if (!full(list) || notes.length > 2 || notes.some(n => n.b - n.a >= WIDE)) return null;
  if (!notes.length) return list.some(d => d.rain || d.snow >= 7) || three(list) >= 11 || run(list, d => d.lo > 32) > 1 || run(list, d => d.hi <= 31) > 2 ? null : { day, list, notes, kind: 'quiet' };
  // Real rain the reading passes over, because there was hardly any snow to soak, would be a trap
  if (list.some((d, i) => d.rain >= 0.3 && !notes.some(n => i >= n.a - 1 && i <= n.b + 1))) return null;
  // Rain too light to notice, or a storm that only just counts, is not a fair question
  for (const n of notes) { const part = list.slice(n.a, n.b + 1); if (n.head.startsWith('Rain') && part.reduce((s, d) => s + d.rain, 0) < 0.4 || n.kind === 'dump' && part.reduce((s, d) => s + d.snow, 0) < 12) return null; }
  return { day, list, notes, kind: notes[0].kind };
}
// Five mornings: one or two where nothing stands out, and the rest as mixed as the record allows. `seen` ones only when there is nothing else
export function deal(mornings, sheetOf, r = Math.random, seen = () => false) {
  const quiet = r() < 0.35 ? 2 : 1, bad = ['crust', 'cold', 'dump', 'wet'].sort(() => r() - 0.5), want = [...Array(quiet).fill('quiet'), ...bad.slice(0, ROUNDS - quiet)], out = [];
  for (const k of want) { let spare = null, got = null; for (let go = 0; go < 260 && !got; go++) { const day = mornings[Math.floor(r() * mornings.length)]; if (out.some(q => Math.abs(Date.parse(q.day) - Date.parse(day)) < 6 * 864e5)) continue; const s = sheetOf(day); if (!s || s.kind !== k) continue; if (seen(day)) spare ||= s; else got = s; } if (!got && !spare) return null; out.push(got || spare); }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out;
}
// `pick` is the day tapped, 0 to 9, or -1 for nothing stands out
export function judge(s, pick) {
  const { notes } = s, on = notes.find(n => pick >= n.a && pick <= n.b), by = pick >= 0 && notes.find(n => pick >= n.a - 1 && pick <= n.b + 1), first = notes[0], what = n => `${n.when}: ${n.head[0].toLowerCase()}${n.head.slice(1)}`, both = notes.length > 1 ? ` The chart has two to find.` : '';
  if (!notes.length) return pick < 0 ? { points: 2, good: true, kind: 'quiet', title: 'Nothing stands out', text: "That's how the game reads it too. It only means these ten days were quiet, not that the slopes are." } : { points: 0, good: false, kind: 'quiet', over: true, title: 'A quiet ten days', text: 'No big storm, no rain and no long cold spell. Not every chart has a culprit.' };
  if (on) return { points: 2, good: true, kind: on.kind, title: 'You found it', text: `${what(on)}.${both}` };
  if (by) return { points: 1, good: null, kind: by.kind, title: 'One day off', text: `${what(by)}.${both}` };
  return { points: 0, good: false, kind: first.kind, blind: pick < 0, title: pick < 0 ? 'Something did happen' : 'It was another day', text: `${what(first)}.${both}` };
}
export const notesOf = s => (s.notes.length ? s.notes : [{ when: '', head: '', text: QUIET }]);
const TIP = { crust: 'Rain and then a freeze got past you. Look for a dark bar in the rain row, then a night well under the dotted line.', wet: 'Warm, wet days got past you. Look for rain or red bars with no cold night after them.', cold: 'The long cold spell got past you. Look for four or more days that stay blue with little new snow.', dump: 'The big storm got past you. Look for the tallest bars, alone or side by side.', quiet: 'You looked for trouble in a quiet week. When no row has anything big in it, say so.' };
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), out = all.filter(v => v.points < 2), worst = out.sort((a, b) => a.points - b.points)[0];
  return { sum, good: sum >= 8 ? true : sum < 4 ? false : null, title: sum >= 8 ? 'You can read a week of weather' : sum >= 4 ? 'You see some of it coming' : 'Look at one row at a time', text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${all.length * 2}. ${worst ? TIP[worst.kind] : 'Rain, cold or a big load, you saw them all.'}` };
}
