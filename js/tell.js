// A morning talk of your own: the three things you tell Robin before you go, picked from true lines about this morning and your plan.
// Robin brings one of them back up on the climb, and the end of the day says which ones you met and what nobody mentioned. Pure.
// From the brief, the run, your drawn plan and the wind side only, never from where the slab really is. It costs no time and no points.
// Nothing before the end may say which lines matter. The end card keeps the wind's direction and any surprise to itself, because the field note asks for those. Null when someone was caught or buried.
import { NAMES as TOLD, lines as morning } from './briefing.js';
import { late } from './daylight.js';
import { keep } from './leftout.js';
import { FT, spot } from './plan.js';
import { rng } from './terrain.js';
import { clock } from './tour.js';
export const MOST = 3, SHOWN = 7, AHEAD = 6, MET = 30;   // MET: metres on a kind of ground before it counts as part of your day
export const NAMES = { ...TOLD, up: 'the way up', down: 'our line down', corn: 'the freeze and the sun', depth: 'how deep it is', high: "yesterday's high", rise: 'the sunrise', drop: 'how far it drops', east: 'the snow at Fish Lake' };
const five = h => clock(Math.round(h * 12) / 12), feet = m => `${(Math.round(m * FT / 50) * 50).toLocaleString('en-US')} ft`, list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`), cap = s => s[0].toUpperCase() + s.slice(1);
const bad = s => s.exposed || s.suspect, steep = s => s.slope >= 30 && s.cover < 0.55;
const nameOf = l => (l.say === 'yes' ? NAMES[l.key] : { temp: 'the temperature', due: 'the forecast snow' }[l.key] || NAMES[l.key]);
// Seven true lines for this morning. `p` is { up, down, day, turn }: analyseUp(), analyse(), outing() and the time you'd turn around
export function talk(t, run, p) {
  const b = t.dayInfo, { all, spare } = morning(run, { ...b, forecast: b.forecast || {} }, 8), mph = b.windBy === 'forecast' ? b.windMph : b.obs?.air?.[1], own = [], o = p.day, drop = new Set(['clock']);
  if (b.windBy === 'guess' || mph == null) drop.add('wind'); if (b.obs?.temp == null || t.corn) drop.add('temp'); if (!b.forecast?.day) drop.add('due');
  own.push({ key: 'clock', say: late(o) || o.set - o.car < 1 ? 'yes' : 'maybe', w: late(o) ? 86 : 72, text: `Top about ${five(o.top)}, back at the car about ${five(o.car)}. Sunset is ${clock(o.set)}.${p.turn ? ` We turn around at ${clock(p.turn)}, wherever we are.` : ''}` });
  if (p.up.exposed >= MET) own.push({ key: 'up', say: 'yes', w: 81, text: `About ${feet(p.up.exposed)} of our way up is on or under suspect slopes.` });
  if (p.down.suspect >= MET) { own.push({ key: 'down', say: 'yes', w: 83, text: `About ${feet(p.down.suspect)} of our line down is on suspect slopes.` }); drop.add('steep'); }
  if (t.corn) own.push({ key: 'corn', say: 'yes', w: 78, text: 'It froze overnight and the sun is out. Hard snow first, then soft, then too soft.' });
  const have = [...own, ...all.filter(v => !drop.has(v.key))].map(({ key, say, w, text }) => ({ key, say, w, text })), yes = have.filter(v => v.say === 'yes').sort((x, y) => y.w - x.w).slice(0, 5), maybe = have.filter(v => v.say === 'maybe').sort((x, y) => y.w - x.w).slice(0, SHOWN - 1 - yes.length), no = [...have.filter(v => v.say === 'no'), ...spare.map(({ key, say, w, text }) => ({ key, say, w, text }))].slice(0, SHOWN - yes.length - maybe.length);
  // Always the same order for a morning and a run, and it gives nothing away
  const out = [...yes, ...maybe, ...no].sort((x, y) => (x.key < y.key ? -1 : 1)), r = rng((t.seed ^ 0x51f3a7) + +b.day.replaceAll('-', '')); for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out;
}
export const tick = (said, k) => (said.includes(k) ? said.filter(v => v !== k) : said.length < MOST ? [...said, k] : said);
export const reply = (all, said) => `Got it: ${list(all.filter(l => said.includes(l.key)).sort((x, y) => said.indexOf(x.key) - said.indexOf(y.key)).map(nameOf))}.`;
// The one Robin brings back up on the way, and where on the track: { key, at, text(climb) }. Heaviest first, from the map and the clock only. Null when none of it has a place on the climb
export function bring(all, said, c) {
  const S = c.S, first = f => { const i = S.findIndex(f); return i < 0 ? -1 : Math.max(2, i - AHEAD); }, snow = c.ev.find(e => !e.cross && !e.clock), at = f => Math.round(c.last * f);
  const say = {
    up: [first(bad), () => 'You said part of our way up is on or under suspect slopes. That starts just ahead.'], wind: [first(bad), () => 'You said the wind loads one side. The map has some of it just ahead.'], down: [at(0.88), () => "Nearly up. You said there's suspect ground on our line down. Show me where."],
    snow: [first(steep), () => 'You said new snow. It gets to 30° just ahead, so this is where it counts.'], storm: [first(steep), () => 'You said three days of snow. It gets to 30° just ahead, so this is where it counts.'], steep: [first(steep), () => 'You said to know where the steep part is. It gets to 30° just ahead.'],
    due: [snow ? Math.min(c.last - 2, snow.at + 3) : -1, () => "There's the snow you said was coming. Does it change the plan?"], rain: [at(0.3), () => "You said rain. That's under every slope here, so I'm not picking a favorite."], temp: [at(0.3), () => "You said it never froze. That's every slope up here, not just the sunny ones."],
    corn: [at(0.7), () => 'You said the sun has a say today. Are we still on time for it?'], clock: [at(0.6), q => `You said to watch the clock. It's ${q.time}. Are we still happy?`],
  };
  const v = all.filter(l => said.includes(l.key) && (l.say === 'yes' || l.key === 'clock' || l.key === 'steep') && say[l.key]?.[0] > 0 && say[l.key][0] < c.last).sort((x, y) => y.w - x.w)[0]; return v ? { key: v.key, at: say[v.key][0], text: say[v.key][1] } : null;
}
// Which of it you really met. `d` is { walked, trail, met, day, passed }: the track you climbed, the run you skied, the signs, the clock
export function met(t, d) {
  const down = d.trail.map(p => spot(t, p.x, p.z)), sum = (a, f, m) => a.filter(f).length * m, W = d.walked, gone = f => W.reduce((s, p, i) => s + (i && f(p) ? Math.hypot(p.x - W[i - 1].x, p.z - W[i - 1].z) : 0), 0), up = gone(bad), run = sum(down, s => s.suspect, 6), hard = gone(steep) + sum(down, steep, 6), out = {}, over = `You were on 30° ground or steeper for about ${feet(hard)}.`;
  if (up >= MET) out.up = `You climbed about ${feet(up)} on or under suspect slopes.`; if (run >= MET) out.down = `You skied about ${feet(run)} on suspect slopes.`; if (up + run >= MET) out.wind = `About ${feet(up + run)} of your day was on or under slopes the map called suspect.`;
  if (hard >= MET) out.snow = out.storm = out.steep = over; if (d.met.some(e => !e.cross)) out.due = 'It was coming down on the climb.'; if (d.walked.length > 9) out.rain = out.temp = 'It was under you all day, whichever way the slope faced.';
  if (d.passed != null) out.clock = d.passed ? 'Your own time came round, and you went on past it.' : 'Your own time came round, and you turned around.'; else if (d.trail.length && late(d.day)) out.clock = 'It was dark before you reached the car.'; else if (d.trail.length && d.day.set - d.day.car < 1) out.clock = 'You were back with less than an hour of light.';
  if (t.corn && d.trail.length) { const off = d.trail.filter(p => t.snow(p.x, p.z) !== 'corn').length / d.trail.length; if (off > 0.2) out.corn = `About ${Math.round(off * 10) * 10}% of your run was still hard, or already too soft.`; } return out;
}
// The end of the day. `good` is the day's own verdict. Null when you never had the talk, stayed home, or someone was caught or buried
export function card(t, told, d, how, good = null) {
  if (!told?.said.length || how !== 'road' && how !== 'turned') return null; const all = met(t, d), of = k => told.lines.find(v => v.key === k), got = Object.fromEntries(told.lines.filter(v => v.say !== 'no' && all[v.key]).map(v => [v.key, all[v.key]])), said = told.said.filter(of), yes = told.lines.filter(v => v.say === 'yes').sort((x, y) => y.w - x.w), top = yes.find(v => got[v.key]); if (!said.length) return null;
  const rows = said.map(k => ({ key: k, mark: got[k] ? 'met' : 'said', head: cap(nameOf(of(k))), text: got[k] ? `You said it, and it was there. ${got[k]}` : of(k).say === 'no' ? 'True, but it changed nothing out there.' : 'You said it. It never came up.' }));
  const left = yes.filter(v => !said.includes(v.key)), miss = left.filter(v => got[v.key]).slice(0, 2); for (const v of miss) rows.push({ key: v.key, mark: 'missed', head: cap(NAMES[v.key]), text: `Nobody mentioned it. ${got[v.key]}` });
  if (!miss.length && left.length) rows.push({ key: left[0].key, mark: 'missed', head: cap(NAMES[left[0].key]), text: 'Nobody mentioned it, and it never came up. On a morning like this one, say it anyway.' });
  const hit = said.filter(k => got[k]).length, led = top && said.includes(top.key), title = led ? 'You said it at the car' : miss.length ? 'Nobody mentioned it' : hit ? 'Some of it came up' : 'It never came up', half = good === false && !miss.length ? ' Saying it is half the job. The plan has to use it too.' : '';
  return { keep: keep(told.lines, said, Object.keys(got)), good: led && good !== false && !miss.length ? true : null, title, rows, text: `${led ? `${cap(NAMES[top.key])} mattered most out there, and ${NAME(said, top.key)}` : miss.length ? `${cap(NAMES[miss[0].key])} mattered out there, and it wasn't one of your three. Next time, ask what could change the plan.` : hit ? `You met ${hit === 1 ? 'one' : hit} of the things you talked about.` : 'What you talked about stayed away today. That is no reason to skip the talk.'}${half}` };
}
const NAME = (said, k) => (said[0] === k ? 'you said it first.' : 'Robin already knew about it.');
export const NOTE = "Real readings from that morning, and what the map says about your plan. It doesn't say the plan was a good one.";
