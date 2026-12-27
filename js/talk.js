// Robin has an opinion: on some days your partner wants a different line. Say yes, talk it over, or keep yours. Pure.
// What Robin says never tells you if the line is any good. The map does. Everything here comes from the map and the morning's wind side, never from where the slab really is.
// The pulls are the well-known ones from avalanche education: tracks, other parties, a closing window, familiar ground, and effort already spent.
import { FT, spot, walk } from './plan.js';
import { above } from './tour.js';
import { exposure } from './second.js';
export const PULLS = {
  tracks: { ask: 'Look, fresh tracks right down that side. It held for them. Shall we take it?', why: 'Tracks show it held for one person, once. They say nothing about the next turn.', name: 'the tracks' },
  crowd: { ask: 'There\'s a group heading up already. If we don\'t go now, it\'ll be skied out by noon. Take my line?', why: 'Another group on the hill doesn\'t mean they checked. A rush for fresh snow is a feeling, not a reason.', name: 'the other group' },
  last: { ask: 'It\'s our last day. I don\'t want to go home without skiing that. Take my line?', why: 'The last day pulls harder than any other. The snow doesn\'t know it\'s the last day.', name: 'the last day' },
  known: { ask: 'I\'ve skied that a dozen times and it\'s never moved. Take my line?', why: 'A dozen good days tell you about those dozen days. Today has its own wind and its own snow.', name: 'an old habit' },
  effort: { ask: 'I got up at four for this. Let\'s make it count. Take my line?', why: 'The early alarm is already spent, whichever line you ski.', name: 'the early start' },
  worry: { ask: 'I\'m not sure about our line. Could we take this one instead?', why: 'A worry doesn\'t need proof to be worth hearing. If one of you isn\'t happy, that is enough to change the plan.', name: 'a bad feeling' },
};
// Metres of extra suspect slope that make one line clearly worse than another, and enough of it on your own to worry a friend
export const GAP = 45, WORRY = 90;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const CELL = 20, ROW = 30;
// A way down for a taste in snow: 'steep' wants open pitches and does not look at the wind, 'clean' stays off anything suspect. `not` is a line to keep away from
export function route(t, taste, not = []) {
  const nx = Math.floor((t.half - 40) / CELL) * 2 + 1, ox = (nx - 1) / 2, nz = Math.floor((t.length - 40) / ROW), other = walk(not, 10), cost = [], from = [], at = (i, j) => ({ x: (i - ox) * CELL, z: 22 + j * ROW });
  for (let j = 0; j <= nz; j++) {
    const beside = other.filter(p => Math.abs(p.z - 22 - j * ROW) < ROW), row = [], back = [];
    for (let i = 0; i < nx; i++) {
      const p = at(i, j), s = spot(t, p.x, p.z), bad = s.suspect || above(t, p.x, p.z, 90).exposed, close = beside.some(q => Math.abs(q.x - p.x) < 50);
      const c = (s.slope > 48 ? 12 : 0) + s.cover * 3 + (close ? 2 : 0) + (taste === 'clean' ? bad ? 14 : 0 : -Math.max(0, Math.min(s.slope, 42) - 24) * 0.25);
      let best = j ? 1e9 : i === ox ? 0 : 1e9, b = -1; if (j) for (let k = -2; k <= 2; k++) { const v = cost[j - 1][i + k]; if (v != null && v + Math.abs(k) * 0.8 < best) { best = v + Math.abs(k) * 0.8; b = i + k; } }
      row.push(best + c); back.push(b);
    }
    cost.push(row); from.push(back);
  }
  let i = 0; cost[nz].forEach((v, k) => { if (v + Math.abs(k - ox) * 0.3 < cost[nz][i] + Math.abs(i - ox) * 0.3) i = k; });
  const out = []; for (let j = nz; j >= 0; i = from[j][i], j--) out.unshift(at(i, j));
  // Every third point is plenty for a drawn line
  return [...out.filter((_, k) => k % 3 === 0 && k < out.length - 2), { x: out[out.length - 1].x, z: t.length }];
}
// How far apart two lines run, on average, side to side
export function apart(a, b) {
  const w = walk(b, 10); let s = 0, n = 0; for (const p of walk(a, 30)) { let d = 1e9; for (const q of w) d = Math.min(d, Math.hypot(q.x - p.x, q.z - p.z)); s += d; n++; } return n ? s / n : 0;
}
// Does Robin speak up today, and with what? The same answer every time for a run and a day. `mine` is your finished line, `last` the second day of a trip
export function opinion(t, mine, { last = false, always = false } = {}) {
  const key = `${t.meta.id}|${t.dayInfo.day}`; if (!always && !last && hash(key) >= 0.45) return null; const a = exposure(t, mine), taste = a.metres >= WORRY ? 'clean' : hash(key + '|taste') < 0.6 ? 'steep' : 'clean', line = route(t, taste, mine), b = exposure(t, line), worry = a.metres >= WORRY;
  if (apart(line, mine) < 25 || worry && a.metres - b.metres < GAP) return null; const picks = ['tracks', 'crowd', 'known', 'effort'];
  return { pull: worry ? 'worry' : last ? 'last' : picks[Math.floor(hash(key + '|pull') * picks.length)], line, mine: a.metres, theirs: b.metres, worst: b.worst, worse: b.metres - a.metres >= GAP };
}
const feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`;
// Talking it over: what is pulling, then facts about Robin's line. What they add up to is left to the player
export function talkText(t, o) {
  const s = walk(o.line, 8).map(p => spot(t, p.x, p.z)), top = o.worst || s.reduce((a, b) => (b.slope > a.slope && b.slope <= 50 ? b : a));
  return `${PULLS[o.pull].why} The part to look at on that line is ${Math.round(top.slope)}°, facing ${top.aspect}. The wind is from the ${t.forecast().windFrom}. So, whose line?`;
}
// Afterwards: who made the call, and why. `yes` took Robin's line, `talked` asked first. Judged on what the map showed, never on luck
export function callText(o, { yes, talked, how }) {
  if (how === 'home' || how === 'caught') return null; const by = PULLS[o.pull].name, more = feet(Math.abs(o.theirs - o.mine)), worry = o.pull === 'worry';
  if (how === 'buried') return { good: false, grim: true, title: 'How you decided', text: yes ? o.worse ? `Robin's line had ${more} more on or under suspect slopes than yours, and you both went with it. Saying "I'm not sure" out loud is hard, and it is always allowed.` : 'You both agreed on Robin\'s line. Two people agreeing is not a check on the snow.' : worry ? 'Robin wasn\'t sure about your line and said so. A worry like that is reason enough to change the plan.' : 'You kept your own line. The map can be wrong, and so can a careful plan.' };
  if (how === 'turned') return { good: null, title: 'You kept talking', text: `${yes ? 'You had agreed on Robin\'s line' : 'You had settled on your own line'}, then turned around on the climb. A plan can change at any point, for either of you.` };
  if (worry) return yes ? { good: true, title: 'You listened', text: `Robin wasn't sure, and you changed the plan. That took ${more} on or under suspect slopes out of it. One worried voice is enough.` } : { good: false, title: 'Robin wasn\'t sure', text: `${talked ? 'You talked it over and went with your line anyway' : 'You went with your line and left it there'}. It had ${more} more on or under suspect slopes than Robin's. Next time, let one no be enough.` };
  if (o.worse) return yes ? { good: false, title: talked ? 'You both knew' : 'Talked into it', text: `Robin made this call, and ${by} made Robin's. That line had ${more} more on or under suspect slopes than yours.${talked ? ' You had the facts and went anyway.' : ' Nobody checked the map before saying yes.'}` } : { good: true, title: 'You spoke up', text: `The pull was ${by}. The map said ${more} more on or under suspect slopes than your line. ${talked ? 'You talked it over and went by the map.' : 'You said no, and Robin was fine with it. Saying why helps too.'}` };
  return yes ? talked ? { good: true, title: 'You decided together', text: 'You talked it over, and Robin\'s line stood up as well as yours. Saying yes is fine when you have looked.' } : { good: null, title: 'A quick yes', text: `Robin's line stood up as well as yours, but you said yes because of ${by}. Look first, and it's your call too.` } : { good: null, title: 'Your line, then', text: `${o.mine - o.theirs >= GAP ? `Robin's line had ${more} less on or under suspect slopes than yours. A pushy pitch can still be a good line, so check it.` : 'Robin\'s line stood up as well as yours, so this one was a matter of taste.'} ${talked ? 'You talked it over, and that is the part that counts.' : 'Worth talking over before saying no.'}` };
}
export const logText = ({ yes, talked }) => `Robin wanted another line. You ${talked ? 'talked it over and ' : ''}${yes ? 'took it' : 'kept yours'}.`;
export const FACE = '<svg viewBox="0 0 80 84" width="64" height="67" aria-hidden="true"><g stroke="#14202e" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M10 82c0-18 12-24 30-24s30 6 30 24z" fill="#7a4fb5"/><circle cx="40" cy="42" r="21" fill="#e9b48c"/><path d="M17 36c0-34 46-34 46 0z" fill="#f4c430"/><path d="M15 36h50" stroke-width="8"/><path d="M16 36h48" stroke="#fff" stroke-width="3"/><circle cx="40" cy="8" r="6.5" fill="#fff"/><path d="M32 45v2M48 45v2M34 54q6 4 12 0" fill="none"/></g></svg>';
