// Write down what you saw: a short field note at the end of a day, and the game's own list beside it. Pure.
// The signs are the ones the game made up for you that day, and the words must say so. Nothing is sent anywhere, and there is no note when someone was caught or buried.
import { COMPASS, compass } from './days.js';
import { loadedSides } from './runs.js';
import { climbNotes, noteText } from './weekend.js';
export const SIGNS = { crack: 'Cracks from my skis', hollow: 'A hollow sound', whumpf: 'A whumpf', slide: 'I set off a slide', snow: 'More snow than forecast' }, NONE = 'none';
export const SNOW = { deep: 'Deep and soft', fresh: 'A little fresh', old: 'Firm and old', frozen: 'Frozen hard', corn: 'Corn', wet: 'Wet and heavy' };
export const SURE = { sure: 'Sure', mostly: 'Fairly sure', guess: 'Guessing' };
export const offered = (t, how) => !!t.real && (how === 'road' || how === 'turned');
// Snow that a careful person could have called either way
const NEAR = [['deep', 'fresh'], ['fresh', 'old'], ['old', 'frozen'], ['corn', 'wet']], low = s => s[0].toLowerCase() + s.slice(1), list = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
export function snowOf(t, pts) {
  const b = t.dayInfo;
  if (t.corn && pts.length) { const n = { ice: 0, corn: 0, mush: 0 }; for (const p of pts) n[t.snow(p.x, p.z)]++; return { ice: 'frozen', corn: 'corn', mush: 'wet' }[Object.keys(n).reduce((a, k) => (n[k] > n[a] ? k : a))]; }
  return t.weather.wet || b.rain ? 'wet' : t.weather.deep >= 0.55 ? 'deep' : b.new72 >= 2 || t.weather.deep >= 0.2 ? 'fresh' : 'old';
}
// The game's own list. `met` and `samples` come from the climb, `felt` is what happened on the way down, as weekend.js notes
export function truth(t, { met = [], samples = [], felt = [], trail = [] } = {}) {
  const signs = []; for (const n of [...climbNotes(t, met, samples), ...felt]) if (SIGNS[n.kind] && !signs.some(s => s.kind === n.kind)) signs.push({ kind: n.kind, text: noteText(n) });
  return { signs, snow: snowOf(t, trail.length ? trail : samples), windFrom: t.dayInfo.windFrom, windBy: t.dayInfo.windBy, old: t.old ? t.old.windFrom : null, inches: t.dayInfo.new72, corn: !!t.corn, wet: !!t.weather.wet || t.dayInfo.rain };
}
export const ready = n => n.signs.length > 0 && !!n.snow && n.side != null && !!n.sure;
// Ticking a sign unticks "none", and the other way round
export const tick = (signs, k) => (signs.includes(k) ? signs.filter(s => s !== k) : k === NONE ? [NONE] : [...signs.filter(s => s !== NONE), k]);
export function compare(got, n) {
  const mine = n.signs.filter(s => s !== NONE), rows = [], has = k => got.signs.some(s => s.kind === k);
  for (const s of got.signs) rows.push({ what: SIGNS[s.kind], mark: mine.includes(s.kind) ? 'both' : 'missed', text: s.text });
  for (const k of mine) if (!has(k)) rows.push({ what: SIGNS[k], mark: 'extra', text: "Only in your note. The game didn't have one today." });
  if (!rows.length) rows.push({ what: 'No signs', mark: 'both', text: 'The game had none for you either. That says something about where you went, not about every slope.' });
  const okSnow = n.snow === got.snow, near = NEAR.some(p => p.includes(n.snow) && p.includes(got.snow)), why = got.corn ? 'from the overnight freeze and the hours of sun' : got.wet ? 'going by the rain and warm air' : got.inches >= 1 ? `with ${Math.round(got.inches)} in. new in three days` : 'with nothing new in three days';
  rows.push({ what: 'How the snow felt', mark: okSnow ? 'both' : near ? 'near' : 'missed', text: `You wrote "${low(SNOW[n.snow])}". The game had it as ${low(SNOW[got.snow])}, ${why}.` });
  const l = loadedSides(got.windFrom), was = got.old != null && loadedSides(got.old).includes(n.side), side = n.side === l[1] ? 'both' : l.includes(n.side) || was ? 'near' : 'missed';
  rows.push({ what: 'The loaded side', mark: side, text: `You wrote ${COMPASS[n.side]}. ${got.windBy === 'guess' ? 'The game assumed wind' : 'Wind'} from the ${compass(got.windFrom)} loads ${COMPASS[l[1]]}-facing slopes most.${was && !l.includes(n.side) ? ` Yesterday's wind loaded the ${COMPASS[n.side]} side, and some of that is still there.` : ''}` });
  const all = got.signs.length, caught = got.signs.filter(s => mine.includes(s.kind)).length, missed = all - caught, extra = mine.length - caught, lost = got.signs.filter(s => !mine.includes(s.kind)).map(s => low(SIGNS[s.kind])).map(s => s.replace('my skis', 'your skis').replace('i set', 'you set')), right = !missed && !extra && side !== 'missed' && (okSnow || near);
  const title = missed ? 'You walked past something' : extra ? 'More than the game had' : side === 'missed' ? 'Check the wind side' : all ? 'You caught it' : 'A quiet day, written down';
  const first = missed ? `Not in your note: ${list(lost)}. The ones we leave out are often the ones we didn't want to see.` : extra ? "Write what you saw, not what you expected to see. Someone else may plan around it." : side === 'missed' ? 'The snow piles up on the far side from the wind. Get that right and the rest of the plan gets easier.' : all ? `${all === 1 ? 'The one sign' : `All ${all} signs`} the day gave you ${all === 1 ? 'is' : 'are'} in your note.` : 'No signs is worth writing down too. It helps other people as much as a scary one.';
  const sure = right ? { sure: 'You were sure, and you had reason to be.', mostly: 'Fairly sure was fair.', guess: 'You called it a guess, and it was a good one.' } : { sure: 'You wrote "sure". That gap between sure and right is worth knowing about.', mostly: 'You left some room for doubt, and there was some.', guess: 'You called it a guess, which is the honest thing to write.' };
  return { good: right ? true : missed || side === 'missed' ? false : null, title, text: `${first}${!missed && !extra && side !== 'missed' && !right ? ' You and the game differ on how the snow felt.' : ''} ${sure[n.sure]}`, rows, log: `${all ? `${caught} of ${all} ${all === 1 ? 'sign' : 'signs'} caught` : extra ? 'signs the game never gave' : 'no signs, and none written'}, ${side === 'missed' ? 'wrong' : 'right'} wind side` };
}
