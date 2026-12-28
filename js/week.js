// One run, one week: seven real mornings in a row, and you may ski it once. Pure.
// Each morning is judged on what its brief and the run could show before 7 AM. How a day turned out is told at the end, never scored.
import { shift } from './days.js';
import { loadedShare, weigh, RATING } from './runs.js';
export const LONG = 7, KEEP = 200, FIT = { good: 'Good match', care: 'Careful plan', no: 'Too much' };
const LOADED = 0.5, RANK = { good: 0, care: 1, no: 2 }, wd = d => new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z')), pc = v => `${Math.round(v * 10) * 10}%`;
const list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
export const days = start => Array.from({ length: LONG }, (_, i) => shift(start, i));
// How one morning suits the run, in line with the brief's own rule. The brief asks for care on serious terrain even when it's Low, but that is as good as such a run gets, so here it counts as a match
export function fit(b, run) {
  const w = weigh(b.danger.level, run.rating), load = loadedShare(run.faces, b.windFrom); if (w === 'no') return 'no';
  return b.danger.level < 2 || b.danger.level === 2 && load < LOADED && run.rating !== 'complex' ? 'good' : 'care';
}
export function why(b, run) {
  const load = loadedShare(run.faces, b.windFrom), side = b.danger.level < 2 ? '' : load >= 0.1 ? `, and about ${pc(load)} of it faces the loaded side` : ', though it faces away from the loaded side'; return `${RATING[run.rating]} terrain on a ${b.danger.name} morning${side}.${b.danger.level < 2 && run.rating === 'complex' ? ' That is as good as serious terrain gets, and it still wants a careful plan.' : ''}`;
}
// Seven days that make a fair question: the mornings differ. About one week in six has no good answer. `day` reads one, `r` is 0 to 1
export function deal(all, day, run, r = Math.random, skip = () => false) {
  const have = new Set(all), starts = all.filter(d => days(d).every(q => have.has(q))), clear = starts.filter(d => !days(d).some(skip)), from = clear.length > 10 ? clear : starts, dry = r() < 1 / 6; let spare = null; if (!from.length) return null;
  for (let i = 0; i < 200; i++) {
    const s = from[Math.floor(r() * from.length)], f = days(s).map(d => fit(day(d), run)), good = f.filter(q => q === 'good').length; if (new Set(f).size < 2) continue;
    if (dry ? !good : good >= 1 && good <= 3 && (f[0] !== 'good' || r() < 0.25)) return s; spare ||= s;
  }
  return spare || from[0];
}
// `at` is the morning you went, 0 to 6, or null when you let all seven go
export function judge(briefs, run, at) {
  const f = briefs.map(b => fit(b, run)), name = i => wd(briefs[i].day), of = k => f.map((q, i) => [q, i]).filter(([q]) => q === k).map(([, i]) => i), good = of('good'), first = at == null ? null : why(briefs[at], run);
  if (at == null) return good.length ? { good: null, title: good.length > 1 ? 'You let some good ones go' : 'You let a good one go', text: `${list(good.map(name))} ${good.length > 1 ? 'were good matches' : 'was a good match'} for this run. Waiting never hurt anyone, and saying yes is allowed too.` }
    : { good: true, title: 'Seven mornings, no thanks', text: `None of these was a good match for this run. ${of('no').length > 3 ? 'Some weeks are like that. Pick something mellower and come back.' : 'A careful plan might have gone on some of them. Nobody owes a mountain a visit.'}` };
  const before = good.filter(i => i < at), after = good.filter(i => i > at), calm = f.map((q, i) => [q, i]).find(([q]) => q === 'care');
  if (f[at] === 'no') return { good: false, title: 'Too much for that morning', text: `${first} That's more than the day could carry.${before.length ? ` You had already passed on ${name(before[0])}, which was a good match.` : at === LONG - 1 ? " Running out of week doesn't make the last morning any safer." : after.length ? ` ${name(after[0])} was a good match. You couldn't know it was coming, but you could see ${name(at)} for what it was.` : calm ? ` ${name(calm[1])} asked for care, but it was the calmer morning.` : " No better morning came that week, and that still doesn't make this one good."}` };
  if (f[at] === 'good') return { good: true, title: at && f.slice(0, at).some(q => q !== 'good') ? 'Worth the wait' : 'Good pick', text: `${first} ${before.length ? `${name(before[0])} would have gone too, and there's no harm in being choosy.` : at ? `You passed on ${at === 1 ? 'one morning' : `${at} mornings`} that asked for more. That's patience.` : 'Sometimes the first morning is the one.'}` };
  return before.length ? { good: false, title: 'You passed on a better one', text: `${first} It could go with a careful plan. But ${name(before[0])} was a good match, and you let it by.` }
    : after.length ? { good: null, title: 'A day or two early', text: `${first} It could go with a careful plan. ${name(after[0])} turned into a better match. You couldn't know that, but on a morning like this one, waiting costs little.` }
    : { good: true, title: 'The best of a hard week', text: `${first} It could go with a careful plan, and no better morning came.` };
}
// What is kept: the week you are in the middle of, and one mark for each week finished
export function parse(s, lines, all) {
  let o = null; try { o = JSON.parse(s); } catch { /* nothing yet */ } const have = new Set(all), n = o?.now, ok = n && lines.includes(n.line) && typeof n.start === 'string' && have.has(n.start) && days(n.start).every(d => have.has(d)) && Number.isInteger(n.at) && n.at >= 0 && n.at < LONG;
  return { now: ok ? { line: n.line, start: n.start, at: n.at } : null, done: Array.isArray(o?.done) ? o.done.filter(v => v === 0 || v === 1).slice(-KEEP) : [] };
}
export const finish = (q, good) => ({ now: null, done: [...q.done, good === true ? 1 : 0].slice(-KEEP) });
export const tallyText = a => (a.length ? `A good call in ${a.reduce((s, v) => s + v, 0)} of ${a.length} ${a.length === 1 ? 'week' : 'weeks'}.` : '');
