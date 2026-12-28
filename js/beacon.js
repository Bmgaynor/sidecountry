// Beacon practice: a practice beacon in a bag, buried in a field by the parking lot. Never a person. Pure.
// Steps and distances follow Avalanche Canada (avysavvy.avalanche.ca) and the ICAR search phases: 40 m strips, slow down at 3 m, a 25 cm probe spiral, dig from downhill.
// How quickly you walk, probe and dig is invented, and quicker than real life. The page says so.
import { rng } from './terrain.js';
export const RANGE = 20, NEAR = 3, BAG = 0.3, GRID = 0.25, PROBE = 1.1, SCOOP = 0.45;
// Metres. +y is downhill.
export const FIELDS = { small: { name: 'Small field', w: 26, l: 52, from: 34, deep: [0.6, 0.9] }, full: { name: 'Full field', w: 60, l: 80, from: 30, deep: [1, 1.6] } };
export const PHASES = ['signal', 'coarse', 'fine', 'probe', 'dig'], NAMES = { signal: 'Signal', coarse: 'Coarse', fine: 'Fine', probe: 'Probe', dig: 'Dig' };
export const SIDES = { down: 1, at: 1.5, up: 2 };

// A beacon's signal is lopsided: stronger off its two ends, and the arrow follows the curve of the field, not a straight line.
export function signal(b, x, y) {
  const rx = x - b.x, ry = y - b.y, r = Math.hypot(rx, ry, b.depth), c = (rx * b.m[0] + ry * b.m[1] + b.depth * b.m[2]) / r;
  return { read: r / (1 + 3 * c * c) ** (1 / 6), dx: 3 * c * rx / r - b.m[0], dy: 3 * c * ry / r - b.m[1] };
}
// Where the nth probe goes: a square spiral, 25 cm apart
export function spiral(n) {
  let x = 0, y = 0, dx = 1, dy = 0, run = 1, step = 0, turns = 0;
  for (let i = 0; i < n; i++) { x += dx; y += dy; if (++step === run) { step = 0; [dx, dy] = [-dy, dx]; if (++turns % 2 === 0) run++; } }
  return [x * GRID, y * GRID];
}
export class Search {
  constructor(seed, level = 'small') {
    const f = this.field = FIELDS[level] || FIELDS.small, r = rng(seed); r(); this.seed = seed; this.level = FIELDS[level] ? level : 'small';
    const a = r() * Math.PI * 2, tilt = (r() - 0.5) * 0.6;
    this.bag = { x: 5 + r() * (f.w - 10), y: f.from + r() * (f.l - f.from - 4), depth: f.deep[0] + r() * (f.deep[1] - f.deep[0]), m: [Math.cos(a) * Math.cos(tilt), Math.sin(a) * Math.cos(tilt), Math.sin(tilt)] };
    Object.assign(this, { x: f.w / 2, y: 1, face: Math.PI / 2, time: 0, phase: 'signal', at: {}, read: null, arrow: null, trend: 0, low: null, crumbs: [], path: [[f.w / 2, 1]], holes: [], base: null, busy: 0, strike: null, side: null, scoops: 0, need: 0, tick: 0, past: [] });
  }
  // The number and the arrow, a few times a second like a real one
  sense() {
    const s = signal(this.bag, this.x, this.y); if (s.read > RANGE) { this.read = this.arrow = null; this.trend = 0; this.past = []; return; }
    this.read = Math.round(s.read * 10) / 10; let a = Math.atan2(s.dy, s.dx); if (Math.cos(a - this.face) < 0) a += Math.PI;   // it can't tell front from back, so it guesses ahead
    this.arrow = this.read <= NEAR ? null : a;
    if (!this.at.signal) { this.at.signal = this.time; this.phase = 'coarse'; }
    if (this.read <= NEAR && !this.at.coarse) { this.at.coarse = this.time; this.phase = 'fine'; }
    if (this.moving) { this.past.push(s.read); if (this.past.length > 7) this.past.shift(); const d = s.read - this.past[0], g = this.read <= NEAR ? 0.03 : 0.25; this.trend = this.past.length < 5 ? 0 : d > g ? 1 : d < -g ? -1 : 0; }
    if (this.read <= NEAR + 1) { const l = this.crumbs.at(-1); if (!l || Math.hypot(l.x - this.x, l.y - this.y) > 0.22) this.crumbs.push({ x: this.x, y: this.y, r: this.read }); if (!this.low || s.read < this.low.s) this.low = { x: this.x, y: this.y, r: this.read, s: s.read }; }
  }
  get pace() { return this.read == null ? 3.6 : this.read <= NEAR ? 0.6 : Math.min(3.2, 0.9 + (this.read - NEAR) * 0.3); }
  update(dt, move) {
    if (this.phase === 'done') return; this.time += dt;
    if (this.phase === 'dig') return;
    if (this.busy > 0) { this.busy -= dt; if (this.busy <= 0) this.land(); return; }
    const n = move ? Math.hypot(move[0], move[1]) : 0; this.moving = n > 0.01;
    if (this.moving) {
      const v = this.pace * dt / n, f = this.field; this.face = Math.atan2(move[1], move[0]); this.x = Math.max(0.5, Math.min(f.w - 0.5, this.x + move[0] * v)); this.y = Math.max(0.5, Math.min(f.l - 0.5, this.y + move[1] * v));
      const p = this.path.at(-1); if (Math.hypot(p[0] - this.x, p[1] - this.y) > 0.6) this.path.push([this.x, this.y]);
      if (this.base && Math.hypot(this.base.x - this.x, this.base.y - this.y) > 0.12) this.base = null;
    }
    this.tick -= dt; if (this.tick <= 0) { this.tick = 0.2; this.sense(); }
  }
  get canProbe() { return (this.phase === 'fine' || this.phase === 'probe') && this.busy <= 0 && this.read != null && this.read <= NEAR; }
  // Each press puts the probe in at the next spot on the spiral. Walk away and the next press starts a new one.
  probe() {
    if (!this.canProbe) return false; if (!this.at.fine) this.at.fine = this.time; this.phase = 'probe'; this.moving = false;
    this.base ||= { x: this.x, y: this.y, n: 0 }; const [x, y] = spiral(this.base.n++); this.next = { x: this.base.x + x, y: this.base.y + y }; this.busy = PROBE; return true;
  }
  land() {
    this.busy = 0; const h = this.next, b = this.bag; h.hit = Math.hypot(h.x - b.x, h.y - b.y) <= BAG; this.holes.push(h);
    if (h.hit) { this.strike = h; this.at.probe = this.time; this.phase = 'dig'; }
  }
  start(side) { if (this.phase !== 'dig' || this.side || !SIDES[side]) return false; this.side = side; this.need = Math.round(this.bag.depth * 13 * SIDES[side]); return true; }
  scoop() { if (this.phase !== 'dig' || !this.side) return false; if (++this.scoops >= this.need) { this.at.dig = this.time; this.phase = 'done'; } return true; }
}
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const feet = m => `${Math.round(m * 3.281 * 2) / 2} ft`;
export function hint(s, touch = false) {
  if (s.phase === 'signal' && s.path.length < 6) return `No signal yet. ${touch ? 'Hold' : 'Use the arrow keys, or hold'} on the snow to walk that way.`;
  if (s.phase === 'signal') return s.field.w > 40 ? 'No signal yet. Work downhill in wide zigzags, no more than 40 m apart.' : 'No signal yet. Walk downhill until the beacon picks something up.';
  if (s.phase === 'coarse') return s.read == null ? 'You lost the signal. Go back to where you had it.' : s.trend > 0 ? 'The number is going up. Turn around.' : 'Got a signal. Follow the arrow and watch the number drop. The path may curve.';
  if (s.phase === 'fine') return s.read == null || s.read > NEAR ? 'Too far. Come back to the low numbers.' : s.trend > 0 ? 'Going up again. Back up to your lowest number, then try the other direction.' : s.crumbs.length < 14 ? 'Slow down, beacon low. Cross back and forth, then side to side, to find the lowest number.' : `Lowest so far: ${s.low.r.toFixed(1)}. Stand on the yellow dot and probe.`;
  if (s.phase === 'probe') return s.busy > 0 ? 'Probe straight in…' : !s.base ? 'New spot. Probe here to start a new spiral.' : s.base.n >= 13 ? 'Still nothing. Go back and look for a lower number.' : 'Snow all the way down. Probe again, 25 cm over, spiraling out.';
  if (s.phase === 'dig') return !s.side ? `That's the bag, ${feet(s.bag.depth)} down. Leave the probe in. Where do you start digging?` : 'Hold to dig.';
  return '';
}
// The five times, and the one thing most worth practising
export function result(s) {
  const splits = []; let last = 0; for (const p of PHASES) { splits.push([p, s.at[p] - last]); last = s.at[p]; }
  const n = s.holes.length, small = s.level === 'small', took = Object.fromEntries(splits);
  const tip = s.side === 'up' ? 'You dug from the uphill side, so the snow kept sliding back in. Start downhill of the probe and dig in toward it.' : s.side === 'at' ? 'Digging straight down at the probe makes a narrow hole. Start downhill of it and dig in toward the bag.'
    : n > 9 ? `It took ${n} probes. A few more slow seconds finding the lowest number saves a lot of probing.` : took.fine > 40 ? 'The fine search took longest to settle. Cross once each way, go back to the lowest number, then start probing.' : took.coarse > (small ? 20 : 28) ? 'You lost time following the arrow. When the number climbs, turn around right away.' : took.signal > (small ? 9 : 45) ? 'Getting a signal took a while. Cover the field in wide strips and keep moving until the first number shows.' : 'Tidy search, with every step in order. Bury it again and see if it holds up.';
  return { total: s.at.dig, splits, probes: n, tip };
}
export function parseBest(t) { try { const o = JSON.parse(t), q = {}; for (const k in FIELDS) if (Number.isFinite(o?.[k]) && o[k] > 5 && o[k] < 36000) q[k] = o[k]; return q; } catch { return {}; } }
