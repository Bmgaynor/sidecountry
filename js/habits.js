// What you tend to miss: every field note in the season log added up. Pure, from the log alone.
// The signs in it are the ones the game made up, so this is practice, never a measure of real skill, and the page must say so.
import { SIGNS, SURE, NONE } from './fieldnote.js';
const KINDS = Object.keys(SIGNS), SIDE = ['both', 'near', 'missed'], some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
// What the log keeps of one note: the signs the game had, the ones you wrote, the wind side, how sure, and whether it all fit
export const keep = (got, n, end) => ({ had: got.signs.map(s => s.kind), wrote: n.signs.filter(s => s !== NONE), side: end.rows.at(-1).mark, sure: n.sure, right: end.good === true });
// A log can come from a backup file, so anything odd is left out
const kinds = a => (Array.isArray(a) ? KINDS.filter(k => a.includes(k)) : null);
export function clean(log) {
  return (Array.isArray(log) ? log : []).map(e => e?.fn).filter(f => f && kinds(f.had) && kinds(f.wrote) && SIDE.includes(f.side) && Object.hasOwn(SURE, f.sure) && typeof f.right === 'boolean').map(f => ({ ...f, had: kinds(f.had), wrote: kinds(f.wrote) }));
}
const ADVICE = {
  hollow: 'Next climb, listen for a hollow, drummy sound underfoot. It can mean a firm layer sitting on a weak one.',
  crack: 'Next climb, watch the snow around your ski tips. Cracks running out from them mean a slab is ready to break.',
  whumpf: 'Next time the snow drops under you with a whumpf, stop and write it down. That was a weak layer giving way.',
  slide: 'If snow moved because of you, it goes in the note, however small it was. It is the loudest sign there is.',
  snow: 'At your first stop, check how much new snow there is against the forecast. More than expected changes the plan.',
};
export const ENOUGH = 3;
export function habits(log) {
  const all = clean(log), n = all.length; if (!n) return null;
  const signs = KINDS.map(k => { const had = all.filter(f => f.had.includes(k)), got = had.filter(f => f.wrote.includes(k)).length; return { kind: k, name: SIGNS[k], had: had.length, got, extra: all.filter(f => f.wrote.includes(k) && !f.had.includes(k)).length }; }).filter(s => s.had || s.extra).sort((a, b) => (b.had - b.got) - (a.had - a.got) || b.had - a.had);
  const had = signs.reduce((a, s) => a + s.had, 0), got = signs.reduce((a, s) => a + s.got, 0), extra = signs.reduce((a, s) => a + s.extra, 0), side = Object.fromEntries(SIDE.map(k => [k, all.filter(f => f.side === k).length])), sure = Object.fromEntries(Object.keys(SURE).map(k => { const q = all.filter(f => f.sure === k); return [k, [q.filter(f => f.right).length, q.length]]; }));
  const worst = signs.find(s => s.had - s.got >= 2 && s.got <= s.had / 2), [ok, said] = sure.sure;
  const tip = n < ENOUGH ? `Write ${some(ENOUGH - n, 'more note')} and the game will say what stands out.` : worst ? ADVICE[worst.kind] : side.missed >= 2 && side.missed * 3 >= n ? 'Before you leave the car, say out loud which way the wind blew and which side it loaded. The snow ends up on the far side.' : said >= 2 && ok * 2 <= said ? 'When you feel sure, look for one thing that would prove you wrong before you write it down.' : extra >= 3 && extra > got ? 'Write what you saw, not what you expected. Several signs in your notes were ones the game never gave you.' : got < had ? 'No one habit stands out. Keep writing them down, small signs too.' : 'Nothing stands out. Keep writing them down, quiet days too.';
  const text = [had ? `You wrote down ${got} of the ${some(had, 'sign')} the game gave you.` : 'The game has not given you a sign to catch yet.', `The loaded side was right in ${side.both} of ${some(n, 'note')}${side.near ? `, and close in ${side.near}` : ''}.`, said ? `When you wrote "sure", the note held up ${ok} of ${some(said, 'time')}.` : ''].filter(Boolean).join(' ');
  return { n, signs, had, got, extra, side, sure, tip, text, early: n < ENOUGH };
}
