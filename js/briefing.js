// Give the morning talk: a real past morning, seven true lines, and three breaths to say what matters on this run. The one that decides the day goes first. Pure.
// Every line is a real reading or a fact about the run, except the start time, which is made up, and the page must say so. Marked on the brief, the run and the clock only, never on how the day turned out. No talk may read as safe.
import { COMPASS } from './days.js';
import { loadedShare } from './runs.js';
import { downHours, rise, set as sunset } from './daylight.js';
import { clock } from './tour.js';
import { climb } from './overnight.js';
import { fit } from './week.js';
export const ROUNDS = 5, FULL = ROUNDS * 2, KEEP = 60, SAY = 3, LINES = 7, CLOSE = 12, STARTS = [7, 11, 8, 10, 12];   // things this close in weight could both open the talk
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, pc = v => `${Math.round(v * 10) * 10}%`, inch = n => `${Math.round(n)} ${Math.round(n) === 1 ? 'inch' : 'inches'}`, side = deg => COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8], half = h => Math.round(h * 2) / 2, hours = h => `${h} ${h === 1 ? 'hour' : 'hours'}`;
const speed = b => (b.windBy === 'forecast' ? b.windMph : b.obs?.air?.[1]) ?? null;
// `w` is how much it weighs on the day. `ask` is what somebody in the group says when you leave it out
const line = (key, say, w, text, why, ask = '') => ({ key, say, w, text, why, ask });
// Everything true you could say this morning. `leave` is the made-up start
export function lines(run, b, leave) {
  const out = [], mph = speed(b), load = loadedShare(run.faces, b.windFrom), due = b.forecast.day?.[1] ?? 0, n = b.new24, temp = b.obs.temp, up = climb(run), car = leave + up + 0.25 + downHours(run.dropFt * 0.3048, run.walk), down = sunset(b.day), lee = side(b.windFrom + 180), share = load >= 0.95 ? 'all' : `about ${pc(load)}`;
  if (b.rain) out.push(line('rain', 'yes', 100, 'It likely rained on this snow yesterday.', 'Rain adds weight and weakens what is under it, on every side of the mountain.', "Didn't it rain yesterday? What did that do to the snow?"));
  else out.push(n >= 4 ? line('snow', 'yes', n >= 8 ? 92 : 70, `${inch(n)} of new snow since yesterday morning.`, 'New weight that has had no time to settle. It counts on any slope over 30°.', 'How much of this snow is new?') : line('snow', n >= 2 ? 'maybe' : 'no', 0, n >= 1 ? `${inch(n)} of new snow since yesterday morning.` : 'No new snow since yesterday morning.', n >= 2 ? 'Worth a mention. On its own it is not much.' : 'Nothing new to hold up, so nothing to change.'));
  out.push(due >= 4 ? line('due', 'yes', due >= 8 ? 88 : 66, `Up to ${inch(due)} more in the forecast today.`, 'The slope at noon is not the one you left the car for.', 'Is it going to snow while we are up there?') : line('due', due >= 2 ? 'maybe' : 'no', 0, due ? `Up to ${inch(due)} more in the forecast today.` : 'No snow to speak of in the forecast today.', due >= 2 ? 'Something to keep an eye on, not something to plan around.' : 'It changes the view more than the snow.'));
  { const text = mph < 8 ? 'The wind is light.' : `The wind is out of the ${side(b.windFrom)}, up to ${mph} mph.`; out.push(mph >= 15 && load >= 0.5 && (b.new72 >= 3 || due >= 4) ? line('wind', 'yes', mph >= 25 ? 96 : 84, text, `It loads the ${lee} side, and ${share} of this run faces that way.`, 'Which way is the wind blowing, and is that our side?')
    : mph >= 12 && load >= 0.25 ? line('wind', 'maybe', 0, text, b.new72 < 3 ? 'It blows toward your side, but there is little loose snow to move.' : `Some of this run faces the ${lee} side, where it leaves its snow. Worth a mention.`) : line('wind', 'no', 0, text, mph < 12 ? 'Not enough to move much snow.' : `It loads the ${lee} side. This run mostly faces somewhere else.`)); }
  if (temp >= 33) out.push(line('temp', 'yes', 76, `It was still ${Math.round(temp)}° at the pass at 5 AM, above freezing.`, 'Wet snow that did not freeze is weak, and it is there on every side.', 'Did it freeze last night?')); else out.push(line('temp', temp > 30 ? 'maybe' : 'no', 0, `It was ${Math.round(temp)}° at the pass at 5 AM.`, temp > 30 ? 'Right around freezing. Check what the snow does under your boots.' : 'Cold, like most winter mornings. Bring the warm gloves, and move on.'));
  if (b.new72 >= 12 && n < b.new72 * 0.6) out.push(line('storm', 'yes', 62, `${inch(b.new72)} of snow in the last three days.`, 'A lot of weight in a short time. It can take days to settle.', 'How much has it snowed this week?'));
  // Where it could go wrong: said every morning there is a reason to, however little of the run it is
  const heavy = out.some(v => v.say === 'yes'); if (run.over30 >= 0.1) out.push(line('steep', heavy ? 'yes' : 'maybe', 45, `About ${pc(run.over30)} of this run is 30° or steeper.`, heavy ? `${run.over30 >= 0.5 ? 'Steep enough to slide, on a morning with a reason to.' : 'That is where a slide would start this morning.'} Everyone should know where that ground is.` : 'True every day. Point it out on the map when you get there.', 'Where are the steep parts?'));
  const dark = car > down - 1, start = `We leave at ${clock(leave)}. It's about ${hours(up)} up, and the sun sets at ${clock(Math.round(down * 12) / 12)}.`; out.push(line('clock', dark ? 'yes' : 'no', car > down ? 86 : 72, start, dark ? `That puts you back at the car around ${clock(half(car))}. Say what time you turn around, wherever you are.` : `Back at the car around ${clock(half(car))}, with daylight to spare.`, 'When do we turn around?'));
  // True, and no use to anyone this morning
  const east = b.obs.new?.east, spare = [line('depth', 'no', 0, `There are ${inch(b.depth)} of snow on the ground at the pass.`, 'A good number for a postcard. It says nothing about how the snow is holding together.'), line('high', 'no', 0, `The high at the pass yesterday was ${b.hi}°.`, 'Yesterday, down at the road. It asks nothing of you today.'), line('rise', 'no', 0, `The sun came up at ${clock(Math.round(rise(b.day) * 12) / 12)}.`, 'It did, and everyone saw it.'), line('drop', 'no', 0, `The run drops ${Math.round(run.dropFt / 50) * 50} feet.`, 'Nice to know. Nobody will do anything different because of it.')]; if (b.hi > 34) spare.splice(1, 1);
  if (east >= 3 && east > n + 1) spare.push(line('east', 'no', 0, `Fish Lake, off to the east, got ${inch(east)}.`, 'That is another valley. What fell here is what counts.')); return { all: out, spare };
}
// One morning, or null when there aren't three things worth saying. A morning that is too much for the run is no talk at all: it's a different plan
export function round(run, b, leave = 8, r = Math.random) {
  if (!b || !b.forecast || b.windBy === 'guess' || speed(b) == null || b.obs?.temp == null || fit(b, run) === 'no') return null;
  const { all, spare } = lines(run, b, leave), yes = all.filter(v => v.say === 'yes').sort((p, q) => q.w - p.w); if (yes.length < SAY) return null;
  // More than three that count: the lightest ones are fine to say, and fine to leave
  const want = yes.slice(0, SAY), more = yes.slice(SAY).map(v => ({ ...v, say: 'maybe', why: `${v.why} The other three weigh more.` })), maybe = [...more, ...mix(all.filter(v => v.say === 'maybe'), r)].slice(0, 1), no = mix([...mix(all.filter(v => v.say === 'no'), r).slice(0, 3), ...mix(spare, r)].slice(0, LINES - SAY - maybe.length), r);
  return { run, b, day: b.day, leave, lead: want[0].key, opens: want.filter(v => want[0].w - v.w <= CLOSE).map(v => v.key), want: want.map(v => v.key), lines: mix([...want, ...maybe, ...no], r) };
}
// Five mornings that open on different things. `day(d)` gives a brief or null
export function deal(runs, days, day, r = Math.random, skip = () => false) {
  const ids = mix(runs, r), bag = [...mix(days.filter(d => !skip(d)), r), ...mix(days.filter(skip), r)], out = [], had = new Set(), top = {}; if (!ids.length) return null;
  for (let i = 0; i < ROUNDS; i++) {
    const seen = {}, left = ids.map(run => [run, out.filter(q => q.run === run).length]).sort((p, q) => p[1] - q[1]).map(v => v[0]); let q = null, spare = null;
    for (const [n, d] of bag.entries()) { if (had.has(d)) continue; for (const run of left.slice(0, 5)) { const c = round(run, day(d), STARTS[(n + i) % STARTS.length], r); if (!c) continue; spare ||= c; if (!top[c.lead] || i > 3 && top[c.lead] < 2) { q = c; break; } } if (q) break; }
    if (!(q ||= spare)) return null; top[q.lead] = (top[q.lead] || 0) + 1; had.add(q.day); out.push(q);
  } return out;
}
export const NAMES = { rain: 'the rain', snow: 'the new snow', due: 'the snow on its way', wind: 'the wind', temp: 'the warm night', storm: 'three days of snow', steep: 'the steep part', clock: 'the clock' }, list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`), up1 = s => s[0].toUpperCase() + s.slice(1);
// `mine` is what you said, in order. A point for three that matter, with room for one that could go either way, and a point for the opener
export function judge(q, mine) {
  const of = k => q.lines.find(v => v.key === k), hit = q.want.filter(k => mine.includes(k)), left = q.want.filter(k => !mine.includes(k)), over = mine.filter(k => of(k).say === 'no'), full = !over.length && hit.length >= SAY - 1, led = q.opens.includes(mine[0]), points = (full ? 1 : 0) + (led ? 1 : 0), first = NAMES[q.lead], why = of(q.lead).why;
  const title = points === 2 ? 'They heard what matters' : led ? 'Good opener, then it wandered' : full ? 'All there, back to front' : hit.length ? 'Some of it got through' : 'Lovely talk. About what?';
  const open = q.opens.length > 1 ? `${up1(list(q.opens.map(k => NAMES[k])))} could each open this one.` : `${up1(first)} decides this day, so it goes first. ${why}`;
  const rest = left.filter(k => !q.opens.includes(k) && k !== q.lead).map(k => NAMES[k]), text = points === 2 ? open : led ? left.length ? `You opened with the right thing. Then ${list(left.map(k => NAMES[k]))} never came up.` : 'You opened with the right thing.' : full ? `Right things to say. ${open}` : `${open}${rest.length ? ` ${up1(list(rest))} ${rest.length > 1 ? 'were' : 'was'} left out too.` : ''}`;
  // Whoever is listening asks for the heaviest thing you never said
  return { points, full, led, hit: hit.length, over: over.length, left, wind: left.includes('wind'), lead: !led, ask: left.length ? of(left[0]).ask : led ? 'Got it. Anything changes up there, we all say so.' : 'Wait, go back. Which of those is the big one?', good: points === 2 ? true : points ? null : false, title, text };
}
// How it could have sounded
export const model = q => q.want.map(k => { const v = q.lines.find(l => l.key === k); return { key: k, text: v.text }; });
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), n = f => all.filter(f).length, lead = n(v => v.lead), over = n(v => v.over), wind = n(v => v.wind), top = Math.max(lead, over, wind);
  const tip = !top ? 'Short, and the big thing first. People remember that.' : over === top ? 'Before you say a line, ask what anyone would do differently because of it. If nothing, skip it.' : wind === top ? 'Hold the wind against the way your run faces. If it lands on your side, say so.' : 'Open with the thing that could change the plan. By the third line, somebody is doing up a boot.';
  return { sum, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'Short and to the point' : sum >= FULL * 0.4 ? 'Mostly listening' : 'Somebody is on their phone', text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${FULL}. ${tip}` };
}
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isInteger(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${Math.max(...a)} out of ${FULL}.` : '');
