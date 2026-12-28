// Trip reports: one picture of a day, or of two days in a row, to save or send. Drawn here, on the device. Nothing is uploaded.
import { CELL } from './terrain.js';
import { BANDS } from './settings.js';
import { FT, band } from './plan.js';
import { exposure, thin, unflat } from './second.js';
import { noteText, warns, weekday } from './weekend.js';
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
// The brushes both reports share
const brush = c => {
  const g = c.getContext('2d'), font = (s, f = COND, w = 500) => { g.font = `${f === FAT ? 400 : w} ${s}px ${f}`; }, size = s => g.measureText(s).width;
  return { g, font, size, say: (text, x, y, wide, gap, max = 9) => { const l = wrap(text, wide, size).slice(0, max); l.forEach((s, i) => g.fillText(s, x, y + i * gap)); return y + l.length * gap; }, card: (x, y, w, h, color, r = 34) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); } };
};
const M = 56;
function banner({ g, font, size }, H, name, under) {
  g.fillStyle = '#e4ecf9'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f5fc4'; g.fillRect(0, 0, W, 214); g.fillStyle = '#e4ecf9'; g.beginPath(); g.moveTo(0, 226); g.lineTo(0, 200); g.bezierCurveTo(250, 160, 420, 226, 640, 200); g.bezierCurveTo(820, 178, 960, 176, W, 206); g.lineTo(W, 226); g.fill();
  g.fillStyle = '#f3f7ff'; g.textBaseline = 'alphabetic'; let s = 78; do font(s -= 2, FAT); while (size(name) > W - M * 2); g.fillText(name, M, 98); font(36, COND, 700); g.fillText(under, M, 148);
}
// The map with the way up and down, keeping its shape inside a box. Answers with its size and what the lines on it mean
function chart(g, t, x0, top, bw, bh, up, down, bands) {
  const k = Math.min(bw / (t.half * 2), bh / t.length), mw = t.half * 2 * k, mh = t.length * k, X = p => x0 + (p.x + t.half) * k, Z = p => top + p.z * k;
  g.save(); g.beginPath(); g.roundRect(x0, top, mw, mh, 26); g.clip(); g.imageSmoothingEnabled = true; g.drawImage(hill(t, bands), x0, top, mw, mh); g.lineJoin = g.lineCap = 'round';
  const line = (pts, color, w, dash = []) => { if (pts.length < 2) return; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p), Z(p)) : g.moveTo(X(p), Z(p)))); g.setLineDash(dash); g.strokeStyle = color; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
  line(up, '#fff', 9); line(up, '#23508f', 5, [12, 9]); line(down, '#fff', 11); line(down, INK, 6); const bad = [...exposure(t, down).parts, ...exposure(t, up, 170).parts]; for (const p of bad) { line(p, INK, 9); g.lineCap = 'butt'; line(p, '#f4c430', 9, [8, 8]); g.lineCap = 'round'; } g.restore();
  return { mw, mh, marks: [down.length > 1 && 'Solid: down.', up.length > 1 && 'Dashed: up.', bad.length && 'Striped: suspect slopes.'].filter(Boolean) };
}
// The verdict, along the bottom. Answers with where it ends
function ruling({ g, font, size, card }, cy, { title, text, good, foot = '', lump }) {
  const fg = good === false ? '#fff' : INK, cw = W - M * 2 - 72 - (lump ? 190 : 0); font(34); const lines = wrap(text, cw, size).slice(0, 6), ch = 132 + lines.length * 41 + (foot ? 50 : 4); card(M, cy, W - M * 2, ch, good === false ? '#d8432a' : good ? '#cfe8c9' : '#fff');
  g.fillStyle = fg; let s = 54; do font(s -= 2, FAT); while (size(title) > cw); g.fillText(title, M + 36, cy + 76); font(34); lines.forEach((l, i) => g.fillText(l, M + 36, cy + 128 + i * 41)); font(34, COND, 700); g.fillText(foot, M + 36, cy + 128 + lines.length * 41 + 14); if (lump) g.drawImage(lump, W - M - 196, cy + ch / 2 - 70, 170, 170 * lump.height / lump.width); return cy + ch;
}
function small({ g, font }, H, warn) { g.fillStyle = '#34507a'; font(27, COND, 700); g.fillText(warn, M, H - 38); font(25); g.fillText('Terrain: USGS. Snow: USDA SNOTEL. Weather: National Weather Service.', M, H - 74); }
// what: reportText()'s answer plus { good, trail, up, lump }. `lump` is a loaded picture of him, or nothing on a grim day
// Drawn twice when the first go shows that the words need a taller or shorter picture
export function drawReport(c, t, what, alt = false, H = 1440) {
  c.width = W; c.height = H; const b = brush(c), { g, font, size, say, card } = b; banner(b, H, what.name, `${what.date}, Stevens Pass zone`);
  const top = 246, { mw, mh, marks } = chart(g, t, M, top, 520, 700, thin(what.up || []), thin(what.trail || []), alt ? BANDS.alt : BANDS.stock);
  g.fillStyle = '#34507a'; font(26); const bits = marks.join(' '); if (bits) say(bits, M, top + mh + 34, mw, 30, 2);
  // Beside it: the morning, then the day
  const rx = M + mw + 40, rw = W - M - rx; let y = top + 34; g.fillStyle = INK; font(38, FAT); g.fillText('That morning', rx, y); y += 26; font(36, COND, 800); const dw = size(what.danger) + 44; card(rx, y, dw, 54, TONE[what.level]); g.fillStyle = what.level > 3 ? '#fff' : INK; g.fillText(what.danger, rx + 22, y + 39); y += 88; g.fillStyle = '#34507a'; font(27); y = say(what.by, rx, y, rw, 30) + 12; g.fillStyle = INK; font(33); y = say(what.brief, rx, y, rw, 39) + 40;
  font(38, FAT); g.fillText('What it did', rx, y); y += 46; font(33); y = say(what.did, rx, y, rw, 39);
  // The call
  const end = ruling(b, Math.max(top + mh + (bits ? 84 : 24), y), what), fit = Math.round(end + 144); small(b, H, what.warn); if (H === 1440 && fit !== H) drawReport(c, t, what, alt, fit);
}
// Looking back up: the view from the bottom, the signs marked on it, and what each line is
export function drawBack(c, { c: view, pins }, what, keys, colors) {
  const H = 1500; c.width = W; c.height = H; const b = brush(c), { g, font, size, say, card } = b, top = 246, vw = W - M * 2; banner(b, H, what.name, `${what.date}, Stevens Pass zone`); g.save(); g.beginPath(); g.roundRect(M, top, vw, view.height, 34); g.clip(); g.drawImage(view, M, top); g.restore();
  const put = []; for (const q of pins) { const x = M + q.x, y = top + q.y; g.lineWidth = 9; g.strokeStyle = INK; g.beginPath(); g.arc(x, y, 26, 0, 7); g.stroke(); g.lineWidth = 5; g.strokeStyle = q.seen ? '#f4c430' : '#fff'; g.stroke(); put.push({ x: x - 28, y: y - 28, w: 56, h: 56 }); }
  for (const q of pins) { const x = M + q.x, y = top + q.y; font(30, COND, 700); const w = size(q.label) + 24, lx = Math.max(M + 8, Math.min(M + vw - w - 8, x - w / 2)); let ly = y + 38; while (put.some(p => ly < p.y + p.h && p.y < ly + 44 && lx < p.x + p.w && p.x < lx + w)) ly += 12; ly = Math.min(ly, top + view.height - 52); put.push({ x: lx, y: ly, w, h: 44 }); card(lx, ly, w, 42, q.seen ? '#f4c430' : '#fff', 10); g.fillStyle = INK; g.fillText(q.label, lx + 12, ly + 31); }
  let y = top + view.height + 50, x = M; font(32, COND, 700); for (const [k, name] of keys) { g.fillStyle = colors[k]; if (k === 'plan') for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + 8 + i * 18, y - 10, 7, 0, 7); g.fill(); } else { g.beginPath(); g.roundRect(x, y - 15, 44, 10, 5); g.fill(); } g.fillStyle = INK; g.fillText(name, x + 58, y); x += size(name) + 98; }
  font(36); y = say(what.text, M, y + 62, vw, 44, 3); g.fillStyle = '#34507a'; font(28); say(what.made, M, y + 6, vw, 34, 2); small(b, H, what.warn);
}
const HOW = { road: 'Skied it', home: 'Stayed home', turned: 'Turned around', caught: 'Caught on the climb', buried: 'Buried' };
// The words for a finished trip: `q` is the trip, `both` what judgeBoth() made of it, `ts` the two terrains. Pure
export function tripText(q, both, ts, nameOf = id => id) {
  const day = (d, o) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }).format(new Date(d + 'T00:00:00Z')), long = { weekday: 'long', month: 'long', day: 'numeric' }, notes = [...q.notes].sort((a, b) => warns(b) - warns(a));
  return {
    name: 'Two days in a row', date: `${day(q.days[0], long)} and ${day(q.days[1], { ...long, year: 'numeric' })}`, first: weekday(q.days[0]),
    days: q.calls.map((c, i) => ({ head: day(q.days[i], { weekday: 'long' }), run: ts[i].meta.name, danger: ts[i].dayInfo.danger.name, level: ts[i].dayInfo.danger.level, by: ts[i].dayInfo.danger.mine ? 'My own rating.' : "The game's estimate.", turned: `Turned out ${ts[i].dayInfo.reveal.name}.`, title: c.title || HOW[c.how], how: c.title ? HOW[c.how] : '', good: c.good, up: unflat(c.up, ts[i]), trail: unflat(c.way, ts[i]) })),
    notes: notes.slice(0, 4).map(n => ({ bad: warns(n), text: (n.line === q.calls[0].line ? '' : `${nameOf(n.line)}: `) + noteText(n) })), title: both.title, text: both.text, good: both.good,
    warn: 'Sidecountry. Game only. Not for trip planning. Past days, not today. Real forecast: nwac.us',
  };
}
// what: tripText()'s answer plus { lump }. Two maps side by side, what the first day showed, and one verdict
export function drawTrip(c, ts, what, alt = false, H = 1700) {
  c.width = W; c.height = H; const b = brush(c), { g, font, size, say, card } = b, bw = 468, top = 346, X = [M, W - M - bw], tall = Math.max(...ts.map(t => Math.min(620, t.length * bw / (t.half * 2)))), marks = new Set(); banner(b, H, what.name, `${what.date}, Stevens Pass`);
  let y = top + tall, low = 0; what.days.forEach((d, i) => {
    const x = X[i]; g.fillStyle = INK; font(42, FAT); g.fillText(d.head, x, 270); g.fillStyle = '#34507a'; let s = 34; do font(--s, COND, 700); while (size(d.run) > bw); g.fillText(d.run, x, 316);
    const m = chart(g, ts[i], x, top, bw, 620, d.up, d.trail, alt ? BANDS.alt : BANDS.stock); m.marks.forEach(k => marks.add(k));
  });
  if (marks.size) { g.fillStyle = '#34507a'; font(26); g.fillText(['Solid: down.', 'Dashed: up.', 'Striped: suspect slopes.'].filter(k => marks.has(k)).join(' '), M, y + 36); y += 36; }
  what.days.forEach((d, i) => {
    const x = X[i]; let q = y + 28; font(34, COND, 800); const dw = size(d.danger) + 40; card(x, q, dw, 52, TONE[d.level], 26); g.fillStyle = d.level > 3 ? '#fff' : INK; g.fillText(d.danger, x + 20, q + 38); g.fillStyle = '#34507a'; font(26); g.fillText(d.by, x + dw + 14, q + 35); q += 90; g.fillStyle = INK; font(32); q = say(d.turned, x, q, bw, 38) - 14;
    font(34, FAT); const l = wrap(d.title, bw - 48, size), h = 34 + l.length * 40 + (d.how ? 36 : 0); card(x, q, bw, h, d.good === false ? '#d8432a' : d.good ? '#cfe8c9' : '#fff', 24); g.fillStyle = d.good === false ? '#fff' : INK; l.forEach((s, n) => g.fillText(s, x + 24, q + 48 + n * 40)); font(28); g.fillText(d.how, x + 24, q + 46 + l.length * 40); low = Math.max(low, q + h);
  });
  y = low + 62; if (what.notes.length) { g.fillStyle = INK; font(38, FAT); g.fillText(`Noticed on ${what.first}`, M, y); y += 20; for (const n of what.notes) { font(30); const l = wrap(n.text, W - M * 2 - 48, size), h = 26 + l.length * 36; card(M, y, W - M * 2, h, n.bad ? '#f4c430' : '#fff', 22); g.fillStyle = INK; l.forEach((s, i) => g.fillText(s, M + 24, y + 42 + i * 36)); y += h + 10; } y += 24; } else y -= 28;
  const fit = Math.round(ruling(b, y, what) + 144); small(b, H, what.warn); if (H === 1700 && fit !== H) drawTrip(c, ts, what, alt, fit);
}
// what: seasonText()'s answer plus { lump }. Good calls first, then what the days were, month by month, and which way the skiing faced
export function drawSeason(c, what, alt = false, H = 1500) {
  const YES = alt ? '#2f62c9' : '#5fb85b', LEARN = alt ? '#f4c430' : '#d8432a';
  c.width = W; c.height = H; const b = brush(c), { g, font, size, say, card } = b, wide = W - M * 2, head = (t, x, y) => { g.fillStyle = INK; font(40, FAT); g.fillText(t, x, y); }; banner(b, H, what.name, what.under);
  let y = 250; card(M, y, wide, 210, what.good ? '#cfe8c9' : '#fff'); g.fillStyle = INK; font(170, FAT); g.fillText(what.good, M + 36, y + 160); const nx = M + 36 + size(String(what.good)) + 34; font(66, FAT); g.fillText(what.head, nx, y + 100); font(36, COND, 700); g.fillText(what.of, nx, y + 154); if (what.lump) g.drawImage(what.lump, W - M - 200, y + 30, 170, 170 * what.lump.height / what.lump.width); y += 234;
  const k = what.tiles.length, tw = (wide - 20 * (k - 1)) / k; what.tiles.forEach(([n, t], i) => { const x = M + i * (tw + 20); card(x, y, tw, 132, '#fff', 26); g.fillStyle = INK; font(62, FAT); g.fillText(n, x + 26, y + 68); font(30, COND, 700); g.fillText(t, x + 26, y + 108); }); y += 132;
  if (what.back) { font(32); g.fillStyle = INK; y = say(what.back, M, y + 46, wide, 38, 3) - 30; } y += 62;
  // Month by month: one block a day, good calls at the bottom
  head('How the calls held up', M, y); const most = Math.max(...what.months.map(m => m.good + m.fine + m.learn)), bh = Math.min(34, 230 / most), tall = most * bh, step = Math.min(150, wide / what.months.length), base = y + 44 + tall; font(30, COND, 700);
  what.months.forEach((m, i) => { let q = base; const x = M + i * step, bw = step - 26; for (const [n, col] of [[m.good, YES], [m.fine, '#fff'], [m.learn, LEARN]]) for (let j = 0; j < n; j++) { q -= bh; card(x, q, bw, Math.max(1, bh - Math.min(5, bh * 0.25)), col, Math.min(8, bh / 4)); } g.fillStyle = INK; g.textAlign = 'center'; g.fillText(m.name, x + bw / 2, base + 34); g.textAlign = 'left'; });
  y = base + 78; font(28); let x = M; for (const [t, col] of [['Good call', YES], ['Would have gone', '#fff'], ['To learn from', LEARN]]) { card(x, y - 22, 26, 26, col, 7); g.fillStyle = INK; g.fillText(t, x + 38, y); x += size(t) + 78; } y += 74;
  // Which way it faced, and where
  if (what.faces) {
    head('Ways the runs faced', M, y); const R = 128, cx = M + 180, cy = y + 196, big = Math.max(...what.faces); card(cx - R, cy - R, R * 2, R * 2, '#fff', R);
    what.faces.forEach((v, i) => { if (v < 0.01) return; const a = (i * 45 - 90) * Math.PI / 180, r = R * Math.sqrt(v / big); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a - 0.36, a + 0.36); g.closePath(); g.fillStyle = INK; g.fill(); }); g.fillStyle = '#34507a'; font(32, COND, 800); g.textAlign = 'center'; [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]].forEach(([t, u, v]) => g.fillText(t, cx + u * (R + 24), cy + v * (R + 24) + 11)); g.textAlign = 'left';
    const lx = 520, lw = W - M - lx; head('Runs', lx, y); let q = y + 54; for (const [name, n] of what.top) { const t = n > 1 ? `×${n}` : ''; font(34, COND, 800); const nw = size(t); g.fillStyle = INK; g.fillText(t, W - M - nw, q); let s = 36; do font(--s, COND, 700); while (size(name) > lw - nw - 20); g.fillText(name, lx, q); q += 48; } if (what.more) { g.fillStyle = '#34507a'; font(30); g.fillText(`and ${what.more} more`, lx, q); q += 48; } y = Math.max(cy + R + 60, q) + 34;
  }
  g.fillStyle = INK; font(32); for (const t of what.notes) y = say(t, M, y, wide, 38, 3) + 10;
  const fit = Math.round(y + 96); small(b, H, what.warn); if (H === 1500 && fit !== H) drawSeason(c, what, alt, fit);
}
