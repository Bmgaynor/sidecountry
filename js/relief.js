// Sun, shade and wind sides over a square grid of heights, for the 3D pick-a-run mountains. Pure.
// Grids run west to east, then north to south. Heights and `cell` are in metres. Everything here comes from the brief, the date and the clock.
import { smooth } from './terrain.js';
const RAD = Math.PI / 180;
// How much direct sun reaches each spot past the ridges around it: 1 in the open, 0 in a ridge's shadow, soft at the edge.
// One sweep away from the sun, carrying the shadow line along, so it is quick enough for a phone.
export function sunlit(h, side, cell, bearing, high) {
  const out = new Float32Array(side * side); if (high <= 0) return out;
  const e = Math.sin(bearing * RAD), s = -Math.cos(bearing * RAD), wide = Math.abs(e) > Math.abs(s), m = wide ? Math.abs(e) : Math.abs(s), dir = (wide ? e : s) > 0 ? 1 : -1, lean = (wide ? s : e) / m, drop = cell / m * Math.tan(high * RAD), top = new Float32Array(side * side);
  const at = wide ? (a, b) => b * side + a : (a, b) => a * side + b;
  for (let n = 0; n < side; n++) {
    const a = dir > 0 ? side - 1 - n : n, up = a + dir;
    for (let b = 0; b < side; b++) {
      const k = at(a, b), f = b + lean, i = Math.floor(f); let line = -1e9;
      if (n && f >= 0 && f <= side - 1) { const p = at(up, i), q = at(up, Math.min(side - 1, i + 1)), t = f - i; line = Math.max(top[p], h[p]) * (1 - t) + Math.max(top[q], h[q]) * t - drop; }
      top[k] = line; out[k] = 1 - smooth(0, 14, line - h[k]);
    }
  }
  return out;
}
// Slope in degrees, and the gradient: x climbs to the east, z climbs to the south
export function lie(h, side, cell, i, j) {
  const g = (a, b) => h[Math.min(side - 1, Math.max(0, b)) * side + Math.min(side - 1, Math.max(0, a))], x = (g(i + 1, j) - g(i - 1, j)) / (2 * cell), z = (g(i, j + 1) - g(i, j - 1)) / (2 * cell); return { x, z, slope: Math.atan(Math.hypot(x, z)) / RAD };
}
// Steep enough to slide and sheltered from this wind: the same test the topo map makes, except that it cannot see trees
export function leeward(g, windFrom) {
  if (g.slope < 30 || g.slope > 50) return false; const a = (windFrom + 180) * RAD, m = Math.hypot(g.x, g.z) || 1; return (-g.x * Math.sin(a) + g.z * Math.cos(a)) / m > 0.385;
}
