// The topo map: contours, slope shading, trees, the drawn line and where you are.
import { CELL } from './terrain.js';
import { FT, GATE, datum, spot, analyse, addPoint, band } from './plan.js';
const $ = id => document.getElementById(id), BAND = ['', '#fadb40', '#f58c21', '#db2924', '#5c296b'], INK = '#14202e';

export class PlanMap {
  constructor() {
    this.base = $('mapBase'); this.top = $('mapTop'); this.pts = [{ ...GATE }]; this.mode = 'look'; this.shade = true; this.job = 0;
    this.top.addEventListener('click', e => { const b = this.top.getBoundingClientRect(); this.tap((e.clientX - b.left) / this.k - this.t.half, (e.clientY - b.top) / this.k); });
    $('mLook').onclick = () => this.setMode('look'); $('mDraw').onclick = () => this.setMode('draw');
    $('mUndo').onclick = () => { if (this.pts.length > 1) this.pts.pop(); this.pick = null; this.draw(); };
    $('mShade').onclick = () => { this.shade = !this.shade; $('mShade').setAttribute('aria-pressed', this.shade); this.paint(); };
    new ResizeObserver(() => { if (this.t && this.base.clientWidth && Math.abs(this.base.clientWidth - this.w) > 4) this.paint(); }).observe($('mapBox'));
  }
  // you: { x, z, heading, trail } when opened in the middle of a run
  open(t, you) {
    if (this.t !== t) { if (this.seed !== t.seed) { this.pts = [{ ...GATE }]; this.shadeImg = null; } this.t = t; this.seed = t.seed; }
    this.you = you; this.pick = you ? spot(t, you.x, you.z) : null; this.setMode(you ? 'look' : this.pts.length > 1 ? 'draw' : 'look');
    const f = t.forecast(); $('mapWind').textContent = `Wind from the ${f.windFrom}. Expect slab on ${f.faces}-facing slopes, 30° to 50°.`;
    $('north').style.transform = `rotate(${180 - t.azimuth}deg)`;
    this.paint();
    const y = (you ? you.z : 0) * this.k - $('mapBox').clientHeight * 0.35; $('mapBox').scrollTop = Math.max(0, y);
  }
  get plan() { return this.pts.length > 1 ? this.pts : null; }
  setMode(m) { this.mode = m; $('mLook').setAttribute('aria-pressed', m === 'look'); $('mDraw').setAttribute('aria-pressed', m === 'draw'); this.draw(); }
  tap(x, z) {
    if (this.mode === 'draw' && !this.you) { if (addPoint(this.pts, x, z, this.t)) this.pick = null; else { $('spot').textContent = 'Lines only go down. Tap below your last point.'; return; } }
    else this.pick = spot(this.t, x, z);
    this.draw();
  }
  paint() {
    const w = this.w = this.base.clientWidth; if (!w) return;
    const k = this.k = w / (this.t.half * 2), h = Math.round(this.t.length * k), d = Math.min(devicePixelRatio || 1, 2);
    for (const c of [this.base, this.top]) { c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.height = h + 'px'; c.getContext('2d').setTransform(d, 0, 0, d, 0, 0); }
    const g = this.base.getContext('2d'), t = this.t, job = ++this.job, nx = this.t.half * 2 / CELL, nz = Math.floor(this.t.length / CELL), o = this.t.half / CELL, px = CELL * k;
    g.fillStyle = '#eef3fc'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    const D = datum(t), step = 40 / FT, zero = D.h, rows = 24; let j0 = 0; const labels = [];
    // Drawn a strip at a time so the page never locks up
    const strip = () => {
      if (job !== this.job) return; const stop = performance.now() + 12;
      while (j0 < nz && performance.now() < stop) {
        const j1 = Math.min(nz, j0 + rows), img = new ImageData(nx, j1 - j0), thin = new Path2D(), bold = new Path2D();
        for (let j = j0; j < j1; j++) for (let i = 0; i < nx; i++) {
          const a = t.node(i - o, j), b = t.node(i + 1 - o, j), c = t.node(i - o, j + 1), e = t.node(i + 1 - o, j + 1);
          const gx = (b + e - a - c) / (2 * CELL), gz = (c + e - a - b) / (2 * CELL), s = t.slopeOf({ x: gx, z: gz }), l = 1 / Math.hypot(1, gx, gz);
          const lit = Math.max(0, Math.min(1, 0.62 + 0.55 * (gx * 0.55 + 0.5 + gz * 0.42) * l)); let R = 236 * lit + 10, G = 242 * lit + 8, B = 251 * lit + 4;
          const q = this.shade ? BAND[band(s)] : ''; if (q) { const m = 0.62; R = R * (1 - m) + parseInt(q.slice(1, 3), 16) * m; G = G * (1 - m) + parseInt(q.slice(3, 5), 16) * m; B = B * (1 - m) + parseInt(q.slice(5, 7), 16) * m; }
          img.data.set([R, G, B, 255], ((j - j0) * nx + i) * 4);
          // Contours by marching squares
          const lo = Math.ceil((Math.min(a, b, c, e) - zero) / step), hi = Math.floor((Math.max(a, b, c, e) - zero) / step);
          for (let n = lo; n <= hi; n++) {
            const y = zero + n * step, P = []; const cut = (u, v, x0, z0, x1, z1) => { if ((u < y) !== (v < y)) { const f = (y - u) / (v - u); P.push([(i + x0 + (x1 - x0) * f) * px, (j + z0 + (z1 - z0) * f) * px]); } };
            cut(a, b, 0, 0, 1, 0); cut(b, e, 1, 0, 1, 1); cut(c, e, 0, 1, 1, 1); cut(a, c, 0, 0, 0, 1);
            const path = n % 5 ? thin : bold; for (let m = 0; m + 1 < P.length; m += 2) { path.moveTo(...P[m]); path.lineTo(...P[m + 1]); }
            if (n % 5 === 0 && P.length && (i === Math.round(nx * 0.12) || i === Math.round(nx * 0.86))) labels.push([P[0], Math.round(D.ft + n * 40)]);
          }
        }
        const buf = document.createElement('canvas'); buf.width = nx; buf.height = j1 - j0; buf.getContext('2d').putImageData(img, 0, 0);
        g.drawImage(buf, 0, j0 * px, w, (j1 - j0) * px + 0.6);
        g.strokeStyle = '#4b3c33'; g.globalAlpha = 0.34; g.lineWidth = 0.7; g.stroke(thin); g.globalAlpha = 0.75; g.lineWidth = 1.3; g.stroke(bold); g.globalAlpha = 1;
        j0 = j1;
      }
      if (j0 < nz) { requestAnimationFrame(strip); return; }
      const tw = Math.ceil(t.half / 48); for (let x = -tw; x < tw; x++) for (let z = 0; z <= this.t.length / 48; z++) for (const q of t.tile(x, z)) {
        const X = (q.x + this.t.half) * k, Z = q.z * k; g.fillStyle = q.rock ? INK : '#2f5a50'; g.globalAlpha = q.rock ? 0.9 : 0.62; g.beginPath();
        if (q.rock) { g.moveTo(X - 2.4, Z + 2); g.lineTo(X, Z - 2.4); g.lineTo(X + 2.4, Z + 2); } else g.arc(X, Z, Math.max(1.1, k * 2), 0, 7); g.fill();
      }
      g.globalAlpha = 1; g.font = '700 12px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.lineWidth = 3.5; g.strokeStyle = '#f3f7ff'; g.fillStyle = '#4b3c33'; let lastY = -99;
      for (const [[x, y], v] of labels.sort((p, q) => p[0][1] - q[0][1])) { if (y - lastY < 46) continue; lastY = y; g.strokeText(v.toLocaleString(), x, y + 4); g.fillText(v.toLocaleString(), x, y + 4); }
      this.base.dataset.ready = this.seed;
    };
    delete this.base.dataset.ready; strip(); this.draw();
  }
  draw() {
    if (!this.k) return; const g = this.top.getContext('2d'), k = this.k, X = p => (p.x + this.t.half) * k, Z = p => p.z * k;
    g.clearRect(0, 0, this.w, this.t.length * k); g.lineJoin = g.lineCap = 'round';
    const line = (pts, c, w, dash = []) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p), Z(p)) : g.moveTo(X(p), Z(p))); g.setLineDash(dash); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
    if (this.you?.trail.length > 1) { line(this.you.trail, '#fff', 4.5); line(this.you.trail, '#3c64ad', 2.5); }
    if (this.pts.length > 1) { line(this.pts, '#fff', 8); line(this.pts, INK, 4); }
    this.pts.forEach((p, i) => { g.beginPath(); g.arc(X(p), Math.max(8, Z(p)), i ? 5.5 : 7, 0, 7); g.fillStyle = i ? '#f4c430' : INK; g.fill(); g.lineWidth = 2; g.strokeStyle = i ? INK : '#fff'; g.stroke(); });
    const tag = (s, x, y, a = 'left') => { g.font = '700 16px "Barlow Condensed",sans-serif'; g.textAlign = a; g.lineWidth = 4; g.strokeStyle = '#f3f7ff'; g.strokeText(s, x, y); g.fillStyle = INK; g.fillText(s, x, y); };
    tag(this.t.real ? 'Top' : 'Gate', X(GATE) + 13, Math.max(16, Z(GATE) + 5)); tag(this.t.real ? this.t.meta.end : 'Road', X(GATE), this.t.length * k - 7, 'center');
    if (this.pick) { const x = X(this.pick), y = Z(this.pick); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 12, 0, 7); g.stroke(); g.strokeStyle = '#d8432a'; g.lineWidth = 3; g.stroke(); }
    if (this.you) { g.save(); g.translate(X(this.you), Z(this.you)); g.rotate(-this.you.heading); g.beginPath(); g.moveTo(0, 13); g.lineTo(-8, -8); g.lineTo(0, -4); g.lineTo(8, -8); g.closePath(); g.fillStyle = '#d8432a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
    this.panel();
  }
  panel() {
    const n = v => Math.round(v).toLocaleString(), p = this.pick, on = this.pts.length > 1, el = $('spot');
    $('mapEnd').textContent = this.you ? 'Keep skiing' : on ? 'Ski this line' : this.t.real ? 'Ski without a line' : 'Duck the gate';
    for (const id of ['mLook', 'mDraw', 'mUndo']) $(id).hidden = !!this.you; $('mUndo').disabled = !on;
    if (p) { el.replaceChildren(); const b = document.createElement('b'); b.textContent = `${this.you && p.x === this.you.x ? 'You are on ' : ''}${Math.round(p.slope)}°, facing ${p.aspect}`; const s = document.createElement('span'); s.textContent = ` at ${n(p.ft)} ft. ${p.suspect ? 'Steep enough and on the loaded side. Suspect.' : p.slope < 27 ? 'Too gentle to slide by itself. Check what is above.' : p.slope < 30 ? 'Just under slide angle.' : p.slope > 50 ? 'Cliff.' : 'Slide angle, but on the scoured side.'}`; el.append(b, s); }
    else el.textContent = this.mode === 'draw' ? on ? '' : 'Tap down the map to draw your line from the top.' : 'Tap anywhere to read the slope.';
    $('lineBox').hidden = !on || !!this.you; if (!on || this.you) return;
    const a = analyse(this.t, this.pts), c = $('profile'), w = c.clientWidth || 300, h = 54, d = Math.min(devicePixelRatio || 1, 2); c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.scale(d, d);
    const hi = a.samples[0].ft, lo = Math.min(...a.samples.map(s => s.ft)), y = s => 4 + (hi - s.ft) / Math.max(1, hi - lo) * (h - 16), bw = w / a.samples.length;
    a.samples.forEach((s, i) => { g.fillStyle = BAND[band(s.slope)] || '#b9cae6'; g.fillRect(i * bw, y(s), bw + 0.6, h - y(s)); if (s.suspect) { g.fillStyle = INK; g.fillRect(i * bw, h - 6, bw + 0.6, 6); } });
    $('lineSum').textContent = `Steepest ${Math.round(a.max)}°. ${n(a.steep * FT)} ft on 30° or more, ${n(a.suspect * FT)} ft of it suspect. Drops ${n(a.drop)} ft.${a.complete ? '' : ' Carry it to the bottom for the plan bonus.'}`;
  }
}
