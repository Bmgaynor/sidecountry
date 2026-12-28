// Which morning would you pick? Two real mornings, one run, and the estimates covered until you've chosen. Pure.
// The pick is judged on what the brief and the run could show before 7 AM. How the day turned out is told, never scored.
import { compass, dusk } from './days.js';
import { loadedShare, weigh } from './runs.js';
import { whyText } from './call.js';
const CLOSE = 0.3, KEEP = 200, pc = v => `${Math.round(v * 10) * 10}%`;
// Which of the two suits the run better: 0, 1, 'none' when both are too much for it, or null when it is too close to be a fair question
export function better(a, b, run) {
  const no = [a, b].map(d => weigh(d.danger.level, run.rating) === 'no'), load = [a, b].map(d => loadedShare(run.faces, d.windFrom)); if (no[0] && no[1]) return 'none';
  if (a.danger.span[1] < b.danger.span[0]) return load[0] - load[1] >= CLOSE && a.danger.level > 1 ? null : 0; if (b.danger.span[1] < a.danger.span[0]) return load[1] - load[0] >= CLOSE && b.danger.level > 1 ? null : 1;
  if (a.danger.level !== b.danger.level || a.danger.level < 2 || a.windBy === 'guess' || b.windBy === 'guess' || Math.abs(load[0] - load[1]) < CLOSE) return null; return load[0] < load[1] ? 0 : 1;
}
// Two days that make a fair question. `day` reads one, `r` is 0 to 1. About one round in five has no good answer, where the run allows it
export function deal(list, day, run, r = Math.random) {
  const pick = () => list[Math.floor(r() * list.length)], none = r() < 0.2; let spare = null; if (list.length < 2) return null;
  for (let i = 0; i < 400; i++) { const p = pick(), q = pick(); if (p === q) continue; const a = day(p), b = day(q), best = better(a, b, run); if (best == null) continue; if ((best === 'none') === none) return { days: [p, q], best }; spare ||= { days: [p, q], best }; }
  return spare;
}
const L = ['Morning A', 'Morning B'];
// `pick` is 0, 1 or 'none'
export function say(a, b, run, best, pick) {
  const d = [a, b], load = d.map(q => loadedShare(run.faces, q.windFrom)), lv = i => d[i].danger.name, o = 1 - best, same = best !== 'none' && a.danger.level === b.danger.level, no = i => weigh(d[i].danger.level, run.rating) === 'no';
  const facts = best === 'none' ? `${a.danger.name === b.danger.name ? `Both mornings read ${lv(0)}` : `They read ${lv(0)} and ${lv(1)}`}, and that is too much for a run this serious.` : same ? `Both read ${lv(0)}. The wind makes the difference: about ${pc(load[best])} of this run faces the loaded side on ${L[best]}, and ${pc(load[o])} on ${L[o]}.` : `${L[best]} reads ${lv(best)}, and ${L[o]} reads ${lv(o)}.`;
  if (pick === best) return { good: true, title: best === 'none' ? 'Neither was the right answer' : 'Good pick', text: `${facts}${best === 'none' ? ' Pick something simpler, or wait.' : no(o) ? ` ${L[o]} was too much for this run.` : ' Same run, less to worry about.'}` };
  if (pick === 'none') return { good: null, title: 'Careful, and no harm done', text: `${facts} ${L[best]} was a fair match for this run, with a careful plan. Waiting costs you nothing but a day.` };
  if (best === 'none') return { good: false, title: 'Neither one, this time', text: `${facts} When both mornings are bad, you're allowed to say no to both.` };
  return { good: false, title: `${L[best]} was the better one`, text: `${facts}${no(pick) ? ' That was too much for this run.' : ' You might get away with it. Why take the harder one?'}` };
}
// What each morning did afterwards, and what gave it away. Shown after the pick only
export function after(b) {
  const v = b.reveal, wind = `${b.windBy === 'guess' ? 'The game assumed wind' : 'Wind'} from the ${compass(b.windFrom)} loads ${compass(b.windFrom + 180)}-facing slopes most.`;
  return { clue: `${whyText(b).replace(/^What moved it: (.)/, (_, c) => c.toUpperCase())} ${wind}`, did: `${v.fell >= 1 ? `${Math.round(v.fell)} in. of new snow fell` : 'No new snow settled'}, and it ran ${v.lo}° to ${v.hi}°. ${dusk(v)} ${v.worse ? `It got worse than the morning showed: ${v.name}.` : `It stayed ${v.name}.`}`.replace(/ {2,}/g, ' ') };
}
// Your rounds, oldest first: 1 for the better answer, 0 for the rest
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => v === 0 || v === 1).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, good) => [...all, good ? 1 : 0].slice(-KEEP);
export const tallyText = a => (a.length ? `The better answer in ${a.reduce((s, v) => s + v, 0)} of ${a.length} ${a.length === 1 ? 'round' : 'rounds'}.` : '');
