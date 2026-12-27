// The real ridges around you, from a coarse grid of the ground for about 25 km. Pure. Drawn by render.js as flat layers, nearest last.
// Past the edge of the grid there is nothing to show, so the last layer simply ends there.
export const BANDS = [[13000, 24000], [7500, 13000], [4200, 7500], [2200, 4200], [1100, 2200], [450, 1100]];
// Latitude and longitude to UTM zone 10 metres, good to about a metre here
export function utm(lat, lon) {
  const a = 6378137, e = 0.00669437999014, k = 0.9996, r = Math.PI / 180, p = lat * r, s = Math.sin(p), c = Math.cos(p), t = Math.tan(p) ** 2, u = e / (1 - e), n = a / Math.sqrt(1 - e * s * s), C = u * c * c, A = c * (lon + 123) * r;
  const m = a * ((1 - e / 4 - 3 * e * e / 64) * p - (3 * e / 8 + 3 * e * e / 32) * Math.sin(2 * p) + 15 * e * e / 256 * Math.sin(4 * p));
  return [500000 + k * n * (A + (1 - t + C) * A ** 3 / 6), k * (m + n * Math.tan(p) * (A * A / 2 + (5 - t + 9 * C) * A ** 4 / 24))];
}
export function ground(g, e, n) {
  const x = (e - g.x0) / g.step - 0.5, y = (g.y1 - n) / g.step - 0.5, i = Math.floor(x), j = Math.floor(y); if (i < 0 || j < 0 || i >= g.w - 1 || j >= g.h - 1) return -1;
  const f = x - i, h = y - j, k = j * g.w + i, q = g.q; return (q[k] * (1 - f) + q[k + 1] * f) * (1 - h) + (q[k + g.w] * (1 - f) + q[k + g.w + 1] * f) * h;
}
// For each layer, how high its ridge stands (as a slope, rise over run) in `steps` directions around a spot on a run. Direction 0 is +z, a quarter turn is +x
export function skyline(g, meta, x, y, z, steps = 540) {
  const [e0, n0] = utm(...meta.built.top), az = meta.azimuth * Math.PI / 180, ux = Math.sin(az), uy = Math.cos(az), e = e0 - uy * x + ux * z, n = n0 + ux * x + uy * z;
  return BANDS.map(([near, far]) => { const out = new Float32Array(steps + 1).fill(-1); for (let i = 0; i <= steps; i++) { const t = i / steps * Math.PI * 2, lx = Math.sin(t), lz = Math.cos(t), de = -uy * lx + ux * lz, dn = ux * lx + uy * lz; for (let d = near; d < far; d += Math.max(90, d * 0.035)) { const h = ground(g, e + de * d, n + dn * d); if (h < 0) break; out[i] = Math.max(out[i], (h - y) / d); } } return out; });
}
