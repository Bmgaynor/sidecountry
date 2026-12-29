// A cursor on the plan map, for the arrow keys and a controller. Pure: where it starts, how it moves and what it reads out.
// It reads slope, facing and altitude, the things the map's lines show anyone. Whether a slope is suspect waits for a tap, as it does for a finger.
import { FT, elevation, spot } from './plan.js';
export const STEP = 10, LEAP = 50, SPEED = 130;   // metres a key press, metres with Shift, metres a second on a stick
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), inside = (t, x, z) => ({ x: clamp(x, -t.half + 1, t.half - 1), z: clamp(z, 1, t.length) });
// Where it first shows: just past the last point of what is being drawn, or in the middle of what is on screen
export const begin = (t, last, way, mid) => (last ? inside(t, last.x, last.z + way * 30) : inside(t, mid.x, mid.z));
export const move = (t, p, dx, dz) => inside(t, p.x + dx, p.z + dz);
const feet = v => `${(Math.round(v / 10) * 10).toLocaleString('en-US')} ft`, away = (a, b) => feet(Math.hypot(a.x - b.x, a.z - b.z) * FT);
// `last` is the point before it, `goal` a flag to reach, `spare` leaves the slope out, for the drill that won't say anything about it. `name` is a marked place under the cursor
export function read(t, p, { last = null, goal = null, spare = false, name = '' } = {}) {
  if (last && Math.hypot(p.x - last.x, p.z - last.z) < 3) last = null; const s = spot(t, p.x, p.z), d = last && s.ft - elevation(t, last.x, last.z);
  return [name && `${name}.`, `${feet(s.ft)}.`, spare ? '' : `${Math.round(s.slope)}°, facing ${s.aspect}${s.cover > 0.45 ? ', in trees' : ''}.`, last ? Math.abs(d) < 5 ? 'Level with your last point.' : `${feet(Math.abs(d))} ${d > 0 ? 'above' : 'below'} your last point, ${away(p, last)} away.` : '', goal ? `${away(p, goal)} to the top flag.` : ''].filter(Boolean).join(' ');
}
