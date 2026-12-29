// Breaking trail: how much deep new snow slows the climb, and swapping leads with Robin to keep the pace up. Pure, from that morning's readings and the track only.
// It moves the clock and nothing else: the signs, the odds and the verdict stay as they are. Always say it is the game's own estimate.
import { FT } from './plan.js';
export const LEAST = 4, STINT = 400, SWAP = 1, STEP = 12, TIRED = 0.4;   // inches worth breaking, metres before your legs go, minutes to change places, metres in a sample, how much slower tired legs are
// New snow you'd sink into: all of yesterday's, and half of the two days before, which has settled. None on a corn day or after rain
export const depth = (b, corn = false) => (corn || b.rain ? 0 : Math.max(0, b.new24) + Math.max(0, b.new72 - Math.max(0, b.new24)) * 0.5);
export const slow = inches => (inches < LEAST ? 0 : Math.min(0.6, 0.1 + (inches - LEAST) * 0.035));
// What the snow adds to a track, in hours, with sensible swaps or alone. `move` is the time on skins without it, `easy` the metres somebody already broke. Null when there is no trail to break
export function plan(move, length, inches, crew = 1, easy = 0) {
  const f = slow(inches), far = length - easy; if (!f || !(length > 0) || far < 60) return null; const pace = move * (1 + f) / length, over = Math.max(0, far - STINT);
  return { inches: Math.round(inches), crew, pace, far, part: far < length - 1, extra: move * f * far / length + (crew > 1 ? Math.floor(far / STINT) * SWAP / 60 : over * pace * TIRED) };
}
const mins = h => { const m = Math.max(1, Math.round(h * 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
export const planText = (p, name) => (p ? ` ${p.inches} in. of new snow adds about ${mins(p.extra)} of breaking trail${p.part ? ' off the old track' : ''}${p.crew > 1 ? `, if you and ${name} swap leads` : ' on your own'}. That's the game's own estimate.` : '');
export const askText = p => (p ? ' You have to break trail.' : '');
// An old skin track (oldtrack.js) is trail somebody already broke
export const NEAR = 11;   // metres off it that still count as on it
const dist = (p, a, b) => { const x = b.x - a.x, z = b.z - a.z, u = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1))); return { d: Math.hypot(p.x - a.x - x * u, p.z - a.z - z * u), u }; };
// Where along the track a spot is, as a point number and a bit, or null when it is not on it
export function on(old, p, near = NEAR) { let best = null, least = near; for (let i = 1; i < old.length; i++) { const { d, u } = dist(p, old[i - 1], old[i]); if (d <= least) { least = d; best = i - 1 + u; } } return best; }
// Which samples of a way up are on ground somebody already broke
export const packed = (samples, old) => samples.map(p => on(old, p) != null);
// Who is in front, and how long for. Clock time beyond the plan adds up in `late`, in hours
export class Leads {
  constructor(p, length = p.far) { this.p = p; this.late = 0; this.front = 'you'; this.stint = 0; this.turn = 0; this.swaps = 0; this.auto = false; this.by = { you: 0, pal: 0 }; this.slog = 0; this.even = Math.floor(length / STINT) * SWAP / 60 / length; }
  get heavy() { return this.stint >= STINT; }
  get legs() { return this.heavy ? 'heavy' : this.stint > STINT * 0.6 ? 'tiring' : 'fresh'; }
  // Metres until whoever is in front gets heavy legs
  get left() { return Math.max(0, STINT - this.stint); }
  walk(m) {
    while (m > 0) { const d = this.auto && !this.heavy ? Math.min(m, this.left) : m, tired = Math.min(d, Math.max(0, this.stint + d - STINT)); this.stint += d; this.by[this.front] += d; this.slog += tired; this.late += tired * this.p.pace * TIRED - d * this.even; m -= d; if (this.auto && this.heavy) this.swap(); }
  }
  // On trail somebody already broke, legs come back as fast as they went
  rest(m) { this.stint = Math.max(0, this.stint - m); }
  swap() { this.front = this.front === 'you' ? 'pal' : 'you'; this.stint = 0; this.turn++; this.swaps++; this.late += SWAP / 60; }
}
export const say = (q, name) => (q.front === 'you' ? `Your legs are heavy. ${name}: "Want me in front?"` : `${name} is slowing down. Your turn in front.`);
export const swapped = (q, name) => (q.front === 'you' ? `You're in front. ${name} drops in behind.` : `${name} steps past and breaks trail. Easier back here.`);
export const legsText = (q, name) => `${q.front === 'you' ? 'You break trail' : `${name} breaks trail`}, ${q.legs} legs`;
// The end of the day: what the swapping was worth. Null when the map did it for you, with nothing much walked, and always when someone was caught or buried
export function endCard(q, how, name) {
  if (!q || q.auto || how !== 'road' && how !== 'turned') return null; const all = q.by.you + q.by.pal, ft = m => `${(Math.round(m * FT / 50) * 50).toLocaleString('en-US')} ft`, lost = Math.round(q.late * 60); if (all < STINT) return null; const share = Math.round(q.by.you / all * 10) * 10;
  if (!q.swaps) return { good: null, title: 'All that trail, all you', text: `You broke ${ft(all)} of trail through ${q.p.inches} in. of new snow and never swapped.${lost >= 2 ? ` Tired legs cost about ${lost} minutes.` : ''} Next time, let ${name} have a turn.` };
  const often = q.swaps > all / STINT * 2 + 1, good = lost < 6 && !often; return { good: good || null, title: good ? 'Good teamwork' : often ? 'A lot of changing places' : 'Swap a bit sooner', text: `You and ${name} swapped leads ${q.swaps === 1 ? 'once' : `${q.swaps} times`}, and you broke ${share}% of the trail. ${good ? 'It kept the pace up.' : often ? `Every swap takes a minute, and these cost about ${Math.max(1, lost)} in all.` : `Tired legs in front cost about ${Math.max(1, lost)} minutes.`}` };
}
// The other skier on the climb: in front when breaking trail, else just behind. Looks like a Hiker to everything that draws
export class Mate {
  constructor(hiker, wide = 2) { Object.assign(this, { h: hiker, wide, hike: true, first: false, swing: null, step: 1.7, speed: 0, steer: 0, off: -0.04, side: wide, heading: hiker.heading }); this.place(); }
  // In front, Robin drifts toward the middle of your view, so a tall phone screen still shows who is leading
  place() { const { climb: c, t, i } = this.h, at = Math.max(0, i + this.off), p = c.at(at), a = this.h.view, f = Math.max(0, Math.min(1, this.off / 0.45)) * 0.55, me = this.h.p; p.x += (me.x + Math.sin(a) * 5.4 - p.x) * f; p.z += (me.z + Math.cos(a) * 5.4 - p.z) * f; p.x += Math.cos(a) * this.side; p.z -= Math.sin(a) * this.side; this.p = { x: p.x, y: 0, z: p.z }; this.h.aside(this.p); this.p.y = t.height(this.p.x, this.p.z); }
  update(dt) {
    const h = this.h, c = h.climb, lead = c.leads?.front === 'pal', k = Math.min(1, dt * 1.1); this.off += ((lead ? 0.45 : -0.04) - this.off) * k; this.side += ((lead && this.off > 0.3 ? 0 : this.wide) - this.side) * k;
    const way = c.way(Math.max(0.25, h.i + this.off)), d = Math.atan2(Math.sin(way - this.heading), Math.cos(way - this.heading)); this.heading += d * Math.min(1, dt * (2.5 + h.rate * 0.3)); this.speed = h.speed; this.step += h.speed / 0.8 * dt * 6.283; this.place();
  }
}
