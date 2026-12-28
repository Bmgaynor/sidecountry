// Your own GPX track, laid over a run. Pure. The file is read on the device and never sent anywhere.
import { FT, GATE, addPoint, analyse } from './plan.js';
const MAX_PTS = 6000;
const NUM = (s, k) => { const m = s.match(new RegExp(`(?:^|\\s)${k}\\s*=\\s*(["'])\\s*([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?)\\s*\\1`, 'i')); return m ? +m[2] : NaN; };
const ENT = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
const decEnt = (_, k, dec, hex) => {
  if (k) return ENT[k];
  const cp = dec ? parseInt(dec, 10) : parseInt(hex, 16);
  return cp >= 0x20 && cp <= 0x10ffff && (cp < 0xd800 || cp > 0xdfff) && cp !== 0x7f ? String.fromCodePoint(cp) : cp === 9 || cp === 10 || cp === 13 ? ' ' : '';
};
const plain = s => s.replace(/<!\[CDATA\[|\]\]>|<[^<>]*>/g, '').replace(/&(?:(lt|gt|quot|apos|amp)|#(\d+)|#[xX]([0-9a-fA-F]+));/g, decEnt).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
const metres = (a, b) => Math.hypot((b[0] - a[0]) * 111200, (b[1] - a[1]) * 111320 * Math.cos(a[0] * Math.PI / 180));

// { name, segs: [[[lat, lon], ...], ...] }, thinned to what a map needs, or null when there is no track in it
export function parseGpx(text) {
  if (typeof text !== 'string') return null;
  const xml = text.replace(/<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<!--[\s\S]*?(?:-->|$)/g, m => (m.startsWith('<!--') ? '' : m));
  if (!/<(?:\w+:)?gpx\b/i.test(xml)) return null;
  let segs = [], cur = null;
  for (const m of xml.matchAll(/<(?:\w+:)?(trkseg|rte|trkpt|rtept)(?=[\s>/])([^<>]*)>/g)) {
    if (m[1] === 'trkseg' || m[1] === 'rte') { segs.push(cur = []); continue; }
    const p = [NUM(m[2], 'lat'), NUM(m[2], 'lon')]; if (!(Math.abs(p[0]) <= 84 && Math.abs(p[1]) <= 180)) continue;
    if (!cur) segs.push(cur = []); if (!cur.length || metres(cur[cur.length - 1], p) >= 4) cur.push(p.map(v => +v.toFixed(5)));
  }
  segs = segs.filter(s => s.length > 1); let n = segs.reduce((s, a) => s + a.length, 0); if (!n) return null;
  const skip = Math.ceil(n / MAX_PTS); if (skip > 1) segs = segs.map(s => s.filter((_, i) => i % skip === 0 || i === s.length - 1));
  if (segs.reduce((s, a) => s + a.length, 0) > MAX_PTS) {
    let left = MAX_PTS; const out = [];
    for (const s of segs) { if (s.length <= left) { out.push(s); left -= s.length; } else if (left > 1) { out.push([...s.slice(0, left - 1), s[s.length - 1]]); break; } else break; }
    segs = out;
  }
  const at = xml.search(/<(?:\w+:)?(?:trk|rte)(?=[\s>])/); let nm = null;
  if (at >= 0) {
    const rest = xml.slice(at, at + 4000), cut = rest.search(/<(?:\w+:)?(?:trkseg|trkpt|rtept|extensions)(?=[\s>/])|<\/(?:\w+:)?(?:trk|rte)\s*>/);
    nm = (cut >= 0 ? rest.slice(0, cut) : rest).match(/<(?:\w+:)?name(?:\s(?:[^<>]*[^<>/])?)?>([\s\S]*?)<\/(?:\w+:)?name>/);
  }
  return { name: nm && plain(nm[1]) || 'Your track', segs };
}
// What was saved last time, checked again before use
export function checkTrack(o) {
  if (!o || typeof o !== 'object' || typeof o.name !== 'string' || !Array.isArray(o.segs) || !o.segs.length) return null;
  let total = 0;
  for (const s of o.segs) {
    if (!Array.isArray(s) || s.length < 2) return null;
    total += s.length; if (total > MAX_PTS) return null;
    for (const p of s) if (!Array.isArray(p) || p.length !== 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || Math.abs(p[0]) > 84 || Math.abs(p[1]) > 180) return null;
  }
  return { name: o.name.slice(0, 40), segs: o.segs.map(s => s.map(([a, b]) => [a, b])) };
}

// Latitude and longitude to UTM zone 10 north, in metres (Krueger series, good to well under a metre here)
export function utm(lat, lon) {
  const f = 1 / 298.257223563, n = f / (2 - f), A = 6378137 / (1 + n) * (1 + n * n / 4 + n ** 4 / 64), r = Math.PI / 180, e = 2 * Math.sqrt(n) / (1 + n);
  const a = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240], s = Math.sin(lat * r), t = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s)), d = (lon + 123) * r;
  const xi = Math.atan2(t, Math.cos(d)), et = Math.atanh(Math.sin(d) / Math.sqrt(1 + t * t)); let E = et, N = xi;
  a.forEach((v, i) => { const k = 2 * (i + 1); E += v * Math.cos(k * xi) * Math.sinh(k * et); N += v * Math.sin(k * xi) * Math.cosh(k * et); });
  return [500000 + 0.9996 * A * E, 0.9996 * A * N];
}

