// A trip report: one picture of the day to save or send. Drawn here, on the device. Nothing is uploaded.
import { CELL } from './terrain.js';
import { BANDS } from './settings.js';
import { FT, band } from './plan.js';
import { exposure, thin } from './second.js';
export const W = 1080; const INK = '#14202e', FAT = '"Bagel Fat One","Barlow Condensed",sans-serif', COND = '"Barlow Condensed","Arial Narrow",sans-serif', TONE = { 1: '#5fb85b', 2: '#fadb40', 3: '#f58c21', 4: '#c9261f', 5: INK };
// Words onto lines no wider than `wide`. `size` measures a string. Pure
export function wrap(text, wide, size) {
  const out = []; let l = ''; for (const w of String(text).split(/\s+/).filter(Boolean)) { const n = l ? `${l} ${w}` : w; if (l && size(n) > wide) { out.push(l); l = w; } else l = n; } if (l) out.push(l); return out;
}
// The words on the report. Always the date, always what it is. Pure
export function reportText(t, { title, text, how, score, time }) {
  const b = t.dayInfo, rv = b.reveal, inch = n => `${Math.round(n)} in.`;
  return {
    name: t.meta.name, date: new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(b.day + 'T00:00:00Z')), danger: b.danger.name, level: b.danger.level, by: b.danger.mine ? 'My own rating' : "The game's estimate",
    brief: `${inch(b.depth)} on the ground, ${b.new72 >= 1 ? `${inch(b.new72)} new in three days` : 'nothing new in three days'}. ${b.lo}° to ${b.hi}° the day before. ${b.windBy === 'guess' ? 'The game assumed wind from' : 'Wind from'} the ${t.forecast().windFrom}.`,
    did: `${rv.fell >= 1 ? `${inch(rv.fell)} of new snow` : 'No new snow'}, ${rv.lo}° to ${rv.hi}°. Danger ${rv.worse ? 'rose to' : 'held at'} ${rv.name}.`, title, text,
    foot: how === 'road' ? `Skied in ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')} for ${Math.round(score).toLocaleString('en-US')} points` : { home: 'Stayed home', turned: 'Turned around on the climb', caught: 'Caught on the climb', buried: 'Buried' }[how] || '',
    warn: 'Sidecountry. Game only. Not for trip planning. A past day, not today. Real forecast: nwac.us',
  };
}
// The hill from above: shade, slope color and 200 ft lines, one dot per cell
function hill(t, bands) {
  const o = t.half / CELL, nx = o * 2, nz = Math.floor(t.length / CELL), c = document.createElement('canvas'), g = c.getContext('2d'), step = 200 / FT; c.width = nx; c.height = nz; const img = g.createImageData(nx, nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = t.node(i - o, j), b = t.node(i + 1 - o, j), d = t.node(i - o, j + 1), gx = (b - a) / CELL, gz = (d - a) / CELL, lit = Math.max(0, Math.min(1, 0.62 + 0.55 * (gx * 0.55 + 0.5 + gz * 0.42) / Math.hypot(1, gx, gz))), q = bands[band(t.slopeOf({ x: gx, z: gz }))], n = Math.floor(a / step), edge = n !== Math.floor(b / step) || n !== Math.floor(d / step);
    let p = [236 * lit + 10, 242 * lit + 8, 251 * lit + 4]; if (q) p = p.map((v, k) => v * 0.42 + parseInt(q.slice(1 + k * 2, 3 + k * 2), 16) * 0.58); if (edge) p = p.map(v => v * 0.6); img.data.set([...p, 255], (j * nx + i) * 4);
  }
  g.putImageData(img, 0, 0); return c;
}
// what: reportText()'s answer plus { good, trail, up, lump }. `lump` is a loaded picture of him, or nothing on a grim day
// Drawn twice when the first go shows that the words need a taller or shorter picture
export function drawReport(c, t, what, alt = false, H = 1440) {
  c.width = W; c.height = H; const g = c.getContext('2d'), M = 56, font = (s, f = COND, w = 500) => { g.font = `${f === FAT ? 400 : w} ${s}px ${f}`; }, size = s => g.measureText(s).width;
  const say = (text, x, y, wide, gap, max = 9) => { const l = wrap(text, wide, size).slice(0, max); l.forEach((s, i) => g.fillText(s, x, y + i * gap)); return y + l.length * gap; }, card = (x, y, w, h, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, 34); g.fill(); };
  g.fillStyle = '#e4ecf9'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f5fc4'; g.fillRect(0, 0, W, 214); g.fillStyle = '#e4ecf9'; g.beginPath(); g.moveTo(0, 226); g.lineTo(0, 200); g.bezierCurveTo(250, 160, 420, 226, 640, 200); g.bezierCurveTo(820, 178, 960, 176, W, 206); g.lineTo(W, 226); g.fill();
  g.fillStyle = '#f3f7ff'; g.textBaseline = 'alphabetic'; let s = 78; do font(s -= 2, FAT); while (size(what.name) > W - M * 2); g.fillText(what.name, M, 98); font(36, COND, 700); g.fillText(`${what.date}, Stevens Pass zone`, M, 148);
  // The map keeps its shape inside its box
  const top = 246, bw = 520, bh = 700, k = Math.min(bw / (t.half * 2), bh / t.length), mw = t.half * 2 * k, mh = t.length * k, x0 = M, X = p => x0 + (p.x + t.half) * k, Z = p => top + p.z * k;
  g.save(); g.beginPath(); g.roundRect(x0, top, mw, mh, 26); g.clip(); g.imageSmoothingEnabled = true; g.drawImage(hill(t, alt ? BANDS.alt : BANDS.stock), x0, top, mw, mh); g.lineJoin = g.lineCap = 'round';
  const line = (pts, color, w, dash = []) => { if (pts.length < 2) return; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p), Z(p)) : g.moveTo(X(p), Z(p)))); g.setLineDash(dash); g.strokeStyle = color; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
  const up = thin(what.up || []), down = thin(what.trail || []); line(up, '#fff', 9); line(up, '#23508f', 5, [12, 9]); line(down, '#fff', 11); line(down, INK, 6); const bad = [...exposure(t, down).parts, ...exposure(t, up, 170).parts]; for (const p of bad) { line(p, INK, 9); g.lineCap = 'butt'; line(p, '#f4c430', 9, [8, 8]); g.lineCap = 'round'; } g.restore();
  g.fillStyle = '#34507a'; font(26); const bits = [down.length > 1 && 'Solid: down.', up.length > 1 && 'Dashed: up.', bad.length && 'Striped: suspect slopes.'].filter(Boolean).join(' '); if (bits) say(bits, M, top + mh + 34, mw, 30, 2);
  // Beside it: the morning, then the day
  const rx = M + mw + 40, rw = W - M - rx; let y = top + 34; g.fillStyle = INK; font(38, FAT); g.fillText('That morning', rx, y); y += 26; font(36, COND, 800); const dw = size(what.danger) + 44; card(rx, y, dw, 54, TONE[what.level]); g.fillStyle = what.level > 3 ? '#fff' : INK; g.fillText(what.danger, rx + 22, y + 39); y += 88; g.fillStyle = '#34507a'; font(27); y = say(what.by, rx, y, rw, 30) + 12; g.fillStyle = INK; font(33); y = say(what.brief, rx, y, rw, 39) + 40;
  font(38, FAT); g.fillText('What it did', rx, y); y += 46; font(33); y = say(what.did, rx, y, rw, 39);
  // The call
  const cy = Math.max(top + mh + (bits ? 84 : 24), y), fg = what.good === false ? '#fff' : INK, cw = W - M * 2 - 72 - (what.lump ? 190 : 0); font(34); const lines = wrap(what.text, cw, size).slice(0, 5), ch = 132 + lines.length * 41 + 50; card(M, cy, W - M * 2, ch, what.good === false ? '#d8432a' : what.good ? '#cfe8c9' : '#fff');
  g.fillStyle = fg; font(52, FAT); g.fillText(what.title, M + 36, cy + 76); font(34); lines.forEach((l, i) => g.fillText(l, M + 36, cy + 128 + i * 41)); font(34, COND, 700); g.fillText(what.foot, M + 36, cy + 128 + lines.length * 41 + 14); if (what.lump) g.drawImage(what.lump, W - M - 196, cy + ch / 2 - 70, 170, 170 * what.lump.height / what.lump.width);
  g.fillStyle = '#34507a'; font(27, COND, 700); g.fillText(what.warn, M, H - 38); font(25); g.fillText('Terrain: USGS. Snow: USDA SNOTEL. Weather: National Weather Service.', M, H - 74); const fit = Math.round(cy + ch + 144); if (H === 1440 && fit !== H) drawReport(c, t, what, alt, fit);
}
