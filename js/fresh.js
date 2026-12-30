// Somewhere you haven't been: one past morning that fills a gap in your season log, for the start screen. Pure.
// Chosen from the runs and the kind of morning alone. The danger never comes into it, and the card says so: a filter would give the estimate away to anyone who calls it first.
import { COMPASS } from './days.js';
export const LEAST = 3;   // days out before there is a gap worth pointing at
const MAIN = 0.3, SOME = 0.2;   // how much of a run has to face a way: to go there for it, and to count as having been
export const DAYS = {
  storm: ['a storm day', "New snow hasn't settled, and you can't see far. The map does more of the work."],
  grey: ['a flat light day', 'Rolls and drops disappear when nothing throws a shadow, so know your line before you are in it.'],
  wet: ['a wet, gray day', 'Rain changes the snow by the hour, and the low cloud hides the slope above you.'],
  clear: ['a clear day', 'Blue sky makes it easy to feel sure. The wind side is still there.'],
  corn: ['a corn day', 'Timing is the whole plan. Too early is ice, too late is slush.'],
};
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); return (h ^ h >>> 13) >>> 0; };
const top = (list, salt) => list.reduce((a, b) => (a === null || hash(salt + b) > hash(salt + a) ? b : a), null);
// The days you really went up the hill. Staying home says nothing about a slope
const out = log => (Array.isArray(log) ? log : []).filter(e => e && typeof e.day === 'string' && typeof e.line === 'string' && ['road', 'turned', 'caught', 'buried'].includes(e.how));
// What is missing. `runs` is [{ id, faces, mountain }], `kinds` the kind of each morning by date
export function gaps(log, runs, kinds) {
  const went = out(log), by = Object.fromEntries(runs.map(r => [r.id, r])), been = new Set(went.map(e => e.line)), sides = new Set(), hills = new Set(), had = new Set(went.map(e => kinds[e.day]).filter(Boolean));
  for (const id of been) { const r = by[id]; if (!r) continue; hills.add(r.mountain); r.faces.forEach((v, i) => { if (v >= SOME) sides.add(i); }); }
  const side = []; for (const r of runs) r.faces.forEach((v, i) => { if (v >= MAIN && !sides.has(i) && !side.includes(i)) side.push(i); });
  return { days: went.length, side, hill: [...new Set(runs.map(r => r.mountain))].filter(m => !hills.has(m)), kind: Object.keys(DAYS).filter(k => !had.has(k) && Object.values(kinds).includes(k)) };
}
// One morning for a date: the same all day, until you have been. `seen` holds mornings you already know something about. Null when there is no gap, or too short a log
export function pick(date, log, runs, kinds, seen = []) {
  const g = gaps(log, runs, kinds), went = out(log), what = top(['side', 'hill', 'kind'].filter(k => g[k].length), `${date}|w|`); if (g.days < LEAST || !what) return null;
  const old = new Set([...seen, ...went.map(e => e.day)]), free = Object.keys(kinds).filter(d => !old.has(d)), gap = what === 'side' ? COMPASS[+top(g.side, `${date}|g|`)] : top(g[what], `${date}|g|`), been = new Set(went.map(e => e.line));
  // A new kind of day goes with a run you know, so only one thing is new
  const lines = runs.filter(r => (what === 'side' ? r.faces[COMPASS.indexOf(gap)] >= MAIN : what === 'hill' ? r.mountain === gap : been.has(r.id))).map(r => r.id), known = free.filter(d => !g.kind.includes(kinds[d])), days = what === 'kind' ? free.filter(d => kinds[d] === gap) : known.length ? known : free;
  const line = top(lines, `${date}|l|`), day = top(days, `${date}|d|`); return line && day ? { what, gap, line, day } : null;
}
// The words. `name` is the run, `when` the date as people write it, `hill` the mountain's name and its one line
export function say(q, name, when, hill = ['', '']) {
  const kind = DAYS[q.gap]; const [title, why] = q.what === 'side' ? [`You haven't been on a ${q.gap}-facing slope`, "Sun and wind treat every side differently, so what you've learned on the others won't all carry over."] : q.what === 'hill' ? [`You haven't been to ${hill[0]}`, hill[1]] : [`You haven't been out on ${kind[0]}`, kind[1]];
  return { title, text: why, where: `${name}, ${when}.`, note: "Picked for what's new, not for how dangerous it is. Read the morning first. Staying home counts." };
}
