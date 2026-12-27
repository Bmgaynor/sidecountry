// A snowpack test: thirty taps on a column of snow, harder every ten, and see when it breaks. Pure.
// It is honest the way a real one is: it tells you about one spot, it varies from spot to spot, and now and then it misses.
import { rng } from './terrain.js';
import { elevation, spot } from './plan.js';
export const TAPS = 30, FORCE = ['From the wrist', 'From the elbow', 'From the shoulder'];
export const force = n => FORCE[Math.min(2, Math.floor(Math.max(0, n - 1) / 10))];

// Before you drop in: a slope near the top that looks like the one you are worried about. Chosen from the map, never from where the slab is.
export function pitSpot(t) {
  const from = Math.max(t.calm[0], t.rope || 0) + 9; let best = null, cost = 1e9;
  for (let z = from; z < from + 190; z += 9) for (let x = -150; x <= 150; x += 10) {
    const s = spot(t, x, z), c = Math.hypot(x, z - from) * 0.1 + Math.abs(s.slope - 35) * 1.5 + (s.suspect ? 0 : 60) + s.cover * 30; if (c < cost) { cost = c; best = s; }
  }
  return best;
}
const touchy = k => Math.min(1, (k / 1.4) ** 1.5);
export function dig(t, x, z) {
  // Half the slab right here, half how touchy the day is on this side of the hill, so a thin patch does not hide a dangerous day
  const here = t.load(x, z), g = t.grad(x, z), day = here || t.slopeOf(g) >= 27 && z > Math.max(t.calm[0], t.rope || 0) ? Math.max(t.lee(g, x, z) * touchy(t.danger.k), t.old ? t.stale(g, x, z) * touchy(t.old.k) : 0) : 0, load = here * 0.45 + day * 0.55, r = rng(Math.imul(Math.round(x / 8) + 911, 73856093) ^ Math.imul(Math.round(z / 8) + 77, 19349663) ^ t.seed); r(); const a = r(), miss = r();
  let taps = null; if (load > 0.12) taps = miss < 0.1 ? null : Math.max(2, Math.min(TAPS, Math.round(31 - 28 * load + (a - 0.5) * 8))); else if (miss < 0.2) taps = 22 + Math.floor(a * 9);
  return { x, z, taps, clean: load > 0.55, ...pick(spot(t, x, z), t) };
}
const pick = (s, t) => ({ slope: s.slope, aspect: s.aspect, ft: elevation(t, s.x, s.z) });
export function pitText(p) {
  const n = p.taps; if (n == null) return 'Thirty taps and nothing broke. Good to know, but one quiet test never makes a slope safe.';
  const how = p.clean ? ', clean and fast' : ''; return n <= 10 ? `It broke on tap ${n}${how}. That slab is ready to go. Stay off slopes like this one.` : n <= 20 ? `It broke on tap ${n}${how}. A skier could set this off.` : `It took ${n} taps to break. Stubborn here, but snow changes from one spot to the next.`;
}
