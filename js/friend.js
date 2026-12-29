// Plan for someone else: a made-up friend comes along instead of Robin, and the plan has to fit them, not you. Pure, from the map, the clock and the plan only.
// Judged on whether the plan fit the person, never on luck and never on how the day turned out. The friend is always labelled made up, never hurt, and never mocked for being slow. A plan that fits a friend is not a safe one, and no words here may say so.
import { FT } from './plan.js';
import { USUAL } from './change.js';
import { Climb } from './climb.js';
import { SET_OFF, TURNS, downHours, outing } from './daylight.js';
import { analyseUp, clock, suggest } from './tour.js';
import { longest } from './meet.js';
export const STEEP = 18, DRIVE = 1.5;   // degrees where new skins start to slip, and hours from the car to home
// `pace`: how much longer than you they take on the climb. `wants`: what the plan has to get right. `face` is a drawing from carpark.js, and `look` wears the same colors on the hill
export const KINDS = {
  slow: { name: 'Walt', pace: 1.4, wants: ['by', 'gap'], face: 'saw', look: { hat: 'pom', hatColor: 'orange', jacket: 'green', pants: 'black', pack: 'day', packColor: 'yellow', skis: 'white' }, about: 'Steady, cheerful, and slower on the climb than you. Yours is not the pace to plan with.' },
  skins: { name: 'Posy', pace: 1.2, wants: ['track', 'gap'], face: 'keen', look: { hat: 'pom', hatColor: 'yellow', jacket: 'red', pants: 'black', pack: 'day', packColor: 'teal', skis: 'white' }, about: 'Skis well. Has been on skins twice. A steep track is hard work when you are still learning to trust them.' },
  clock: { name: 'Nell', pace: 1, wants: ['by', 'turn'], face: 'quiet', look: { hat: 'pom', hatColor: 'white', jacket: 'blue', pants: 'black', pack: 'day', packColor: 'orange', skis: 'white' }, about: 'As quick as you are, but somebody is waiting at home.' },
};
export const ORDER = Object.keys(KINDS);
const five = h => clock(Math.round(h * 12) / 12), feet = m => `${(Math.round(m * FT / 50) * 50).toLocaleString('en-US')} ft`;
// Metres of track that climb steeper than `deg`, measured the way tour.js measures it
export function over(samples, deg = STEEP) { let n = 0; for (let i = 1; i < samples.length; i++) { const k = Math.max(0, i - 3), run = Math.hypot(samples[i].x - samples[k].x, samples[i].z - samples[k].z); if (run > 20 && Math.atan((samples[i].h - samples[k].h) / run) * 180 / Math.PI > deg) n += 12; } return n; }
// On a day when the hour you drop in is already set, an earlier start is not yours to give
export const kinds = t => (t.hour ? ['skins'] : ORDER);
export const first = t => kinds(t)[t.seed % kinds(t).length];
// The last hour you could turn around and still be at the car in time
const latest = (by, up, walk) => by - USUAL.top / 60 - downHours(up.gain, walk);
// One friend for this run and morning. The limits come from the suggested track at their pace, so there is always a plan that fits, and it is never the lazy one
export function make(t, kind, pace = 1, snow = null) {
  const k = KINDS[kind], up = analyseUp(t, suggest(t), pace * k.pace, snow), f = { kind, ...k, wants: [...k.wants] }, room = m => Math.round(m * FT / 50) * 50 / FT;
  if (f.wants.includes('by')) f.by = Math.floor((outing(new Climb(t, up, 1, SET_OFF)).car - 0.35) * 2) / 2;
  if (f.wants.includes('turn')) { const from = new Climb(t, up, 1, SET_OFF - 1.5).from; if (!TURNS.some(h => h > from && h <= latest(f.by, up, t.meta.walk))) f.wants[f.wants.indexOf('turn')] = 'gap'; }   // on a short run the day is over before any time you could pick
  if (f.wants.includes('track')) f.track = room(Math.max(150, over(up.samples) * 0.6)); if (f.wants.includes('gap')) f.gap = room(t.length * 0.29); return f;
}
// What they need, in plain words
export const need = (f, w) => ({ by: `Back at the car by ${clock(f.by)}${f.kind === 'clock' ? `, to be home by ${clock(f.by + DRIVE)}` : ''}`, turn: 'A turnaround time that still gets you back by then', track: `No more than ${feet(f.track)} of track steeper than ${STEEP}°`, gap: `A planned stop at least every ${feet(f.gap)} on the way down` })[w];
// What the plan says now, beside each need. A plain reading: whether it is enough is up to the player. `p` is { up, day, turn, line, stops, covered }
export function reading(f, w, p) {
  if (w === 'by') return p.covered ? 'Your guess comes first' : p.day ? `Now about ${five(p.day.car)}` : 'No way up yet'; if (w === 'turn') return p.turn ? `Now ${clock(p.turn)}` : 'None set';
  if (w === 'track') return p.up ? `Now ${feet(over(p.up.samples))}` : 'No way up yet'; return p.line?.length > 1 ? `Longest now ${feet(longest(p.line, p.stops))}` : 'No line yet';
}
// The plan against the person. `p` is { up, day, turn, passed, line, stops, miles, how }
export function rows(f, p) {
  const { up, how } = p, out = [], w = up.walked || [], car = how === 'turned' ? up.top + USUAL.top / 60 + downHours(w.length ? Math.max(0, w[w.length - 1].h - w[0].h) : 0, p.miles) : p.day.car;
  for (const q of f.wants) {
    if (q === 'by') { const ok = car <= f.by + 1 / 24; out.push({ k: q, ok, text: ok ? `Back at the car about ${five(car)}, in time for ${clock(f.by)}.` : `Back at the car about ${five(car)}. ${f.name} needed ${clock(f.by)}, so leave the car earlier.` }); }
    if (q === 'turn') { const last = latest(f.by, up, p.miles), ok = !!p.turn && p.turn <= last + 1 / 24 && !p.passed; out.push({ k: q, ok, text: !p.turn ? 'No turnaround time. On a day with a deadline, that is the one to write down.' : p.passed ? `You said ${clock(p.turn)} and went on past it. ${f.name} was counting on that.` : ok ? `Turning around at ${clock(p.turn)} would still have got you back in time.` : `Turning around at ${clock(p.turn)} was too late. It had to be ${five(Math.floor(last * 12) / 12)} or sooner.` }); }
    if (q === 'track') { const m = over(up.samples), ok = feet(m) === feet(f.track) || m <= f.track; out.push({ k: q, ok, text: ok ? `${feet(m)} of the track was steeper than ${STEEP}°. Inside the ${feet(f.track)} you had.` : `${feet(m)} of the track was steeper than ${STEEP}°, and ${feet(f.track)} was plenty. Longer and gentler gets there with more left in the legs.` }); }
    if (q === 'gap' && how === 'road') { const m = longest(p.line, p.stops), ok = !!p.line?.length && (feet(m) === feet(f.gap) || m <= f.gap); out.push({ k: q, ok, text: ok ? `Never more than ${feet(m)} between stops.` : p.line?.length > 1 ? p.stops.length ? `The longest stretch between stops was ${feet(m)}. ${f.name} wanted one every ${feet(f.gap)}.` : `No stops planned, on a run ${feet(m)} long. ${f.name} wanted one every ${feet(f.gap)}.` : 'No line drawn, so nowhere to stop was agreed on.' }); }
  } return out;
}
// The end of the day. `good` is the day's own verdict: a plan can fit a friend and still be a poor one for the slope. Null without a climb, and always when someone was caught or buried
export function endCard(f, p, good) {
  if (!f || !p.up || !p.day || p.how !== 'road' && p.how !== 'turned') return null; const all = rows(f, p), hit = all.filter(r => r.ok).length, full = hit === all.length;
  return { good: full && good !== false || null, rows: all, title: full ? `A plan that fit ${f.name}` : hit ? `Nearly a plan for ${f.name}` : 'That was a plan for you', text: `${full ? `You planned for the person, and not for yourself.` : hit ? 'One part fit. The other was planned at your pace.' : `${f.name} came along on your day. Start from what your friend needs, then draw.`}${good === false ? ' It still has to fit the slope and the day, and that part went wrong.' : ''}` };
}
