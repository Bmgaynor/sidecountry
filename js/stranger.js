// Read a stranger's trip report: three made-up reports from the days before a real past morning, and which of their lines tell you something about today's run. Pure.
// Judged on the words, the map and the snow record up to that morning, never on how the day turned out. Every report is made up and the page must say so. No line may read as a reason to go.
import { COMPASS } from './days.js';
import { loadedSides } from './runs.js';
export const ROUNDS = 4, FULL = ROUNDS * 2, KEEP = 60, BURIED = 6, BACK = 4;   // inches since that cover the old surface, and days back a report can be from
const WHO = ['Moss', 'Biscuit', 'Two Socks', 'Gravy Dave', 'Aunt Pat', 'The Colonel', 'Snack Captain', 'Wet Glove', 'Kev', 'Big Linda', 'Toast', 'Uncle Skins', 'Pickle', 'Doctor Nap'];
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, pick = (a, r) => a[Math.floor(r() * a.length)], feet = n => `${(Math.round(n / 100) * 100).toLocaleString('en-US')} ft`, inch = n => `${Math.round(n)} in.`;
export const ago = n => (n === 1 ? 'Yesterday' : `${n} days ago`);
// The side a run mostly faces
export const side = run => run.faces.indexOf(Math.max(...run.faces));
const HEARSAY = [
  ['Totally stable. Sent it.', 'An opinion, with nothing to back it up. What did they see that made them think so?'],
  ['Best day of the season!!!', 'Good for them. A great day and a touchy slope can be the same day.'],
  ['There were ten tracks on it already, so we knew it was good.', 'Tracks show that people went. A slope can hold ten skiers and let go under the next one.'],
  ['My buddy has skied here for twenty years and he says it never slides.', "Someone else's confidence is not something they saw in the snow."],
  ['It felt solid to me.', 'A feeling. No test, no sign, nothing you could check.'],
  ['Everyone is overthinking the snow this week.', 'That tells you about the writer, not about the snow.'],
  ['We skied right down the middle and nothing happened.', 'Nothing happened to them. That says little about the next skier, or the next slope.'],
  ['You would be crazy to miss this one.', 'That is hurry, not information. The run will still be there next week.'],
].map(([text, why]) => ({ text, why, say: 'no', kind: 'hearsay' }));
const STORY = [
  ['The dog stole half my sandwich at the top.', 'Sad. Nothing in it about the snow.'], ['Parking was full by eight.', 'Handy for the drive. It says nothing about the slope.'], ['New skis are amazing, by the way.', 'Lovely. Nothing in it about the snow.'], ['Forgot my gloves, so I wore socks on my hands.', 'Resourceful. Nothing in it about the snow.'],
].map(([text, why]) => ({ text, why, say: 'no', kind: 'hearsay' }));
const CRUST = 'A crust on top that broke under every turn.', EASY = 'Soft, easy turns from top to bottom.', yes = (text, why) => ({ text, why, say: 'yes', kind: 'proof' }), no = (text, why) => ({ text, why, say: 'no', kind: 'match' }), maybe = (text, why) => ({ text, why, say: 'maybe', kind: '' });
// The snow record between a report and this morning. `past(n)` is the brief n days before, or null. The brief of the day after a report covers what fell on the day itself
export function record(b, past, n) {
  const briefs = [b, ...Array.from({ length: n }, (_, i) => past(i + 1))]; if (briefs.some(q => !q)) return null; const after = briefs[n - 1], that = briefs[n], days = briefs.slice(0, n);
  return { n, since: days.slice(0, -1).reduce((s, q) => s + q.new24, 0), hot: Math.max(...days.map(q => q.hi)), rain: days.some(q => q.rain), fell: after.new24, new72: after.new72, hi: after.hi, wind: that.windBy === 'guess' ? null : that.windFrom, mph: that.windBy === 'forecast' ? that.windMph ?? 0 : 0 };
}
// What somebody could have seen on your side of the mountain that day, going by the record
function seen(run, k) {
  const at = side(run), out = [], when = k.n === 1 ? 'yesterday' : 'two days back', fresh = k.new72 >= 3; if (fresh) out.push(yes('Cracks shot out from my skis, longer than a car.', `Seen ${when}, on your side, at your height. Cracks that run mean a slab is there, ready to break.`), yes('Heard a deep whumpf, and the snow around me dropped.', `A whumpf is a buried layer giving way under you. Someone heard one ${when} on ground like yours.`));
  if (k.new72 >= 6) out.push(yes('A fresh slide had come down the next slope over, about knee deep.', `The plainest sign there is. A slope like yours slid, and it was ${when}.`));
  if (k.wind != null && k.mph >= 15 && loadedSides(k.wind).includes(at) && k.new72 >= 2) out.push(yes('Snow was blowing over the ridge and piling up on this side all day.', `That is slab being built, on the side you want to ski. It matches the wind on record.`));
  out.push(yes('Dug a hole. Loose, sugary snow under a crust, about two feet down.', 'A weak layer with a slab on top, on your side and at your height. Layers like that can last for weeks.')); return out;
}
// The other side of the mountain
function other(run, k) {
  const at = side(run), far = (at + 4) % 8, mine = COMPASS[at], out = []; if ([3, 4, 5].includes(far) && k.fell < 1) out.push(no('Sun crust, thick enough to stand on.', `The sun made that. Your run faces ${mine} and gets far less of it, so expect something else.`)); if ([7, 0, 1].includes(far)) out.push(no('Dry, cold snow in the shade, still soft.', `Shade kept it that way. Your run faces ${mine} and gets the sun.`));
  out.push(no(CRUST, `Sun and wind make crust on one side and not on another. The ${COMPASS[far]} side doesn't tell you about yours.`), no('Firm and fast all the way down.', `That is the ${COMPASS[far]} side. Sun and wind treat your side another way.`), no('Thin cover. I hit rocks the whole way.', `Thin on the ${COMPASS[far]} side says little about how deep it is on yours, or what is in it.`)); return { far, lines: out };
}
function clue(run, k, far) { return k.wind != null && k.mph >= 12 && loadedSides(k.wind).includes(side(run)) && !loadedSides(k.wind).includes(far) ? maybe('The wind had stripped it down to old, hard snow.', 'Not your slope. But that snow went somewhere, and going by the wind it went to your side.') : maybe('Old slide debris at the bottom of one gully.', 'Another side, so not your slope. Still, a slide anywhere is worth a question.'); }
// One morning and one run, with three reports. Null when the record can't carry a fair one. `past(n)` gives the brief n days before
export function round(run, b, past, r = Math.random) {
  const ks = [1, 2, 3, 4].map(n => record(b, past, n)), ok = k => k && k.hot <= 38 && !k.rain, near = [ks[0], ks[1]].filter(k => ok(k) && k.since < BURIED), old = [ks[2], ks[3]].filter(k => ok(k) && k.since >= BURIED); if (!near.length) return null;
  const k = pick(near, r), names = mix(WHO, r), at = side(run), low = run.topFt - run.dropFt, high = () => run.topFt - run.dropFt * (0.05 + r() * 0.45), place = (s, ft) => ({ side: s, ft: Math.round(ft / 100) * 100 }), pool = seen(run, k); if (pool.length < 2) return null; const signs = mix(pool, r).slice(0, 2);
  const wet = near.filter(q => q.hi >= 32 && q.fell >= 1), kinds = ['far', ...(wet.length ? ['low'] : []), ...(old.length ? ['old', 'old'] : [])], kind = pick(kinds, r);
  const good = { ...place(at, high()), n: k.n, since: k.since, lines: mix([...signs, pick([...STORY, ...HEARSAY, ...Array(kind === 'old' ? 0 : 5).fill(maybe(EASY, 'Lately, and on your side, so it may still be true. It tells you how the snow skis, not whether it holds.'))], r)], r) };
  // All opinion. Now and then there is one real sign in the middle of the bragging, and then it has a date and a place
  const talk = mix(HEARSAY.filter(h => !good.lines.includes(h)), r), nugget = r() < 0.45 && pool.filter(p => !signs.includes(p))[0], kb = pick(near, r), brag = nugget ? { ...place(at, high()), n: k.n, since: k.since, lines: mix([{ ...nugget, why: `${nugget.why} The writer shrugged it off. Don't.` }, talk[0], talk[1]], r) } : { ...(r() < 0.5 ? place(at, high()) : { side: null, ft: null }), n: r() < 0.5 ? null : kb.n, since: kb.since, lines: talk.slice(0, 3) };
  // And one that is real but not about your slope: the far side, far below, or under all the snow that fell since
  let off;
  if (kind === 'far') { const q = pick(near, r), o = other(run, q); off = { ...place(o.far, high()), n: q.n, since: q.since, lines: mix([...mix(o.lines, r).slice(0, 2), clue(run, q, o.far)], r) }; }
  else if (kind === 'low') { const q = pick(wet, r), ft = Math.max(2400, low - 1500), down = feet(low - ft); off = { ...place(at, ft), n: q.n, since: q.since, lines: mix([no('Slush over wet ground. My skins soaked right through.', `That was ${down} below the bottom of your run, where it is warmer. Up high it more likely fell as snow.`), no('Only a few inches on the ground, with bushes poking out.', `Down there, sure. Your run starts far above that and has a lot more snow under it.`), pick(STORY.filter(s => !good.lines.includes(s)), r)], r) }; }
  else { const q = pick(old, r), d = inch(q.since); off = { ...place(at, high()), n: q.n, since: q.since, lines: mix([no(EASY, `${q.n} days ago, sure. ${d} has landed since, so that surface is long gone.`), no('Tracked out by noon.', `${d} has fallen on those tracks since.`), yes(CRUST, `Old news on top is a layer underneath. That crust now sits under ${d} of newer snow.`)], r) }; }
  const reports = mix([{ ...good, what: 'good' }, { ...brag, what: 'talk' }, { ...off, what: kind }], r).map((q, i) => ({ ...q, who: names[i] })); let i = 0; for (const q of reports) q.lines = q.lines.map(l => ({ ...l, at: i++ })); return { run, day: b.day, b, reports, all: reports.flatMap(q => q.lines) };
}
// "Yesterday. Northeast side, 5,200 ft." What is missing is part of the drill
export const header = q => `${q.n ? ago(q.n) : 'No date'}. ${q.side == null ? 'No place given' : `${COMPASS[q.side][0].toUpperCase() + COMPASS[q.side].slice(1)} side, ${feet(q.ft)}`}.`;
// How old, which way it faced and how high, each against your run
export function checks(q, run) {
  const same = q.side != null && Math.min((q.side - side(run) + 8) % 8, (side(run) - q.side + 8) % 8) <= 1, low = q.ft != null && q.ft < run.topFt - run.dropFt - 300, buried = q.since >= BURIED;
  return [{ ok: !!q.n && !buried, text: !q.n ? 'No date' : buried ? `${inch(q.since)} since` : q.n === 1 ? 'A day old' : q.since >= 1 ? `Only ${inch(q.since)} since` : 'Nothing new since' }, { ok: same, text: q.side == null ? 'No side' : same ? 'Your side' : 'Other side' }, { ok: q.ft != null && !low, text: q.ft == null ? 'No height' : low ? 'Far below' : 'Your height' }];
}
// The run and the morning, the way you'd have them in your head
export function facts(run, b) { const s = COMPASS[side(run)], w = b.windBy === 'guess' ? '' : ` Wind from the ${COMPASS[Math.round(b.windFrom / 45) % 8]}${b.windMph > 5 ? `, up to ${b.windMph} mph` : ''}.`; return [`Faces mostly ${s}, ${feet(run.topFt - run.dropFt).slice(0, -3)} to ${feet(run.topFt)}.`, `${b.new24 >= 1 ? `${inch(b.new24)} of new snow since yesterday morning` : 'No new snow since yesterday morning'}, ${b.new72 >= 1 ? `${inch(b.new72)} in three days` : 'none in three days'}.${w}`]; }
// Mornings are drawn until each run has a fair one. `make(line, day)` is round() with everything filled in
export function deal(runs, days, make, r = Math.random, skip = () => false) {
  const ids = mix(runs, r), bag = mix(days.filter(d => !skip(d)), r).concat(mix(days.filter(skip), r)), out = [], had = new Set(); if (!ids.length) return null;
  for (let i = 0; i < ROUNDS; i++) { let q = null; for (const d of bag) { if (had.has(d)) continue; if (q = make(ids[i % ids.length], d)) { had.add(d); break; } } if (!q) return null; out.push(q); } return out;
}
export function judge(q, mine) {
  const on = l => mine.has(l.at), want = q.all.filter(l => l.say === 'yes'), hit = want.filter(on), over = q.all.filter(l => l.say === 'no' && on(l)), nos = q.all.filter(l => l.say === 'no').length, flood = over.length > 1 && over.length >= nos / 2, share = hit.length / want.length;
  const points = share === 1 && !over.length || share >= 0.6 && over.length + want.length - hit.length <= 1 ? 2 : share >= 0.5 && !flood ? 1 : 0, talk = over.filter(l => l.kind === 'hearsay').length, match = over.length - talk;
  return { points, hit: hit.length, of: want.length, over: over.length, talk, match, good: points === 2 ? true : points ? null : false, title: points === 2 ? 'You read between the lines' : !mine.size ? 'Nothing marked' : flood ? 'You believed most of it' : points ? 'Part of the story' : 'The useful part got past you', text: `${hit.length} of the ${want.length} lines that tell you something.${over.length ? ` ${over.length} that ${over.length === 1 ? "doesn't" : "don't"}.` : ' Nothing extra.'}` };
}
// Every line worth a word: what you missed, what you could have let go, what you had, and the ones that go either way
export function notes(q, mine) { const how = l => (l.say === 'yes' ? mine.has(l.at) ? 'hit' : 'missed' : l.say === 'no' ? mine.has(l.at) ? 'over' : '' : 'either'), rank = { missed: 0, over: 1, hit: 2, either: 3 }; return q.all.map(l => ({ how: how(l), line: l.text, why: l.why })).filter(n => n.how).sort((a, b) => rank[a.how] - rank[b.how]); }
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), n = f => all.reduce((s, v) => s + f(v), 0), lost = n(v => v.of - v.hit), talk = n(v => v.talk), match = n(v => v.match), top = Math.max(lost, talk, match);
  const tip = !top ? 'Somebody saw it, lately, on ground like yours. That is the whole test.' : lost === top ? 'Look for what somebody saw or heard: cracks, a whumpf, a slide, a layer. Sometimes it hides in the bragging.' : talk === top ? '"Stable" is an opinion. Ask what they saw.' : 'Check three things first: how old, which side, how high.';
  return { sum, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'Hard to fool' : sum >= FULL * 0.4 ? 'Getting choosy' : 'Easily impressed', text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${FULL}. ${tip}` };
}
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isInteger(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${Math.max(...a)} out of ${FULL}.` : '');
