// Season goals: a short list that pays for good calls, never for luck or for points. Pure.
// What is kept is only which marks were earned and on which day, so skiing a day again cannot undo one.
import { spot } from './plan.js';
export const GOALS = [
  { id: 'storm', name: 'Storm day in the timber', need: 1, text: 'Ski a storm day mostly under trees, with a good call and no slides.' },
  { id: 'corn', name: 'Corn, three ways', need: 3, text: 'Find good corn on slopes facing three different directions.' },
  { id: 'turned', name: 'Turned around, and right', need: 1, text: 'Turn around on the climb on a day that turns out dangerous.' },
  { id: 'home', name: 'Stayed home, and right', need: 1, text: 'Stay home on a day that turns out dangerous.' },
  { id: 'line', name: 'Did what you said', need: 1, text: 'Draw a line, then hold at least 80% of it, with a good call at the bottom.' },
  { id: 'round', name: 'All around the pass', need: 4, text: 'Make a good call on a run on each of the four mountains.' },
];
// What a finished run was like: the share of it under trees, and where its corn was, as [direction, metres]
export function tally(t, trail) {
  let wood = 0; const by = {}; for (let i = 1; i < trail.length; i++) {
    const p = trail[i], d = Math.hypot(p.x - trail[i - 1].x, p.z - trail[i - 1].z), s = spot(t, p.x, p.z); if (s.cover > 0.3) wood++; if (s.slope > 8 && t.snow?.(p.x, p.z) === 'corn') by[s.aspect] = (by[s.aspect] || 0) + d;
  }
  return { wood: trail.length > 1 ? wood / (trail.length - 1) : 0, corn: Object.entries(by).sort((a, b) => b[1] - a[1])[0] || null };
}
// The marks one day earns, as [goal, mark]. `first` is your first go at that day: after that you know how it turns out, so staying off it proves nothing.
export function earned({ how, good, slides = 0, level = 0, first = false, kind = '', wood = 0, corn = null, held = 0, mountain = '' }) {
  if (good !== true || slides) return []; if (how === 'home' || how === 'turned') return first && level >= 3 ? [[how, 'yes']] : []; if (how !== 'road') return [];
  return [kind === 'storm' && wood >= 0.5 && ['storm', 'yes'], corn && corn[1] >= 150 && ['corn', corn[0]], held >= 0.8 && ['line', 'yes'], mountain && ['round', mountain]].filter(Boolean);
}
const ok = v => typeof v === 'string' && /^[\w-]{1,24}\|\d{4}-\d\d-\d\d$/.test(v);
// { goal: { mark: 'run|day' } }, with anything odd left out: this can come from a backup file
export function parse(s) {
  let o = null; try { o = JSON.parse(s); } catch { /* nothing yet */ } const out = {};
  for (const g of GOALS) { const got = o?.[g.id] && typeof o[g.id] === 'object' ? Object.entries(o[g.id]).filter(([k, v]) => /^[a-z]{1,20}$/.test(k) && ok(v)).slice(0, 8) : []; if (got.length) out[g.id] = Object.fromEntries(got); } return out;
}
export const count = (have, g) => Math.min(g.need, Object.keys(have[g.id] || {}).length), done = (have, g) => count(have, g) >= g.need;
// Adds new marks and says which goals moved. A goal already finished stays as it is
export function award(have, marks, line, day) {
  const next = { ...have }, moved = []; for (const [id, k] of marks) { const g = GOALS.find(q => q.id === id); if (!g || done(next, g) || next[id]?.[k]) continue; next[id] = { ...next[id], [k]: `${line}|${day}` }; moved.push(g); } return { have: next, moved };
}
export const merge = (a, b) => { const o = {}; for (const g of GOALS) if (a[g.id] || b[g.id]) o[g.id] = { ...b[g.id], ...a[g.id] }; return o; };
