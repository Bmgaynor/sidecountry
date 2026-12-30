// Arm signals in a live race: three things to say once you have stopped, and how much of the steep ground the two of you skied one at a time. Pure.
// The arms match the ones in topcheck.js. They are the game's own, and the words must say so. There is no free text, so nothing unkind can be sent.
export const SIGNALS = { come: ['Come down', 'up'], wait: ['Wait', 'out'], here: ['Stop here', 'wide'] };
export const known = k => typeof k === 'string' && Object.hasOwn(SIGNALS, k);
const HOLD = 3.6, GRACE = 1.4, AGAIN = 1, STEEP = 30, FEW = 4;
// Arms going up, staying there a moment and coming down again. `pose` and `k` are all the drawing needs
export class Arms {
  constructor() { this.pose = ''; this.k = this.left = 0; }
  show(k) { this.pose = SIGNALS[k][1]; this.left = HOLD; }
  drop() { this.left = 0; }
  get up() { return this.left > 0; }
  step(dt) { this.left = Math.max(0, this.left - dt); this.k += ((this.left > 0 ? 1 : 0) - this.k) * Math.min(1, dt * 9); if (this.k < 0.01) this.k = 0; }
}
// Your own three buttons: there while you stand still, and a moment longer, because a thumb has to let go of the brake to reach them
export class Hands {
  constructor() { this.open = 0; this.last = -9; this.arms = new Arms(); }
  get ready() { return this.open > 0; }
  step(sim, dt) {
    const ok = !sim.over && sim.grounded && sim.tumble <= 0 && sim.time > 3 && !(sim.nearest < 90); this.open = !ok || sim.speed > 5 ? 0 : sim.speed < 2 ? GRACE : Math.max(0, this.open - dt);
    if (!ok || sim.speed > 5) this.arms.drop(); this.arms.step(dt);
  }
  give(k, t) { if (!known(k) || !this.ready || t - this.last < AGAIN) return false; this.last = t; this.arms.show(k); return true; }
}
// Signals from the other side come no faster than you could make them
export class Ears { constructor() { this.last = -9; } ok(t) { if (t - this.last < AGAIN * 0.8) return false; this.last = t; return true; } }
// Time spent skiing ground over 30 degrees, and how much of it with the other one standing still or already down
export class Turns {
  constructor(t) { this.t = t; this.alone = this.both = 0; }
  steep(p) { const g = this.t.grad(p.x, p.z); return Math.atan(Math.hypot(g.x, g.z)) * 180 / Math.PI > STEEP; }
  // Each: { p, moving }
  step(dt, a, b) { if (!(a.moving && this.steep(a.p) || b.moving && this.steep(b.p))) return; if (a.moving && b.moving) this.both += dt; else this.alone += dt; }
  // Rounded on purpose: each screen sees the other skier a moment late
  get share() { const n = this.alone + this.both; return n < FEW ? null : Math.round(this.alone / n * 10) * 10; }
  say() {
    const n = this.share; if (n === null) return ''; const often = n === 100 ? 'all' : n ? `about ${n}%` : 'none';
    return `On ground over ${STEEP}°, you skied one at a time for ${often} of it. ${n === 100 ? 'One of you was always free to help.' : n >= 70 ? 'Most of the way, one of you was free to help.' : 'Next time, one skis while the other waits out of the way and watches.'}`;
  }
}
