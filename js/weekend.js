// Two real days in a row. What you noticed on the first goes into the plan for the second, and the end judges both calls together. Pure.
// The one thing that carries over in the snow itself is the first day's wind slab: weaker by morning, but still there, on the side that wind loaded.
import { compass, shift } from './days.js';
import { loadedShare } from './runs.js';
import { FT, spot } from './plan.js';
const KEEP = 0.62, KINDS = ['crack', 'hollow', 'solid', 'whumpf', 'slide', 'pit', 'snow'], HOWS = ['road', 'home', 'turned', 'caught', 'buried'], NOTES = 8;
export const weekday = day => new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(new Date(day + 'T00:00:00Z'));
export const nextDay = (list, day) => { if (!list.includes(day)) return null; const n = shift(day, 1); return list.includes(n) ? n : null; };
export const start = day => ({ days: [day, shift(day, 1)], notes: [], calls: [] });
export const grim = how => how === 'caught' || how === 'buried';
export const over = q => q.calls.length > 1 || grim(q.calls[0]?.how);
// Which of the two days comes next, or null once the trip is over
export const dayNow = q => (!q || over(q) ? null : q.days[q.calls.length]);

// What is left of the first day's slab on the second morning, for the terrain. Null when there was too little to matter
export const leftover = day => (day.reveal.level < 2 ? null : { day: day.day, windFrom: day.windFrom, k: day.k * KEEP });

