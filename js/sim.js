// Pure game simulation: no DOM, no rendering. Fixed step.
import { GATE_HALF, Terrain, clamp, rng, smooth } from './terrain.js';
import { walk } from './plan.js';
import { BONUS, RADIUS } from './safe.js';
import { STOCK_GEAR } from './gear.js';
import { surface } from './corn.js';
export const DT = 1 / 120;
const G = 9.81, GAP = 6.4;   // metres between two trunks that counts as a tight gap

const timberAt = s => s.t.cover?.(s.p.x, s.p.z) || 0;

export class Sim {
  // Pass a terrain to ski it, or leave it out for a generated mountain
  constructor(seed, terrain = new Terrain(seed)) {
    this.t = terrain;
    this.rand = rng(seed ^ 0x5bd1e995);
    // A surveyed top can sit just behind the crest. Start past it, or you slide off the wrong side
    let z = 4; if (terrain.real) { for (let q = 5; q <= 40; q++) if (terrain.height(0, q) > terrain.height(0, z) + 0.05) z = q; if (z > 4) z += 4; }
    this.p = { x: 0, y: this.t.height(0, z), z };
    this.v = { x: 0, y: 0, z: 2 };
    this.heading = 0; this.steer = 0; this.air = 0; this.grounded = true;
    this.spin = 0; this.tumble = 0; this.grace = 0;
    this.time = 0; this.score = 0; this.links = 0; this.bestLinks = 0; this.lastTurn = -9;
    this.swing = 0; this.swingDir = 0;
    this.stress = 0; this.warned = false; this.cool = 0; this.slides = 0;
    this.snow = [];            // moving avalanche debris
    this.bury = 0; this.setGear(STOCK_GEAR); this.over = null;
    this.bestDrop = 0; this.clear = 0; this.top = 0; this.airTotal = 0; this.crashes = 0; this.freshDist = 0; this.dist = 0;
    this.visited = new Map(); this.fresh = true; this.popHeld = false;
    this.skidT = 0; this.kick = 0; this.skidDir = 1; this.skidRest = 0; this.skidHeld = false; this.skids = 0;
    this.deep = terrain.weather?.deep || 0; this.flat = terrain.weather?.flat || 0; this.treed = 0; this.inChute = null; this.chuteDone = false; this.stack = null; this.hops = this.pillowed = this.gaps = this.row = 0; this.passed = []; this.gapT = -9; this.ice = this.mush = this.corn = 0; this.cornDist = 0; this.snowQuiet = 1.5;   // deep new snow, and light too flat to read
    this.ev = []; this.trail = []; this.marks = null; this.spots = []; this.bank = 0; this.still = 0;
  }
  // A line drawn before the run. Marks every 20 m count as held when you pass within 24 m.
  setPlan(pts) {
    this.plan = pts; this.marks = walk(pts, 20).map(q => ({ ...q, hit: false }));
    this.planDone = pts[pts.length - 1].z >= this.t.length - 60;
  }
  setGear(g) { this.gear = g; this.airbag = g.bags > 0; this.spare = Math.max(0, g.bags - 1); }
  // Safe spots on the way down. Stop in one to bank your score: a later slide cannot take it.
  setSpots(list) { this.spots = list.map(q => ({ ...q, done: false })); }
  regroup(dt) {
    const { p } = this, q = this.spots.find(s => !s.done && Math.hypot(s.x - p.x, s.z - p.z) < RADIUS); this.inSpot = !!q;
    this.still = q && this.grounded && this.tumble <= 0 && this.speed < 2 && !(this.nearest < 90) ? this.still + dt : 0;
    if (this.still < 0.5) return; this.still = 0; q.done = true; this.score += BONUS; this.bank = this.score; this.emit('bank', { n: Math.round(this.bank) });
  }
  get held() { return this.marks ? this.marks.filter(m => m.hit).length / this.marks.length : 0; }
  get speed() { return Math.hypot(this.v.x, this.v.y, this.v.z); }
  get mult() { return Math.min(5, 1 + Math.floor(this.links / 4) * 0.5); }
  emit(type, data = {}) { this.ev.push({ type, ...data }); }
  add(points, label) { const n = Math.round(points * this.mult); this.score += n; if (label) this.emit('score', { n, label }); }

