// What your line sits under: for a spot on your way up or down, the steep slopes above it whose slide could get that far. Pure.
// From lidar height and trees only, with the same reach and the same fading edge as the drill "How far would it run?" (runout.js). No wind, no snow, and never where the slab really is.
// The angles are the game's own estimate. A spot with nothing above it is still not a safe one, and no words here may say so.
import { FT, spot, walk } from './plan.js';
import { FAR, NEARLY, path } from './runout.js';
export const CELL = 20, STEP = 10, WIDE = 16, FEW = 2, UP = 8;   // CELL: how far apart the starts are. WIDE: how near a slide's middle has to pass. FEW: starts side by side that make a slope. UP: a start has to be this far above you
export const NOTE = "Any open slope from 30° to 50°, whatever the wind did. How far a slide runs is the game's own estimate, and big ones go further. Slopes past the edge of the map aren't counted.";
export class Above {
  constructor(t) { this.t = t; this.starts = []; this.done = false; }
  // A row of the hill at a time, so a phone can do it between frames
  *scan() {
    const { t } = this, nx = Math.floor(t.half * 2 / CELL), nz = Math.floor(t.length / CELL), at = new Map();
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const x = (i + 0.5) * CELL - t.half, z = (j + 0.5) * CELL, s = spot(t, x, z); if (s.slope < 30 || s.slope > 50 || s.cover >= 0.55) continue;
        const { pts } = path(t, x, z, FAR), xs = pts.map(p => p.x), zs = pts.map(p => p.z), q = { i, j, x, z, y: t.height(x, z), slope: s.slope, aspect: s.aspect, pts, box: [Math.min(...xs) - WIDE, Math.max(...xs) + WIDE, Math.min(...zs) - WIDE, Math.max(...zs) + WIDE], slopeOf: -1 }; at.set(j * nx + i, q);
      } yield j / nz;
    }
    // Starts side by side are one slope. A lone steep spot is left out
    let n = 0; for (const q of at.values()) { if (q.slopeOf >= 0) continue; const all = [q]; q.slopeOf = n; for (const p of all) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const o = p.i + a >= 0 && p.i + a < nx && at.get((p.j + b) * nx + p.i + a); if (o && o.slopeOf < 0) { o.slopeOf = n; all.push(o); } } if (all.length >= FEW) { this.starts.push(...all); n++; } else for (const p of all) p.slopeOf = -2; }
    this.done = true;
  }
  all() { for (const _ of this.scan()); return this; }
  // Everything that could come down on one spot. `deg` is the angle from the spot back up to the start: the bigger, the more likely it gets here
  look(x, z) {
    const y = this.t.height(x, z), hits = []; for (const q of this.starts) {
      if (x < q.box[0] || x > q.box[1] || z < q.box[2] || z > q.box[3] || q.y - y < UP) continue; let deg = 0, end = 0;
      q.pts.forEach((p, i) => { if (i && p.deg >= FAR && p.deg > deg && p.drop >= UP && (p.x - x) ** 2 + (p.z - z) ** 2 < WIDE * WIDE) { deg = p.deg; end = i; } }); if (deg) hits.push({ q, deg, end });
    }
    if (!hits.length) return { x, z, hits, slopes: 0, worst: null, deg: 0 };
    // The one to talk about: of the starts likely to get here, the highest up. Short of that, the one that comes closest
    const near = hits.filter(h => h.deg >= NEARLY), worst = near.length ? near.reduce((a, b) => (b.q.y > a.q.y ? b : a)) : hits.reduce((a, b) => (b.deg > a.deg ? b : a));
    return { x, z, hits, slopes: new Set(hits.map(h => h.q.slopeOf)).size, worst, up: worst.q.y - y, deg: Math.max(...hits.map(h => h.deg)) };
  }
  // A drawn line, a spot every 10 m, in the order you'd travel it
  line(pts) { return pts?.length > 1 ? walk(pts, STEP).map(p => this.look(p.x, p.z)) : null; }
}
export const SURE = NEARLY, EDGE = FAR, likely = v => v.deg >= NEARLY, reached = v => v.deg >= FAR;
// The spot with the most hanging over it: likely ones first, then the biggest drop above
export const worst = list => list.reduce((b, v, i) => { const n = !reached(v) ? 0 : (likely(v) ? 1e4 : 0) + v.up; return n > b.n ? { n, i } : b; }, { n: 0, i: 0 }).i;
const feet = (m, to = 10) => `${(Math.round(m * FT / to) * to).toLocaleString('en-US')} ft`;
const NUM = ['', 'one slope', 'two slopes', 'three slopes', 'four slopes', 'five slopes'], many = n => NUM[n] || `${n} slopes`;
export function say(t, v) {
  const s = spot(t, v.x, v.z), own = s.slope >= 30 && s.slope <= 50 && s.cover < 0.55 ? ` You're on ${Math.round(s.slope)}° yourself, steep enough to slide under you.` : '';
  if (!v.worst) return { level: 0, title: 'Nothing lines up above it', text: `No open slope from 30° to 50° on this map points at this spot.${own} That's not a promise: slides can run further than the game thinks.` };
  const { q, deg } = v.worst, yes = likely(v);
  return { level: yes ? 2 : 1, title: yes ? `In the way of ${many(v.slopes)}` : `${v.slopes === 1 ? 'One slope' : `${many(v.slopes)[0].toUpperCase()}${many(v.slopes).slice(1)}`} might reach it`, text: `${v.hits.length > 1 ? 'The one to watch starts' : 'It starts'} ${feet(v.up)} above you: ${Math.round(q.slope)}°, facing ${q.aspect}. It's ${Math.round(deg)}° back up to it, so ${yes ? 'many slides from there would still be moving here' : 'most would stop short, but a big one could get here'}.${own}` };
}
// The whole line in one sentence
export function sum(list, way) {
  const n = list.filter(likely).length, m = list.filter(reached).length - n, len = (list.length - 1) * STEP, f = v => feet(Math.min(len, v * STEP), 100); if (!n && !m) return `Your way ${way}: nothing on this map lines up above it. Look again on the day.`;
  return `Your way ${way}: ${n ? `about ${f(n)} of ${f(list.length)} in the way of something steep` : 'nothing likely to reach it'}${m ? `, and ${f(m)}${n ? ' more' : ''} at the fading edge` : ''}.`;
}
