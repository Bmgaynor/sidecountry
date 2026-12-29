// The view through the binoculars: the whole run from one spot near the bottom, drawn once at a coarse grid. Used by main.js, with the signs from glass.js.
import * as T from '../vendor/three.min.js';
import { clamp, rng, smooth } from './terrain.js';
import { CROWN, infront, lit } from './glass.js';
const CELL = 7, OUT = 420, lerp = (a, b, k) => a + (b - a) * k;
// One far-off tree, a meter tall: two cones, lighter on top. The three views in vista.js use it too
export function tree(dim = 1) {
  const part = (r, h, y, c) => { const g = new T.ConeGeometry(r, h, 5, 1, true).toNonIndexed(); g.translate(0, y, 0); const n = g.attributes.position.count, b = new Float32Array(n * 3), base = new T.Color(c), k = new T.Color(); for (let i = 0; i < n; i++) { k.copy(base).multiplyScalar((0.8 + 0.35 * clamp(g.attributes.position.getX(i) / r * 0.5 + 0.5, 0, 1)) * dim); b.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(b, 3)); return g; };
  return T.mergeGeometries([part(CROWN, 0.68, 0.34, 0x2f5c55), part(CROWN * 0.62, 0.46, 0.77, 0x5f8a86)]);
}
export class Scope {
  constructor(gl, t, o) {
    this.gl = gl; this.t = t; this.o = o; this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(20, 1, 1, 5000); this.cam.rotation.order = 'YXZ'; this.time = 0; this.near = false;
    const w = t.weather, low = 1 - smooth(4, 16, o.sun.high), dark = 1 - smooth(-7, 2, o.sun.high); this.haze = new T.Color(0xc3d3ea).lerp(new T.Color(0xbfc9d9), w.cloud).lerp(new T.Color(0xe0b9bd), low * (1 - w.cloud) * 0.8).lerp(new T.Color(0x55699a), dark * 0.75); this.dark = dark; this.low = low;
    this.scene.background = this.haze; this.scene.fog = new T.Fog(this.haze, o.hidden ? 60 : 500, o.hidden ? 420 : 3400); this.sky(w); this.ground(); this.trees(); this.pins = []; const r = rng(t.seed ^ 0x51ab); for (const q of o.list) this[q.kind]?.(q, r);
    // Start on the middle of the run, a little below the top
    const top = this.dir(0, t.length * 0.2); this.yaw = top.yaw; this.tilt = top.tilt - 0.04; this.mid = { ...top }; this.resize();
  }
  dir(x, z, up = 0) { const a = this.o.from, y = this.t.height(x, z) + up; return { yaw: Math.atan2(a.x - x, a.z - z), tilt: Math.atan2(y - a.y, Math.hypot(x - a.x, z - a.z)) }; }
  // On a tall screen the lenses sit a little above the middle, and so does the center of the view
  resize() { const w = innerWidth, h = innerHeight; this.gl.setSize(w, h, false); this.cam.aspect = w / h; if (w < h) this.cam.setViewOffset(w, h, 0, h * 0.04, w, h); else this.cam.clearViewOffset(); this.zoom(this.near); }
  // Two strengths. The angle is across the shorter side, so a phone sees as much of the hill as it can
  zoom(on) { this.near = on; const a = (on ? 11 : 24) * Math.PI / 180, k = this.cam.aspect; this.cam.fov = !on && this.wide || (k < 1 ? 2 * Math.atan(Math.tan(a / 2) / Math.max(k, 0.62)) : a) * 180 / Math.PI; this.cam.updateProjectionMatrix(); }
  turn(yaw, tilt) { const k = this.cam.fov / 60; this.yaw = clamp(this.yaw + yaw * k, this.mid.yaw - 0.75, this.mid.yaw + 0.75); this.tilt = clamp(this.tilt + tilt * k, this.mid.tilt - 0.4, this.mid.tilt + 0.3); }
  sky(w) {
    const g = new T.SphereGeometry(4200, 24, 12), p = g.attributes.position, c = new Float32Array(p.count * 3), hi = new T.Color(0x5f8fd2).lerp(new T.Color(0xaebbd0), Math.min(1, w.cloud * 1.1)).lerp(new T.Color(0x2c3d6d), this.dark * 0.8).lerp(this.haze, this.o.hidden ? 1 : 0), k = new T.Color(); for (let i = 0; i < p.count; i++) { k.copy(this.haze).lerp(hi, smooth(0.02, 0.55, p.getY(i) / 4200)); c.set([k.r, k.g, k.b], i * 3); }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); m.position.set(this.o.from.x, this.o.from.y, this.o.from.z); m.renderOrder = -2; this.scene.add(m);
  }
  // Snow lit by that morning's sun, ridge shadows and all. Past the edge of the survey the hill fades into haze
  ground() {
    const t = this.t, { from: a, sun } = this.o, w = t.weather, X0 = -t.half - OUT, Z0 = -OUT, nx = Math.ceil((t.half + OUT) * 2 / CELL), nz = Math.ceil((a.z + 60 - Z0) / CELL), P = new Float32Array((nx + 1) * (nz + 1) * 3), C = new Float32Array(P.length), idx = [], shade = new T.Color(0x8fa8d6), snow = new T.Color(0xf6f8ff), gold = new T.Color(0xffd9a8), k = new T.Color(), clear = 1 - smooth(0.35, 0.95, w.cloud), far = this.haze;
    for (let j = 0, i = 0; j <= nz; j++) for (let q = 0; q <= nx; q++, i++) {
      const x = X0 + q * CELL, z = Z0 + j * CELL, over = Math.max(0, Math.abs(x) - t.half - 40, -z - 130), g = t.grad(x, z), n = 1 / Math.hypot(1, g.x, g.z), y = t.height(x, z) - over * 0.35, flat = 0.5 + 0.5 * (n + (g.x * 0.5 + g.z * 0.35) * n); P.set([x, y, z], i * 3);
      const s = over || !clear ? 0 : lit(t, sun, x, z) * clear; k.copy(shade).lerp(snow, clamp(flat * 0.72 - 0.14 + w.cloud * 0.12, 0, 1)); if (s > 0) k.lerp(this.low > 0.3 ? gold : snow, clamp(0.25 + s * 1.2, 0, 1)); k.multiplyScalar(1 - this.dark * 0.45); if (over) k.lerp(far, smooth(0, 200, over)); C.set([k.r, k.g, k.b], i * 3);
      if (q < nx && j < nz) idx.push(i, i + nx + 1, i + 1, i + 1, i + nx + 1, i + nx + 2);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(idx); this.hill = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true })); this.scene.add(this.hill);
  }
  trees() {
    const t = this.t, a = this.o.from, list = [], dim = 1 - this.dark * 0.45; for (let i = Math.floor(-t.half / 48); i <= t.half / 48; i++) for (let j = -2; j <= a.z / 48; j++) for (const k of t.tile(i, j)) if (!k.rock && !infront(a, k)) list.push(k);
    list.sort((p, q) => q.h - p.h); list.length = Math.min(list.length, 14000);
    const m = new T.InstancedMesh(tree(dim), new T.MeshBasicMaterial({ vertexColors: true }), list.length), M = new T.Matrix4(); m.frustumCulled = false; list.forEach((k, i) => m.setMatrixAt(i, M.makeScale(k.h, k.h, k.h).setPosition(k.x, k.y - 0.5, k.z))); this.scene.add(m);
  }
  pin(q, x, z, up) { this.pins.push({ q, p: new T.Vector3(x, this.t.height(x, z) + up, z) }); }
  move(q, to) { Object.assign(q, to); const k = this.pins.find(p => p.q === q); if (k) k.p.set(to.x, this.t.height(to.x, to.z) + 2, to.z); }
  add(P, idx, color, more = {}) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(idx); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color, side: T.DoubleSide, ...more })); m.frustumCulled = false; this.scene.add(m); return m; }
  // A curl of drifted snow along the top of the lee side: a bright roof, and the blue shadow under it
  lip(q) {
    const t = this.t, L = Math.hypot(t.wind.x, t.wind.z), ux = t.wind.x / L, uz = t.wind.z / L, n = 18, top = [], face = [], a = [], b = []; for (let i = 0; i <= n; i++) { const f = i / n * 2 - 1, w = Math.sqrt(Math.max(0, 1 - f * f)), wob = 1 + Math.sin(i * 1.9) * 0.16, x = q.x - uz * f * 34, z = q.z + ux * f * 34, y = t.height(x, z), out = 7 * w * wob, r = (d, h) => [x + ux * d, y + h, z + uz * d]; top.push(...r(-6, 0.3), ...r(1, 2.4 * w + 0.3), ...r(out, 2 * w + 0.2)); face.push(...r(out, 2 * w + 0.2), ...r(out * 0.55, -1.6 * w), ...r(1.5, t.height(x + ux * 1.5, z + uz * 1.5) - y - 4 * w)); if (i) for (const o of [0, 1]) { const k = (i - 1) * 3 + o; a.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); b.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } }
    this.add(top, a, 0xffffff); this.add(face, b, 0x5f7fbd); this.pin(q, q.x, q.z, 1);
  }
  debris(q, r) {
    const t = this.t, g = t.grad(q.x, q.z), m = Math.hypot(g.x, g.z) || 1, ux = -g.x / m, uz = -g.z / m, n = 150, box = new T.IcosahedronGeometry(1, 0).toNonIndexed(), c = [], N = box.attributes.position; for (let i = 0; i < N.count; i += 3) { const k = N.getY(i) + N.getY(i + 1) + N.getY(i + 2) > 0.5 ? [0.86, 0.9, 1] : [0.3, 0.38, 0.58]; for (let j = 0; j < 3; j++) c.push(...k); } box.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const w = new T.InstancedMesh(box, new T.MeshBasicMaterial({ vertexColors: true }), n), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(); w.frustumCulled = false; for (let i = 0; i < n; i++) { const d = (r() ** 0.7 - 0.55) * 58, s = (r() + r() - 1) * (10 + (d + 32) * 0.3), x = q.x + ux * d - uz * s, z = q.z + uz * d + ux * s, h = 0.7 + r() * r() * 2.6; w.setMatrixAt(i, M.compose(P.set(x, t.height(x, z) + h * 0.3, z), Q.setFromEuler(E.set(r() * 0.8, r() * 6, r() * 0.8)), S.set(h * 1.2, h * 0.8, h))); } this.scene.add(w); this.pin(q, q.x, q.z, 1);
  }
  // Snow smoking off the crest. The puffs move, unless you asked for less motion
  plume(q, r) {
    const n = 46, s = document.createElement('canvas'); s.width = s.height = 64; const c = s.getContext('2d'), f = c.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, '#ffffffcc'); f.addColorStop(1, '#ffffff00'); c.fillStyle = f; c.fillRect(0, 0, 64, 64); const map = new T.CanvasTexture(s), t = this.t, L = Math.hypot(t.wind.x, t.wind.z);
    this.puffs = Array.from({ length: n }, () => { const k = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false })); k.userData = { a: r(), side: (r() - 0.5) * 34, up: r() * 5 }; this.scene.add(k); return k; }); this.blow = { q, y: t.height(q.x, q.z), ux: t.wind.x / L, uz: t.wind.z / L }; this.pin(q, q.x + this.blow.ux * 14, q.z + this.blow.uz * 14, 6); this.pins.at(-1).p.y = this.blow.y + 6; this.smoke();
  }
  smoke() { const { q, y, ux, uz } = this.blow; for (const k of this.puffs) { const u = k.userData, a = (u.a + this.time * 0.16) % 1, d = a * 62, w = 5 + a * 15; k.position.set(q.x + ux * d - uz * u.side, y + 2 + u.up + a * 7, q.z + uz * d + ux * u.side); k.scale.set(w, w * 0.6, 1); k.material.opacity = 0.75 * smooth(0, 0.08, a) * (1 - a); } }
  sun(q) { this.pin(q, q.x, q.z, 2); }
  // Two tracks in linked turns, a day or more old
  tracks(q) {
    const t = this.t; for (const [off, ph] of [[0, 0], [9, 1.4]]) { const P = [], idx = []; let x = q.x + off, z = q.z - 45, n = 0; for (let i = 0; i < 64; i++) { const g = t.grad(x, z), m = Math.hypot(g.x, g.z) || 1, ux = -g.x / m, uz = -g.z / m, s = Math.sin(i * 0.42 + ph) * 5, X = x - uz * s, Z = z + ux * s; for (const w of [-0.55, 0.55]) P.push(X - uz * w, t.height(X - uz * w, Z + ux * w) + 0.7, Z + ux * w); if (n++) { const k = n * 2; idx.push(k - 4, k - 3, k - 2, k - 3, k - 1, k - 2); } x += ux * 1.7; z += uz * 1.7; if (Math.abs(x) > t.half) break; } this.add(P, idx, 0x6f8cc6); } this.pin(q, q.x, q.z, 1);
  }
  // Looking back up: what you skied, drawn on the hill. A faint copy shows through the trees, so a line never just stops
  ski(pts, color, wide = 0.8) {
    if (pts.length < 2) return; const t = this.t, a = this.o.from, P = [], idx = []; pts.forEach((p, i) => { const u = pts[Math.max(0, i - 1)], v = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(v.x - u.x, v.z - u.z) || 1, k = wide * (1 + Math.hypot(p.x - a.x, p.z - a.z) / 700), nx = (v.z - u.z) / d * k, nz = -(v.x - u.x) / d * k; for (const s of [-1, 1]) P.push(p.x + nx * s, t.height(p.x + nx * s, p.z + nz * s) + 1, p.z + nz * s); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); });
    this.add(P, idx, color, { fog: false }); this.add(P, idx, color, { fog: false, transparent: true, opacity: 0.38, depthTest: false, depthWrite: false }).renderOrder = 2;
  }
  spots(pts, color) {
    if (!pts.length) return; const t = this.t, a = this.o.from, M = new T.Matrix4(), g = new T.IcosahedronGeometry(1, 1); for (const see of [false, true]) { const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color, fog: false, ...(see && { transparent: true, opacity: 0.55, depthTest: false, depthWrite: false }) }), pts.length); m.frustumCulled = false; if (see) m.renderOrder = 3; pts.forEach((p, i) => { const k = 0.7 + Math.hypot(p.x - a.x, p.z - a.z) / 700; m.setMatrixAt(i, M.makeScale(k, k, k).setPosition(p.x, t.height(p.x, p.z) + 1.6, p.z)); }); this.scene.add(m); }
  }
  // Turn and zoom so all of these fit, leaving out the end of the run, which goes past your feet and off to the side. Answers with the angles, for frame() to use
  fit(pts, aspect) {
    const a = this.o.from, far = p => Math.hypot(p.x - a.x, p.z - a.z), most = Math.max(...pts.map(far)) * 0.36, d = pts.filter(p => far(p) > most && a.z - p.z > Math.abs(p.x - a.x) * 1.1).map(p => this.dir(p.x, p.z, 4)); if (!d.length) return { yaw: this.mid.yaw, tilt: this.mid.tilt, fov: 24 }; const span = f => { const v = d.map(f); return [Math.min(...v), Math.max(...v)]; }, [l, r] = span(q => q.yaw), [lo, hi] = span(q => q.tilt), high = Math.max(hi - lo, 2 * Math.atan(Math.tan((r - l) / 2) / aspect)) * 1.3 + 0.05;
    return { yaw: (l + r) / 2, tilt: (lo + hi) / 2, fov: clamp(high * 180 / Math.PI, 14, 58) };
  }
  // A still of the whole run, w by h, with where each sign ended up on it
  shot(w, h, pts) {
    const f = this.fit(pts, w / h), was = [this.yaw, this.tilt], ratio = this.gl.getPixelRatio(), c = document.createElement('canvas'); c.width = w; c.height = h; this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); this.cam.clearViewOffset(); this.cam.aspect = w / h; this.cam.fov = f.fov; this.cam.updateProjectionMatrix(); this.yaw = f.yaw; this.tilt = f.tilt; this.frame(0, true); c.getContext('2d').drawImage(this.gl.domElement, 0, 0, w, h);
    const pins = this.pins.map(k => { const v = k.p.clone().project(this.cam); return { q: k.q, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, on: v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.94 }; }).filter(k => k.on); this.gl.setPixelRatio(ratio); [this.yaw, this.tilt] = was; this.resize(); return { c, pins };
  }
  // Which sign is at this point on the screen, if any. A thumb is wide, so close counts
  hit(x, y, reach = 46) { let best = null, d = reach; for (const k of this.pins) { const s = this.at(k); if (s && Math.hypot(s.x - x, s.y - y) < d) { d = Math.hypot(s.x - x, s.y - y); best = k.q; } } return best; }
  at(k) { const v = k.p.clone().project(this.cam); return v.z > 1 ? null : { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }
  // The snow under a point on the screen
  pick(x, y) {
    const P = new T.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(this.cam), o = this.cam.position, S = P.sub(o).normalize(), t = this.t; for (let d = 40; d < 2600; d += 5) { const X = o.x + S.x * d, Z = o.z + S.z * d; if (Math.abs(X) > t.half + 40 || Z < -120) return null; if (o.y + S.y * d <= t.height(X, Z)) return { x: clamp(X, -t.half, t.half), z: clamp(Z, 0, t.length) }; } return null;
  }
  frame(dt, calm) { this.time += calm ? 0 : dt; if (this.puffs) this.smoke(); const a = this.o.from; this.cam.position.set(a.x, a.y, a.z); this.cam.rotation.set(this.tilt, this.yaw, 0); this.cam.updateMatrixWorld(); this.gl.render(this.scene, this.cam); }
  free() { this.scene.traverse(k => { k.geometry?.dispose(); if (k.material) { k.material.map?.dispose(); k.material.dispose(); } if (k.isInstancedMesh) k.dispose(); }); }
}
