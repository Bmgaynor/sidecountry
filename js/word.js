// Leave word: a note for someone at home before you leave the car, and whether it still told the truth at the end. Pure.
// What goes in it follows the public trip plan pages of the National Park Service and Washington Trails Association. Nothing is sent anywhere.
import { FT, analyse } from './plan.js';
import { clock } from './tour.js';
import { compass } from './days.js';
import { downHours } from './daylight.js';
// Hours between when you expect to be back and when they should worry
export const SLACKS = [[0, 'None'], [0.5, '30 minutes'], [1, '1 hour'], [2, '2 hours'], [4, '4 hours']], SLACK = 1;
// The day is longer than the plan: minutes for each sign you stop to look at, and each fall
export const STOP = 10, FALL = 5, NEAR = 60, ENOUGH = 0.6;
const upTo5 = h => Math.ceil(h * 12 - 1e-6) / 12, copy = a => (a || []).map(p => ({ x: p.x, z: p.z }));
export const tag = (from, pts, alt) => [Math.round(from * 60), ...[pts, alt || []].map(a => a.map(p => `${Math.round(p.x)},${Math.round(p.z)}`).join(' '))].join('|');
// `o` is outing() for the climb as planned. `alt` is plan B, or null
export function write(t, o, pts, alt, slack = SLACK, partner = '') {
  const leave = o.from - o.walk, car = upTo5(o.car); return { seed: t.seed, tag: tag(leave, pts, alt), leave, car, by: car + slack, slack, set: o.set, partner, pts: copy(pts), alt: copy(alt) };
}
// A note only counts for the plan it was written about
export const fits = (note, t, o, pts, alt) => !!note && note.seed === t.seed && note.tag === tag(o.from - o.walk, pts, alt);
// Which way most of a line faces
function faces(t, pts) { const a = analyse(t, pts); let x = 0, y = 0; for (const s of a.samples) { const e = 6, gx = t.height(s.x + e, s.z) - t.height(s.x - e, s.z), gz = t.height(s.x, s.z + e) - t.height(s.x, s.z - e), b = t.azimuth * Math.PI / 180 + Math.atan2(gx, -gz), l = Math.hypot(gx, gz); x += Math.sin(b) * l; y += Math.cos(b) * l; } return { a, way: compass(Math.atan2(x, y) * 180 / Math.PI) }; }
const down = (t, pts) => { const { a, way } = faces(t, pts); return `Mostly ${way}-facing, ${Math.round(a.max)}° at its steepest, ${(Math.round(a.drop / 50) * 50).toLocaleString('en-US')} ft down to ${/^(Highway|Valley)/.test(t.meta.end) ? `the ${t.meta.end.toLowerCase()}` : t.meta.end}`; };
// The note, as [heading, words]
export function rows(note, t, day) {
  return [['Where', `${t.meta.name}, ${day}`], ['Who', note.partner ? `${note.partner} and me` : 'Just me'], ['Car', `${t.meta.car}. Leaving it at ${clock(note.leave)}`], ['Way down', down(t, note.pts)], ...(note.alt.length ? [['Plan B', down(t, note.alt)]] : []), ['Back', `At the car about ${clock(note.car)}`]];
}
export const worry = note => `No word from me by ${clock(note.by)}? Try my phone. If I don't answer, call 911 and read them this note.`;
// What the slack you picked would mean
export function slackSay(note) {
  if (!note.slack) return { bad: true, text: 'No slack. One long stop and someone at home is scared for nothing.' };
  const dark = note.by - note.set; if (note.slack >= 4) return { bad: true, text: `That's a long wait if you're hurt at noon.${dark > 0 ? ' The search would start in the dark.' : ''}` };
  return dark > 0 ? { bad: true, text: `By then the sun has been down for ${dark < 1 ? `${Math.max(5, Math.round(dark * 12) * 5)} minutes` : 'over an hour'}. An earlier start would help more than less slack.` } : { bad: false, text: 'Enough for a slow day, and there would still be light to look for you.' };
}
// The hour you really got to the car. `c` is what the climb left behind
export function backAt(c, how, falls = 0) {
  const stops = (c.met?.length || 0) * STOP + falls * FALL + (c.extra || 0), w = c.walked || []; let h = c.day.car; if (how === 'turned') h = c.top + (c.gear?.top || 0) / 60 + downHours(w.length ? Math.max(0, w[w.length - 1].h - w[0].h) : 0, c.miles || 0); return { stops, hour: upTo5(h + stops / 60) };
}
// How much of a run stayed close to a line
export function share(trail, line) {
  if (!trail.length || line.length < 2) return 0; let n = 0; for (const p of trail) { let d = 1e9; for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], x = b.x - a.x, z = b.z - a.z, u = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1))); d = Math.min(d, Math.hypot(p.x - a.x - x * u, p.z - a.z - z * u)); } if (d <= NEAR) n++; } return n / trail.length;
}
// The end of the day, against the note. Null without one, and always when someone was caught or buried
export function wordCard(note, how, back, trail = []) {
  if (!note || how !== 'road' && how !== 'turned') return null; const A = share(trail, note.pts), B = share(trail, note.alt), off = how === 'road' && Math.max(A, B) < ENOUGH, late = back.hour > note.by + 1e-6, at = clock(back.hour), by = clock(note.by), why = back.stops ? ` Stops and falls took ${back.stops} minutes.` : '';
  if (late) return { good: false, title: 'Someone is worried', text: `You said ${by} at the latest, and you reached the car about ${at}.${why}${off ? ' The note had the wrong line on it, too.' : ''} ${note.slack >= 1 ? 'Call before you do anything else.' : 'Call before you do anything else, and leave more slack next time.'}` };
  if (off) return { good: false, title: 'The note had the wrong line', text: `You were back about ${at}, in time. But most of your run was away from the line you wrote down, so help would have looked in the wrong place first. If the plan changes, tell them.` };
  if (how === 'turned') return { good: true, title: 'Back before anyone worried', text: `You turned around and reached the car about ${at}. They'd have waited until ${by}.` };
  return { good: true, title: 'You kept your word', text: `Back at the car about ${at}, before the ${by} you gave.${why} You skied ${B > A ? 'plan B, and it was in the note' : 'the line in the note'}.` };
}
export const TELL = "Tell them you're back", TOLD = 'Told them. Now the day is done.';
