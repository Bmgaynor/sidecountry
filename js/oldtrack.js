// An old skin track: on some mornings with trail to break, somebody has already been up. Follow it and the going is easy, but it goes where it goes. Pure.
// Made up by the game from the ground, the trees and that morning's new snow, never from where the slab really is. The words must say so, and must never call it a good idea or a bad one before the day is over.
import { rng } from './terrain.js';
import { FT } from './plan.js';
import { exposure } from './second.js';
import { route, suggest, upStart } from './tour.js';
import { LEAST, NEAR, depth, on } from './trail.js';
import { total } from './howlong.js';
export const ODDS = 0.55, STEP = 12, MOST = 1.45;   // mornings with one, metres in a sample, how much longer than the easy way it may be
const long = pts => pts.reduce((s, p, i) => (i ? s + Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) : 0), 0);
// That morning's track, from the road to the top, or null when nobody has been. Whoever made it had their own idea of the way: over by one side of the run, not the easiest line.
// Some of them read the map and some didn't, and nothing on screen may say which
export function laid(t, always = false) { const w = laying(t, always); for (;;) { const s = w.next(); if (s.done) return s.value; } }
// The same, one search at a time, so a phone can draw in between
export function* laying(t, always = false) {
  if (!t.real || depth(t.dayInfo, t.corn) < LEAST) return null; const r = rng(t.seed ^ 0x51c1a7e), roll = r(); if (!always && roll >= ODDS) return null;
  const easy = suggest(t); yield; const most = long(easy) * MOST, picky = r() < 0.5; let best = null, least = Infinity;
  for (let n = 0, got = 0; n < 8 && got < (picky ? 3 : 1); n++) {
    const z = t.length * (0.3 + r() * 0.4), mid = easy.reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a)), side = r() < 0.5 ? -1 : 1, x = mid.x + side * (110 + r() * 130); if (Math.abs(x) > t.half - 50 || t.slopeOf(t.grad(x, z)) > 32) continue;
    const low = route(t, upStart(t), { x, z }); yield; const pts = [...low, ...route(t, low[low.length - 1], { x: 0, z: 6 }).slice(1)]; if (long(pts) > most) continue; got++; const m = exposure(t, pts, 170).metres; if (m < least) { least = m; best = pts; } yield;
  } return best;
}
// A tap further along the same track follows it there, bend by bend. The points in between, or none
export function between(old, a, b) { if (!old) return []; const i = on(old, a), j = on(old, b, NEAR * 2); return i == null || j == null || j <= i ? [] : old.slice(Math.floor(i) + 1, Math.ceil(j)).filter(p => Math.hypot(p.x - a.x, p.z - a.z) > 3 && Math.hypot(p.x - b.x, p.z - b.z) > 3); }
const mins = h => { const m = Math.round(Math.abs(h) * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
export const share = up => { const a = up.packed; return a?.length ? a.filter(Boolean).length / a.length : 0; };
// The card on the map. `mine` is the way up you have drawn, if it goes to the top. Times stay away while you are guessing them
export function mapText(old, mine, covered) {
  const got = mine?.done ? share(mine) : 0, d = mine?.done ? (total(mine) - total(old)) / 60 : 0, time = covered ? '' : got > 0.95 ? '' : mine?.done ? ` It takes about ${mins(total(old) / 60)} on that track${Math.abs(d) * 60 < 3 ? ', and about the same on yours' : `, and ${mins(total(mine) / 60)} on yours`}.` : ` It takes about ${mins(total(old) / 60)} that way.`;
  return `${got > 0.95 ? 'You are following it to the top.' : got > 0.1 ? `Your way up uses ${Math.round(got * 10) * 10}% of it.` : 'Someone has already been up.'} ${got > 0.95 ? 'It goes where it goes.' : `The trail is broken there, but it goes where it goes.${time}`}`;
}
export const NOTE = 'Made up by the game. It only says someone walked there.';
// The end of the day: what following it meant, or leaving it. Null when there was none, on a day nobody climbed, and always when someone was caught or buried
export function endCard(up, how) {
  const { skin: old, packed: pack, walked } = up || {}; if (!old || !pack || !walked?.length || how !== 'road' && how !== 'turned') return null; const n = walked.length, bad = s => s.exposed || s.suspect, ft = m => `${(Math.round(m * FT / 50) * 50).toLocaleString('en-US')} ft`; if (n * STEP < 200) return null;
  const used = walked.filter((_, i) => pack[i]).length, part = used / n, under = walked.filter((s, i) => pack[i] && bad(s)).length * STEP, mine = walked.filter(bad).length * STEP, theirs = old.exposed, much = `${part > 0.95 ? 'all the way' : `for ${Math.max(10, Math.round(part * 10) * 10)}% of your climb`}`;
  if (part >= 0.15) return under > 60 ? { good: false, title: 'It went where it went', text: `You followed the old track ${much}, and it took you ${ft(under)} on or under suspect slopes. Someone walked there before you. That says nothing about the snow.` } : { good: null, title: 'An easy way up', text: `You followed the old track ${much}. That part kept ${under > 20 ? 'mostly ' : ''}off suspect slopes, but the map told you that, not the track.` };
  const all = how === 'road', less = all ? theirs - mine : 0; return { good: less > 60 ? true : null, title: 'You made your own way', text: `You left the old track alone and broke your own trail. ${!all ? 'Someone else\'s track is only that.' : less > 60 ? `It went ${ft(theirs)} on or under suspect slopes. Yours went ${mine > 20 ? ft(mine) : 'almost none'}.` : less < -60 ? `It would have spent less time on or under suspect slopes: ${theirs > 20 ? ft(theirs) : 'almost none'}, against ${ft(mine)} on yours.` : 'On the map, the two were about the same for suspect slopes.'}` };
}