// The parts of a track that lie on a run's map, in the run's own frame (+z downhill, +x the skier's left)
export function place(track, meta) {
  const a = utm(...meta.built.top), b = utm(...meta.built.bottom), L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], half = meta.half - 60, out = [];
  for (const seg of track.segs) {
    let cur = null, last = null; const see = p => { if (Math.abs(p.x) <= half && p.z >= -20 && p.z <= meta.length + 20) { if (!cur) out.push(cur = []); cur.push(p); } else cur = null; };
    for (const q of seg) {
      const [e, n] = utm(...q), x = e - a[0], y = n - a[1], p = { x: y * u[0] - x * u[1], z: x * u[0] + y * u[1] };
      if (last) { const d = Math.hypot(p.x - last.x, p.z - last.z), k = d < 5000 ? Math.ceil(d / 15) : 1; for (let i = 1; i < k; i++) see({ x: last.x + (p.x - last.x) * i / k, z: last.z + (p.z - last.z) * i / k }); }
      see(last = p);
    }
  }
  return out.filter(s => s.length > 1);
}
export const lengthOf = parts => parts.reduce((s, a) => s + a.reduce((q, p, i) => (i ? q + Math.hypot(p.x - a[i - 1].x, p.z - a[i - 1].z) : 0), 0), 0);

// The run this track belongs on. The one already open wins unless another holds clearly more of it.
export function bestRun(track, lines, now) {
  let best = null; const on = lines.map(l => ({ id: l.id, metres: lengthOf(place(track, l)) })); for (const q of on) if (q.metres > 100 && (!best || q.metres > best.metres)) best = q;
  const cur = on.find(q => q.id === now); return best && cur && cur.metres >= best.metres * 0.7 ? cur : best;
}
export function nearest(track, lines) {
  let best = null; for (const l of lines) for (const s of track.segs) for (const p of s) { const d = metres(l.built.top, p); if (!best || d < best.metres) best = { name: l.name, metres: d }; } return best;
}

// The longest stretch that goes down the map, straightened into a line you can plan with. Null if it only goes up.
export function wayDown(parts, t) {
  let best = null;
  for (const s of parts) { let i0 = 0, lo = s[0].z; for (let i = 1; i < s.length; i++) { if (s[i].z - lo > (best ? best.gain : 80)) best = { s, a: i0, b: i, gain: s[i].z - lo }; if (s[i].z < lo) { lo = s[i].z; i0 = i; } } }
  if (!best) return null;
  const raw = best.s.slice(best.a, best.b + 1), pts = [{ ...GATE }];
  for (const q of trim(raw, 5)) addPoint(pts, q.x, q.z, t); return pts.length > 1 ? pts.slice(0, 200) : null;
}
// Douglas-Peucker, without recursion
function trim(p, tol) {
  const keep = new Set([0, p.length - 1]), todo = [[0, p.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), dx = p[b].x - p[a].x, dz = p[b].z - p[a].z, L = Math.hypot(dx, dz) || 1; let w = tol, k = 0;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i].x - p[a].x) * dz - (p[i].z - p[a].z) * dx) / L; if (d > w) { w = d; k = i; } }
    if (k) { keep.add(k); todo.push([a, k], [k, b]); }
  }
  return [...keep].sort((a, b) => a - b).map(i => p[i]);
}
export function trackText(track, parts, t) {
  const n = v => Math.round(v).toLocaleString('en-US'), down = wayDown(parts, t), a = down && analyse(t, down);
  return `${track.name}: ${n(lengthOf(parts) * FT)} ft of it on this map.${a ? ` The way down is ${Math.round(a.max)}° at its steepest, with ${n(a.steep * FT)} ft on 30° or more${a.suspect >= 5 ? ` and ${n(a.suspect * FT)} ft suspect today` : ''}.` : ' It does not ski down this run.'}`;
}
