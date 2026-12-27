// Recording a run, packing it into a link, and playing it back. Pure.
// A recording is where the skier was three times a second, not which buttons were pressed, so it plays the same in every browser.
import { Sim, DT } from './sim.js';
import { clamp } from './terrain.js';
import { RIDES, gear } from './gear.js';
import { SWATCH, HATS, PACKS, clean } from './skier.js';
export const HZ = 3; const MAX = 420 * HZ, STEP = 0.1, EVENTS = ['crash', 'whumpf', 'release', 'airbag', 'pop'], ENDS = ['road', 'buried'];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), C = Object.keys(SWATCH), H = Object.keys(HATS), P = Object.keys(PACKS);
const ORDER = [['hat', H], ['hatColor', C], ['jacket', C], ['pants', C], ['pack', P], ['packColor', C], ['skis', C], ['ride', Object.keys(RIDES)]];
export const lookCode = l => ORDER.map(([k, o]) => Math.max(0, o.indexOf(l[k]))).join(''), lookFrom = s => clean(Object.fromEntries(ORDER.map(([k, o], i) => [k, o[+String(s)[i]]])));
const b64 = u => { let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const un64 = s => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));

export class Recorder {
  constructor() { this.pts = []; this.ev = []; }
  see(sim, end = false) {
    if (!end && sim.time * HZ < this.pts.length || this.pts.length >= MAX) return;
    this.pts.push({ x: sim.p.x, z: sim.p.z, air: sim.grounded ? 0 : Math.max(0, sim.p.y - sim.t.height(sim.p.x, sim.p.z)), head: sim.heading + (sim.grounded ? sim.yaw : 0) });
  }
  mark(type) { const i = EVENTS.indexOf(type); if (i >= 0 && this.ev.length < 60) this.ev.push([Math.max(0, this.pts.length - 1), i]); }
  // Three bytes a sample: step left, step down, then height off the snow and which way the skis point
  bytes() {
    const o = new Uint8Array(4 + this.pts.length * 3), a = this.pts[0] || { x: 0, z: 0 }; let x = Math.round(a.x / STEP), z = Math.round(a.z / STEP); new DataView(o.buffer).setInt16(0, x); new DataView(o.buffer).setInt16(2, z);
    this.pts.forEach((p, i) => { const dx = clamp(Math.round(p.x / STEP) - x, -127, 127), dz = clamp(Math.round(p.z / STEP) - z, -127, 127); x += dx; z += dz; const off = Math.hypot(dx, dz) < 3 ? 0 : Math.round(wrap(p.head - Math.atan2(dx, dz)) / (Math.PI / 8)); o.set([dx + 128, dz + 128, Math.min(15, Math.ceil(p.air / 0.4)) << 4 | ((off % 16) + 16) % 16], 4 + i * 3); }); return o;
  }
}
// Version 2 adds the hour you dropped in, for days when the sun matters. Version 1 is everything else, and still works.
// run: { score, how, time, name, look, mine, plan, rec }. Returns the text that goes after #watch=
export function pack(run) {
  const o = run.hour ? { o: Math.round(run.hour * 10) } : {}, j = { ...o, s: Math.round(run.score), h: ENDS.indexOf(run.how), t: Math.round(run.time * 10), n: run.name || '', k: lookCode(run.look), r: run.mine || 0, p: (run.plan || []).slice(0, 60).flatMap(q => [Math.round(q.x), Math.round(q.z)]), e: run.ev };
  return `${run.hour ? 2 : 1}.${b64(new TextEncoder().encode(JSON.stringify(j)))}.${run.rec}`;
}
export const recText = rec => b64(rec.bytes());
// Links come from strangers. Anything odd means no replay, never a crash.
export function unpack(text) {
  try {
    const [v, a, b] = String(text).split('.'); if (v !== '1' && v !== '2' || a.length > 6000 || b.length > MAX * 4 + 20) return null;
    const j = JSON.parse(new TextDecoder().decode(un64(a))), o = un64(b), n = Math.floor((o.length - 4) / 3), num = (q, lo, hi) => (Number.isFinite(q) ? clamp(q, lo, hi) : lo); if (n < 4 || v === '2' && !Number.isFinite(j.o)) return null;
    const d = new DataView(o.buffer); let x = d.getInt16(0), z = d.getInt16(2); const pts = [];
    for (let i = 0; i < n; i++) { const k = 4 + i * 3; x += o[k] - 128; z += o[k + 1] - 128; pts.push({ x: x * STEP, z: z * STEP, air: (o[k + 2] >> 4) * 0.4, off: (((o[k + 2] & 15) + 8) % 16 - 8) * Math.PI / 8 }); }
    const plan = Array.isArray(j.p) && j.p.length <= 120 && j.p.every(Number.isFinite) ? Array.from({ length: j.p.length >> 1 }, (_, i) => ({ x: j.p[i * 2], z: j.p[i * 2 + 1] })) : [];
    return { score: num(j.s, 0, 9999999), how: ENDS[j.h] || 'road', time: num(j.t, 0, 36000) / 10, name: String(j.n || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 16), look: lookFrom(j.k), mine: num(j.r, 0, 5) | 0, ...(v === '2' && { hour: num(j.o, 50, 220) / 10 }), plan, ev: Array.isArray(j.e) ? j.e.filter(e => Array.isArray(e) && Number.isInteger(e[0]) && EVENTS[e[1]]).slice(0, 60) : [], rec: b, pts };
  } catch { return null; }
}

