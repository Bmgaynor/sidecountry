// QR codes, for two phones side by side: text in, a square of dark and light out. Pure, byte mode, lowest error correction, because a screen is clean and a race code is long.
// Follows ISO/IEC 18004. Nothing is fetched and nobody else sees the text.
const EC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];   // check bytes in a block, by version
const BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25];
export const MOST = 2953;   // bytes in the biggest one
// Numbers in the field GF(256), for the check bytes
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 0x11d : 0); } const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
const poly = n => { let p = [1]; for (let i = 0; i < n; i++) { const q = [...p, 0]; for (let j = 0; j < p.length; j++) q[j + 1] ^= mul(p[j], EXP[i]); p = q; } return p; };
function rest(data, n) { const g = poly(n), r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) for (let j = 1; j <= n; j++) r[i + j] ^= mul(g[j], f); } return r.slice(data.length); }
// Where the small squares go
const spots = v => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, size = v * 4 + 17, step = v === 32 ? 26 : Math.ceil((size - 13) / (n * 2 - 2)) * 2; return [6, ...Array.from({ length: n - 1 }, (_, i) => size - 7 - (n - 2 - i) * step)]; };
const raw = v => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return n; };
const room = v => Math.floor(raw(v) / 8) - EC[v] * BLOCKS[v];
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
// How hard a pattern is to read: long runs, solid squares, shapes like a corner, too much of one color
function ugly(m) {
  const n = m.length, C = [1, 0, 1, 1, 1, 0, 1]; let s = 0, dark = 0;
  for (const at of [(i, j) => m[i][j], (i, j) => m[j][i]]) for (let i = 0; i < n; i++) {
    let run = 1; for (let j = 1; j <= n; j++) { if (j < n && at(i, j) === at(i, j - 1)) run++; else { if (run > 4) s += run - 2; run = 1; } }
    for (let j = 0; j + 7 <= n; j++) if (C.every((c, k) => at(i, j + k) === c)) { const clear = (a, b) => { for (let k = a; k < b; k++) if (k >= 0 && k < n && at(i, k)) return false; return true; }; if (clear(j - 4, j) || clear(j + 7, j + 11)) s += 40; }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { dark += m[i][j]; if (i && j && m[i][j] === m[i - 1][j] && m[i][j] === m[i][j - 1] && m[i][j] === m[i - 1][j - 1]) s += 3; } return s + Math.floor(Math.abs(dark / n / n - 0.5) * 20) * 10;
}
// Rows of 0 and 1, or null when the text is too long
export function code(text) {
  const data = [...new TextEncoder().encode(text)]; let v = 1; while (v <= 40 && data.length + (v < 10 ? 2 : 3) > room(v)) v++; if (v > 40) return null;
  // The bytes: what kind, how many, the text, then filler up to the size
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); }; put(4, 4); put(data.length, v < 10 ? 8 : 16); for (const b of data) put(b, 8); put(0, Math.min(4, room(v) * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const bytes = []; for (let i = 0; i < bits.length; i += 8) bytes.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0)); for (let i = 0; bytes.length < room(v); i++) bytes.push(i % 2 ? 0x11 : 0xec);
  // Split in blocks, each with its own check bytes, then dealt out in turn
  const B = BLOCKS[v], short = Math.floor(bytes.length / B), long = bytes.length % B, sets = []; for (let i = 0, at = 0; i < B; i++) { const n = short + (i >= B - long); sets.push(bytes.slice(at, at += n)); } const checks = sets.map(s => rest(s, EC[v])), all = [];
  for (let i = 0; i <= short; i++) for (const s of sets) if (i < s.length) all.push(s[i]); for (let i = 0; i < EC[v]; i++) for (const c of checks) all.push(c[i]);
  const n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(0)), kept = Array.from({ length: n }, () => Array(n).fill(false)), set = (x, y, d) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = +d; kept[y][x] = true; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  const a = spots(v), z = a.length - 1; a.forEach((cx, i) => a.forEach((cy, j) => { if (!i && !j || !i && j === z || i === z && !j) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  const format = k => { let r = 8 | k; const d = r; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; const f = (d << 10 | r) ^ 0x5412, bit = i => f >> i & 1; for (let i = 0; i < 6; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i)); set(8, n - 8, 1); };
  format(0); if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25; const f = v << 12 | r; for (let i = 0; i < 18; i++) { const x = n - 11 + i % 3, y = Math.floor(i / 3); set(x, y, f >> i & 1); set(y, x, f >> i & 1); } }
  // Up and down in pairs of columns, from the bottom right
  let i = 0; for (let right = n - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1 & 2) === 0 ? n - 1 - k : k; if (!kept[y][x] && i < all.length * 8) { m[y][x] = all[i >> 3] >> 7 - (i & 7) & 1; i++; } } }
  const flip = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!kept[y][x] && !MASKS[k](x, y)) m[y][x] ^= 1; };
  let best = 0, low = Infinity; for (let k = 0; k < 8; k++) { flip(k); format(k); const s = ugly(m); if (s < low) { low = s; best = k; } flip(k); } flip(best); format(best); return m;
}
// As a picture, with the clear edge a camera needs
export function picture(text, label) {
  const m = code(text); if (!m) return ''; const n = m.length + 8, d = m.map((r, y) => { let s = ''; for (let x = 0; x < r.length; x++) if (r[x]) { let w = 1; while (r[x + w]) w++; s += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w; } return s; }).join('');
  return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#14202e" d="${d}"/></svg>`;
}
