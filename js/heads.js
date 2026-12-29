// Count heads: you're at the stop you agreed on and Robin isn't. The clock, what you can see from here and what you've tried say what comes next. Pure.
// The line, the stop and what hides what come from the lidar, the trees and that morning's wind side only, never from where the slab really is. The wait is made up, and the page must say so.
// Robin is never hurt or buried here: a ski came off, or a turn was wrong. No jokes. Marked on what you knew, never on luck, and no way across may read as safe.
import { FT, spot, walk } from './plan.js';
import { hangs, sees } from './stops.js';
export const ROUNDS = 5, FULL = ROUNDS * 2, KEEP = 60, WHO = 'Robin', STEP = 8, MOST = 760;
const mix = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, pick = (a, r) => a[Math.floor(r() * a.length)], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const CHOICES = { wait: 'Keep waiting', radio: 'Call on the radio', move: 'Go to the blue spot', back: 'Start back up' };
export const REASONS = { early: 'Not late yet', late: 'Late, and nobody called', blind: 'Too much is hidden', clear: "I'd see them on the line" };
// `best` comes first in the order you would do things: give it its time, call, look, go. `why` is the one thing that decides it. `lost` choices skip the thing that mattered and earn nothing
export const KINDS = {
  wait: { best: 'wait', why: 'early', lost: ['move', 'back'] },
  radio: { best: 'radio', why: 'late', lost: ['wait', 'back'] },
  move: { best: 'move', why: 'blind', lost: ['wait'] },
  back: { best: 'back', why: 'clear', lost: ['wait'] },
};
export const deal = (r = Math.random) => mix(['wait', 'radio', 'move', 'back', pick(['wait', 'radio', 'move', 'back'], r)], r);
const on = (t, p, m) => Math.abs(p.x) <= t.half - m && p.z >= m && p.z <= t.length - m, wood = (t, p) => (t.cover ? t.cover(p.x, p.z) : 0), calm = (t, p) => { const s = spot(t, p.x, p.z); return !s.suspect && s.slope < 34 && !hangs(t, p.x, p.z); };
// A line down the fall line on ground the map doesn't call suspect, ending somewhere flat enough to stand
function pitch(t, r) {
  let p = { x: (r() * 2 - 1) * (t.half - 60), z: 40 + r() * (t.length - 300) }; const raw = [p], most = 32 + Math.floor(r() * 56);
  while (raw.length < most) { const g = t.grad(p.x, p.z), m = Math.hypot(g.x, g.z); if (m < 0.05) break; p = { x: p.x - g.x / m * STEP, z: p.z - g.z / m * STEP }; if (!on(t, p, 30)) break; raw.push(p); }
  // Back up to the last place you could stop and wait
  while (raw.length > 27) { const e = raw.at(-1); if (spot(t, e.x, e.z).slope <= 24 && wood(t, e) < 0.45 && calm(t, e)) break; raw.pop(); } if (raw.length < 28 || t.height(raw[0].x, raw[0].z) - t.height(raw.at(-1).x, raw.at(-1).z) < 50) return null;
  const pts = raw.map((_, i) => { const a = raw.slice(Math.max(0, i - 2), i + 3); return { x: a.reduce((s, v) => s + v.x, 0) / a.length, z: a.reduce((s, v) => s + v.z, 0) / a.length }; }), s = pts.map(q => spot(t, q.x, q.z)); if (s.some(q => q.slope > 44) || s.filter(q => q.suspect).length > s.length * 0.06 || s.reduce((n, q) => n + q.cover, 0) / s.length > 0.5) return null;
  return pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1);
}
// Somewhere near the stop to look from, with nothing suspect on or over the way there
function outlook(t, me, dots, want, r) {
  for (let n = 0; n < 70; n++) {
    const a = r() * Math.PI * 2, d = 55 + r() * 95, p = { x: me.x + Math.sin(a) * d, z: me.z + Math.cos(a) * d }; if (!on(t, p, 20) || spot(t, p.x, p.z).slope > 25 || wood(t, p) > 0.4 || t.height(p.x, p.z) > t.height(me.x, me.z) + 24 || dots.some(q => dist(q, p) < 34)) continue;
    if (!walk([me, p], 14).every(q => calm(t, q))) continue; const seen = dots.map(q => sees(t, p, q)); if (want(seen)) return { ...p, seen };
  } return null;
}
// One round of the kind asked for, or null when this run has none
export function find(t, kind, r = Math.random, tries = 420) {
  for (let i = 0; i < tries; i++) {
    const pts = pitch(t, r); if (!pts) continue; const me = pts.at(-1), dots = walk(pts, 12), seen = dots.map(p => dist(p, me) < 24 || sees(t, me, p)), hid = seen.filter(v => !v).length / seen.length; if (kind === 'back' ? hid > 0.12 : hid < (kind === 'move' ? 0.35 : 0.2) || hid > 0.85) continue;
    // Last seen: where the longest hidden stretch starts, or, on a line you can see all of, where they turned off it
    let at = 0; if (kind === 'back') { at = Math.round(seen.length * (0.25 + r() * 0.25)); if (!seen[at] || !walk(pts.slice(Math.floor(at * 12 / 16)), 14).every(q => calm(t, q))) continue; } else { let top = 0; for (let a = 0; a < seen.length;) { if (seen[a]) { a++; continue; } let b = a; while (b < seen.length && !seen[b]) b++; if (a && b - a > top) { top = b - a; at = a - 1; } a = b; } if (top < 4) continue; }
    const blank = seen.map((v, k) => (v ? -1 : k)).filter(k => k >= 0), look = outlook(t, me, dots, s => (kind === 'move' ? blank.filter(k => s[k]).length >= blank.length * 0.75 : kind === 'back' ? s.filter(Boolean).length >= s.length * 0.4 : true), r); if (!look) continue;
    const len = (dots.length - 1) * 12, need = Math.max(3, Math.round(1.5 + len / 90)), all = [...pts, look], xs = all.map(p => p.x), zs = all.map(p => p.z), lo = Math.min(...xs), hi = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), size = Math.max(330, hi - lo + 110, z1 - z0 + 110); if (size > Math.min(MOST, t.half * 2)) continue;
    const gone = kind === 'wait' ? need - 1 - Math.floor(r() * (need > 4 ? 2 : 1)) : need + 5 + Math.floor(r() * 5), from = 10 + Math.floor(r() * 48) / 12, lost = Math.max(1, gone - Math.max(1, Math.round(need * at / dots.length))), near = (v, a, b) => Math.max(a, Math.min(b, v));
    return { kind, best: KINDS[kind].best, why: KINDS[kind].why, me, pts, dots, seen, at, last: dots[at], look, hid, need, gone, from, lost, drop: Math.round((t.height(pts[0].x, pts[0].z) - t.height(me.x, me.z)) * FT / 50) * 50, size, patch: { x: near((lo + hi - size) / 2, -t.half, t.half - size), z: near((z0 + z1 - size) / 2, 0, t.length - size) }, reasons: mix(Object.entries(REASONS), r) };
  } return null;
}
const mins = n => `${n} ${n === 1 ? 'minute' : 'minutes'}`;
// What you know, in four short lines
export function facts(q) {
  return [['The plan', `${q.drop.toLocaleString('en-US')} ft down. You agreed on ${mins(q.need)}.`], ['Clock', `Dropped in at ${minute(q.from).slice(0, -3)}. It's ${minute(q.from + q.gone / 60).slice(0, -3)} now.`], ['Last seen', `At the ring, ${mins(q.lost)} ago.`], ['Tried', q.kind === 'wait' || q.kind === 'radio' ? 'Nothing yet. The radio is in your pocket.' : 'The radio, twice. No answer.']];
}
export const minute = h => { const m = Math.round(h * 60), a = Math.floor(m / 60); return `${(a + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${a < 12 ? 'AM' : 'PM'}`; };
// What had happened. Never an injury, and never a slide
export const after = q => ({ wait: `${WHO} comes out from behind the ground and pulls up beside you.`, radio: `"A ski came off. Found it. Down in five." ${WHO} was fine, and now you both know it.`, move: `From the blue spot you see ${WHO} sidestepping back from a wrong turn, with the radio switched off.`, back: `Part way up you meet ${WHO}, coming back from the wrong side of the trees with a flat radio.` }[q.kind]);
export function judge(q, go, why) {
  const { kind } = q, call = go === q.best, reason = why === q.why, lost = KINDS[kind].lost.includes(go), points = lost ? 0 : (call ? 1 : 0) + (reason ? 1 : 0), over = q.gone - q.need, pc = Math.round(q.hid * 10) * 10;
  const title = points === 2 ? { wait: 'You gave it its time', radio: 'One call, and you know', move: 'You went where you could see', back: 'You went to the last place you knew' }[kind] : lost ? kind === 'wait' ? 'Now nobody is at the stop' : go === 'wait' ? 'Waiting tells you nothing new' : 'A long climb for one question' : call ? 'Right move, other reason' : { wait: 'Nothing wrong with asking', radio: 'Ask first, then move', move: go === 'back' ? 'Look first, then climb' : 'You had already called', back: go === 'move' ? 'You could see it all from here' : 'You had already called' }[kind];
  const text = {
    wait: `${mins(q.gone)} gone, and you both said ${q.need}. ${pc}% of the line is hidden from here, so losing sight was part of the plan.${lost ? ' If you leave the stop, they get here and have to look for you.' : ''}`,
    radio: `${mins(over)} late, and nobody had called. It takes ten seconds, and most of the time it settles it.${go === 'back' ? ' Climbing costs an hour you may not need.' : ''}`,
    move: `No answer, and about ${pc}% of the line is hidden from here. The blue spot shows most of what you were missing, and nothing the map calls suspect is on or over the way there.${go === 'back' ? ' A minute over there could save you the climb.' : ''}`,
    back: `No answer, and you can see ${q.hid < 0.05 ? 'all' : 'nearly all'} of the line from here. They aren't on it. So the place to go is where you last saw them.${go === 'move' ? ' The blue spot shows no more of it.' : ''}`,
  }[kind];
  return { points, go, why, kind, call, reason: reason && !lost, lost, rush: kind === 'wait' && lost || kind === 'radio' && (go === 'back' || go === 'move') || kind === 'move' && go === 'back', sit: kind !== 'wait' && go === 'wait', good: points === 2 ? true : points ? null : false, title, text };
}
export function endSay(all) {
  const sum = all.reduce((s, v) => s + v.points, 0), n = f => all.filter(f).length, sit = n(v => v.sit), rush = n(v => v.rush), off = n(v => v.call && !v.reason), top = Math.max(sit, rush, off);
  const tip = !top ? sum >= FULL * 0.8 ? 'Give it its time, call, look, then go.' : 'Ask what you have tried, and what you can see from where you stand.' : sit === top ? 'Once they are late, waiting tells you nothing. Do the next small thing.' : rush === top ? 'Start with what is quick. A call takes ten seconds, a climb takes an hour.' : 'Say what decided it: the clock, the radio, or how much of the line you can see.';
  return { sum, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'Nobody left behind' : sum >= FULL * 0.4 ? 'Getting the order right' : 'Agree on a time first', text: `${sum} ${sum === 1 ? 'point' : 'points'} out of ${FULL}. ${tip}` };
}
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isInteger(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (all, v) => [...all, v].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'set' : 'sets'}: ${Math.max(...a)} out of ${FULL}.` : '');
