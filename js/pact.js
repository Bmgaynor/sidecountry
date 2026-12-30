// Agree before you race: in a live race set to Down together, the two of you draw one way down, a point each in turn, and settle on one or two places to stop. Pure.
// Judged by plan.js and meet.js from the map and the wind side alone, never from where the slab really is. The words may never call a spot or a line safe, and no free text travels.
import { FT, GATE, analyse } from './plan.js';
import * as meet from './meet.js';
export const MOST = 2, LEGS = 12, DROP = 12;   // stops, points on the line, and the least each point drops down the map, in metres
const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi, spotOk = q => Array.isArray(q) && q.length === 2 && num(q[0], -900, 900) && num(q[1], 0, 5000), tidy = v => Math.round(v), down = list => [...list].sort((a, b) => a.z - b.z);
// A line only goes down. f: 1 when the host put down the first point, e: 1 when it reaches the road
const lineOk = (l, f, e) => Array.isArray(l) && l.length <= LEGS && [0, 1].includes(f) && [0, 1].includes(e) && (l.length > 0 || !e) && l.every((q, i) => spotOk(q) && q[1] >= (i ? l[i - 1][1] : GATE.z) + DROP);
// What came down the wire, or null when it is odd in any way
export const read = j => (Number.isInteger(j.n) && num(j.n, 1, 9999) && Array.isArray(j.s) && j.s.length <= MOST && j.s.every(spotOk) && (j.a === null || spotOk(j.a) && j.s.length < MOST) && lineOk(j.l, j.f, j.e) ? { k: 'plan', n: j.n, list: j.s.map(([x, z]) => ({ x, z })), ask: j.a && { x: j.a[0], z: j.a[1] }, line: j.l.map(([x, z]) => ({ x, z })), first: j.f === 1, done: j.e === 1 } : null);
// How much of the line somebody held, in percent, or null when there was none
export const readHeld = v => v === null || Number.isInteger(v) && v >= 0 && v <= 100;
export const readMade = a => Array.isArray(a) && a.length <= MOST && a.every(v => v === 0 || v === 1);
// Both screens hold the same few facts, and every change sends all of them. The higher count wins, and the host wins a tie, so the two can never end up apart
export class Pact {
  constructor(host, place) { this.host = host; this.place = place; this.n = 0; this.list = []; this.ask = null; this.line = []; this.first = host; this.done = false; this.past = []; }
  get mine() { return !!this.ask && this.ask.me; }
  get yours() { return !!this.ask && !this.ask.me; }
  get full() { return this.list.length >= MOST; }
  // Your own spot. Naming another one while theirs is open says no to theirs
  offer(x, z) { if (this.mine || this.full) return false; this.n++; this.ask = { x: tidy(x), z: tidy(z), me: true }; return true; }
  yes() { if (!this.yours) return false; this.n++; this.list = down([...this.list, { x: this.ask.x, z: this.ask.z }]); this.ask = null; return true; }
  no() { if (!this.yours) return false; this.n++; this.ask = null; return true; }
  over() { if (this.ask || !this.list.length) return false; this.n++; this.list = []; return true; }
  // The line. Points take turns, so who put down the first one says whose every other one is
  own(i) { return (i % 2 === 0) === (this.first === this.host); }
  get lastMine() { return this.line.length > 0 && this.own(this.line.length - 1); }
  get myPoint() { return !this.ask && !this.done && !this.lastMine; }
  // The next point. Low enough on the map means the road. A finished line drops any stop it doesn't go past
  add(t, x, z) {
    if (!this.myPoint || refusePoint(t, this, x, z)) return false; const q = point(t, x, z); this.n++; if (!this.line.length) this.first = this.host; this.line = [...this.line, q]; this.done = q.z >= t.length;
    if (this.done) this.list = meet.fits(route(t, this), this.list); return true;
  }
  // The last point comes off: yours when you changed your mind, theirs when you would rather go another way. Then whoever put it down goes again
  back() { if (this.ask || !this.line.length) return false; this.n++; this.line = this.line.slice(0, -1); this.done = false; return true; }
  // Somewhere else for the next race. The line and the stops belonged to the old place
  move(place) { if (this.ask) return false; this.n++; this.past = [...this.past, JSON.stringify(this.place)].slice(-20); this.place = place; this.list = []; this.line = []; this.done = false; return true; }
  get text() { return JSON.stringify({ k: 'plan', n: this.n, q: this.place, s: this.list.map(q => [q.x, q.z]), a: this.ask && [this.ask.x, this.ask.z], l: this.line.map(q => [q.x, q.z]), f: this.first ? 1 : 0, e: this.done ? 1 : 0 }); }
  // Would this news take you somewhere else?
  other(m) { return JSON.stringify(m.place) !== JSON.stringify(this.place); }
  // Your move crossed with something from the host, whose news still names an old place
  undone(m) { return this.past.includes(JSON.stringify(m.place)); }
  // Takes in the other side's news, and says what it was: place, ask, a word about the line (WAY), yes, no or over. Nothing when it is old, or crossed with yours and yours stands
  take(m) {
    if (m.n < this.n || m.n === this.n && this.host) return ''; const had = this.list.length, asked = this.mine, moved = this.other(m), was = JSON.stringify(this.line), legs = this.line.length, mine = this.lastMine; this.n = m.n; this.place = m.place; this.list = down(m.list); this.ask = m.ask && { ...m.ask, me: false }; this.line = m.line; this.first = m.first; this.done = m.done; const now = this.line.length;
    return moved ? 'place' : this.ask ? 'ask' : was !== JSON.stringify(this.line) ? now >= legs ? this.done ? 'done' : 'point' : mine ? 'away' : 'back' : this.list.length > had ? 'yes' : this.list.length < had ? 'over' : asked ? 'no' : 'same';
  }
}
export const WAY = ['point', 'done', 'away', 'back'];
const point = (t, x, z) => { const y = z > t.length - 60 ? Math.ceil(t.length) : tidy(z); return { x: tidy(x), z: y }; };
// The line from the top, kept on the map whatever came down the wire
export const route = (t, p) => { const l = [{ ...GATE }, ...p.line.map(q => ({ x: Math.max(1 - t.half, Math.min(t.half - 1, q.x)), z: Math.min(t.length, q.z) }))], e = l[l.length - 1]; if (p.done && e.z < t.length) l.push({ x: e.x, z: t.length }); return l; };
// Why a tap can't be the next point, or nothing when it can
export function refusePoint(t, p, x, z) {
  const l = p.line[p.line.length - 1] || GATE, q = point(t, x, z); if (Math.abs(x) > t.half - 30) return "That's the edge of the map. Pick a place further in."; if (q.z < l.z + DROP) return 'Lines only go down. Tap below the last point.';
  return p.line.length === LEGS - 1 && q.z < t.length ? "That's plenty of points. Tap the bottom of the map to finish." : '';
}
const feet = m => { const f = m * FT; return `${(f < 95 ? Math.max(10, Math.round(f / 10) * 10) : Math.round(f / 50) * 50).toLocaleString('en-US')} ft`; }, LITTLE = 12;
// What the map says about a stretch of line. `leg` when it is only the next bit
export function weigh(t, pts, leg = false) {
  const a = analyse(t, pts), bad = a.suspect > LITTLE, cliff = a.max > 50, steep = a.steep > LITTLE, good = bad || cliff ? false : steep ? null : true, it = leg ? 'This bit' : 'It';
  const title = bad ? leg ? 'Onto the wind side' : 'Crosses the wind side' : cliff ? 'Very steep' : steep ? 'Steep, off the wind side' : 'Gentler ground';
  const text = bad ? `${it} crosses slope the wind may have loaded, in red.` : cliff ? `${it} goes over ground steeper than 50°.` : steep ? `${it} is steep enough to slide, even off the wind side.` : `${it} stays under 30° nearly all the way.`;
  return { bad, good, title, text, suspect: a.suspect, rows: [{ ok: bad ? 'no' : a.suspect > 0 ? 'near' : 'yes', text: bad ? `About ${feet(a.suspect)} of suspect slope` : a.suspect > 0 ? 'Clips the corner of a suspect slope' : 'No suspect slope on it, going by the map' }, { ok: cliff ? 'no' : steep ? 'near' : 'yes', text: `${Math.round(a.max)}° at the steepest${steep ? `, and about ${feet(a.steep)} of it at 30° or more` : ''}` }] };
}
// Straight from the top to each stop and on to the road, for want of a line to measure from
export const way = (t, list, line = null) => { if (line) return line; const s = down(list), l = s[s.length - 1] || GATE; return [{ ...GATE }, ...s, { x: l.x, z: t.length }]; };
// Only places you could really ski to and stop at
export function refuse(t, list, x, z, line = null) { if (Math.abs(x) > t.half - 30) return "That's the edge of the map. Pick a place further in."; return meet.refuse(way(t, [...list, { x, z }], line), list, x, z); }
export function check(t, list, at, who, line = null) { const all = [...list, at]; return meet.check(t, way(t, all, line), all, at, who); }
// The words on the card. `at` is a spot you have tapped and not sent yet
export function card(p, at, who) {
  if (at) return { title: '', text: p.yours ? `Instead of ${who}'s spot. They get a say too.` : `${who} has to say yes before it counts.`, go: `Ask ${who}` };
  if (p.yours) return { title: `${who} wants to stop here`, text: 'Say yes, or tap somewhere you like better.', go: 'Yes, here', no: 'Not there' };
  if (p.mine) return { title: `Waiting for ${who}`, text: "They're looking at your spot now.", go: '' };
  const n = p.list.length; if (n) return { title: n === MOST ? 'Two stops, both agreed' : 'One stop, both agreed', text: `${n === MOST ? 'Look for the blue flags' : 'Look for the blue flag'} on the way down.${n < MOST ? ' Tap the map to add one more.' : ''}`, go: 'Done', no: 'Start over' };
  return { title: 'Where will you both stop?', text: `Tap a place to pull over and wait for each other. One or two is plenty.`, go: '' };
}
// The same for the line
export function lineCard(p, at, who, end) {
  if (at) return { title: '', text: end ? 'That takes it to the road.' : `Then it's ${who}'s turn.`, go: end ? 'Finish the line' : 'Put it here' };
  if (p.done) return { title: 'One line, top to road', text: 'Look for the yellow wands on the way down.', go: 'Done', no: p.lastMine ? 'Take it back' : 'Not there' };
  if (p.lastMine) return { title: `${who}'s turn`, text: 'The next point is theirs. You can still take yours back.', go: '', no: 'Take it back' };
  if (p.line.length) return { title: 'Your turn', text: `Tap the next point, somewhere below ${who}'s. Or say no to theirs, and they pick again.`, go: '', no: 'Not there' };
  return { title: 'Draw one line down', text: `You take turns. Tap a first point below the top, and ${who} picks the next one.`, go: '' };
}
export const told = (what, who) => ({ point: `${who} put down a point. Your turn`, done: `${who} took the line to the road`, away: `${who} would rather not go there. Pick again`, back: `${who} took a point back`, ask: `${who} picked a place to stop`, yes: `${who} said yes`, no: `${who} would rather stop somewhere else`, over: `${who} wants to start over with the stops` }[what] || '');
// After the race: how close did each of you keep to it? mine, yours: percent of it held. `bad` when the map had a warning about it. Nothing when somebody was buried
export function kept(mine, yours, how, who, bad = false) {
  if (!Number.isInteger(mine) || !Number.isInteger(yours) || how.some(h => h !== 'road')) return ''; const warn = bad ? ' The map had a warning about part of it, though.' : '';
  return `You kept within 80 ft of your line for ${mine}% of it, and ${who} for ${yours}%.${mine >= 80 && yours >= 80 ? ` That's a plan you both skied.${warn}` : mine < 50 && yours < 50 ? ' A plan only helps if you ski it.' : warn}`;
}
// After the race: did you both pull up where you said? mine, yours: 1 or 0 for each stop from the top. `bad` counts stops the map had a warning about. Null when there were none, or when somebody was buried
export function said(list, mine, yours, how, who, bad = 0) {
  if (!list?.length || how.some(h => h !== 'road')) return ''; const n = list.length, both = list.filter((_, i) => mine[i] && yours?.[i]).length, a = mine.filter(Boolean).length, b = (yours || []).filter(Boolean).length, the = n === 1 ? 'the stop' : 'both stops', warn = bad ? ` The map had a warning about ${bad === n ? n === 1 ? 'it' : 'both' : 'one of them'}, though.` : '';
  if (both === n) return `You both pulled up at ${the} you agreed on.${warn}`;
  if (!a && !b) return `Neither of you pulled up at ${n === 1 ? 'the stop' : 'either stop'} you agreed on. A plan only helps if you ski it.`;
  if (a === n || b === n) { const who1 = a === n ? 'You' : who, other = a === n ? who : 'you', k = a === n ? b : a; return `${who1} pulled up at ${the}. ${other[0].toUpperCase() + other.slice(1)} ${k ? 'missed one' : n === 1 ? "didn't" : 'made neither'}.${warn}`; }
  return `You made ${a} of the ${n} stops and ${who} made ${b}. Slow down early, and look for the blue flag.`;
}
