// Agree before you race: in a live race set to Down together, the two of you settle on one or two places to stop. One taps a spot, the other says yes or picks another. Pure.
// Judged by meet.js from the map and the wind side alone, never from where the slab really is. The words may never call a spot safe, and no free text travels.
import { GATE } from './plan.js';
import * as meet from './meet.js';
export const MOST = 2;
const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi, spotOk = q => Array.isArray(q) && q.length === 2 && num(q[0], -900, 900) && num(q[1], 0, 5000), tidy = v => Math.round(v), down = list => [...list].sort((a, b) => a.z - b.z);
// What came down the wire, or null when it is odd in any way
export const read = j => (Number.isInteger(j.n) && num(j.n, 1, 9999) && Array.isArray(j.s) && j.s.length <= MOST && j.s.every(spotOk) && (j.a === null || spotOk(j.a) && j.s.length < MOST) ? { k: 'plan', n: j.n, list: j.s.map(([x, z]) => ({ x, z })), ask: j.a && { x: j.a[0], z: j.a[1] } } : null);
export const readMade = a => Array.isArray(a) && a.length <= MOST && a.every(v => v === 0 || v === 1);
// Both screens hold the same few facts, and every change sends all of them. The higher count wins, and the host wins a tie, so the two can never end up apart
export class Pact {
  constructor(host, place) { this.host = host; this.place = place; this.n = 0; this.list = []; this.ask = null; }
  get mine() { return !!this.ask && this.ask.me; }
  get yours() { return !!this.ask && !this.ask.me; }
  get full() { return this.list.length >= MOST; }
  // Your own spot. Naming another one while theirs is open says no to theirs
  offer(x, z) { if (this.mine || this.full) return false; this.n++; this.ask = { x: tidy(x), z: tidy(z), me: true }; return true; }
  yes() { if (!this.yours) return false; this.n++; this.list = down([...this.list, { x: this.ask.x, z: this.ask.z }]); this.ask = null; return true; }
  no() { if (!this.yours) return false; this.n++; this.ask = null; return true; }
  over() { if (this.ask || !this.list.length) return false; this.n++; this.list = []; return true; }
  // Somewhere else for the next race. The stops belonged to the old place
  move(place) { if (this.ask) return false; this.n++; this.was = this.place; this.place = place; this.list = []; return true; }
  get text() { return JSON.stringify({ k: 'plan', n: this.n, q: this.place, s: this.list.map(q => [q.x, q.z]), a: this.ask && [this.ask.x, this.ask.z] }); }
  // Would this news take you somewhere else?
  other(m) { return JSON.stringify(m.place) !== JSON.stringify(this.place); }
  // Your move crossed with something from the host, whose news still names the old place
  undone(m) { return JSON.stringify(m.place) === JSON.stringify(this.was); }
  // Takes in the other side's news, and says what it was: place, ask, yes, no or over. Nothing when it is old, or crossed with yours and yours stands
  take(m) {
    if (m.n < this.n || m.n === this.n && this.host) return ''; const had = this.list.length, asked = this.mine, moved = this.other(m); this.n = m.n; this.place = m.place; this.list = down(m.list); this.ask = m.ask && { ...m.ask, me: false };
    return moved ? 'place' : this.ask ? 'ask' : this.list.length > had ? 'yes' : this.list.length < had ? 'over' : asked ? 'no' : 'same';
  }
}
// Straight from the top to each stop and on to the road, for want of a line of your own to measure from
export const way = (t, list) => { const s = down(list), l = s[s.length - 1] || GATE; return [{ ...GATE }, ...s, { x: l.x, z: t.length }]; };
// Only places you could really ski to and stop at
export function refuse(t, list, x, z) { if (Math.abs(x) > t.half - 30) return "That's the edge of the map. Pick a place further in."; return meet.refuse(way(t, [...list, { x, z }]), list, x, z); }
export function check(t, list, at, who) { const all = [...list, at]; return meet.check(t, way(t, all), all, at, who); }
// The words on the card. `at` is a spot you have tapped and not sent yet
export function card(p, at, who) {
  if (at) return { title: '', text: p.yours ? `Instead of ${who}'s spot. They get a say too.` : `${who} has to say yes before it counts.`, go: `Ask ${who}` };
  if (p.yours) return { title: `${who} wants to stop here`, text: 'Say yes, or tap somewhere you like better.', go: 'Yes, here', no: 'Not there' };
  if (p.mine) return { title: `Waiting for ${who}`, text: "They're looking at your spot now.", go: '' };
  const n = p.list.length; if (n) return { title: n === MOST ? 'Two stops, both agreed' : 'One stop, both agreed', text: `${n === MOST ? 'Look for the blue flags' : 'Look for the blue flag'} on the way down.${n < MOST ? ' Tap the map to add one more.' : ''}`, go: 'Done', no: 'Start over' };
  return { title: 'Where will you both stop?', text: `Tap a place to pull over and wait for each other. One or two is plenty.`, go: '' };
}
export const told = (what, who) => ({ ask: `${who} picked a place to stop`, yes: `${who} said yes`, no: `${who} would rather stop somewhere else`, over: `${who} wants to start over with the stops` }[what] || '');
// After the race: did you both pull up where you said? mine, yours: 1 or 0 for each stop from the top. `bad` counts stops the map had a warning about. Null when there were none, or when somebody was buried
export function said(list, mine, yours, how, who, bad = 0) {
  if (!list?.length || how.some(h => h !== 'road')) return ''; const n = list.length, both = list.filter((_, i) => mine[i] && yours?.[i]).length, a = mine.filter(Boolean).length, b = (yours || []).filter(Boolean).length, the = n === 1 ? 'the stop' : 'both stops', warn = bad ? ` The map had a warning about ${bad === n ? n === 1 ? 'it' : 'both' : 'one of them'}, though.` : '';
  if (both === n) return `You both pulled up at ${the} you agreed on.${warn}`;
  if (!a && !b) return `Neither of you pulled up at ${n === 1 ? 'the stop' : 'either stop'} you agreed on. A plan only helps if you ski it.`;
  if (a === n || b === n) { const who1 = a === n ? 'You' : who, other = a === n ? who : 'you', k = a === n ? b : a; return `${who1} pulled up at ${the}. ${other[0].toUpperCase() + other.slice(1)} ${k ? 'missed one' : n === 1 ? "didn't" : 'made neither'}.${warn}`; }
  return `You made ${a} of the ${n} stops and ${who} made ${b}. Slow down early, and look for the blue flag.`;
}
