// Undoes tools/build_lines.py pack(): a zipped grid of height differences, low bytes then high bytes. Pure.
export async function unpack(buf, m) {
  const raw = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), n = m.w * m.h; if (raw.length !== n * 2) throw new Error('fine grid is the wrong size');
  const q = new Uint16Array(n); for (let i = 0; i < n; i++) q[i] = raw[i] | raw[n + i] << 8;
  for (let i = m.w; i < n; i++) q[i] += q[i - m.w]; for (let j = 0; j < m.h; j++) for (let i = 1, k = j * m.w + 1; i < m.w; i++, k++) q[k] += q[k - 1];
  return { ...m, q };
}
