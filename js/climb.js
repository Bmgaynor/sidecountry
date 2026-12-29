// The climb: where each skier is on the track, the clock, the kick turns and the choices. Pure.
// The map and the 3D view both walk one of these, so the signs, the odds and the verdict are the same either way.
import { clock, events } from './tour.js';
import { FT } from './plan.js';
import { USUAL } from './change.js';
import { SET_OFF, turnText, turnsAt } from './daylight.js';
import { Leads } from './trail.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), STEP = 12;
// Ground covered a second. Even the easy pace is quicker than life: the clock on screen says how long it really takes
export const PACES = [['Easy', 5], ['Steady', 13], ['Fast', 28]], MOST = 8, RUSH = 90;
export class Climb {
  // `up` comes from analyseUp(). `n` skiers share the signs, the choices and the clock
  // `leave` is when you set off from the car. On corn days and for the last light, the hour you drop in decides it instead
  constructor(t, up, n = 1, leave = SET_OFF) {
    this.t = t; this.up = up; this.S = up.samples; this.last = this.S.length - 1; this.ev = events(t, up); this.ask = null; this.fate = null; this.over = '';
    this.walkIn = (t.meta?.walk || 0) * 1.609 / 4; this.total = up.hours - this.walkIn; this.gear = { ...USUAL }; this.slips = 0; this.bag = this.bagDown = 0; this.leave = leave; this.leads = up.trail?.crew > 1 ? new Leads(up.trail) : null;
    this.zigs = zigzags(up); this.turns = kickTurns(this); this.skiers = Array.from({ length: n }, () => ({ i: 0, done: new Set() }));
  }
  // When the skis leave the ground at the bottom of the track. The plan allows the usual time to change over, and a fumble at the car pushes the whole day back
  get from() { const t = this.t; return (t.hour ? t.hour - this.total - (USUAL.car + USUAL.top) / 60 : this.leave + this.walkIn) + this.gear.car / 60; }
  get dropAt() { return this.hourAt(this.last + 1) + this.gear.top / 60; }
  // Hours beyond the plan so far, from breaking trail on tired legs
  get slog() { return this.leads?.late || 0; }
  // Minutes against the plan, over both changeovers
  get late() { return this.gear.car + this.gear.top - USUAL.car - USUAL.top; }
  changed(where, minutes, slips = 0) { this.gear[where] = minutes; this.slips += slips; if (this.turnHour) this.turnBy(this.turnHour); }
  get lead() { return this.skiers.reduce((a, b) => (b.i > a.i ? b : a)); }
  // Your own turnaround time: it speaks up once, like a sign, and the choice stays yours
  turnBy(hour) { this.turnHour = hour; this.passed = null; const at = turnsAt(this, hour); this.ev = this.ev.filter(e => !e.clock); if (at > 0) this.ev = [...this.ev, { at, clock: true, sign: 0, text: turnText(hour) }].sort((a, b) => a.at - b.at); }
  // What is in the pack (packing.js): minutes more on the way up, spread along the track, and after the run
  carry(up, down = 0) { this.bag = up / 60; this.bagDown = down / 60; if (this.turnHour) this.turnBy(this.turnHour); }
  hourAt(i) { return this.from + (this.total + this.bag) * i / this.S.length + this.slog; }
  swap() { if (!this.leads || this.over) return false; this.leads.swap(); this.retime(); return true; }
  // The clock moved, so your own time comes up sooner or later on the track
  retime() { if (this.turnHour && !this.ev.some(e => e.clock && e.seen)) this.turnBy(this.turnHour); }
  get hour() { return this.hourAt(this.lead.i); }
  get time() { return clock(this.hour); }
  ft(who = 0) { return Math.round(this.S[Math.floor(this.skiers[who].i)].ft); }
  // The kick turn this skier is standing at, if any
  turn(who = 0) { const s = this.skiers[who]; return this.turns.find(k => k.tap && !s.done.has(k) && Math.abs(k.at - s.i) < 1e-6) || null; }
  // Move up the track by so many samples. Stops dead at a sign and, unless told to skip them, at a kick turn
  walk(ds, who = 0, skip = false) {
    const s = this.skiers[who]; if (this.ask || this.over) return; let to = Math.min(this.fate ?? this.last, s.i + ds), e = null;
    if (this.fate == null) e = this.ev.filter(q => !q.seen && q.at <= to).sort((a, b) => a.at - b.at)[0] || null; if (e) to = Math.max(s.i, e.at);
    const k = !skip && this.turns.find(q => q.tap && !s.done.has(q) && q.at >= s.i && q.at <= to); if (k && k.at < (e ? e.at : Infinity)) { this.dig(s.i, k.at, who); s.i = k.at; return; }
    if (e) e.seen = true; this.dig(s.i, to, who); s.i = to; if (e) { this.ask = e; return; } if (this.fate != null && to >= this.fate) this.over = 'caught'; else if (to >= this.last) this.over = 'top';
  }
  // On ground somebody already broke: an old skin track (oldtrack.js)
  get broken() { return !!this.up.packed?.[Math.round(this.lead.i)]; }
  dig(a, b, who) { const L = this.leads, pack = this.up.packed; if (!L || who || !(b > a)) return; const was = L.late; if (!pack) L.walk((b - a) * STEP); else while (b - a > 1e-9) { const i = Math.floor(a + 1e-9), n = Math.min(b, i + 1); if (pack[Math.min(this.last, i + 1)]) L.rest((n - a) * STEP); else L.walk((n - a) * STEP); a = n; } if (Math.abs(this.leads.late - was) > 1e-9) this.retime(); }
  kicked(who = 0) { const k = this.turn(who); if (k) this.skiers[who].done.add(k); }
  // Your answer at a sign: go on, or head back down
  answer(go) { const e = this.ask; if (!e) return; this.ask = null; if (e.clock) this.passed = go; if (!go) this.over = 'turned'; else if (e.slides) this.fate = Math.min(this.last, (e.at + e.end) >> 1); }
  back() { if (!this.over) { this.ask = null; this.over = 'turned'; } }
  // What the end of the day needs to know
  get result() { this.up.walked = this.S.slice(0, Math.floor(this.lead.i) + 1); this.up.met = this.ev.filter(e => e.seen && !e.clock); Object.assign(this.up, { gear: this.gear, slips: this.slips, late: this.late, dropAt: this.dropAt, plannedHour: this.t.hour, turn: this.turnHour || 0, passed: this.passed, ended: this.over, top: this.hour }); return this.up; }
  // Where the skis are. Straight up a steep pitch, they zigzag either side of the line you drew
  at(i) {
    const S = this.S, f = clamp(i, 0, this.last), a = Math.min(this.last - 1, Math.floor(f)), u = f - a, p = S[a], q = S[a + 1], x = p.x + (q.x - p.x) * u, z = p.z + (q.z - p.z) * u, k = this.zigs.find(r => f > r.a && f < r.b); if (!k) return { x, z };
    const w = (f - k.a) / (k.b - k.a) * k.n, side = w < 0.5 ? w * 2 : w > k.n - 0.5 ? (k.n - w) * 2 * (k.n % 2 ? 1 : -1) : (1 - 2 * ((w - 0.5) % 1)) * (Math.floor(w - 0.5) % 2 ? -1 : 1), A = S[Math.floor(k.a)], B = S[Math.ceil(k.b)], l = Math.hypot(B.x - A.x, B.z - A.z) || 1, off = side * k.wide;
    return { x: clamp(x + (B.z - A.z) / l * off, -this.t.half, this.t.half), z: z - (B.x - A.x) / l * off };
  }
  way(i, back = 0.25, ahead = 0.25) { const a = this.at(i - back), b = this.at(i + ahead); return Math.atan2(b.x - a.x, b.z - a.z); }
}
// Pitches too steep to skin straight up, as stretches of zigzags
function zigzags(up) {
  const out = []; for (const i of up.steepAt || []) { const l = out[out.length - 1]; if (l && i - l.b <= 2) l.b = i; else out.push({ a: Math.max(0, i - 3), b: i }); }
  return out.map(({ a, b }) => { const n = Math.max(1, Math.round((b - a) / 3)); return { a, b, n, wide: Math.min(8, (b - a) * STEP / n * 0.28) }; });
}
// Every sharp corner on a slope is a kick turn. You do up to eight of them yourself, spread out, and the rest go by on their own
function kickTurns(c) {
  const all = c.zigs.flatMap(k => Array.from({ length: k.n }, (_, i) => k.a + (i + 0.5) / k.n * (k.b - k.a)));
  for (let i = 1; i < c.last; i++) if (!c.zigs.some(k => i > k.a && i < k.b) && c.S[i].slope >= 14 && Math.abs(wrap(c.way(i + 0.5) - c.way(i - 0.5))) > 1.2) all.push(i);
  all.sort((a, b) => a - b); const gap = Math.max(5, c.last / MOST); let was = -gap; return all.filter(at => at > 1 && at < c.last - 1).map(at => { const tap = at - was >= gap; if (tap) was = at; return { at, tap }; });
}

