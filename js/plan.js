// Pure trip-planning maths: what a spot is like, and how a drawn line adds up.
import { HALF_WIDTH, LENGTH } from './terrain.js';
export const FT = 3.2808, GATE = { x: 0, z: 22 };
const TOP_FT = 6400;
// Downhill (+z) is north and the skier's left (+x) is west.
const NAMES = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];

export const elevation = (t, x, z) => TOP_FT + (t.height(x, z) - t.height(GATE.x, GATE.z)) * FT;
export function spot(t, x, z) {
  // A wider sample than the skis feel: the slope you would measure on a map
  const e = 6, g = { x: (t.height(x + e, z) - t.height(x - e, z)) / (2 * e), z: (t.height(x, z + e) - t.height(x, z - e)) / (2 * e) };
  const slope = t.slopeOf(g), bearing = Math.atan2(g.x, -g.z);
  const aspect = NAMES[(Math.round(bearing / (Math.PI / 4)) + 8) % 8];
  // Judged from the forecast alone (angle and wind side), so it can be wrong either way, like a real plan
  const suspect = slope >= 30 && slope <= 50 && t.lee(g) > 0.4;
  return { x, z, slope, aspect, suspect, ft: elevation(t, x, z) };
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
  return { samples: s, length, steep, suspect, max, drop: s.length ? s[0].ft - s[s.length - 1].ft : 0, complete: pts.length > 1 && pts[pts.length - 1].z >= LENGTH - 60 };
}
// Next point must be below the last one and inside the zone
export function addPoint(pts, x, z) {
  const last = pts[pts.length - 1];
  if (z < last.z + 12 || Math.abs(x) > HALF_WIDTH) return false;
  pts.push({ x, z: Math.min(z, LENGTH) }); return true;
}