// Something you noticed, and where. The text comes later, so only plain facts are kept
export function note(t, kind, x = null, z = null, taps = null) {
  if (x == null) return { kind, line: t.meta.id }; const s = spot(t, x, z); return { kind, line: t.meta.id, x: Math.round(x), z: Math.round(z), aspect: s.aspect, ft: Math.round(s.ft / 50) * 50, ...(kind === 'pit' && { taps }) };
}
export const warns = n => ['crack', 'hollow', 'whumpf', 'slide'].includes(n.kind) || n.kind === 'pit' && n.taps != null && n.taps <= 20;
// Adds notes, skipping repeats. When there are too many, the ones that warn you stay
export function jot(notes, more) {
  const all = [...notes]; for (const n of more) if (!all.some(o => o.kind === n.kind && o.line === n.line && o.aspect === n.aspect && o.taps === n.taps)) all.push(n);
  while (all.length > NOTES) { const i = all.findIndex(n => !warns(n)); all.splice(i < 0 ? 0 : i, 1); } return all;
}
// The signs met on the climb, as notes. `met` is what tour.events() made, `samples` the track
export const climbNotes = (t, met, samples) => met.map(e => { if (!e.cross) return e.sign ? note(t, 'snow') : null; const s = samples.slice(e.at, e.end).reduce((a, b) => (b.overload > a.overload ? b : a)); return note(t, ['solid', 'hollow', 'crack'][e.sign], s.hx ?? s.x, s.hz ?? s.z); }).filter(Boolean);
export function noteText(n) {
  const at = n.aspect ? `${n.aspect}-facing snow near ${n.ft.toLocaleString('en-US')} ft` : '';
  if (n.kind === 'pit') return n.taps == null ? `Your pit held for thirty taps on ${at}. One quiet test.` : `Your pit broke on tap ${n.taps} on ${at}.`;
  return { crack: `Cracks shot out from your skis under ${at}.`, hollow: `It sounded hollow under ${at}.`, solid: `It felt solid under ${at}.`, whumpf: `A whumpf on ${at}.`, slide: `You set off a slide on ${at}.`, snow: 'It snowed harder than anyone forecast.' }[n.kind];
}
// Short enough to sit beside a flag on the map
export const flagText = n => ({ crack: 'Cracks', hollow: 'Hollow', solid: 'Solid', whumpf: 'Whumpf', slide: 'Slid here', pit: n.taps == null ? 'Pit held' : `Pit, tap ${n.taps}` }[n.kind] || '');
const near = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
// What the first day means for the second, from its wind and how it ended. `faces` is the run you have picked
export function carryText(first, second, faces = null) {
  const a = weekday(first.day), old = leftover(first); if (!old) return `${a} ended ${first.reveal.name}, so there is little old slab to worry about.`;
  const side = compass(first.windFrom + 180), same = near(first.windFrom, second.windFrom) < 40, pct = faces ? Math.round(loadedShare(faces, first.windFrom) * 10) * 10 : null;
  return `${same ? `The wind is still from about the same side, so today adds to ${a}'s slab on ${side}-facing slopes.` : `The wind has moved. New slab builds on ${compass(second.windFrom + 180)}-facing slopes, and some of ${a}'s is still on ${side}-facing ones.`}${pct == null || same ? '' : pct < 10 ? ` This run mostly faces away from ${a}'s side.` : ` About ${pct}% of this run faces ${a}'s side.`}`;
}
export function quietText(q) {
  const how = q.calls[0]?.how, a = weekday(q.days[0]); return how === 'home' ? `You stayed home on ${a}, so you have no notes from the snow.` : `You saw no signs on ${a}. That says something about where you went, not about every slope.`;
}
// Both calls, judged together. A call is { how, good, name, old }: `old` is metres spent on slopes the first day's wind had loaded
export function judgeBoth(q) {
  const [a, b] = q.calls, [A, B] = q.days.map(weekday), signs = q.notes.filter(warns), warned = signs.length > 0, feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`;
  if (grim(a.how)) return { good: false, grim: true, title: `The trip ended on ${A}`, text: `The slope let go, and there was no ${B}. The first day is the one that decides if there is a second.` };
  const old = b.how === 'road' ? b.old || 0 : 0, sides = [...new Set(signs.map(n => n.aspect).filter(Boolean))].slice(0, 2).join(' and '), saw = warned ? `${A} gave you ${signs.length === 1 ? 'a sign' : `${signs.length} signs`}${sides ? ` on ${sides}-facing snow` : ''}` : '';
  if (grim(b.how)) return { good: false, grim: true, title: 'The second day decided', text: `${a.good === false ? `${A} was a close one, and ${B} went further.` : `${A} went well, and that can make the next day feel safer than it is.`}${warned ? ` ${saw}.` : ''}` };
  const lingering = old > 30 ? ` ${feet(old)} of ${B} was on or under slopes ${A}'s wind had loaded. Slab can stay touchy for days.` : '', out = h => h === 'home' || h === 'turned';
  if (a.good === false && b.good === false) return { good: false, title: 'Two close ones', text: `Neither day went to plan.${lingering || ` Take a second look at ${A} before the next trip.`}` };
  if (b.good === false) return { good: false, title: 'Good start, then a gamble', text: `${A} held up. One good day does not make the next one safe.${warned ? ` ${saw}.` : ''}${lingering}` };
  if (warned && old > 30) return { good: null, title: 'You had the clue', text: `${saw}.${lingering} It held this time.` };
  if (a.good === false) return { good: true, title: `You learned from ${A}`, text: `${A} was a close one, and on ${B} you made the better call. That is the whole idea.` };
  if (out(a.how) && out(b.how)) return a.good && b.good ? { good: true, title: 'Two right calls', text: `${A} turned out ${a.name} and ${B} ${b.name}. The skis stayed dry and so did you.` } : { good: null, title: 'A quiet two days', text: `${A} turned out ${a.name} and ${B} ${b.name}. There was a mellow line to be had, but nobody is counting.` };
  if (warned && b.how === 'road') return { good: true, title: 'You used what you saw', text: `${saw}. On ${B} you kept off the slopes that wind had loaded.` };
  if (warned) return { good: true, title: 'You listened', text: `${saw}, and on ${B} you ${b.how === 'home' ? 'stayed home' : 'turned around'}. Skiing less is a fine answer.` };
  return { good: true, title: 'Two good calls', text: `${A} turned out ${a.name} and ${B} ${b.name}, and both plans fit.${lingering}` };
}
// Back from storage. Anything odd and there is no trip
export function parse(s, list) {
  let o = null; try { o = JSON.parse(s); } catch { return null; } const id = v => typeof v === 'string' && /^[\w-]{1,24}$/.test(v), num = v => Number.isFinite(v) && Math.abs(v) < 1e5, path = a => a == null || Array.isArray(a) && a.length <= 360 && a.length % 2 === 0 && a.every(num);
  if (!o || !Array.isArray(o.days) || !Array.isArray(o.notes) || !Array.isArray(o.calls) || o.calls.length > 2 || !o.days[1] || nextDay(list, o.days[0]) !== o.days[1]) return null;
  const notes = o.notes.filter(n => n && KINDS.includes(n.kind) && id(n.line) && (n.aspect == null ? n.kind === 'snow' : /^[a-z]{4,9}$/.test(n.aspect) && num(n.x) && num(n.z) && num(n.ft)) && (n.taps == null || num(n.taps))).slice(0, NOTES), calls = o.calls.filter(c => c && HOWS.includes(c.how) && [true, false, null].includes(c.good) && id(c.line) && id(c.name) && (c.old == null || num(c.old)) && path(c.way) && path(c.up) && (c.hour == null || num(c.hour)) && (c.title == null || typeof c.title === 'string' && c.title.length < 60));
  return calls.length === o.calls.length ? { days: [...o.days], notes, calls } : null;
}
