// The forecast missed. Yesterday morning's real forecast beside what the instruments read at dawn, and the plan you made from it. Does anything here change the plan? Pure.
// Judged on what was known before 7 AM and the run only, never on how the day turned out. Some mornings match, so changing the plan every time must never pay. No plan may read as safe.
import { COMPASS, parseForecast, shift } from './days.js';
import { facing, loadedShare } from './runs.js';
import { fit } from './week.js';
export { FULL, add, parse, tallyText } from './briefing.js';
export const ROUNDS = 5, PLANS = { same: 'Nothing', line: 'Another line', early: 'Turn around earlier', home: 'Go home' };
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, pc = v => `${Math.round(v * 10) * 10}%`, cap = s => s[0].toUpperCase() + s.slice(1), from = d => COMPASS[Math.round(d / 45) % 8], inch = n => (n < 1 ? 'None' : `${Math.round(n)} in.`), span = (a, b) => (b < 1 ? 'None' : a === b ? `${b} in.` : a < 1 ? `Up to ${b} in.` : `${a} to ${b} in.`);
// What yesterday morning's forecast had coming by dawn today: snow over the day and the night, the wind in the passes, and how cold it would get. Null when any of it can't be read
export function expected(f) {
  const [day, night] = f?.periods || []; if (!day || !night || !/^today/i.test(day[0]) || !/^tonight/i.test(night[0])) return null;
  const a = parseForecast({ periods: [day] }), b = parseForecast({ periods: [night] }), wet = t => /snow|sleet/i.test(t.replace(/snow level[^.]*\.|(little or )?no snow accumulation\./gi, '')); if (!a.day && wet(day[1]) || !b.day && wet(night[1])) return null;   // snow with no number on it
  const w = b.wind.from != null && b.wind.mph >= a.wind.mph ? b.wind : a.wind, m = night[1].match(/\blows? (?:in the |around )(lower|mid|upper)? ?(\d+)/i), k = m && +m[2], cold = !m ? null : m[1] ? { lower: [k, k + 3], mid: [k + 4, k + 6], upper: [k + 7, k + 9] }[m[1].toLowerCase()] : [k, k], level = [...night[1].matchAll(/snow level near (\d+)/gi)].map(q => +q[1]);
  if (!cold && !level.length) return null; return { snow: [(a.day?.[0] || 0) + (b.day?.[0] || 0), (a.day?.[1] || 0) + (b.day?.[1] || 0)], wind: w, cold, level: level.length ? Math.max(...level, ...(night[1].match(/increasing to (\d+) feet/i) || []).slice(1).map(Number)) : null };
}
const row = (key, name, was, now, say, why) => ({ key, name, was, now, say, why });
function snow(e, b) {
  const late = b.obs.water >= 0.1 && b.obs.temp <= 32 ? Math.round(b.obs.water * 10) : 0, got = Math.round(b.new24 + late), [lo, hi] = e.snow, now = b.rain ? 'Likely rain' : late && b.new24 >= 1 ? `${got} in., ${late} of it since midnight` : inch(got);
  const [say, why] = b.rain ? hi >= 2 ? ['yes', 'It came as rain. Water soaks in, adds weight and weakens what is under it, on every side of the mountain.'] : ['maybe', 'Rain, and not much snow was promised either. Wet snow is worth a look before you commit.']
    : got - hi >= 2 && got >= 4 ? ['yes', `${got - hi} in. more than the most it called for. That is new weight your plan never counted on, and it counts on any slope over 30°.`] : got > hi ? ['no', `An inch or so over. Close enough to what you planned for.`]
      : lo - got >= 2 ? ['no', 'Less than it called for. Less new weight, so nothing here asks for a change. It is no reason for a bigger day either.'] : ['no', hi ? 'About what it called for, and your plan already counted on it.' : 'None forecast, none found.']; return { ...row('snow', 'New snow since yesterday morning', span(lo, hi), now, say, why), got };
}
function wind(e, b, run) {
  const [dir, mph] = b.obs.air, load = loadedShare(run.faces, dir), w = e.wind, was = w.mph < 10 ? 'Light, in the passes' : `${w.from == null ? 'Up' : cap(from(w.from))}${w.from == null ? ' to' : ','} ${w.mph} mph in the passes`, now = mph < 8 ? 'Light at 5,500 ft' : `${cap(from(dir))}, ${mph} mph at 5,500 ft`, side = COMPASS[Math.round((dir + 180) / 45) % 8], over = mph - w.mph, turned = w.from == null || Math.abs(((dir - w.from + 540) % 360) - 180) > 60;
  const [say, why] = mph < 18 ? ['no', 'Too light up high to move much snow.'] : load < 0.25 ? ['no', `It loads the ${side} side. Your run mostly faces ${facing(run.faces)}.`] : b.new72 < 2 ? ['no', 'Strong enough to move snow, but there is little loose snow to move.']
    : mph >= 25 && load >= 0.5 && b.new72 >= 3 && (over >= 10 || turned) ? ['yes', `The forecast covered the passes. Up high it blew hard enough to move snow onto the ${side} side, and about ${pc(load)} of your run faces that way.`] : over < 10 && !turned && w.mph >= 15 ? ['no', 'Much what it called for, so your plan already counted on it.'] : ['maybe', `Some of it lands on the ${side} side, and about ${pc(load)} of your run faces that way. Worth a look.`]; return row('wind', 'Wind', was, now, say, why);
}
function temp(e, b) {
  const t = b.obs.temp, c = e.cold, hot = c ? c[1] : e.level > 5000 ? 36 : e.level > 3800 ? 33 : 31, was = c ? c[0] === c[1] ? `Low around ${c[0]}°` : `Low ${c[0]}° to ${c[1]}°` : `Snow level near ${e.level.toLocaleString('en-US')} ft`;   // the pass is at 4,060 ft
  const h = b.obs.high ?? 0, up = t < 33 && h >= 35 && hot <= 33;
  const [say, why] = up ? ['yes', 'It froze at the pass, but warm air sat on top of it. Up on your run the snow may never have frozen, and wet snow gets weaker as the day warms.'] : t >= 33 && hot <= 32 ? ['yes', 'It was meant to freeze and it never did. Wet snow that has not frozen starts weak and gets weaker as the day warms.'] : t >= 33 ? ['no', 'Above freezing, close to the forecast. Your plan already counted on wet snow.'] : t > 31.5 && hot < 31 ? ['maybe', 'Right around freezing, and warmer than it called for. Check what the snow does under your boots.'] : t > hot + 3 ? ['no', 'Warmer than it called for, and still well below freezing.'] : ['no', c && t < c[0] - 3 ? 'Colder than it called for. That adds no weight.' : 'About what it called for.']; return row('temp', 'Overnight', was, up ? `${Math.round(t)}° at the pass, ${Math.round(h)}° at 5,990 ft` : `${Math.round(t)}° at the pass, 5 AM`, say, why);
}
// One morning on one run, or null when it makes no fair question. `f` is the forecast from the morning before
export function round(run, b, f) {
  const e = expected(f); if (!e || !b?.obs?.air || b.obs.temp == null || b.obs.water == null || !b.forecast || e.snow[1] > (run.rating === 'complex' ? 6 : 9)) return null;   // with that much on its way, the plan was never a fair one
  const rows = [snow(e, b), wind(e, b, run), temp(e, b)], on = k => rows.some(q => q.key === k && q.say === 'yes'), f1 = fit(b, run), sure = rows.filter(q => q.say === 'yes'), soft = rows.filter(q => q.say === 'maybe').length;
  const best = f1 === 'no' ? 'home' : on('snow') || on('wind') ? 'line' : on('temp') ? 'early' : 'same'; if (best === 'home' && !sure.length || best === 'same' && (f1 !== 'good' || soft) || soft > 1) return null; const due = b.forecast.day?.[1] ?? 0; if ((due >= 4 || b.forecast.warm) && best !== 'home' && best !== 'line') return null;   // a big day on its way is a reason of its own, so it may only point the same way
  const off = rows[0].got > e.snow[1] || rows[0].got < e.snow[0] - 1 || b.rain || Math.abs(b.obs.air[1] - e.wind.mph) >= 15 && b.obs.air[1] >= 18; return { run, b, day: b.day, issued: f.issued, texts: f.periods.slice(0, 2), rows, best, off, due };
}
// Five mornings, each on its own run where it can be. Two of five leave the plan alone, and in one of those the forecast was off in a way that changes nothing
export function deal(runs, days, day, nws, r = Math.random, skip = () => false) {
  if (!runs.length) return null; const bag = [...mix(days.filter(d => !skip(d)), r), ...mix(days.filter(skip), r)], out = [], had = new Set(), used = new Set(), top = {}; let quiet = 0;
  for (const want of mix(['same', 'same', 'line', 'home', r() < 0.6 ? 'early' : r() < 0.5 ? 'home' : 'line'], r)) {
    let q = null, spare = null; for (const loose of [false, true]) { for (const [n, d] of bag.entries()) { if (had.has(d)) continue; const ids = mix(runs.filter(c => loose || !used.has(c.id)), r).slice(0, 3); for (const run of ids) { const c = round(run, day(d), nws[shift(d, -1)]); if (!c) continue; if (c.best !== want) { if (n > 60) spare ||= c; continue; } const main = c.rows.find(v => v.say === 'yes')?.key || ''; if (want === 'same' && c.off !== !quiet || main && top[main] > 1) { spare = c; continue; } q = c; break; } if (q) break; } if (q) break; }
    if (!(q ||= spare)) return null; const main = q.rows.find(v => v.say === 'yes')?.key || ''; if (main) top[main] = (top[main] || 0) + 1; if (q.best === 'same') quiet++; had.add(q.day); used.add(q.run.id); out.push(q);
  } return out;
}
const NAMES = { snow: 'the snow', wind: 'the wind up high', temp: 'the warm night' };
// Two points for the right change with the right reason. Home always earns a point: nobody was hurt by it. Another change than the one it called for earns one, if the reason was right. Changing for nothing, or going on past a reason, earns none
export function judge(q, plan, why = '') {
  const sure = q.rows.filter(v => v.say === 'yes'), r = q.rows.find(v => v.key === why), real = r?.say === 'yes', must = q.best !== 'same', points = plan === q.best ? !must || real ? 2 : 1 : plan === 'home' ? 1 : plan === 'same' || !must || q.best === 'home' ? 0 : real ? 1 : 0;
  const less = must && (plan === 'same' || q.best === 'home' && plan !== 'home'), more = !must && plan !== 'same', names = sure.map(v => NAMES[v.key]), one = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  const does = { line: `Pick ${sure.some(v => v.key === 'snow') ? 'something gentler than 30°, with nothing steep above it' : 'a run that faces another way'}.`, early: 'Be off the steep parts sooner, before the day warms them up.', home: 'That is too much for this run today.' }[q.best];
  const title = points === 2 ? { same: q.off ? 'It missed, and it did not matter' : 'It got this one right', line: 'New facts, new line', early: 'Beat the warm-up', home: 'Home for pancakes' }[q.best] : less ? "That plan was for yesterday's forecast" : more ? plan === 'home' ? 'More careful than you had to be' : 'Nothing here asked for that' : points ? plan === q.best ? 'Right call, for another reason' : 'Good reason, other answer' : 'Close, but not that';
  return { points, plan, best: q.best, less, more, blind: must && !real && plan !== 'same', wind: sure.some(v => v.key === 'wind') && why !== 'wind' && sure.length === 1 || why === 'wind' && r.say === 'no', good: points === 2 ? true : points ? null : false, title, text: must ? `What counted: ${one}. ${does}` : q.off ? 'What you found is not what it said, but none of it touches this run. Keep looking on the way up.' : 'What you found is what you planned for. Keep looking on the way up.' };
}
export const facts = q => `${facing(q.run.faces) ? `Faces mostly ${facing(q.run.faces)}. ` : ''}${pc(q.run.over30)} of it is 30° or steeper.`;
export const level = q => `The game's own estimate that morning: ${q.b.danger.name}.${q.due >= 4 ? ` That day's forecast had up to ${q.due} in. more on the way, too.` : ''}`;
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), n = f => all.filter(f).length, less = n(v => v.less), more = n(v => v.more), blind = n(v => v.blind), top = Math.max(less, more, blind);
  const tip = !top ? 'You checked the plan against the morning in front of you.' : less === top ? 'When the snow or the wind beats the forecast, the plan built on it is out of date.' : more === top ? 'Not every miss matters. Ask what it does to this slope before you change anything.' : 'Name the one thing that changed your mind. If you can not, look again.';
  return { sum, good: sum >= 8 ? true : sum < 4 ? false : null, title: sum >= 8 ? 'You trust your own eyes' : sum >= 4 ? 'Halfway out the car door' : 'Still reading the old forecast', text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${all.length * 2}. ${tip}` };
}
