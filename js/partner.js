// Robin, who skis with you: follows your track, calls out what the map would call suspect, and waits when asked. Pure.
// Robin reads slope angle and wind side like a careful friend, and does not know where the slab really is.
import { spot } from './plan.js';
export const NAME = 'Robin', SOLO = 300, LOOK = { hat: 'pom', hatColor: 'yellow', jacket: 'purple', pants: 'black', pack: 'day', packColor: 'yellow', skis: 'white' };
const GAP = 20, NEAR = 6;
export class Partner {
  constructor(sim) { this.sim = sim; this.t = sim.t; this.at = 0; this.v = 0; this.steer = 0; this.heading = 0; this.waiting = false; this.solo = 0; this.quiet = 5; this.look = 0; this.pull = 0; this.gap = GAP; this.beside = 1.7; this.short = 0; this.lost = false; this.path = [{ x: 5, z: 0, s: 0 }]; this.p = this.spotOn(5, 0); }
  spotOn(x, z) { return { x, y: this.t.height(x, z), z }; }
  get far() { return Math.hypot(this.p.x - this.sim.p.x, this.p.z - this.sim.p.z); }
  // Close enough, and slow enough, to talk
  get canAsk() { return !this.waiting && !this.sim.over && this.sim.speed < 2 && this.far < 14 && !(this.sim.nearest < 90); }
  ask() { if (!this.canAsk) return false; this.waiting = true; this.at = this.path[this.path.length - 1].s; this.pull = 0; this.from = { ...this.p }; return true; }
  // Planned stops: Robin holds at the top or beside you until you reach the next one
  hold() { this.waiting = true; this.pull = this.v = 0; this.from = { ...this.p }; }
  release() { if (Math.hypot(this.from.x - this.sim.p.x, this.from.z - this.sim.p.z) >= 60) this.solo++; this.waiting = false; this.rush = Math.max(19, Math.min(40, (this.path[this.path.length - 1].s - this.at) / 6)); }   // a long pitch goes quicker, so you aren't left standing
  // You both went back up your track: start again from there
  regroup(p, heading) { this.path = [{ x: p.x, z: p.z, s: 0 }]; this.at = this.v = this.steer = this.pull = this.rush = 0; this.heading = heading; if (!this.waiting) this.p = this.spotOn(p.x + Math.cos(heading) * 2.6, p.z - Math.sin(heading) * 2.6); }
  // You are out of the way: Robin's turn. True when you really skied that stretch one at a time.
  call() { if (!this.waiting) return false; const far = Math.hypot(this.from.x - this.sim.p.x, this.from.z - this.sim.p.z); if (far < 60) return false; this.waiting = false; this.solo++; return true; }
  step(dt) {
    const s = this.sim, l = this.path[this.path.length - 1], d = Math.hypot(s.p.x - l.x, s.p.z - l.z);
    if (d > 3) this.path.push({ x: s.p.x, z: s.p.z, s: l.s + d });
    if (this.waiting) { this.v = this.steer = 0; return; }
    const end = this.path[this.path.length - 1].s; let want = Math.max(this.at, end - (s.speed < 2.5 ? NEAR : this.gap));
    if (this.short > 0 && s.speed < 2.5 && end > 150) { want = Math.max(this.at, Math.min(want, end - 45)); if (want - this.at < 3) { this.lost ||= this.far > 12; this.short -= dt; } }   // nobody said where to stop, so Robin waits up there a moment
    if (want - this.at < 12) this.rush = 0; const target = Math.min(this.rush || 19, (want - this.at) * (this.rush ? 1.4 : 0.9)); this.v += (target - this.v) * Math.min(1, dt * 2.5); this.at = Math.min(end, this.at + this.v * dt);
    while (this.path.length > 2 && this.path[1].s <= this.at) this.path.shift();
    const a = this.path[0], b = this.path[1] || a, u = b.s > a.s ? Math.min(1, (this.at - a.s) / (b.s - a.s)) : 0, side = 2.6;   // a ski length off your track, not on top of it
    const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, way = b === a ? this.heading : Math.atan2(b.x - a.x, b.z - a.z), turn = Math.atan2(Math.sin(way - this.heading), Math.cos(way - this.heading));
    this.pull += ((s.speed < 2.5 && this.far < 13 ? 1 : 0) - this.pull) * Math.min(1, dt * 2);   // stopped: glide up beside you, where you can see each other
    this.heading += turn * Math.min(1, dt * 4); this.steer += (Math.max(-1, Math.min(1, -turn * 2)) - this.steer) * Math.min(1, dt * 5); const k = this.pull, h = s.heading, X = x + Math.cos(this.heading) * side, Z = z - Math.sin(this.heading) * side;
    this.p = this.spotOn(X + (s.p.x + Math.cos(h) * this.beside + Math.sin(h) * 2.6 - X) * k, Z + (s.p.z - Math.sin(h) * this.beside + Math.cos(h) * 2.6 - Z) * k);
  }
  // What Robin shouts, if anything. Quiet while waiting, and always quiet once something is moving.
  say(dt) {
    this.quiet -= dt; this.look -= dt; const s = this.sim; if (this.quiet > 0 || this.look > 0 || this.waiting || s.over || s.nearest < 200 || s.speed < 3) return ''; this.look = 0.4;
    const bad = off => { let n = 0; for (const d of [30, 45, 60]) { const a = s.heading + off; if (spot(this.t, s.p.x + Math.sin(a) * d, s.p.z + Math.cos(a) * d).suspect) n++; } return n >= 2; };
    const l = bad(0.6), r = bad(-0.6), m = bad(0); if (!l && !r && !m) return ''; this.quiet = 9;   // +x is the skier's left
    return l && r ? 'Loaded on both sides' : l ? 'Loaded left. Stay right' : r ? 'Loaded right. Stay left' : 'Loaded straight ahead';
  }
}
