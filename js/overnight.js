// What changed overnight? Two real mornings in a row on one run. Yesterday the plan fit. Which changes matter on this run, and does the plan still stand? Pure.
// Judged on the two briefs and the run only, never on how either day turned out. The start times are made up, and the page must say so. No plan may read as safe.
import { COMPASS } from './days.js';
import { facing, loadedShare } from './runs.js';
import { clock } from './tour.js';
import { fit } from './week.js';
export const ROUNDS = 5, FULL = ROUNDS * 2, KEEP = 60;
export const PLANS = { stands: 'Still stands', change: 'Needs a change', drawer: 'Stays in the drawer' }, CARE = { stands: 0, change: 1, drawer: 2 };
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, pc = v => `${Math.round(v * 10) * 10}%`, inch = n => (n >= 1 ? `${Math.round(n)} in.` : 'None'), from = b => COMPASS[Math.round(b.windFrom / 45) % 8], cap = s => s[0].toUpperCase() + s.slice(1);
const speed = b => (b.windBy === 'forecast' ? b.windMph : b.obs?.air?.[1]) ?? null, half = h => Math.round(h * 2) / 2;
// Snow the forecast had coming by the evening, at most. Null when there was no forecast to read
const due = b => (b.forecast ? b.forecast.day?.[1] ?? 0 : null);
// Hours to the top at an easy pace: a thousand feet an hour, plus the walk in
export const climb = run => Math.ceil((run.dropFt / 1000 + (run.walk || 0) / 2.5) * 2 - 0.2) / 2;
const hours = h => `${h} ${h === 1 ? 'hour' : 'hours'}`;
const row = (key, name, was, now, say, why) => ({ key, name, was, now, say, why });
function snow(a, b) {
  const n = b.new24, was = a.rain ? 'Likely rain' : inch(a.new24), now = b.rain ? 'Likely rain' : inch(n);
  const [say, why] = b.rain ? ['yes', 'Rain soaks in, adds weight and weakens what is under it. That counts on every side of the mountain.'] : n >= 4 ? ['yes', `${inch(n)} is new weight that has had no time to settle. It counts on any slope over 30°.`] : n >= 2 ? ['maybe', `${inch(n)} is worth a look. On its own it is not much, but wind can pile it deeper.`] : ['no', n >= 1 ? 'An inch or so is not much new weight.' : 'Nothing new to hold up.']; return row('snow', 'New snow since the morning before', was, now, say, why);
}
function coming(a, b) {
  const n = due(b), lab = v => (v ? `Up to ${v} in.` : 'None'); const [say, why] = n >= 4 ? ['yes', `Up to ${n} in. could land while you are out there. The slope at noon is not the one you left the car for.`] : n >= 2 ? ['maybe', `Up to ${n} in. through the day. Something to keep an eye on.`] : ['no', n ? 'An inch at most. It changes the view more than the snow.' : 'Nothing much on the way.']; return row('due', 'Snow forecast for the day', lab(due(a)), lab(n), say, why);
}
function wind(a, b, run) {
  const la = loadedShare(run.faces, a.windFrom), lb = loadedShare(run.faces, b.windFrom), va = speed(a), vb = speed(b), lab = (q, v) => (v < 8 ? 'Light' : `${cap(from(q))}, ${v} mph`), side = `It loads the ${COMPASS[Math.round((b.windFrom + 180) / 45) % 8]} side, and`, swung = from(a) !== from(b), more = lb - la >= 0.3 || vb - va >= 10 && lb >= 0.5; let say = 'maybe', why;
  if (vb < 12 || lb < 0.25) { say = 'no'; why = vb < 12 ? `At ${vb < 8 ? 'that strength' : `${vb} mph`} it moves little snow.` : `${side} your run mostly faces ${facing(run.faces)}. ${swung ? 'It swung, but not onto you.' : 'Not onto you.'}`; }
  else if (vb >= 15 && lb >= 0.5 && more && b.new72 >= 2) { say = 'yes'; why = `${side} about ${pc(lb)} of your run faces that way. Yesterday it was ${la < 0.05 || va < 8 ? 'next to none' : la === lb ? `the same side, at ${va} mph` : pc(la)}.`; }
  else why = `${side} about ${pc(lb)} of your run faces that way. ${b.new72 < 2 ? 'There is little loose snow to move.' : more ? 'Not much of a change, but worth a look.' : 'Much like yesterday, so you had already planned for it.'}`;
  return row('wind', 'Wind', lab(a, va), lab(b, vb), say, why);
}
function freeze(a, b) {
  const p = a.obs.temp, q = b.obs.temp, lab = v => `${Math.round(v)}° at the pass`; const [say, why] = p <= 31 && q >= 33 ? ['yes', 'It froze yesterday and not last night. Wet snow that never froze is weak, on every side.'] : q >= 33 ? ['maybe', p > 30 ? 'Mild both mornings. Expect wet snow, and a slope that softens early.' : 'Right around freezing. Check what the snow does under your boots.'] : q - p >= 12 ? ['maybe', 'A quick warm-up, but still below freezing.'] : ['no', q < p - 2 ? 'Colder than yesterday. That does not add any weight.' : 'Freezing or colder this morning, and not much of a change.']; return row('temp', 'At 5 AM', lab(p), lab(q), say, why);
}
// The made-up part: when you leave the car, against the turnaround time you picked yesterday
function start(run, p) {
  const up = climb(run), top = p.now + up, late = Math.round((top - p.turn) * 60), say = p.now === p.was ? 'no' : late > 0 ? 'yes' : 'no', why = p.now === p.was ? 'Same start, same clock.' : late > 0 ? `${clock(p.now)} plus ${hours(up)} is ${clock(top)}. You said you'd turn around at ${clock(p.turn)}.` : `Later, but you would still be on top at ${clock(top)}, and you turn around at ${clock(p.turn)}.`; return row('start', 'You leave the car', clock(p.was), clock(p.now), say, why);
}
// One question, or null when the two mornings make no fair one. `kind` is 'late' (too late), 'slow' (later, with time in hand) or ''
export function round(run, a, b, kind = '') {
  if (!a || !b || a.rain || [a, b].some(q => q.windBy === 'guess' || speed(q) == null || q.obs?.temp == null || due(q) == null) || fit(a, run) !== 'good') return null;
  const up = climb(run), was = up > 3 ? 6.5 : 7.5, turn = Math.ceil(was + up + (kind === 'slow' ? 2 : 1)), plan = { was, now: kind === 'late' ? half(turn - up + 0.75) : kind === 'slow' ? was + 1 : was, turn, up }, rows = [snow(a, b), coming(a, b), wind(a, b, run), freeze(a, b), start(run, plan)], sure = rows.filter(q => q.say === 'yes'), f = fit(b, run);
  // The old plan: what the brief's own rule says of today, and the clock. A change has to have a reason you could have seen
  const best = f === 'no' ? 'drawer' : f === 'care' || sure.length ? 'change' : 'stands'; if (f !== 'good' && !sure.some(q => q.key !== 'start') || rows.filter(q => q.say === 'maybe').length > 1 || best === 'stands' && rows.every(q => q.was === q.now)) return null;
  return { run, a, b, day: b.day, plan, rows, best };
}
// Five questions on different runs: two in five still stand, and the rest change for all sorts of reasons. `day(d)` gives a brief or null
export function deal(runs, days, before, day, r = Math.random, skip = () => false) {
  const ids = mix(runs, r), want = mix(['stands', 'stands', 'change', 'change', 'drawer'], r), clocks = mix(['late', 'slow', 'slow', '', ''], r), bag = [...mix(days.filter(d => !skip(d)), r), ...mix(days.filter(skip), r)], out = [], had = new Set(), top = {}; if (!ids.length) return null;
  for (let i = 0; i < ROUNDS; i++) {
    let q = null, spare = null; const left = ids.filter(id => !out.some(c => c.run === id)), from = left.length ? left : ids;
    for (const [n, d] of bag.entries()) { if (had.has(d)) continue; const c = round(from[(i + n) % from.length], day(before(d)), day(d), clocks[i]); if (!c) continue; spare ||= c; const main = c.rows.find(v => v.say === 'yes')?.key || ''; if (c.best !== want[i] || main && top[main] > 1) continue; q = c; if (main) top[main] = (top[main] || 0) + 1; break; }
    if (!(q ||= spare)) return null; had.add(q.day); had.add(before(q.day)); out.push(q);
  } return out;
}
// What you could do about it, from the changes that count
export function fixes(q) {
  const on = k => q.rows.some(v => v.key === k && v.say === 'yes'), out = []; if (on('wind')) out.push('a run that faces another way'); if (on('snow') || on('due') || on('temp')) out.push('something gentler than 30°, with nothing steep above it'); if (on('start')) out.push('a shorter climb, or the same turnaround time wherever that leaves you'); return out;
}
// Being more careful than you had to is worth a point. Marking the right rows is worth the other, once the call is right too. Going on with a plan the morning took away earns nothing
export function judge(q, mine, plan) {
  const on = k => mine.has(k), want = q.rows.filter(v => v.say === 'yes'), hit = want.filter(v => on(v.key)), over = q.rows.filter(v => v.say === 'no' && on(v.key)), saw = !over.length && want.length - hit.length <= (want.length > 2 ? 1 : 0), more = CARE[plan] - CARE[q.best], points = more < 0 ? 0 : more > 0 ? 1 : saw ? 2 : 1, w = q.rows.find(v => v.key === 'wind'), fix = fixes(q);
  const title = more < 0 ? 'That plan was for yesterday' : more > 0 ? 'More careful than you had to be' : points < 2 ? 'Right call, for other reasons' : { stands: 'Same plan, and you checked', change: 'You changed it for a reason', drawer: 'Right where it belongs' }[q.best];
  const names = want.map(v => ({ snow: 'the new snow', due: 'the snow on its way', wind: 'the wind', temp: 'the night that never froze', start: 'the late start' }[v.key])), one = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  const text = q.best === 'stands' ? `Things changed, but none of it much on this run. ${more > 0 ? 'Waiting never hurt anyone.' : 'Keep looking on the way up.'}` : `What counted here: ${one}. ${q.best === 'drawer' ? 'That is too much for this run. It will be there next week.' : `Try ${fix.join(', or ')}.`}`;
  return { points, plan, best: q.best, less: more < 0, more: more > 0, hit: hit.length, of: want.length, over: over.length, wind: w.say === 'yes' && !on('wind') || w.say === 'no' && on('wind'), change: more < 0 || want.some(v => v.key !== 'wind' && !on(v.key)), good: points === 2 ? true : points ? null : false, title, text };
}
// "Moderate yesterday, Considerable today", told once you've answered
export const levels = q => `The game's own estimate: ${q.a.danger.name} yesterday, ${q.b.danger.name} today.`;
export const facts = q => `${facing(q.run.faces) ? `Faces mostly ${facing(q.run.faces)}. ` : ''}${pc(q.run.over30)} of it is 30° or steeper. About ${hours(q.plan.up)} up, and you turn around at ${clock(q.plan.turn)}.`;
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), n = f => all.filter(f).length, less = n(v => v.less), w = n(v => v.wind), over = n(v => v.over && !v.wind), lost = n(v => v.change && !v.less), top = Math.max(less, w, over, lost);
  const tip = !top ? 'You asked what each change means for this slope. That is the habit.' : less === top ? 'A plan is made for one morning. Read the new one as if you had never seen the old one.' : w === top ? 'Wind only counts when it blows onto your side. Check which way your run faces first.' : lost === top ? 'Look for new weight, a night that never froze, and a clock that no longer adds up.' : 'Not every change is news. Ask what it does to this slope.';
  return { sum, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'Never married to a plan' : sum >= FULL * 0.4 ? 'Waking up slowly' : "Skiing yesterday's news", text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${FULL}. ${tip}` };
}
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isInteger(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${Math.max(...a)} out of ${FULL}.` : '');
