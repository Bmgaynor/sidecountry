// Plan B: a second, mellower line drawn before you leave the car, and one last look at the top. Pure.
// Everything said here comes from the signs met on the climb and the map, never from how the day turns out or where the slab really is.
import { FT } from './plan.js';
import { exposure } from './second.js';
// Metres of extra suspect slope that make one line clearly worse than the other
export const GAP = 45;
const feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`;
// `met` is what tour.events() made on the way up. What you saw, in one go
export const signs = met => met.filter(e => e.sign > 0);
export function topText(met) {
  const s = signs(met), cross = s.filter(e => e.cross), crack = cross.some(e => e.sign > 1), snow = s.some(e => !e.cross);
  if (!s.length) return 'You\'re at the top. The climb showed you nothing worrying, which is good to know and not a promise. Last look: which line?';
  return `You're at the top. On the way up ${[crack ? 'cracks shot out from your skis' : cross.length && 'the snow sounded hollow', snow && 'it snowed harder than forecast'].filter(Boolean).join(', and ')}. Does plan A still hold?`;
}
export const weighUp = (t, a, b) => ({ a: exposure(t, a).metres, b: exposure(t, b).metres });
// Afterwards: did you use what you saw? `pick` is 'a', 'b' or 'down'. Null on a grim end, where the verdict above says enough
export function planText({ a, b, saw, pick }, how) {
  if (how === 'buried' || how === 'caught') return null; const mellow = a - b >= GAP;
  if (pick === 'down') return saw ? { good: true, title: 'You used what you saw', text: 'The climb gave you a sign, and you went back down the way you came. A way out you already know is a good third plan.' } : { good: null, title: 'Back the way you came', text: 'Nothing on the climb said you had to, and you never need a reason.' };
  if (pick === 'b') return b - a >= GAP ? { good: false, title: 'Plan B was the bigger one', text: `It had ${feet(b - a)} more on or under suspect slopes than plan A. A backup should ask less of the snow, not more.` } : saw ? { good: true, title: 'You used what you saw', text: `The climb gave you a sign, and you had another line ready.${mellow ? ` Plan B took ${feet(a - b)} on or under suspect slopes out of the day.` : ''}` } : { good: true, title: 'Plan B, no regrets', text: `Nothing on the climb said you had to, and changing your mind is still allowed.${mellow ? ` It still took ${feet(a - b)} on or under suspect slopes out of the day.` : ''}` };
  return saw && mellow ? { good: false, title: 'Plan B stayed in the pack', text: `The climb gave you a sign, and plan B had ${feet(a - b)} less on or under suspect slopes. That was the moment it was for.` } : saw ? { good: null, title: 'No mellower way', text: 'There was a sign on the climb, but plan B asked about as much of the snow as plan A. Next time, draw a backup that asks less.' } : { good: true, title: 'You took a last look', text: 'The climb matched the plan, so you stuck with it. Checking is what counts.' };
}
