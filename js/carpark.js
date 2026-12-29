// Talk in the car: four people, one plan and five minutes at the trailhead on a real past morning. Pick who to ask and how, then settle on a plan everyone says yes to out loud. Pure.
// Judged on whether you found the worry and used it, never on luck or how the day turned out. The people are made up, and the page must say so. Nobody is ever mocked for speaking up, and no plan may read as safe.
import { COMPASS } from './days.js';
import { facing, loadedShare } from './runs.js';
import { clock } from './tour.js';
import { climb } from './overnight.js';
import { fit } from './week.js';
export const ROUNDS = 4, FULL = ROUNDS * 2, KEEP = 60, ASKS = 2, DRIVE = 1.5;
const NAMES = ['Dot', 'Mags', 'Olly', 'June', 'Fitz', 'Bea', 'Wren', 'Hank', 'Lou', 'Sunny', 'Gus', 'Ida'], mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, pick = (a, r) => a[Math.floor(r() * a.length)], pc = v => `${Math.round(v * 10) * 10}%`;
// What each kind of person says before anyone asks: with something on their mind, and without. The first kind always has a small tell in it
const SAY = {
  keen: { on: ['So excited! Three hours of sleep, but so excited!', 'Yes! Running on no sleep and two coffees. Yes!'], off: ['This is going to be the best day ever!', "Let's go let's go let's go!"] },
  quiet: { on: ['Sure. If everybody else wants to.', "I mean, it's probably fine.", 'No, no. You all go ahead and decide.'], off: ['Count me in. Just not awake yet.', "I'm in. My coffee isn't.", 'Good with me. I like this run.'] },
  saw: { on: ['I was up here yesterday. We turned around early.', "Yesterday? Yeah, I was here. We didn't get far."], off: ['I was up here yesterday. Great sandwiches.', 'I was here yesterday too. Parking was a mess.'] },
  clock: { on: [], off: [] },
};
// The three ways to ask. Only one of them leaves room for an answer
export const ASK = { open: "What's on your mind about today?", push: "You're good, right?", scale: 'Everyone else is in. You too?' };
const SHUT = { keen: ['So good!', 'Always!'], quiet: ['Yeah. Fine.', 'Mm-hm.'], saw: ['Yep, all good.', 'Sure.'], clock: ['Yep, as long as we keep an eye on the time.', 'I am. The clock is the clock, though.'] };
export const PLANS = { go: 'Go as planned', gentle: 'Same day, gentler slope', short: 'Same slope, turn around sooner', home: 'Call it off' };
// Every worry: which plans would settle it, why, and how its owner says no
export const WORRIES = {
  wind: { fix: ['gentle', 'home'], name: 'the wind side' }, snow: { fix: ['gentle', 'home'], name: 'the new weight' }, sign: { fix: ['gentle', 'home'], name: 'the cracks from yesterday' }, legs: { fix: ['short', 'home'], name: 'no sleep' }, time: { fix: ['short', 'home'], name: 'the clock' }, none: { fix: ['go', 'gentle', 'short', 'home'], name: '' },
};
// What could honestly be said about this morning on this run. The wind and the snow are real, the rest is made up
function could(run, b) {
  const mph = b.windBy === 'forecast' ? b.windMph ?? 0 : b.obs?.air?.[1] ?? 0, load = loadedShare(run.faces, b.windFrom), out = ['legs', 'time'], due = b.forecast?.day?.[1] ?? 0;
  if (b.windBy !== 'guess' && mph >= 15 && load >= 0.5 && b.new72 >= 3) out.push('wind'); if (b.new24 >= 5 || due >= 5) out.push('snow'); if (b.new72 >= 3) out.push('sign'); return out;
}
// A morning that asks for more than the plan gives, or for none of these. Null when it is no fair question: the talk is about the plan, not about going out in anything at all
export function round(run, b, kind, r = Math.random) {
  if (!b || b.rain || !b.forecast || fit(b, run) === 'no' || kind !== 'none' && !could(run, b).includes(kind)) return null;
  // With nothing on anyone's mind, and with a worry about the clock or sleep, the snow itself must give no reason
  if (['none', 'legs', 'time'].includes(kind) && (fit(b, run) !== 'good' || could(run, b).length > 2)) return null;
  const up = climb(run), leave = 8, car = leave + up + 1, need = kind === 'time' ? car - 0.5 : car + 1.5, due = b.forecast.day?.[1] ?? 0, side = COMPASS[Math.round((b.windFrom + 180) / 45) % 8], from = COMPASS[Math.round(b.windFrom / 45) % 8], load = loadedShare(run.faces, b.windFrom), when = clock(need + DRIVE), face = facing(run.faces);
  const holder = { wind: 'quiet', snow: 'quiet', sign: 'saw', legs: r() < 0.55 ? 'keen' : 'quiet', time: 'clock', none: '' }[kind], names = mix(NAMES, r), told = {
    wind: `The wind is out of the ${from}, and it loads the ${side} side. About ${pc(load)} of this run faces that way. I didn't want to be the one to say it.`,
    snow: `${b.new24 >= 5 ? `There's ${Math.round(b.new24)} inches more than yesterday morning` : `They're calling for up to ${due} inches today`}, and we picked this run before we knew that. It feels like a lot at once.`,
    sign: 'The snow cracked out ahead of my skis, on a slope that faces the same way as this one. So we went home.',
    legs: holder === 'keen' ? "Honestly? I've barely slept. I can start, but I don't think I have the whole climb in me." : "I hardly slept. I said yes because everyone else did. I'm not sure I can do the whole climb.",
    time: `I have to be home by ${when}, and it's an hour and a half to drive. So I need to be back here by ${clock(need)}.`,
  };
  const calm = { keen: ['Nothing! I slept nine hours and read the forecast twice.', "Just happy. If you all want to turn around, I'm happy with that too."], quiet: ["Nothing, really. I looked at the map last night and I like the plan. I'm just slow before nine.", 'All good. I would tell you.'], saw: ['Honestly, nothing. No cracks, no whumpfs. We were on the other side of the road, though.', "We only went as far as the picnic. I didn't see much snow, so don't count me as news."], clock: [`Home by ${when}, and it's an hour and a half to drive. Back here by ${clock(need)} is plenty.`] };
  const people = mix(['keen', 'quiet', 'saw', 'clock'], r).map((k, i) => ({ kind: k, who: names[i], on: k === holder, line: k === 'clock' ? `I have to be home by ${when}, just so you know.` : pick(SAY[k][k === holder ? 'on' : 'off'], r), open: k === holder ? told[kind] : pick(calm[k], r), shut: pick(SHUT[k], r) }));
  return { run, b, day: b.day, kind, holder, people, leave, up, car, need, face };
}
export function deal(runs, days, day, r = Math.random, skip = () => false) {
  const ids = mix(runs, r), bag = [...mix(days.filter(d => !skip(d)), r), ...mix(days.filter(skip), r)], out = [], had = new Set(); if (!ids.length) return null;
  // One about the snow or the wind, one from yesterday, one about people or the clock, and one that could be anything, nothing included
  for (const kinds of mix([['wind', 'snow'], ['sign'], ['legs', 'time'], ['none', 'none', 'legs', 'time', 'wind']], r)) {
    let q = null; for (const kind of mix(kinds, r)) { if (out.some(c => c.kind === kind)) continue; const left = ids.filter(id => !out.some(c => c.run === id)), from = left.length ? left : ids; for (const [n, d] of bag.entries()) { if (had.has(d)) continue; if (q = round(from[n % from.length], day(d), kind, r)) break; } if (q) break; }
    if (!q) return null; had.add(q.day); out.push(q);
  } return out;
}
// The plan on the table, and the morning, as everyone in the car knows them
export function facts(q) {
  const { b, run } = q, mph = b.windBy === 'forecast' ? b.windMph : b.obs?.air?.[1], due = b.forecast.day?.[1] ?? 0; return [`Faces mostly ${q.face}. Leave at ${clock(q.leave)}, up in about ${q.up} ${q.up === 1 ? 'hour' : 'hours'}, back at the car by ${clock(q.car)}.`, `${b.new24 >= 1 ? `${Math.round(b.new24)} in. new since yesterday` : 'No new snow since yesterday'}, ${due ? `up to ${due} in. today` : 'none on the way'}.${b.windBy === 'guess' ? '' : ` Wind: ${COMPASS[Math.round(b.windFrom / 45) % 8]}${mph > 5 ? `, ${mph} mph` : ', light'}.`}`];
}
// Asking someone: what they say back
export const answer = (p, how) => (how === 'open' ? p.open : p.shut);
// Did anyone get to say it? A worry about the clock is half said already, so it counts once the plan's own times are held against it
export const heard = (q, asked) => (q.kind === 'none' ? asked.some(a => a.how === 'open') : asked.some(a => a.how === 'open' && q.people[a.at].on));
const YES = { go: { keen: 'Yes!', quiet: "Yes. I'm in.", saw: 'Yes from me.', clock: 'Yes.' }, gentle: { keen: 'Yes! Turns are turns.', quiet: 'Yes. I like that.', saw: 'Yes. Good.', clock: 'Yes. Suits me.' }, short: { keen: 'Yes! Lunch!', quiet: 'Yes. That works.', saw: 'Yes from me.', clock: 'Yes. Thank you.' }, home: { keen: 'Yes. Pancakes?', quiet: 'Yes. Another day.', saw: 'Yes. It will be there.', clock: "Yes. I'll be early for once." } };
const NO = { wind: "No, sorry. That's still the side the wind loads.", snow: "No. It's still all that new snow over the same slope.", sign: "No. That's the slope that cracked.", legs: 'I want to say yes. I can\'t do that climb today.', time: "No. I'd be late, and I'd be rushing you all down." };
const settled = (q, plan) => WORRIES[q.kind].fix.includes(plan);
// Everyone says it out loud. The one with the worry says no when the plan doesn't answer it
export const goRound = (q, plan) => q.people.map(p => (p.on && !settled(q, plan) ? { ok: false, say: NO[q.kind] } : { ok: true, say: YES[plan][p.kind] }));
// A point for getting it said and a point for a plan that answers it. Calling it off always answers it
export function judge(q, asked, plan) {
  const found = heard(q, asked), ok = settled(q, plan), points = (found ? 1 : 0) + (ok ? 1 : 0), h = q.people.find(p => p.on), shut = asked.filter(a => a.how !== 'open').length, calm = q.kind === 'none';
  const title = calm ? found ? 'You asked, and it was fine' : 'Fine, as it happens' : points === 2 ? 'Everyone said yes, and meant it' : ok ? 'Right plan, unsaid worry' : found ? plan === 'go' ? 'You heard it, and went anyway' : 'A change, but not the one it needed' : 'Somebody was not sure';
  const text = calm ? found ? `Nobody was holding anything back.${plan === 'go' ? '' : ' Asking less of the day is always allowed.'} Asking is still worth the minute.` : 'Nobody was holding anything back, but you only know that now. Leave room for an answer next time.'
    : points === 2 ? `${h.who} had something to say, you made room for it, and the plan changed.` : ok ? `Your plan happened to answer it. ${h.who} still drove up here with something nobody asked about.` : found ? `${h.who} told you about ${WORRIES[q.kind].name}. One no is enough to change a plan.` : `${h.who} had a worry about ${WORRIES[q.kind].name}. ${asked.some(a => q.people[a.at].on) ? 'You asked, but the question only had room for a yes.' : 'Nobody asked.'}`;
  return { points, found, ok, shut, kind: q.kind, ask: !found, hear: !ok, good: points === 2 ? true : points ? null : false, title, text, tell: calm ? '' : q.holder === 'clock' ? `The clue: the plan has you back at ${clock(q.car)}, and it's an hour and a half home.` : `The clue: "${h.line}"` };
}
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), n = f => all.filter(f).length, shut = n(v => v.shut && v.ask), missed = n(v => v.ask), went = n(v => !v.ok && v.found);
  const tip = went && went >= missed ? 'When somebody says no, that is the answer. The plan changes, not the person.' : shut && shut >= missed / 2 ? '"You\'re good, right?" has one answer. Ask what is on their mind, then wait.' : missed ? 'Listen for the small stuff: a "probably", an "if everybody wants to".' : 'You asked the quiet one, and you waited for the answer.';
  return { sum, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'Good company' : sum >= FULL * 0.4 ? 'Getting there, together' : 'Loudest voice wins', text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${FULL}. ${tip}` };
}
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isInteger(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${Math.max(...a)} out of ${FULL}.` : '');
// Four small faces, told apart by hat and jacket
const LOOK = { keen: ['#d8432a', '#f4c430', '#e9b48c'], quiet: ['#34507a', '#9db4da', '#c98d62'], saw: ['#3f7d4e', '#f07a1c', '#f1c7a3'], clock: ['#7a4fb5', '#f5f1e6', '#8d5a3b'] };
export function head(kind) {
  const [coat, hat, skin] = LOOK[kind], mouth = { keen: 'M31 53q9 11 18 0z', quiet: 'M34 56h12', saw: 'M33 54q7 5 14 0', clock: 'M34 55q6 3 12 0' }[kind], top = { keen: '<circle cx="40" cy="7" r="6" fill="#fff"/>', quiet: '', saw: '<path d="M40 14l-6-10h12z" fill="#fff"/>', clock: '<path d="M62 34h13" stroke-width="7"/>' }[kind];
  return `<svg viewBox="0 0 80 84" width="58" height="61" aria-hidden="true"><g stroke="#14202e" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M10 82c0-18 12-24 30-24s30 6 30 24z" fill="${coat}"/><circle cx="40" cy="42" r="21" fill="${skin}"/><path d="M17 36c0-34 46-34 46 0z" fill="${hat}"/>${top}<path d="${kind === 'quiet' ? 'M30 47h5M45 47h5' : 'M32 45v2M48 45v2'}" fill="none"/><path d="${mouth}" fill="${kind === 'keen' ? '#fff' : 'none'}"/></g></svg>`;
}
