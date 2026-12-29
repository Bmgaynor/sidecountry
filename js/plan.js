// Pure trip-planning maths: what a spot is like, and how a drawn line adds up.
import { compass } from './days.js';
export const FT = 3.2808, GATE = { x: 0, z: 22 };

// Generated mountains hang from an invented 6,400 ft gate; real ones know their height
export const datum = t => (t.real ? { h: 0, ft: 0 } : { h: t.height(GATE.x, GATE.z), ft: 6400 });
export const elevation = (t, x, z) => { const d = datum(t); return d.ft + (t.height(x, z) - d.h) * FT; };
// A wider sample than the skis feel: the slope you would measure on a map
export const grade = (t, x, z, e = 6) => ({ x: (t.height(x + e, z) - t.height(x - e, z)) / (2 * e), z: (t.height(x, z + e) - t.height(x, z - e)) / (2 * e) });
export function spot(t, x, z) {
  const g = grade(t, x, z);
  // +x is the skier's left, so a bearing runs the other way round
  const slope = t.slopeOf(g), aspect = compass(t.azimuth + Math.atan2(g.x, -g.z) * 180 / Math.PI);
  // Judged from the forecast alone (angle and wind side), so it can be wrong either way, like a real plan
  const cover = t.cover ? t.cover(x, z) : 0, steep = slope >= 30 && slope <= 50 && cover < 0.55, soft = t.thaw ? t.thaw.at(g, cover) : 0, wet = steep && soft > 1.2, old = steep && !!t.old && t.stale(g) > 0.4, suspect = steep && t.lee(g) > 0.4 || wet || old;
  return { x, z, cover, slope, aspect, suspect, wet, old, sun: t.thaw ? t.thaw.sunHours(g) : null, ft: elevation(t, x, z) };
}
export const band = s => (s < 27 ? 0 : s < 30 ? 1 : s < 35 ? 2 : s < 45 ? 3 : 4);

export function walk(pts, step = 5) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(d / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n });
  }
  return out;
}
export function analyse(t, pts) {
  const s = walk(pts).map(p => spot(t, p.x, p.z)); let steep = 0, suspect = 0, length = 0, max = 0;
  for (let i = 1; i < s.length; i++) {
    const d = Math.hypot(s[i].x - s[i - 1].x, s[i].z - s[i - 1].z); length += d;
    if (s[i].slope >= 30) steep += d; if (s[i].suspect) suspect += d; max = Math.max(max, s[i].slope);
  }
  return { samples: s, length, steep, suspect, max, drop: s.length ? s[0].ft - s[s.length - 1].ft : 0, complete: pts.length > 1 && pts[pts.length - 1].z >= t.length - 60 };
}
// Next point must be below the last one and inside the zone
export function addPoint(pts, x, z, t) {
  const last = pts[pts.length - 1];
  if (z < last.z + 12 || Math.abs(x) > t.half) return false;
  pts.push({ x, z: Math.min(z, t.length) }); return true;
}
// Names beside dots that may sit close together: each goes right, left, below or above its dot, wherever it covers the least. First come, first placed
export function names(dots, w) {
  const R = 14, H = 16, put = dots.map(d => [d.x - R, d.y - R, d.x + R, d.y + R]), over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  return dots.map(({ s, x, y }) => {
    const L = s.length * 8 + 4, mid = Math.max(L / 2 + 4, Math.min(w - L / 2 - 4, x)); let best = null, least = Infinity;
    for (const o of [{ a: 'left', x: x + 16, y: y + 5, l: x + 16 }, { a: 'right', x: x - 16, y: y + 5, l: x - 16 - L }, { a: 'center', x: mid, y: y + 29, l: mid - L / 2 }, { a: 'center', x: mid, y: y - 18, l: mid - L / 2 }]) {
      const box = [o.l, o.y - H + 2, o.l + L, o.y + 3], bad = put.reduce((n, b) => n + over(box, b), 0) + (box[0] < 2 || box[2] > w - 2 ? 5000 : 0) + (box[1] < 2 ? 5000 : 0); if (bad < least) { least = bad; best = { ...o, box }; }
    }
    put.push(best.box); return { s, x: best.x, y: best.y, a: best.a, box: best.box };
  });
}
