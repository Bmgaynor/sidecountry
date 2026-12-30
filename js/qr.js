// A QR code from a piece of text, for two phones side by side. Pure. Byte mode, lowest error correction, up to 858 bytes: a screen is never smudged.
const EC = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28], BLOCKS = [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8];
const room = v => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return n >> 3; }, holds = v => room(v) - EC[v - 1] * BLOCKS[v - 1];
const times = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >> 7) * 0x11d; z ^= (y >> i & 1) * x; } return z; };
const divisor = n => { const o = Array(n).fill(0); o[n - 1] = 1; let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { o[j] = times(o[j], root); if (j + 1 < n) o[j] ^= o[j + 1]; } root = times(root, 2); } return o; };
const rest = (data, div) => { const o = Array(div.length).fill(0); for (const b of data) { const f = b ^ o.shift(); o.push(0); div.forEach((d, i) => { o[i] ^= times(d, f); }); } return o; };
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
function words(bytes, v) {
  const bits = [], put = (n, len) => { for (let i = len - 1; i >= 0; i--) bits.push(n >> i & 1); }, cap = holds(v); put(4, 4); put(bytes.length, v < 10 ? 8 : 16); for (const b of bytes) put(b, 8);
  put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0); const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 0xec; data.length < cap; p ^= 0xec ^ 0x11) data.push(p);
  // Cut into blocks, each with its own correction bytes, then dealt out one from each in turn
  const all = room(v), n = BLOCKS[v - 1], ec = EC[v - 1], short = n - all % n, len = Math.floor(all / n), div = divisor(ec), blocks = []; let k = 0;
  for (let i = 0; i < n; i++) { const d = data.slice(k, k + len - ec + (i < short ? 0 : 1)); k += d.length; blocks.push([d, rest(d, div)]); }
  const out = []; for (let i = 0; i <= len - ec; i++) for (const [d] of blocks) if (i < d.length) out.push(d[i]); for (let i = 0; i < ec; i++) for (const [, e] of blocks) out.push(e[i]); return out;
}
// How hard a pattern is to read: long runs, solid squares, lines that look like a corner mark, and too much of one color
function cost(m) {
  const n = m.length; let c = 0, dark = 0; const line = get => { let run = 0, last = -1, h = 0; for (let i = 0; i < n; i++) { const b = get(i); if (b === last) run++; else { run = 1; last = b; } if (run === 5) c += 3; else if (run > 5) c++; h = (h << 1 | b) & 0x7ff; if (i >= 10 && (h === 0x5d0 || h === 0x05d)) c += 40; } };
  for (let a = 0; a < n; a++) { line(i => m[a][i]); line(i => m[i][a]); for (let b = 0; b < n; b++) { dark += m[a][b]; if (a && b && m[a][b] === m[a - 1][b] && m[a][b] === m[a][b - 1] && m[a][b] === m[a - 1][b - 1]) c += 3; } }
  return c + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}
// Rows of 0 and 1, or null when the text is too long
export function qr(text) {
  const bytes = new TextEncoder().encode(text); let v = 1; while (v <= 20 && holds(v) < bytes.length + (v < 10 ? 2 : 3)) v++; if (v > 20) return null;
  const n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(0)), kept = Array.from({ length: n }, () => Array(n).fill(false)), set = (x, y, d) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = +!!d; kept[y][x] = true; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  if (v > 1) { const k = Math.floor(v / 7) + 2, step = Math.ceil((n - 13) / (k * 2 - 2)) * 2, at = [6, ...Array.from({ length: k - 1 }, (_, i) => n - 7 - step * (k - 2 - i))]; at.forEach((a, i) => at.forEach((b, j) => { if (i + j && !(i === 0 && j === k - 1) && !(i === k - 1 && j === 0)) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(a + x, b + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); })); }
  const format = mask => {
    const d = 1 << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; const b = (d << 10 | r) ^ 0x5412, bit = i => b >> i & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i)); set(8, n - 8, 1);
  };
  format(0); if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, c = Math.floor(i / 3); set(a, c, b >> i & 1); set(c, a, b >> i & 1); } }
  const data = words(bytes, v); let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? n - 1 - k : k; if (!kept[y][x] && i < data.length * 8) { m[y][x] = data[i >> 3] >> 7 - (i & 7) & 1; i++; } } }
  const flip = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!kept[y][x] && MASKS[k](x, y) === 0) m[y][x] ^= 1; }; let best = 0, low = Infinity;
  for (let k = 0; k < 8; k++) { flip(k); format(k); const c = cost(m); if (c < low) { low = c; best = k; } flip(k); } flip(best); format(best); return m;
}
// The same as a picture, with the quiet edge a camera needs
export function qrSvg(text, label) {
  const m = qr(text); if (!m) return ''; const n = m.length + 8; let d = ''; m.forEach((row, y) => row.forEach((b, x) => { if (b) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#000" d="${d}"/></svg>`;
}
