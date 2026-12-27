// The bump: a short snowmobile ride back up the practice mountain. Pure. It looks like a Sim to everything that draws.
// Invented terrain only. Nobody rides a sled up the real lines in this game.
import { Sim, DT } from './sim.js';
import { Terrain, clamp } from './terrain.js';
const START = 640;
export const PAR = 30, TOP = 500;   // seconds for a tidy ride, and the most it can be worth
// What the ride adds to your next run: all of it for a quick one, nothing for a slow one
export const bumpBonus = t => Math.round(clamp((PAR + 15 - t) / 22, 0, 1) * TOP / 10) * 10;
// The same mountain by the easy side: no cliff bands, wind lips or pillows in the way
export function bumpHill(seed, kind) { const t = new Terrain(seed, kind); t.cliffs = []; t.kickers = []; t.pillows = []; t.chute = null; return t; }
export class Sled extends Sim {
  constructor(terrain) {
    super(terrain.seed, terrain); this.sled = true; this.airbag = false; this.go = 9; this.bog = 0; this.bogs = 0; let x = 0;
    for (let i = 0; i < 40; i++) { const q = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 5; if (!this.near(q, START, 7) && !this.near(q, START - 14, 6)) { x = q; break; } }
    this.p = { x, y: terrain.height(x, START), z: START }; this.heading = Math.PI; this.v = { x: 0, y: 0, z: -this.go }; this.fresh = true;
  }
  near(x, z, r) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (this.t.tile(Math.floor(x / 48) + a, Math.floor(z / 48) + b).some(k => Math.hypot(k.x - x, k.z - z) < r)) return true; return false; }
  // The engine always pulls. Climb straight up something steep and it bogs down, so pick a line across the hill
  step(input) {
    if (this.over) return; const { p, t } = this, dt = DT; this.time += dt; this.tumble = 0; this.steer += (clamp(input.steer || 0, -1, 1) - this.steer) * Math.min(1, dt * 8);
    this.heading -= this.steer * (1.1 + Math.min(1, this.go / 10)) * dt; const fx = Math.sin(this.heading), fz = Math.cos(this.heading), g = t.grad(p.x, p.z), up = g.x * fx + g.z * fz;
    const pull = 13.5 * (input.tuck ? 1.12 : 1) - 9.81 * up * 1.35 - 0.021 * this.go * this.go - Math.abs(this.steer) * 1.2 - (input.brake ? 16 : 0); this.go = clamp(this.go + pull * dt, 0, 26);
    if (this.go < 2.5) { this.bog += dt; if (this.bog > 0.9) { this.bog = 0; this.bogs++; this.go = 7; this.emit('bog'); } } else this.bog = 0;
    p.x += fx * this.go * dt; p.z += fz * this.go * dt;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of t.tile(Math.floor(p.x / 48) + a, Math.floor(p.z / 48) + b)) {
      const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz) || 1, r = k.r + 0.6; if (d > r) continue; if (this.go > 5) { this.emit('bonk'); this.crashes++; } this.go *= 0.35; p.x = k.x + dx / d * r; p.z = k.z + dz / d * r; this.heading -= Math.sign(dx * fz - dz * fx || 1) * -0.35;
    }
    if (Math.abs(p.x) > t.half) p.x = Math.sign(p.x) * t.half; if (p.z > START + 60) p.z = START + 60;
    const y = t.height(p.x, p.z); this.v = { x: fx * this.go, y: (y - p.y) / dt, z: fz * this.go }; if (Math.abs(this.v.y) > 30) this.v.y = 0; p.y = y; this.grounded = true; this.top = Math.max(this.top, this.go);
    if (p.z <= t.rope + 12) { this.over = 'top'; this.emit('over', { how: 'top' }); }
  }
}
