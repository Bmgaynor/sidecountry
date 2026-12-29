// Pack for the day: what goes in the pack this morning, what it weighs, and what leaving something behind costs. Pure.
// Read from the brief and the plan's own clock only. It moves the clock and nothing else: signs, odds and verdict stay the same, and nobody gets hurt by it.
// Beacon, shovel and probe are always in and can't be taken out. The weights and minutes are the game's own, and the words must say so.
import { clock } from './tour.js';
import { late } from './daylight.js';
export const USUAL = 6, SLOW = 0.9;   // pounds a day pack carries at the usual pace, and minutes an extra pound costs for each hour of climbing
// lb, why you'd carry it, and `every`: small or vital enough to belong in the pack every day, so it never counts as dead weight
export const THINGS = {
  food: { name: 'Food and water', lb: 3, why: 'A climb runs on it.', every: true, min: 15, miss: 'You run low on fuel and slow right down.' },
  lamp: { name: 'Headlamp', lb: 0.25, why: 'For when the day outlasts the light.', every: true, min: 20, miss: 'You feel your way along in the dark.' },
  map: { name: 'Map and compass', lb: 0.25, why: "For when you can't see where you're going.", every: true, min: 15, miss: 'You stop in the cloud to work out where the track goes.' },
  kit: { name: 'Repair kit', lb: 1, why: 'Straps, tape and a screwdriver. A long walk out is no place to be without one.', every: true, min: 12, miss: 'A skin comes unstuck, and there is no strap to hold it on.' },
  puffy: { name: 'Big warm jacket', lb: 1.5, why: 'For every stop, when it is cold or blowing.', min: 12, miss: 'You get cold every time you stop, and stop to warm up.' },
  goggles: { name: 'Goggles', lb: 0.5, why: 'Snow in your eyes, or light with no shadows.', min: 10, miss: 'Snow in your eyes. You climb with your head down.' },
  shades: { name: 'Sunglasses and sunscreen', lb: 0.5, why: 'Sun comes at you twice on snow: from above and below.', min: 8, miss: 'You squint into the glare and stop to cover up.' },
  teeth: { name: 'Ski crampons', lb: 1.5, why: 'Metal teeth for snow that froze hard overnight.', min: 18, miss: "Your skins slip on frozen snow, and you kick steps instead." },
  wax: { name: 'Skin wax', lb: 0.25, why: 'New snow near freezing sticks to skins in heavy clumps.', min: 12, miss: 'Snow balls up under your skins. You scrape it off, and off again.' },
  soup: { name: 'Big flask of soup', lb: 3, why: 'Very nice at the top. Heavy until then.' },
  chair: { name: 'Folding chair', lb: 2.5, why: 'The best seat on the ridge. You carry it there.' },
};
const five = h => clock(Math.round(h * 12) / 12);
export const ORDER = Object.keys(THINGS), HOURS = 3.5;
// What matters today, and the words for it. `o` is outing() for the plan
export function needs(t, o) {
  const b = t.dayInfo, w = t.weather, out = {}, walk = t.meta?.walk || 0, dark = o.from - o.walk < o.rise - 0.4, wind = b.windMph ?? 0, cold = b.obs?.temp ?? b.lo;
  if (o.car - o.from + o.walk >= HOURS) out.food = `It was a ${Math.round(o.car - o.from + o.walk)}-hour day.`;
  if (late(o)) out.lamp = `You were due back about ${five(o.car)}, and sunset was ${clock(o.set)}.`; else if (dark) out.lamp = `You left the car before sunrise at ${clock(o.rise)}.`;
  if (w.fog >= 0.3 || w.fall >= 0.45) out.map = 'Cloud was down on the run.';
  if (walk >= 1) out.kit = `The car was ${walk} miles from the run.`;
  if (cold <= 15 || wind >= 15 || w.fall >= 0.45) out.puffy = cold <= 15 ? `It was ${Math.round(cold)}° that morning.` : wind >= 15 ? `The forecast had ${Math.round(wind)} mph wind.` : 'It snowed all morning.';
  if (w.fall >= 0.2 || w.flat >= 0.35) out.goggles = w.fall >= 0.2 ? 'Snow was in the forecast.' : 'The light was flat.';
  if (t.corn || w.cloud <= 0.45 && !(w.fall >= 0.2)) out.shades = 'The sun was out.';
  if (t.corn) out.teeth = 'It thawed the day before and froze overnight.';
  else if (b.new24 >= 2 && b.hi >= 32 || b.new24 >= 2 && cold >= 30) out.wax = 'New snow, and close to freezing.';
  return out;
}
// The morning in one or two plain lines, all from the brief and your plan. The rest is up to you
export function facts(t, o) {
  const b = t.dayInfo, w = t.weather, walk = t.meta?.walk || 0, sky = t.corn ? 'Froze overnight, sun today' : w.fall >= 0.45 ? 'Snowing, cloud down on the run' : w.wet ? 'Wet, with low cloud' : w.fall >= 0.2 ? 'Some snow falling' : w.fog >= 0.3 ? 'Fog on the run' : w.flat >= 0.35 ? 'Gray, with flat light' : w.cloud <= 0.45 ? 'Mostly sun' : 'Cloudy, but clear below it';
  return [`${sky}. ${b.obs?.temp != null ? `${Math.round(b.obs.temp)}° at 5 AM` : `${b.lo}° to ${b.hi}° the day before`}.${b.windMph ? ` Wind ${Math.round(b.windMph)} mph.` : ''}${b.new24 >= 1 ? ` ${Math.round(b.new24)} in. of new snow.` : ''}`, `${walk ? `${walk} miles in to the run. ` : ''}Leave at ${five(o.from - o.walk)}, back about ${five(o.car)}. Sun up ${clock(o.rise)}, down ${clock(o.set)}.`];
}
export const pounds = bag => bag.reduce((s, k) => s + THINGS[k].lb, 0);
const lb = n => `${+n.toFixed(2)} lb`;
// Minutes the weight adds to a climb of so many hours
export const heavy = (bag, hours) => Math.round(Math.max(0, pounds(bag) - USUAL) * hours * SLOW);
export const weightText = (bag, hours) => { const m = heavy(bag, hours); return `${lb(pounds(bag))}. ${m ? `The weight adds about ${m} min to the climb.` : "Light enough not to slow you down."}`; };
// What the day makes of it: minutes on the way up and after the run, and what was missed
export function cost(bag, t, o, hours) {
  const need = needs(t, o), after = k => k === 'lamp' && late(o), missed = Object.keys(need).filter(k => !bag.includes(k)), up = missed.filter(k => !after(k)).reduce((s, k) => s + THINGS[k].min, 0), down = missed.filter(after).reduce((s, k) => s + THINGS[k].min, 0); return { bag, need, missed, stops: missed.filter(k => !after(k)), weight: heavy(bag, hours), up, down, dead: bag.filter(k => !THINGS[k].every && !need[k]) };
}
// Said on the way up, spread along the track
export const stops = c => c.stops.map((k, i, a) => ({ at: 0.25 + 0.6 * (i + 0.5) / a.length, text: `${THINGS[k].miss} ${THINGS[k].min} minutes gone.` }));
const list = a => { const n = a.map((k, i) => (i ? THINGS[k].name.toLowerCase() : THINGS[k].name)); return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`; };
// The end of the day. Null when you never packed, turned around, or someone was caught or buried
export function packCard(c, how) {
  if (!c || how !== 'road') return null; const lost = c.up + c.down, rows = Object.keys(c.need).map(k => ({ ok: c.bag.includes(k), name: THINGS[k].name, text: c.bag.includes(k) ? c.need[k] : `${c.need[k]} ${THINGS[k].miss} ${THINGS[k].min} min.` })).sort((a, b) => a.ok - b.ok);
  const small = ORDER.filter(k => THINGS[k].every && !c.bag.includes(k) && !c.need[k]), extra = c.dead.length ? ` ${list(c.dead)}: carried up and back for nothing${c.weight ? `, and the weight cost ${c.weight} min` : ''}.` : c.weight ? ` The weight cost ${c.weight} min, and it was worth carrying.` : '', luck = small.length ? ` ${list(small)}: not needed today, but ${small.length === 1 ? 'it belongs' : 'they belong'} in the pack every time.` : '';
  return { good: c.missed.length ? c.missed.length > 1 ? false : null : c.dead.length > 1 || small.length ? null : true, title: c.missed.length ? c.missed.length > 1 ? 'Left in the car' : `${THINGS[c.missed[0]].name}: still in the car` : c.dead.length > 1 ? 'Ready for anything' : small.length ? 'It worked out' : 'Packed for the day', text: `${c.missed.length ? `What you left behind cost ${lost} minutes.` : 'You had everything the day asked for.'}${extra}${luck}`, rows };
}
export const NOTE = "The game's own weights and minutes. For a real day, start from the Ten Essentials.";
