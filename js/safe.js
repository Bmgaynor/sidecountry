// Safe spots: gentle ground on the way down with nothing suspect above it, where a group would stop and watch each other. Pure.
// Picked from the map and the wind side alone, the same things a player can read, never from where the slab really is.
import { spot } from './plan.js';
import { above } from './tour.js';
export const RADIUS = 14, BONUS = 300;
const GRID = 16;
export function safeAt(t, x, z) {
  const s = spot(t, x, z); if (s.slope > 24 || s.cover > 0.6) return false;
  for (const [a, b] of [[0, 0], [10, 0], [-10, 0], [0, 10]]) { const q = spot(t, x + a, z + b), up = above(t, x + a, z + b); if (q.suspect || q.slope > 29 || up.exposed) return false; }
  return true;
}
// Up to three, spread down the run. Some runs have fewer, and that is worth knowing before you drop in.
export function safeSpots(t) {
  if (t.spots) return t.spots; const out = [], reach = Math.min(200, t.half - 40);
  for (const f of [0.28, 0.52, 0.76]) {
    let best = null, cost = 1e9; const from = out[out.length - 1] || { x: 0, z: 0 };
    for (let z = (f - 0.09) * t.length; z < (f + 0.09) * t.length; z += GRID) for (let x = -reach; x <= reach; x += GRID) {
      const c = Math.abs(x - from.x) + Math.abs(z - f * t.length) * 0.5; if (c >= cost || z - from.z < 120) continue;
      if (t.tile(Math.floor(x / 48), Math.floor(z / 48)).some(q => Math.hypot(q.x - x, q.z - z) < 5) || !safeAt(t, x, z)) continue; best = { x, z }; cost = c;
    }
    if (best) out.push(best);
  }
  return (t.spots = out);
}