  // How far the skis point away from the way you are going, mid-skid
  get yaw() { return -this.skidDir * this.kick * 1.3; }
  // A speed check: kick the skis sideways for a moment, then let them swing back onto the same course.
  // Kicks to the side you are steering, or swaps sides each time. Hold it for a longer one.
  skidding(input, down) {
    const press = input.skid && !this.skidHeld, dt = DT; this.skidHeld = !!input.skid; this.skidRest = Math.max(0, this.skidRest - dt);
    if (press && this.grounded && !down && this.skidT <= 0 && this.skidRest <= 0 && this.speed > 4) {
      const lean = input.steer || this.steer; this.skidDir = Math.abs(lean) > 0.12 ? Math.sign(lean) : -this.skidDir; this.skidT = 1.5; this.skidMin = 0.9; this.skids++; this.emit('skid', { dir: this.skidDir, speed: this.speed });
    }
    if (this.skidT > 0) { this.skidT -= dt; if (!input.skid && this.skidT < this.skidMin || !this.grounded || down || this.speed < 2) { this.skidT = 0; } if (this.skidT <= 0) this.skidRest = 0.35; }
    this.kick += ((this.skidT > 0 ? 1 : 0) - this.kick) * Math.min(1, dt * (this.skidT > 0 ? 15 : 9)); if (this.kick < 0.004) this.kick = 0;
    if (this.kick) this.lastTurn += dt * this.kick;   // a speed check never costs you your linked turns
  }

