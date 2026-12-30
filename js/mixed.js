// A mixed bag: five questions from five different drills, leaning toward the ones you miss, and one score at the end. Pure.
// Each question is dealt, asked and marked by its own drill. This only picks which five, and adds them up. Practice, never a measure of real skill.
import { DRILLS, SKILLS, reasons } from './misses.js';
export const SIZE = 5, FULL = SIZE * 2, LATELY = 10;
const KEEP = 30;
// The three headings on the start screen. Every bag has something from each
export const HEADS = { snow: ['drill', 'paint', 'marks', 'weak', 'ripe', 'tales', 'overnight', 'missed'], map: ['steep', 'views', 'climbs', 'sketch', 'sunup', 'where', 'setskin', 'runout'], group: ['briefing', 'car', 'turns', 'stops', 'radio', 'heads'] };
// How likely a drill is to come up: more when it has been going wrong lately, a little more when you have never tried it
export function weight(all, k) { const a = (all[k] || []).slice(-LATELY); return a.length ? 1 + 4 * a.filter(m => m.length).length / a.length : 1.5; }
function draw(from, all, r) { let at = r() * from.reduce((s, k) => s + weight(all, k), 0); for (const k of from) { at -= weight(all, k); if (at < 0) return k; } return from.at(-1); }
export function deal(all, r = Math.random) {
  const got = Object.values(HEADS).map(h => draw(h, all, r)); while (got.length < SIZE) got.push(draw(Object.keys(DRILLS).filter(k => !got.includes(k)), all, r));
  for (let i = got.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [got[i], got[j]] = [got[j], got[i]]; } return got;
}
// Another drill in place of one that had nothing to ask
export const swap = (keys, all, r = Math.random) => draw(Object.keys(DRILLS).filter(k => !keys.includes(k)), all, r);
const num = v => (v % 1 ? `${v > 1 ? Math.floor(v) : ''}½` : `${v}`);
// One answer, from what its own drill said about it. Every question is worth two points
export function mark(k, v) {
  const points = v.points ?? v.pts ?? (v.good ? 2 : 0), why = points < 2 ? reasons(k, v).map(s => SKILLS[s].name) : [];
  return { key: k, name: DRILLS[k].name, points, got: `${num(points)} of 2`, title: v.title, why: why.length ? `Work on: ${why.join('. ')}` : '' };
}
export function endSay(rows) {
  const sum = rows.reduce((s, v) => s + v.points, 0), low = rows.reduce((a, b) => (b.points < a.points ? b : a)), next = low.points < 2 ? low.key : '';
  return { sum, next, good: sum >= FULL * 0.8 ? true : sum < FULL * 0.4 ? false : null, title: sum >= FULL * 0.8 ? 'Good at a bit of everything' : sum >= FULL * 0.4 ? 'A mixed bag, all right' : 'A tough handful', text: `${num(sum)} ${sum === 1 ? 'point' : 'points'} out of ${FULL}. ${next ? 'What got past you is below, and why.' : 'Nothing got past you this time.'}` };
}
export const parse = s => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(v => Number.isFinite(v) && v >= 0 && v <= FULL).slice(-KEEP) : []; } catch { return []; } };
export const add = (a, sum) => [...a, sum].slice(-KEEP);
export const tallyText = a => (a.length ? `Best of ${a.length} ${a.length === 1 ? 'bag' : 'bags'}: ${num(Math.max(...a))} out of ${FULL}.` : '');
