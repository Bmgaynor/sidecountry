// Three questions on the drive home: when were we closest to trouble, what surprised us, what would we do again. Pure.
// Every answer to pick from is something that really happened in your day. Robin answers from the same list, never from where the slab really was, and never blames luck or thanks it.
// Null when someone was caught or buried. A day that went well may never read as proof the plan was good, and nothing here may call a slope safe.
import { FT } from './plan.js';
export const MOST = 4, NONE = 'none';
const LEAST = 100, feet = n => `${n.toLocaleString('en-US')} ft`, low = s => s[0].toLowerCase() + s.slice(1);
// What can have happened. `near` is how close to trouble it was; `text` is how it reads on a button, on the map and in the log, so it says neither "we" nor "you"
export const CLOSE = {
  slide: { near: 6, text: () => 'When the snow let go', why: "Snow that moves because of us is the loudest sign there is." },
  whumpf: { near: 5, text: () => 'The whumpf', why: 'That was a weak layer giving way under our feet.' },
  crack: { near: 5, text: () => 'Cracks shooting out from the skis', why: 'Cracks like that mean a slab that is ready to break.' },
  down: { near: 4, text: n => `Skiing ${feet(n)} on or under suspect slopes`, why: "It was fine today, and we can't take credit for that part." },
  up: { near: 4, text: n => `Climbing ${feet(n)} on or under suspect slopes`, why: 'Going up is slow, so we were under it for a long time.' },
  hollow: { near: 3, text: () => 'Crossing the slope that sounded hollow', why: 'A hollow sound can be a firm layer sitting on a weak one.' },
  late: { near: 2.5, text: () => 'Going past the turnaround time', why: 'The top was close, and we let the clock slide.' },
  dark: { near: 2.5, text: () => 'Getting back after dark', why: 'Small problems get big by headlamp.' },
  skip: { near: 2, text: n => (n > 1 ? `Skiing past ${n} planned stops` : 'Skiing past a planned stop'), why: 'For that stretch, nobody was watching anybody.' },
  fall: { near: 1.5, text: n => (n > 1 ? `Falling ${n === 2 ? 'twice' : `${n} times`}` : 'Falling'), why: 'A fall in the wrong place is a long way from help.' },
};
export const SHOCK = {
  slide: ['The snow letting go', "Me too. I'd like to work out what we missed before it did."], whumpf: ['The whumpf', 'You feel that one in your stomach. It meant something, too.'], crack: ['The cracks', "They're easy to miss when you're looking at the view."],
  hollow: ['The hollow sound', 'I almost talked over it. Good that one of us was listening.'], snow: ['More snow than anyone forecast', 'When the day changes, the plan is allowed to change with it. Right there, not at the car.'],
  worse: ['The danger going up after the brief', "The brief is a morning's best guess. The day gets the last word."], long: [n => `The climb taking ${n} minutes longer than the guess`, 'Next time we plan with the slower number.'], fall: ['Falling', 'It happens. Slower would have been fine with me.'],
};
export const AGAIN = {
  turned: ['Turning around', 'That was the hard one, with the top still up there.'], ontime: ['Keeping to the turnaround time', 'Picked at the car, kept near the top. That is the whole trick.'], stops: ['Stopping where we planned', 'I liked knowing where you would be.'], talked: ['Talking before dropping in', 'It takes a minute. Then nobody has to guess.'],
  clear: ['Keeping off what the map called suspect', "The map can be wrong, but it's where I'd start too."], line: ['Sticking to the line on the map', 'You said where you would go, so I knew where to look.'], note: ['Leaving a note at home', 'Somebody knew when to start worrying. That counts.'],
};
const NOTHING = { close: 'Nothing that stood out', shock: 'Not much', again: 'Plan it again from the start' };
const QUIET = { shock: 'Quiet days are good for practicing the dull parts.', again: "Better to know that now than at the top of the next one." };
export const ASK = { close: 'When were we closest to trouble?', shock: 'What surprised you?', again: 'And what would you do again?' }, ORDER = Object.keys(ASK);
const TABLE = { close: CLOSE, shock: SHOCK, again: AGAIN }, own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export function textOf(q, { k, n }) { if (k === NONE) return NOTHING[q]; const e = TABLE[q][k], t = q === 'close' ? e.text : e[0]; return typeof t === 'function' ? t(n) : t; }
// From plain facts about the day to what there is to pick from. Distances come in metres
export function moments({ how, signs = [], down = 0, up = 0, skipped = 0, falls = 0, late = false, dark = false, worse = false, long = 0, kept = false, ontime = false, talked = false, line = false, note = false }) {
  if (how !== 'road' && how !== 'turned') return null; const ft = m => Math.round(m * FT / 50) * 50, close = [], shock = [], again = [], has = k => signs.includes(k);
  for (const k of ['slide', 'whumpf', 'crack', 'hollow']) if (has(k)) { close.push({ k, n: 0 }); shock.push({ k, n: 0 }); }
  for (const [k, n] of [['down', ft(down)], ['up', ft(up)]]) if (n >= LEAST) close.push({ k, n }); if (late) close.push({ k: 'late', n: 0 }); if (dark) close.push({ k: 'dark', n: 0 }); if (skipped) close.push({ k: 'skip', n: skipped }); if (falls) close.push({ k: 'fall', n: falls });
  if (has('snow')) shock.push({ k: 'snow', n: 0 }); if (worse) shock.push({ k: 'worse', n: 0 }); if (long >= 15) shock.push({ k: 'long', n: Math.round(long / 5) * 5 }); if (falls) shock.push({ k: 'fall', n: 0 });
  for (const [k, on] of [['turned', how === 'turned'], ['ontime', ontime && how !== 'turned'], ['stops', kept], ['talked', talked], ['clear', how === 'road' && ft(down) + ft(up) === 0], ['line', line], ['note', note]]) if (on) again.push({ k, n: 0 });
  // The closest calls stay when there are more than fit. The list itself is mixed, so its order gives nothing away
  const top = close.map((m, i) => ({ m, i, near: CLOSE[m.k].near + Math.min(0.9, m.n / 2000) })).sort((a, b) => b.near - a.near || a.i - b.i), keep = new Set(top.slice(0, MOST).map(o => o.m)), mixed = close.filter(m => keep.has(m)).sort((a, b) => (a.k < b.k ? -1 : 1));
  const end = a => [...a.slice(0, MOST), { k: NONE, n: 0 }]; return { close: end(mixed), shock: end(shock), again: end(again), top: top[0]?.m || null };
}
// What Robin says to your answer
export function reply(day, q, pick) {
  if (q !== 'close') return pick.k === NONE ? QUIET[q] : TABLE[q][pick.k][1]; const top = day.top;
  if (!top) return "Me neither. That can be good choices or good luck, and from in here they look the same.";
  if (pick.k === top.k) return `Same. ${CLOSE[top.k].why}`; const mine = `${low(textOf('close', top))}. ${CLOSE[top.k].why}`;
  return pick.k === NONE ? `Hm. I keep thinking about one thing: ${mine}` : `Fair. The one on my mind is another: ${mine}`;
}
export function endSay(day, said) {
  const same = day.top && said.close.k === day.top.k, luck = "Getting home says the day ended well. It doesn't say the plan was good.";
  return { good: same ? true : null, title: same ? 'You two saw the same day' : day.top ? 'Two people, two answers' : 'A quiet drive', text: `${same ? 'When you both name the same moment, that is where the next plan starts.' : day.top ? "That's why you ask. One of you usually saw something the other didn't." : 'Nothing stood out to either of you. Ask anyway, every time.'} ${luck}` };
}
// What the log keeps. It can come from a backup file, so anything odd is nothing at all
export const keep = said => Object.fromEntries(ORDER.map(q => [q, [said[q].k, said[q].n]]));
export function clean(o) {
  if (!o || typeof o !== 'object') return null; const out = {};
  for (const q of ORDER) { const a = own(o, q) && o[q]; if (!Array.isArray(a) || a.length !== 2 || a[0] !== NONE && !own(TABLE[q], a[0]) || !Number.isInteger(a[1]) || a[1] < 0 || a[1] > 30000) return null; out[q] = { k: a[0], n: a[1] }; } return out;
}
// Your newest answers about a run, for the plan map. Days in the log are in the order you played them
export function last(log, line) { const e = (Array.isArray(log) ? log : []).findLast(e => e?.line === line && (e.how === 'road' || e.how === 'turned') && clean(e.home)); return e ? { day: e.day, ...clean(e.home) } : null; }
export const card = h => ({ close: `Closest to trouble: ${low(textOf('close', h.close))}.`, again: h.again.k === NONE ? "You said you'd plan it again from the start." : `Worth doing again: ${low(textOf('again', h.again))}.` });
export const logText = h => `Closest to trouble: ${low(textOf('close', h.close))}`;
