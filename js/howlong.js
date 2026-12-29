// How long will the climb take? Guess it from the distance, the feet to climb and the snow, then see the map's number and how it adds up. Pure.
// The map's number is the usual touring rule of thumb from tour.js, plus what new snow adds (trail.js), and the words must say that part is the game's own estimate.
import { FT } from './plan.js';
import { USUAL } from './change.js';
export const LOW = 30, HIGH = 480, STEP = 10, START = 120, ENOUGH = 3;
export const span = m => { m = Math.max(0, Math.round(m)); const h = Math.floor(m / 60), r = m % 60; return !h ? `${r} min` : r ? `${h} h ${r} min` : `${h} h`; };
const miles = m => { const v = Math.round(m * 10) / 10; return `${v} ${v === 1 ? 'mile' : 'miles'}`; }, feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`;
// Car to ready at the top, in minutes, the same way the plan map counts it
export const total = up => Math.round(up.hours * 60) + USUAL.car + USUAL.top;
// What is on screen before you guess. `snow` is a plain line from the brief
export const askText = (up, walk = 0, snow = '') => `${walk ? `${miles(walk)} to walk in, then ` : ''}${miles(up.length / 1609)} of track, climbing ${feet(up.gain)}.${snow ? ` ${snow}` : ''} Car to top, with the changeovers.`;
// Where the minutes go. They always add up to the total
export function parts(up, walk = 0, pace = 1) {
  const sum = total(up), all = [['Walk in', walk * 1.609 / 4 * 60, walk ? miles(walk) : ''], ['Along the track', up.length / 4000 * 60 * pace, miles(up.length / 1609)], ['Uphill', up.gain / 400 * 60 * pace, feet(up.gain)], ['Kick turns', up.tooSteep / 900 * 60 * pace, up.tooSteep ? 'the steep bits' : ''], ['Changeovers', USUAL.car + USUAL.top, 'skins on, skins off']].map(([name, min, note]) => ({ name, note, min: Math.round(min) }));
  if (up.trail) all.splice(4, 0, { name: 'Breaking trail', min: Math.round(up.trail.extra * 60), note: `${up.trail.inches} in. new` });
  all[2].min += sum - all.reduce((s, p) => s + p.min, 0); return all.filter(p => p.min > 0);
}
const off = (said, was) => said - was, near = (said, was, f) => Math.abs(said - was) <= Math.max(STEP / 2, was * f);
export function judge(said, up) {
  const was = total(up), d = off(said, was), spot = near(said, was, 0.1); return { said, was, good: spot ? true : near(said, was, 0.3) ? null : false, title: spot ? 'Good guess' : near(said, was, 0.3) ? 'Not far off' : d < 0 ? 'It takes longer than that' : 'It goes quicker than that', text: `The map says ${span(was)}. You said ${span(said)}${d ? `, ${span(Math.abs(d))} too ${d < 0 ? 'short' : 'long'}` : ', to the minute'}.` };
}
export const DEEP = "What new snow adds is the game's own estimate. Real deep snow can take far longer.";
// Your guess beside what the climb really took. Null when there is nothing to compare, and always when someone was caught or buried
export function endCard(guess, how, up) {
  if (!guess || how !== 'road' || up?.ended !== 'top' || !up.day) return null; const real = Math.round((up.dropAt - (up.day.from - up.day.walk)) * 60), d = off(guess.said, real); if (!(real > 0)) return null;
  // Red is for danger, so a poor guess is never marked with it
  const good = near(guess.said, real, 0.12), extra = real - guess.was; return { real, good: good || null, title: good ? 'You know your pace' : d < 0 ? 'It took longer than you said' : 'You were up sooner than you said', text: `You guessed ${span(guess.said)}, and the climb took ${span(real)}.${Math.abs(extra) >= 3 ? ` The map said ${span(guess.was)}.` : ''}${!good && d < 0 ? ' Short guesses eat the end of the day. Add some room next time.' : ''}` };
}
// The season log keeps [guess, real] minutes for the first climb of a day and run. A log can come from a backup file, so anything odd is left out
export const clean = log => (Array.isArray(log) ? log : []).map(e => e?.time).filter(v => Array.isArray(v) && v.length === 2 && v.every(n => Number.isInteger(n) && n > 0 && n < 1440));
export function tend(log) {
  const all = clean(log), n = all.length; if (!n) return null; const lean = all.reduce((s, [a, b]) => s + (a - b) / b, 0) / n, mins = Math.round(all.reduce((s, [a, b]) => s + a - b, 0) / n), close = all.filter(([a, b]) => near(a, b, 0.12)).length, head = `${n} ${n === 1 ? 'climb' : 'climbs'} guessed, ${close} close.`;
  if (n < ENOUGH) return { n, lean, text: `${head} ${ENOUGH - n} more and the log says which way you lean.` };
  return { n, lean, text: `${head} ${Math.abs(lean) < 0.08 ? "You don't lean short or long." : lean < 0 ? `You tend to guess short, by about ${span(-mins || 1)} a climb. Leave the car earlier than feels right.` : `You tend to guess long, by about ${span(mins || 1)} a climb. That's the kinder way to be wrong.`}` };
}
