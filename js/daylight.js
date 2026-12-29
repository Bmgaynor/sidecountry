// How much day there is: sunrise, sunset, and where a climb sits between them. Pure, from the date, the clock and the track.
import { sun } from './corn.js';
import { clock } from './tour.js';
// The sun's upper edge on the horizon. The hills round here hide it sooner, so the words say "sunset", never "light until"
const EDGE = -0.83, cross = (day, a, b) => { for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if ((sun(day, m).high > EDGE) === (sun(day, a).high > EDGE)) a = m; else b = m; } return (a + b) / 2; };
export const rise = day => cross(day, 3, 13), set = day => cross(day, 13, 23);
// From the top back to the car, once you've changed over: a careful ski down, and the walk out at 5 km an hour
export const downHours = (gain, miles = 0) => 0.1 + gain / 1000 + miles * 1.609 / 5;
// The whole day of one climb, in clock hours
export function outing(c) { const day = c.t.dayInfo.day, top = c.hourAt(c.last); return { from: c.from, walk: c.walkIn + c.gear.car / 60, top, car: top + c.gear.top / 60 + downHours(c.up.gain, c.t.meta?.walk) + (c.bagDown || 0), rise: rise(day), set: set(day) }; }
const five = h => clock(Math.round(h * 12) / 12), span = h => { const m = Math.max(0, Math.round(h * 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
const bare = h => five(h).slice(0, -3);
export const aheadText = o => `Top about ${bare(o.top)}, car ${bare(o.car)}`;
export const leftText = (o, now) => (now < o.rise - 0.05 ? `Sunrise ${clock(o.rise)}` : now > o.set ? 'The sun has set' : `Sunset ${clock(o.set)}, ${span(o.set - now)} left`);
// Will you be out after the sun is down?
export const late = o => o.car > o.set;
// The day as one strip: light from sunrise to sunset, then the top, the car, and you
export function bar(o, now) {
  const W = 200, a = Math.min(o.rise, o.from) - 0.3, b = Math.max(o.set, o.car) + 0.3, x = h => ((Math.min(b, Math.max(a, h)) - a) / (b - a) * W).toFixed(1), r = x(o.rise), s = x(o.set), T = x(o.top), C = Math.max(+x(o.car), +T + 17);
  return `<svg viewBox="-9 0 ${W + 18} 34" role="img" aria-label="${aheadText(o)}. ${leftText(o, now)}."><path d="M0 24H${W}" stroke="#4a5f86" stroke-width="9" stroke-linecap="round"/><path d="M${r} 24H${s}" stroke="#fff" stroke-width="9"/><path d="M${r} 24H${s}" stroke="#8fb4ee" stroke-width="5"/><path d="M${x(o.from)} 24H${x(now)}" stroke="#2f5fc4" stroke-width="9"/><g fill="${late(o) ? '#d8432a' : '#14202e'}"><path d="M${T} 4l7 11h-14z" fill="#14202e"/><path d="M${C - 8} 15v-5l3-5h8l4 5h2v5z"/></g><circle cx="${x(now)}" cy="24" r="7.5" fill="#f4c430" stroke="#14202e" stroke-width="3"/></svg>`;
}
// Your own times. When you leave the car is part of the plan, except on days when you already picked the hour you drop in
export const LEAVE = [5, 6, 7.5, 9, 10.5, 12, 13.5], SET_OFF = 7.5, TURNS = [10, 11, 12, 13, 14, 15, 16];
// What the map says about them, before you go. `turn` is 0 for none
export function planSay(o, turn = 0, fixed = false) {
  const car = o.from - o.walk, a = `${fixed ? `Leave the car about ${five(car)} to drop in on time. ` : ''}Top about ${five(o.top)}, back at the car about ${five(o.car)}. Sunset is ${clock(o.set)}.`;
  const dark = o.top > o.set ? " You'd ski down by headlamp." : late(o) ? " You'd walk out by headlamp." : '', tight = !dark && o.set - o.car < 1 ? ' That leaves less than an hour to spare.' : '';
  return { text: a + dark + tight + (turn && o.top > turn ? ` You won't make the top by ${clock(turn)}.` : ''), bad: !!dark || !!turn && o.top > turn };
}
export const turnText = turn => `It's ${clock(turn)}, the time you said you'd turn around. The top is still above you.`;
// Where on the track your own time runs out, or -1 when you will be up before it or it has gone by already
export function turnsAt(c, turn) { const from = c.from + (c.slog || 0); if (!turn || turn <= from) return -1; const i = Math.ceil((turn - from) / (c.total + (c.bag || 0)) * c.S.length); return i >= c.last ? -1 : Math.max(1, i); }
// Whether you kept to your own time, and what a late finish came to. Judged on the plan, never on the luck. `c` is what the climb left behind: { day, turn, passed, top }.
// Null when there is nothing to say, and always when someone was caught or buried
export function clockCard(c, how) {
  if (!c || how === 'caught' || how === 'buried' || how === 'home') return null; const { day, turn, passed, top } = c, dark = how === 'road' && late(day), end = ` The map showed it coming: top about ${five(day.top)}, sunset ${clock(day.set)}.`;
  if (how === 'turned') return turn && passed === false ? { good: true, title: 'You kept your own time', text: `You said ${clock(turn)}, and at ${clock(turn)} you turned around. That's harder than it sounds with the top in sight.` } : null;
  if (turn && passed) return { good: false, title: 'You went past your own time', text: `You said you'd turn around at ${clock(turn)}, and topped out at ${clock(top)}.${dark ? ` It was dark before you reached the car.${end}` : ' It worked out. The time you pick at the car is there for when it would not have.'}` };
  if (dark) return { good: false, title: 'Out after dark', text: `${day.top > day.set ? 'You skied down by headlamp' : 'You walked out by headlamp'}, back about ${five(day.back ?? day.car)}.${end}` };
  return turn ? { good: true, title: 'On time', text: `You said you'd turn around by ${clock(turn)}, and you were on top at ${clock(top)}.` } : null;
}