  // input: steer -1 (left) .. 1 (right), brake, tuck, pop, skid
  step(input) {
    if (this.over) return;
    const { p, v, t } = this, dt = DT;
    this.time += dt; this.grace = Math.max(0, this.grace - dt); this.cool = Math.max(0, this.cool - dt);
    const down = this.tumble > 0;
    const want = down ? 0 : clamp(input.steer || 0, -1, 1);
    this.steer += (want - this.steer) * Math.min(1, dt * 9 * this.gear.quick);

    this.skidding(input, down);

    const g = t.grad(p.x, p.z), inv = 1 / Math.sqrt(1 + g.x * g.x + g.z * g.z);
    const n = { x: -g.x * inv, y: inv, z: -g.z * inv };
    const h = t.height(p.x, p.z);
    const pop = input.pop && !this.popHeld; this.popHeld = !!input.pop;

    v.y -= G * dt;
    if (this.grounded) {
      let vn = v.x * n.x + v.y * n.y + v.z * n.z;
      // The ground is falling away faster than legs can follow: take off.
      const stack = t.pillows.length ? t.pillowAt(p.x, p.z) : null;   // pillows roll away sooner than a wind lip
      if (vn > (stack ? 0.7 : 2.1) * G * dt && this.speed > (stack ? 5 : 7) || pop && !down) {
        this.grounded = false; this.air = 0; this.spin = 0; this.clear = 0;
        this.off = stack; if (stack && stack !== this.stack) { this.stack = stack; this.hops = 0; }
        if (pop) { v.y += 4.4 * this.gear.pop; this.emit('pop'); }
      } else {
        v.x -= n.x * vn; v.y -= n.y * vn; v.z -= n.z * vn;
        this.ski(input, n, down);
      }
    }
    if (!this.grounded) {
      this.air += dt;
      const turn = -this.steer * 4.6 * dt;
      this.heading += turn; this.spin += turn;
    }
    p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    const h2 = t.height(p.x, p.z);
    if (this.grounded) p.y = h2;
    else { this.clear = Math.max(this.clear, p.y - h2); if (p.y <= h2) { p.y = h2; this.land(); } }
    if (p.z < -20) { p.z = -20; v.z = Math.max(0, v.z); }
    if (t.real && Math.abs(p.x) > t.half) { p.x = Math.sign(p.x) * t.half; v.x = 0; }

    if (down) { this.tumble -= dt; if (this.tumble <= 0) { this.heading = Math.atan2(v.x, v.z) || 0; this.grace = 1.2; } }
    if (t.rope && !this.out && p.z >= t.rope) this.boundary();
    if (t.thaw) this.feel(g, dt);
    if (this.stack && (p.z > this.stack.end + 6 || Math.abs(p.x - this.stack.x) > 20)) { if (this.hops > 1 && this.tumble <= 0) { this.add(60 * this.hops * this.hops, `${this.hops} pillows`); this.pillowed += this.hops; } this.stack = null; this.hops = 0; }
    if (t.chute) this.couloir();
    this.trees(); this.track(dt); this.stability(dt); this.debris(dt); if (this.spots.length) this.regroup(dt);
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.z - last.z) > 6) {
      this.trail.push({ x: p.x, z: p.z });
      if (this.marks) for (const m of this.marks) if (!m.hit && Math.hypot(m.x - p.x, m.z - p.z) < 24) m.hit = true;
    }
    this.top = Math.max(this.top, this.speed);
    if (p.z >= t.length && !this.over) this.finish('road');
  }

  // Spring snow: frozen, corn or mush, depending on what the sun has done to this slope
  feel(g, dt) {
    const s = this.t.soft(this.p.x, this.p.z, g), kind = surface(s); this.ice = 1 - smooth(-0.15, 0.1, s); this.mush = smooth(1.05, 1.5, s); this.corn = 1 - this.ice - this.mush;
    if (this.grounded && this.tumble <= 0) this.cornDist += this.corn * this.speed * dt;
    this.snowQuiet -= dt; if (kind === this.snowKind || !this.grounded || this.snowQuiet > 0) return; this.snowKind = kind; this.snowQuiet = 5; this.emit('snow', { kind });
  }
  // What a turn is worth here
  get worth() { return 1 + 0.5 * this.deep + 0.7 * this.corn - 0.6 * this.ice - 0.5 * this.mush; }

  // In at the top and out at the bottom, between the walls. Falling on the way still counts, for less
  couloir() {
    const { p, t } = this, c = t.chute, off = t.chuteAt(p.x, p.z);
    if (!this.inChute) { if (!this.chuteDone && p.z > c.z + 8 && p.z < c.z + 40 && off < 8) { this.inChute = { falls: this.crashes }; this.emit('chute'); } return; }
    if (p.z > c.end) { const clean = this.crashes === this.inChute.falls && !(this.nearest < 90); this.inChute = null; this.chuteDone = true; if (this.tumble <= 0) this.add(clean ? 900 : 300, clean ? 'Couloir, clean' : 'Couloir'); } else if (off > 24) this.inChute = null;
  }

  // Out of the resort: through the gate is worth a little, over or under the rope is not
  boundary() {
    const { p, v } = this; this.out = true;
    if (Math.abs(p.x) < GATE_HALF) { this.score += 150; this.emit('gate'); return; }
    if (p.y - this.t.height(p.x, p.z) > 1.4) return;
    v.x *= 0.3; v.y *= 0.3; v.z *= 0.3; this.links = 0; this.emit('rope');
  }

  ski(input, n, down) {
    const { v } = this, dt = DT, sp = this.speed;
    // Turn rate eases off with speed; released skis drift back to the fall line.
    this.heading -= (this.steer * this.gear.quick * (1 - 0.55 * this.kick) * (2.5 - Math.min(1.1, sp * 0.045)) + this.skidDir * this.kick * 0.22) * dt;
    const fall = Math.atan2(n.x, n.z), off = Math.atan2(Math.sin(fall - this.heading), Math.cos(fall - this.heading));
    if (!down) this.heading += off * (1 - Math.abs(this.steer)) * 0.55 * dt;
    let fx = Math.sin(this.heading), fz = Math.cos(this.heading), fy = -(fx * n.x + fz * n.z) / n.y;
    const m = Math.hypot(fx, fy, fz); fx /= m; fy /= m; fz /= m;
    let f = v.x * fx + v.y * fy + v.z * fz;
    let sx = v.x - f * fx, sy = v.y - f * fy, sz = v.z - f * fz;
    const side = Math.hypot(sx, sy, sz);
    const keep = Math.exp(-(down ? 0.6 : 5.2 - (2.7 - this.gear.edge) * this.ice + 1.3 * this.corn) * dt), lost = side * (1 - keep);
    if (!down) f += Math.sign(f || 1) * lost * 0.62;           // carving hands most of the skid back as glide
    // The groomer is a slow zone: time to look at the gate, not a race to it
    const powder = this.groomed ? 0.35 : (this.fresh ? 1 : 0.7) * (1 + 1.6 * this.deep * this.gear.float - 0.55 * this.ice - 0.4 * this.corn + 1.9 * this.mush * this.gear.float);
    let drag = 0.35 * powder + (this.groomed ? 0.021 : input.tuck ? 0.0052 : 0.0092) * f * f;
    if (input.brake) drag += 7.5 - 3 * this.ice;
    drag += (13 - 5 * this.ice) * this.kick * Math.min(1, sp / 6);
    if (down) drag += 5 - 3 * this.ice;
    f = Math.abs(f) <= drag * dt ? 0 : f - Math.sign(f) * drag * dt;
    if (f < 3.2 && !down && !input.brake && !this.kick) f += (f < 0.8 ? 3.4 : 2.1) * dt; // skate and pole across the flats
    v.x = f * fx + sx * keep; v.y = f * fy + sy * keep; v.z = f * fz + sz * keep;
    // Linked turns
    if (!down && sp > 6 && Math.abs(this.steer) > 0.35) {
      const d = Math.sign(this.steer);
      if (d !== this.swingDir) { this.swingDir = d; this.swing = 0; }
      const before = this.swing; this.swing += Math.abs(this.steer) * dt * 2;
      if (before < 0.55 && this.swing >= 0.55) {
        this.links = this.time - this.lastTurn < 3.2 ? this.links + 1 : 1;
        this.lastTurn = this.time; this.bestLinks = Math.max(this.bestLinks, this.links);
        if (this.fresh) {
          // Deep days pay more per turn, and on a flat-light day the timber is where the good skiing is
          const n = (40 + sp * 2) * this.worth; this.add(n);
          if (this.flat > 0.5 && timberAt(this) > 0.2) { const more = Math.round(n * 0.5); this.treed += more; this.add(more); }
        }
        this.emit('turn', { links: this.links });
      }
    }
    if (this.time - this.lastTurn > 3.6) this.links = 0;
  }

  land() {
    const { v, t, p } = this, air = this.air;
    const g = t.grad(p.x, p.z), inv = 1 / Math.sqrt(1 + g.x * g.x + g.z * g.z);
    const n = { x: -g.x * inv, y: inv, z: -g.z * inv };
    const vn = Math.min(0, v.x * n.x + v.y * n.y + v.z * n.z);
    v.x -= n.x * vn; v.y -= n.y * vn; v.z -= n.z * vn;
    this.grounded = true; if (this.off && air > 0.2 && this.off === this.stack) this.hops++;
    if (air < 0.3) return;
    this.airTotal += air;
    this.emit('land', { impact: -vn, air });
    if (this.tumble > 0) return;
    const dir = Math.atan2(v.x, v.z), err = Math.abs(Math.atan2(Math.sin(this.heading - dir), Math.cos(this.heading - dir)));
    if (this.speed > 4 && err > 1.15 || vn < -15 - 7 * this.deep + 4 * this.ice - this.gear.tough) return this.crash('landing');
    const turns = Math.round(Math.abs(this.spin) / (2 * Math.PI));
    if (turns) this.add(400 * turns * turns, `${turns * 360}° spin`);
    else if (this.clear > 4.5) this.add(300 + this.clear * 90, `${Math.round(this.clear * 3.28)} ft drop`);
    else if (air > 0.7) this.add(air * 160, `${air.toFixed(1)}s air`);
    this.bestDrop = Math.max(this.bestDrop, this.clear);
    this.stress += t.load(p.x, p.z, g) * clamp(-vn / 14, 0, 0.6);
  }

  crash(why) {
    if (this.tumble > 0 || this.grace > 0) return;
    this.tumble = 1.25; this.links = 0; this.crashes++;
    this.v.x *= 0.25; this.v.y *= 0.25; this.v.z *= 0.25;
    this.emit('crash', { why });
  }

  trees() {
    const { p, v, t } = this;
    const tx = Math.floor(p.x / 48), tz = Math.floor(p.z / 48);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of t.tile(tx + i, tz + j)) {
      const dx = p.x - k.x, dz = p.z - k.z, d2 = dx * dx + dz * dz, r = k.r + 0.25;
      if (d2 < 20 && !k.rock && this.grounded && this.speed > 7) this.thread(k, dx, dz);
      // Branches grab at you; the trunk stops you
      if (k.crown && d2 < k.crown * k.crown && p.y < k.y + k.h * 0.5) { const s = 1 - 1.1 * DT; v.x *= s; v.y *= s; v.z *= s; }
      if (d2 > r * r || p.y > k.y + k.h * 0.75) continue;
      const d = Math.sqrt(d2) || 1;
      if (this.speed > (k.crown ? 8 : 5)) this.crash(k.rock ? 'rock' : 'tree');
      p.x = k.x + dx / d * r; p.z = k.z + dz / d * r;
      const into = (v.x * dx + v.z * dz) / d;
      if (into < 0) { v.x -= dx / d * into * 1.3; v.z -= dz / d * into * 1.3; }
    }
  }

  // Going between two trees that stand close together. Each trunk counts as you draw level with it
  thread(k, dx, dz) {
    const { v } = this, sp = Math.hypot(v.x, v.z) || 1, ahead = -(dx * v.x + dz * v.z) / sp; if (Math.abs(ahead) > 0.5 || this.tumble > 0) return;
    if (this.passed.some(q => q.k === k)) return; const side = (dx * v.z - dz * v.x) / sp, now = this.time; this.passed = this.passed.filter(q => now - q.t < 0.45);
    const o = this.passed.find(q => q.side * side < 0 && !q.used && Math.abs(q.side) + Math.abs(side) < GAP); this.passed.push({ k, side, t: now, used: !!o }); if (!o || now - this.gapT < 0.4) return;
    o.used = true; const wide = Math.abs(o.side) + Math.abs(side); this.row = now - this.gapT < 4 ? this.row + 1 : 1; this.gapT = now; this.gaps++;
    this.add((50 + Math.min(2.2, GAP - wide) * 40) * Math.min(1.6, sp / 11) * Math.min(2, this.row), this.row > 1 ? `${this.row} tree gaps` : 'Tree gap');
  }

  track(dt) {
    const { p } = this;
    const d = this.speed * dt; this.dist += d; this.groomed = this.t.groomed(p.x, p.z);
    if (!this.grounded) return;
    const k = Math.floor(p.x / 2) * 100003 + Math.floor(p.z / 2), seen = this.visited.get(k);
    this.fresh = !this.groomed && (seen === undefined || this.time - seen < 1);
    if (seen === undefined) this.visited.set(k, this.time);
    if (this.fresh && this.tumble <= 0) { this.freshDist += d; this.score += d * 0.6 * this.mult * (this.t.thaw ? this.worth : 1); }
  }

  stability(dt) {
    const { p, t } = this;
    const load = this.grounded ? t.load(p.x, p.z) : 0;
    this.here = load;
    if (this.cool > 0) { this.stress = 0; return; }
    this.stress += load > 0.12 ? load * (0.36 + 0.25 * Math.abs(this.steer) + 0.5 * this.kick) * dt : -0.3 * dt;
    this.stress = clamp(this.stress, 0, 1);
    if (this.stress > 0.42 && !this.warned) { this.warned = true; this.emit('whumpf'); }
    if (this.stress < 0.1) this.warned = false;
    if (this.stress >= 1) this.release();
  }

  release(at = this.p) {
    const { ux, uz } = this.loose(at, this.rand);
    this.slides++; this.cool = 14; this.stress = 0; this.warned = false;
    this.emit('release', { x: at.x, z: at.z, ux, uz });
  }
  // The snow itself, starting just above one place
  loose(p, rand) {
    const { t } = this;
    const g = t.grad(p.x, p.z), m = Math.hypot(g.x, g.z) || 1, ux = g.x / m, uz = g.z / m;
    let made = 0;
    for (let i = 0; i < 700 && made < 110; i++) {
      const up = 9 + rand() * 42, ac = (rand() * 2 - 1) * 34;
      const x = p.x + ux * up - uz * ac, z = p.z + uz * up + ux * ac;
      if (t.load(x, z) < 0.1 && rand() > 0.12) continue;
      const s = 5 + rand() * 5;
      this.snow.push({ x, z, vx: -ux * s, vz: -uz * s, r: 0.8 + rand() * 1.5, k: 0.85 + rand() * 0.4, life: 1, seed: rand() });
      made++;
    }
    return { ux, uz };
  }

  debris(dt) {
    if (!this.snow.length) { this.bury = Math.max(0, this.bury - dt); this.nearest = 999; return; }
    const { p, t } = this;
    let hit = 0, near = 999;
    for (const s of this.snow) {
      const g = t.grad(s.x, s.z), m2 = 1 + g.x * g.x + g.z * g.z;
      const sp = Math.hypot(s.vx, s.vz) || 0.01, fr = (2.1 + 0.0062 * s.k * sp * sp) * dt / sp;
      s.vx += -g.x * G / m2 * dt - s.vx * Math.min(1, fr); s.vz += -g.z * G / m2 * dt - s.vz * Math.min(1, fr);
      s.x += s.vx * dt; s.z += s.vz * dt;
      if (sp < 1.5 || s.z > this.t.length - 25) s.life -= dt * 0.35;
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      near = Math.min(near, d);
      if (d < s.r + 1.9 && sp > 3) hit++;
    }
    this.snow = this.snow.filter(s => s.life > 0);
    this.nearest = near;
    const low = p.y - t.height(p.x, p.z) < 2.5;
    this.bury = clamp(this.bury + (hit && low ? Math.min(hit, 5) * 0.55 : -0.5) * dt, 0, 1);
    if (hit && low) { this.v.x *= 1 - 0.25 * dt; this.v.z *= 1 - 0.25 * dt; }
    if (this.bury >= 1) {
      if (this.airbag) {
        this.airbag = this.spare > 0; this.spare = Math.max(0, this.spare - 1); this.popped = true; this.bury = 0; this.links = 0; this.tumble = 1.6; this.snow = this.snow.filter(s => Math.hypot(s.x - p.x, s.z - p.z) > 14);
        const lost = Math.round((this.score - this.bank) * 0.4); this.score -= lost;
        this.emit('airbag', { lost });
      } else this.finish('buried');
    }
  }

  finish(how) {
    this.score = Math.round(this.score);
    if (how === 'road') {
      const clean = this.slides === 0 ? 1500 : 0, up = this.crashes === 0 ? 1000 : 0;
      const plan = this.planDone && this.held >= 0.5 ? Math.round(this.held * 20) * 100 : 0;
      this.bonus = { clean, up, plan }; this.score += clean + up + plan;
    }
    this.over = how; this.emit('over', { how });
  }
}