// Looks like a Sim to everything that draws, but follows the recording. Slides are set off again where they happened.
export class Replay extends Sim {
  constructor(terrain, run) { super(terrain.seed, terrain); this.run = run; this.score = run.score; this.at = 0; this.next = 0; this.setGear(gear(run.look)); this.replay = true; this.place(0); }
  place(f) {
    const P = this.run.pts, n = P.length - 1, i = clamp(Math.floor(f), 0, n - 1), u = clamp(f - i, 0, 1), q = k => P[clamp(k, 0, n)], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2);
    const cr = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u), dv = k => 0.5 * ((c[k] - a[k]) + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + 3 * (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u) * HZ;
    const x = cr('x'), z = cr('z'), air = b.air + (c.air - b.air) * u, vx = dv('x'), vz = dv('z'), way = Math.hypot(vx, vz) > 0.6 ? Math.atan2(vx, vz) : this.way ?? 0;
    this.p = { x, y: this.t.height(x, z) + air, z }; const g = this.t.grad(x, z); this.v = { x: vx, y: g.x * vx + g.z * vz, z: vz }; this.grounded = air < 0.12;
    this.heading = way + b.off + wrap(c.off - b.off) * u; const turn = wrap(way - (this.way ?? way)) / DT; this.steer += (clamp(-turn / 1.1, -1, 1) - this.steer) * DT * 6; this.way = way;
  }
  finish() {}
  step() {
    if (this.over) return; this.time += DT; this.at = this.time * HZ; this.tumble = Math.max(0, this.tumble - DT); this.place(this.at);
    while (this.run.ev[this.next]?.[0] <= this.at) {
      const type = EVENTS[this.run.ev[this.next++][1]]; if (type === 'crash') this.tumble = 1; if (type === 'airbag') this.popped = true;
      if (type === 'release') this.release(); else this.emit(type, type === 'airbag' ? { lost: 0 } : {});
    }
    const v = this.v, p = { ...this.p }; this.debris(DT); this.v = v; this.p = p; this.bury = 0;
    const l = this.trail[this.trail.length - 1]; if (!l || Math.hypot(p.x - l.x, p.z - l.z) > 6) this.trail.push({ x: p.x, z: p.z });
    if (this.at >= this.run.pts.length - 1) { this.over = this.run.how; this.emit('replayed'); }
  }
}
// What to keep on the device: newest first, and never drop the best run of a place
export function keep(list, run, max = 200) {
  const all = [run, ...list], best = {}; for (const r of all) if (r.how === 'road' && !(best[r.place]?.score >= r.score)) best[r.place] = r;
  for (let i = all.length - 1; i > 0 && all.length > max; i--) if (best[all[i].place] !== all[i]) all.splice(i, 1); return all;
}