// One skier on skins, for the 3D view. Looks like a Sim to everything that draws
export class Hiker {
  constructor(climb, who = 0) {
    Object.assign(this, { climb, who, t: climb.t, hike: true, going: true, pace: 1, first: false, look: { yaw: 0, tilt: 0 }, time: 0, step: 0, speed: 0, yaw: 0, steer: 0, kick: 0, skidDir: 1, tumble: 0, grounded: true, snow: [], spots: [], trail: [], ev: [], swing: null });
    this.marks = climb.S.filter((_, i) => i % 2 === 0); this.put(climb.skiers[who].i); this.heading = climb.way(climb.skiers[who].i); this.view = climb.way(0, 0, 6);
  }
  get i() { return this.climb.skiers[this.who].i; }
  // Kick turns wait for you: two taps, one ski and then the other
  get turning() { return this.climb.ask || this.climb.over ? null : this.climb.turn(this.who); }
  // A step to the side around any trunk on the line. Only the drawing moves: the climb stays on your track
  aside(p) {
    for (const k of this.t.tile(Math.floor(p.x / 48), Math.floor(p.z / 48))) { const x = p.x - k.x, z = p.z - k.z, d = Math.hypot(x, z); if (d < 1.7) { p.x = k.x + (d ? x / d : 1) * 1.7; p.z = k.z + (d ? z / d : 0) * 1.7; } }
  }
  put(i) {
    const p = this.climb.at(i); this.aside(p); this.p = { x: p.x, y: this.t.height(p.x, p.z), z: p.z };
  }
  // On to the next thing you have to decide, with the day going by. Climb.walk() stops for signs and kick turns, so none can be missed
  skip() { if (this.turning || this.climb.ask || this.climb.over) return false; this.going = this.rush = true; this.held3 = false; return true; }
  // Change places. If the rush stopped for it, it carries on
  swap() { if (!this.climb.swap()) return false; if (this.held3) this.skip(); return true; }
  get rate() { return this.rush ? RUSH : PACES[this.pace][1]; }
  tap() {
    if (!this.turning) return false; const c = this.climb, w = this.swing ||= { from: this.heading, by: wrap(c.way(this.i, 0, 0.5) - this.heading), taps: 0, a: 0, b: 0 }; if (w.taps < 2) w.taps++; return true;
  }
  update(dt) {
    const c = this.climb; this.time += dt; const w = this.swing;
    if (w) {
      w.a = Math.min(1, w.a + dt * 3.2); if (w.taps > 1 && w.a >= 1) w.b = Math.min(1, w.b + dt * 3.2); this.heading = w.from + w.by * (w.a * 0.4 + w.b * 0.6);
      if (w.b >= 1) { this.swing = null; this.heading = w.from + w.by; c.kicked(this.who); this.ev.push({ type: 'kicked' }); }
    }
    const was = this.i, go = this.going && !this.turning && !c.ask && !c.over; if (go) c.walk(this.rate * dt / STEP, this.who); if (!go || this.turning || c.ask || c.over) this.rush = false;
    const moved = (this.i - was) * STEP, pace = go ? Math.min(1.5, moved / Math.max(dt, 1e-3) / 3.4) : 0; this.speed += (pace * 0.8 - this.speed) * Math.min(1, dt * 6); this.step += pace * dt * 6.283;
    // Heavy legs are something to decide too: a rush stops for them, once a turn in front
    const L = c.leads; if (L?.heavy && !L.auto && this.weary !== L.turn && !c.ask && !c.over) { this.weary = L.turn; this.ev.push({ type: 'heavy' }); if (this.rush) { this.rush = this.going = false; this.held3 = true; } }
    if (moved > 0) { this.put(this.i); if (!this.turning) { const d = wrap(c.way(this.i) - this.heading); this.heading += d * Math.min(1, dt * (3 + this.rate * 0.35)); } }
    this.v = { x: Math.sin(this.heading) * this.speed, y: 0, z: Math.cos(this.heading) * this.speed };
    // The view looks up the hill, along the next stretch, and does not whip round at every corner
    this.view += wrap(c.way(this.i, 2, 6) - this.view) * Math.min(1, dt * 1.3); if (go) { const k = Math.max(0, 1 - dt * 0.5); if (!this.held) { this.look.yaw *= k; this.look.tilt *= k; } }
    if (c.ask && this.sign !== c.ask) { this.sign = c.ask; this.ev.push({ type: 'sign', e: c.ask }); } if (this.turning && !w && this.told !== this.turning) { this.told = this.turning; this.ev.push({ type: 'turn' }); } if (c.over && !this.ended) { this.ended = true; this.ev.push({ type: 'over', how: c.over }); }
  }
}
export const START = (t, c) => { const w = t.meta.walk; return `${w ? `${w} miles in from the car at ${t.meta.car.replace(/, .*/, '')}` : `From the car at ${t.meta.car}`}. It's ${c.time}.`; };
export const signText = e => (e.load > 0.6 ? 'cracks' : e.cross && e.load > 0.3 ? 'hollow' : '');
export const climbed = c => Math.round((c.S[Math.floor(c.lead.i)].h - c.S[0].h) * FT);
