// Watch a live race back: both tracks on one clock, seen from out over the valley, and the moments worth a word. Pure.
// Each browser already hears where the other skier is, so nothing more is sent, and it is all gone when you leave. No jokes in here: someone may have been buried.
import { HZ, Replay } from './replay.js';
import { gear } from './gear.js';
export const MOST = 1200;   // seconds. A race longer than this can't be watched back
const EVERY = 0.15, TAIL = 1.5, LEAD = 5, STILL = 1.2, WAIT = 4, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Where one skier was, by the race clock
export class Track {
  constructor() { this.pts = []; this.slides = []; }
  see(t, x, z, air, head) { const l = this.pts[this.pts.length - 1]; if (!(t >= 0 && t <= MOST) || l && t - l.t < EVERY) return; this.pts.push({ t, x, z, air, head }); }
  // The blocks as they were when it let go
  slide(t, snow) { if (this.slides.length < 12 && snow.length) this.slides.push({ t, snow: snow.map(q => ({ ...q })) }); }
}
// Where they were at any moment. A gap in what was heard becomes a straight line
function sampler(track, H) {
  const P = track.pts, X = x => Math.max(-H.half, Math.min(H.half, x)), Z = z => Math.max(0, Math.min(H.length + 40, z)); let i = 0;
  return t => { while (i < P.length - 2 && P[i + 1].t <= t) i++; const a = P[i], b = P[i + 1] || a, u = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0; return { x: X(a.x + (b.x - a.x) * u), z: Z(a.z + (b.z - a.z) * u), air: a.air + (b.air - a.air) * u, head: a.head + wrap(b.head - a.head) * u }; };
}
// Even steps, the way a recorded run has them, standing still once that skier's day is over
export function even(track, terrain, end, whole) {
  const at = sampler(track, terrain), n = Math.ceil((whole + TAIL) * HZ), pts = []; for (let i = 0; i <= n; i++) pts.push(at(Math.min(i / HZ, end)));
  return pts.map((p, i) => { const q = pts[i + 1] || p, dx = q.x - p.x, dz = q.z - p.z; return { x: p.x, z: p.z, air: p.air, off: Math.hypot(dx, dz) < 0.3 ? 0 : wrap(p.head - Math.atan2(dx, dz)) }; });
}
export const offered = (mine, yours, me, you) => !!(me && you && mine && yours) && mine.pts.length > 20 && yours.pts.length > 20 && Math.max(me.t, you.t) <= MOST;
// Who stood still, who went by, what let go and who got down. a and b: { pts, end, how, slides }
export function moments(a, b, name) {
  const out = [], who = [a, b], say = (t, side, kind, text) => { const p = who[side].pts[Math.min(who[side].pts.length - 1, Math.round(t * HZ))]; out.push({ t, side, kind, text, x: p.x, z: p.z }); };
  who.forEach((r, k) => {
    const last = Math.floor(r.end * HZ); let from = -1;
    for (let i = 3 * HZ; i <= last; i++) { const p = r.pts[i], q = r.pts[i - 1], slow = Math.hypot(p.x - q.x, p.z - q.z) * HZ < STILL && i < last; if (slow && from < 0) from = i; if (!slow && from >= 0) { const s = (i - from) / HZ; if (s >= WAIT) say(from / HZ, k, 'stop', `${k ? name : 'You'} stopped for ${Math.round(s)} s`); from = -1; } }
    for (const s of r.slides) say(s.t, k, 'slide', k ? `${name} set off a slide` : 'You set off a slide');
    say(r.end, k, r.how === 'buried' ? 'buried' : 'down', r.how === 'buried' ? `${k ? `${name} was` : 'You were'} buried here` : k ? `${name} is down` : "You're down");
  });
  let ahead = 0; for (let i = 0; i <= Math.min(a.end, b.end) * HZ; i++) { const d = a.pts[i].z - b.pts[i].z, now = d > LEAD ? 1 : d < -LEAD ? -1 : 0; if (!now || now === ahead) continue; if (ahead) say(i / HZ, now > 0 ? 0 : 1, 'pass', now > 0 ? `You passed ${name}` : `${name} passed you`); ahead = now; }
  return out.sort((p, q) => p.t - q.t);
}
// The furthest apart you ever were, in metres, so the view can start wide enough for both
export const apart = (a, b) => a.reduce((m, p, i) => Math.max(m, Math.hypot(p.x - b[i].x, p.z - b[i].z)), 0);
// Your run, with your friend's beside it as `twin`. Slides run again from the blocks as they were, and each moment is an event
export class Rewind extends Replay {
  constructor(terrain, me, you, mine, yours, name) {
    const whole = Math.max(me.t, you.t), side = (r, track) => ({ pts: even(track, terrain, r.t, whole), end: r.t, how: r.how, slides: track.slides, look: r.look, score: r.score, ev: [], plan: [] }), a = side(me, mine), b = side(you, yours);
    super(terrain, a); this.twin = new Replay(terrain, b); this.twin.setGear(gear(b.look)); this.moments = moments(a, b, name); this.told = 0; this.falls = [...a.slides, ...b.slides].sort((p, q) => p.t - q.t); this.fell = 0; this.wide = apart(a.pts, b.pts);
  }
  step() {
    while (this.falls[this.fell]?.t <= this.time) this.snow.push(...this.falls[this.fell++].snow.map(q => ({ ...q })));
    super.step(); while (this.moments[this.told]?.t <= this.time) this.emit('moment', this.moments[this.told++]);
  }
}
