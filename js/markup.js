// Mark up the forecast: five real National Weather Service forecasts from past mornings. The player marks the lines that matter for avalanches. Pure.
// The text is shown exactly as it was issued. What matters is the game's own reading of that text and the snow already on the ground, never of how the day turned out.
export const ROUNDS = 5, KEEP = 200, BIG = 4, FRESH = 4;   // inches of new snow that count as a load, here and in the brief's own estimate, and inches in three days that leave something to blow around
const PASS = 4000, HIGH = 7000, ft = n => `${n.toLocaleString('en-US')} ft`;
// One period cut into lines you can tap. Put back together they are the text as issued, to the letter
export const lines = t => t.match(/.+?(?:\.(?=\s|$)|$)\s*/gs) || [];
const yes = (kind, why) => ({ say: 'yes', kind, why }), maybe = why => ({ say: 'maybe', kind: '', why }), no = why => ({ say: 'no', kind: '', why });
const top = s => Math.max(...[...s.matchAll(/\d+/g)].map(m => +m[0]), 0);
// Is snow or rain really on the way in this period, and not just a chance of it?
const coming = t => t.split(/\.|, then /).some(s => !/level|accumulation|amounts|isolated/i.test(s) && /\b(rain|snow|showers|sleet)\b/i.test(s.replace(/\ba (slight )?chance of .*/i, '')));
// What one line is worth. `all` is its period, `loose` is whether there is snow around for the wind to move
export function weigh(s, all, loose) {
  let m; const wet = coming(all);
  if (/ice accumulation/i.test(s)) return maybe('A thin crust of ice. It can matter weeks later, once new snow lies on top of it.');
  if (/accumulation/i.test(s)) {
    const n = /\d/.test(s) ? top(s) : /one inch/i.test(s) ? 1 : 0, total = /total/i.test(s); if (/^\s*(no|little or no) /i.test(s) || !n) return no('No new weight on the slopes from this.');
    if (total) return n >= 8 ? yes('load', `Up to ${n} inches in all. The snow under it has to carry the whole storm, not just today's part.`) : maybe('A running total. The lines beside it already say it.');
    return n >= BIG ? yes('load', `Up to ${n} inches of new snow. New snow is new weight, and it needs time to settle.`) : n > 1 ? maybe(`Up to ${n} inches. Not much by itself, but wind can pile it deeper.`) : no('An inch or less. Hardly any new weight.');
  }
  if (/rainfall amounts/i.test(s)) return /three|one inch|two inches/i.test(s) ? yes('load', 'An inch of water or more. Water is weight, whether it lands as rain or as snow.') : /half inch/i.test(s) && !/quarter/i.test(s) ? yes('load', 'Half an inch of water or more is a real load, as rain or as snow.') : maybe('Some water, but not a big load.');
  if (/may be heavy/i.test(s)) return yes('load', 'Snow or rain that lands fast loads a slope faster than it can settle.');
  if (m = s.match(/(freezing|snow) level (?:near|around|at|below|above)? ?(the surface|\d+)(?: feet)?(?:.*?(increasing|decreasing|rising|lowering|falling) to (\d+))?/i)) {
    const freeze = /freezing/i.test(m[1]), a = /surface/i.test(m[2]) ? 0 : +m[2], b = m[4] ? +m[4] : a, hot = Math.max(a, b); if (!freeze && !wet && hot < HIGH) return hot >= 5000 ? maybe('Mild, but nothing much is expected to fall.') : no('Low, and nothing much is expected to fall.');
    if (b - a >= 1000 && b >= 4500) return yes('warm', `It climbs from ${a ? ft(a) : 'the surface'} to ${ft(b)}. Snow that warms up fast gets weaker, and the pass is only at 4,061 ft.`);
    if (!freeze) return hot >= 5000 ? yes('warm', `The pass is at 4,061 ft, so this means rain on snow${b < a ? ' before it cools' : ' down low'}. Rain adds weight and takes strength away.`) : hot >= PASS ? maybe('Right around the pass. A small change turns snow to rain.') : no('Low enough for snow all the way down to the car.');
    return hot >= HIGH ? yes('warm', `Warm air, well above the tops, which are under 6,000 ft${b < a ? ', for part of the time' : ''}. Sunny slopes can thaw even when the pass stays cold.`) : hot >= 5000 ? maybe('Around the tops. Sunny slopes may soften, high shady ones may not.') : no('Low. The snow stays cold where you ski.');
  }
  if (/\bwind|gusts to|windy|breezy/i.test(s) && !/^\s*light wind( in the passes)?\.?\s*$/i.test(s)) {
    const g = +(s.match(/gusts (?:up )?to (\d+)/i)?.[1] || 0), w = top(s.replace(/gusts.*?\d+ mph/gi, '')), from = s.match(/\b(north|south|east|west)(?:east|west)?\b/i)?.[0].toLowerCase(), strong = w >= 15 || g >= 25; if (!w && !g) return maybe('Wind, but no numbers to go on.');
    if (!strong) return maybe(`${from ? 'It gives you a direction, but' : 'At the pass'} ${from ? "that's" : 'this is'} a gentle wind. Up on the ridge it may blow harder.`);
    return loose ? yes('wind', `Strong enough to move snow, and there is snow to move.${from ? ` From the ${from}, it loads slopes on the other side.` : ' Look for its direction, because snow piles up on the other side.'}`) : maybe('Strong enough to move snow, but there is little loose snow around to move.');
  }
  if (/light wind/i.test(s)) return no('Too light to move much snow.');
  if (/temperatures/i.test(s)) return /[45678]0s|(?:near|around|to) [4-8]\d|\b[4-8]\d\b/i.test(s) ? maybe('Warm at the pass. The freezing or snow level says the same thing with more use.') : no('Ordinary winter cold. The freezing or snow level tells you more.');
  if (/\blows?\b/i.test(s)) return /(3[3-9]|[4-6]\d)\b|(mid|upper) 30s|[4-6]0s/i.test(s) ? maybe('No real freeze overnight, so wet snow gets no chance to lock up.') : no('It freezes overnight. The freezing level tells you more.');
  if (/thunder/i.test(s)) return maybe('A good reason to be off a ridge, and heavy bursts can come with it.');
  if (/freezing rain/i.test(s)) return /chance/i.test(s) ? maybe('It leaves a slick crust, if it comes at all.') : yes('warm', 'Rain that freezes leaves a slick crust, and later snow can slide on it.');
  if (/\b(rain|snow|showers|sleet|precipitation)\b/i.test(s)) {
    if (!coming(s)) return /slight chance/i.test(s) && !/\ba chance/i.test(s) ? no('A slight chance of not very much.') : maybe('Only a chance. The amounts say whether it adds up.');
    return /\bsnow\b/i.test(s) ? maybe('Something is falling, but not how much. Look for inches and the snow level.') : maybe('It might be rain on snow. The snow level tells you how high it reaches.');
  }
  if (/fog/i.test(s)) return no('It makes finding your way harder. It does nothing to the snow.');
  if (/clear/i.test(s)) return maybe('A clear night lets the top of the snow freeze, even when the air is mild.');
  if (/sunny/i.test(s)) return maybe('Sun can soften steep slopes that face it, most of all in spring.');
  if (/cloudy/i.test(s)) return no('Clouds alone do nothing to the snow.');
  return maybe('This one could go either way.');
}
// One question: today and tonight as issued, every line weighed. `b` is the morning brief
export function sheet(b) {
  if (!b.forecast) return null; const loose = b.new72 >= FRESH || b.forecast.periods.slice(0, 2).some(([, t]) => lines(t).some(s => /snow accumulation/i.test(s) && top(s) >= BIG));
  const parts = b.forecast.periods.slice(0, 2).map(([name, t]) => ({ name, all: lines(t).map(text => ({ text, ...weigh(text, t, loose) })) })), all = parts.flatMap(p => p.all); return { day: b.day, issued: b.forecast.issued, parts, all, kinds: ['load', 'wind', 'warm'].filter(k => all.some(q => q.kind === k)) };
}
// A fair one has some of each, and fits on a phone
export const fair = q => { const n = k => q.all.filter(s => s.say === k).length; return n('yes') >= 2 && n('no') >= 2 && q.all.length <= 16; };
// Five mornings. Between them they have new weight, wind and warmth, where the winter allows it. `q` reads one
export function deal(days, q, r = Math.random, skip = () => false) {
  const got = [], had = new Set(), shuffled = a => { const c = [...a]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; }, bag = shuffled(days.filter(d => !skip(d))).concat(shuffled(days.filter(skip)));
  const take = want => { for (const d of bag) { if (had.has(d)) continue; const s = q(d); if (s && fair(s) && want(s)) { had.add(d); got.push(s); return; } } };
  for (const k of ['wind', 'warm', 'load']) take(s => s.kinds.includes(k)); while (got.length < ROUNDS) { const n = got.length; take(() => true); if (got.length === n) return null; } return shuffled(got);
}
// `mine` holds the places in `all` that were marked
export function judge(q, mine) {
  const yeses = q.all.map((s, i) => [s, i]).filter(([s]) => s.say === 'yes'), hit = yeses.filter(([, i]) => mine.has(i)), missed = yeses.filter(([, i]) => !mine.has(i)), over = q.all.filter((s, i) => s.say === 'no' && mine.has(i)), nos = q.all.filter(s => s.say === 'no').length;
  const share = hit.length / yeses.length, flood = over.length > 1 && over.length >= nos / 2, points = share === 1 && !over.length || share >= 0.75 && over.length <= 1 ? 2 : share >= 0.5 && !flood ? 1 : 0, kinds = [...new Set(missed.map(([s]) => s.kind))];
  const text = `${hit.length} of the ${yeses.length} lines that matter.${over.length ? ` ${over.length} you could have skipped.` : ' Nothing wasted.'}`;
  return { points, hit: hit.length, of: yeses.length, missed: kinds, skipped: missed.length, over: over.length, title: points === 2 ? 'You read it like a skier' : points ? 'Part of the story' : !mine.size ? 'Nothing marked' : flood ? 'Too much ink' : 'The big ones got past you', text };
}
// What the lines that matter say, each reason once, the ones you missed first
export function notes(q, mine) {
  const out = []; q.all.forEach((s, i) => { if (s.say !== 'yes' && !(s.say === 'no' && mine.has(i))) return; const how = s.say === 'no' ? 'over' : mine.has(i) ? 'hit' : 'missed', old = out.find(o => o.why === s.why && o.how === how); if (!old) out.push({ how, line: s.text.trim(), why: s.why }); });
  const rank = { missed: 0, over: 1, hit: 2 }; return out.sort((a, b) => rank[a.how] - rank[b.how]);
}
const LOOK = { load: 'how much new snow or water is coming', wind: 'wind of 15 mph or more, and gusts of 25', warm: 'a snow or freezing level that is high, or climbing' };
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), most = ROUNDS * 2, n = k => all.filter(v => v.missed.includes(k)).length, worst = Object.keys(LOOK).sort((a, b) => n(b) - n(a))[0], over = all.reduce((s, v) => s + v.over, 0);
  const tip = n(worst) >= 2 || n(worst) && over < 3 ? `Next time, look for ${LOOK[worst]}.` : over >= 3 ? 'You mark a lot. Sky, fog and small amounts can stay blank.' : 'You know which lines to read twice.';
  return { sum, good: sum >= 8 ? true : sum < 4 ? false : null, title: sum >= 8 ? 'A sharp pencil' : sum >= 4 ? 'You are getting the gist' : 'Forecasts bury the good part', text: `${sum} points out of ${most}. ${tip}` };
}
// Your sets, oldest first
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isInteger(v) && v >= 0 && v <= ROUNDS * 2).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${Math.max(...a)} out of ${ROUNDS * 2}.` : '');
