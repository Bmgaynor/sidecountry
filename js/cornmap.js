// Slide the clock on a corn day: which parts of your line are ice, corn or slush at each hour, and the hour you drop in. Pure.
// The same thaw the game skis on (corn.js), from the morning brief, the date, the ground and tree shade only. It doesn't know about shade from ridges, and the card says so.
// The hours are the game's own estimate, and no words here may call an hour safe.
import { Thaw, surface } from './corn.js';
import { grade, walk } from './plan.js';
import { clock } from './tour.js';
import { COLORS } from './ripe.js';
export { COLORS };
export const GRID = 10, FROM = 7, TO = 18, HALF = 0.5, KEYS = ['ice', 'corn', 'slush'], NOTE = "The game's own estimate, from the freeze, the date, the way each slope faces and tree shade. Shade from ridges isn't in it. No hour makes a slope safe.";
const kind = s => (surface(s) === 'mush' ? 'slush' : surface(s));
export class CornMap {
  constructor(t) { this.t = t; this.nx = Math.round(t.half * 2 / GRID); this.nz = Math.ceil(t.length / GRID); this.thaws = new Map(); }
  thaw(hour) { let q = this.thaws.get(hour); if (!q) { const { t } = this; this.thaws.set(hour, q = new Thaw(t.dayInfo, t.weather, t.azimuth, hour)); } return q; }
  spot(x, z) { return { x, z, g: grade(this.t, x, z), cover: this.t.cover(x, z) }; }
  at(p, hour) { return kind(this.thaw(hour).at(p.g, p.cover)); }
  // Every 10 m square of the run, for the picture. The ground is read once
  get cells() { return this.all ||= Array.from({ length: this.nx * this.nz }, (_, k) => this.spot((k % this.nx + 0.5) * GRID - this.t.half, (Math.floor(k / this.nx) + 0.5) * GRID)); }
  picture(hour) { return this.cells.map(p => this.at(p, hour)); }
  line(pts) { return pts?.length > 1 ? walk(pts, GRID).map(p => this.spot(p.x, p.z)) : null; }
  // How much of a line is ice, corn and slush
  share(list, hour) { const n = { ice: 0, corn: 0, slush: 0 }; for (const p of list) n[this.at(p, hour)] += 1 / list.length; return n; }
}
// The times you can choose: every half hour while there's light, because a link carries the hour to one decimal
export const nearest = (t, hour) => Math.max(6, Math.min(Math.floor(t.late / HALF) * HALF, Math.round(hour / HALF) * HALF));
const part = v => (v > 0.97 ? 'all' : v > 0.8 ? 'nearly all' : v > 0.6 ? 'mostly' : v > 0.4 ? 'about half' : v > 0.2 ? 'some' : 'a little');
export function say(n) {
  if (!n) return 'Draw a way down to see what the snow is doing on it.'; const [a, ...rest] = KEYS.filter(k => n[k] > 0.03).sort((p, q) => n[q] - n[p]);
  const text = `Your way down is ${part(n[a])} ${a}${rest.length ? `, with ${rest.map(k => `${part(n[k]) === 'about half' ? 'nearly as much' : part(n[k])} ${k}`).join(' and ')}` : ''}.`;
  return `${text} ${n.slush > 0.03 ? 'Slush on a steep slope can slide.' : n.ice > 0.6 ? 'Ice is fast and hard to hold an edge on.' : n.corn > 0.8 ? "That's how it skis, not whether it holds." : ''}`.trim();
}
// Last light is a few minutes off the half hour, and counts as the same time
export const already = (t, h) => Math.abs(h - t.hour) < HALF / 2;
export const label = (t, hour) => { const h = nearest(t, hour); return already(t, h) ? `You drop in at ${clock(h)}` : `Drop in at ${clock(h)}`; };
// The whole day on this line, a column for every half hour
export function strip(map, list, hour) {
  const W = 340, L = 8, H = 44, Y = 20, n = (TO - FROM) / HALF, w = (W - L * 2) / n, X = h => L + (Math.max(FROM, Math.min(TO, h)) - FROM) / HALF * w; let bars = '';
  for (let i = 0; i < n; i++) { const s = map.share(list, FROM + (i + 0.5) * HALF); let y = Y + H; for (const k of KEYS) { const h = s[k] * H; y -= h; if (h > 0.2) bars += `<rect x="${(L + i * w).toFixed(1)}" y="${y.toFixed(1)}" width="${(w + 0.4).toFixed(1)}" height="${h.toFixed(1)}" fill="${COLORS[k]}"/>`; } }
  const marks = [8, 11, 14, 17].map(h => `<text x="${X(h).toFixed(1)}" y="${Y + H + 17}" font-size="15" text-anchor="middle">${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}</text>`).join(''), x = X(hour).toFixed(1);
  return `<svg viewBox="0 0 ${W} ${Y + H + 22}" role="img" aria-label="Ice, corn and slush on your way down through the day" font-family="Barlow Condensed,sans-serif" font-weight="700" fill="#14202e">${bars}${marks}<path d="M${x} ${Y}l-7-11h14z"/><path d="M${x} ${Y - 4}v${H + 4}" stroke="#14202e" stroke-width="3"/></svg>`;
}
