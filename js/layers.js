// What the ten days before may have left in the snow, drawn in the pit. Pure, from station readings up to that midnight only, the same ones the brief charts.
// The weather is real and the layers are a guess, so every label carries a question mark. Nothing here knows where the slab really is.
import { SPAN, daysThatMatter, sum } from './tendays.js';
const NAME = { crust: 'Crust?', wet: 'Wet snow?', cold: 'Sugar?', dump: 'Storm base?', new: 'New snow?' }, FEW = 3, DEEP = 60;
const WHAT = { crust: n => `the crust from ${n.when}`, wet: n => `the wet snow from ${n.when}`, cold: n => `sugary snow from the cold spell, ${n.when}`, dump: n => `the base of the big dump, ${n.when}`, new: () => 'the base of the last three days of snow' };
// Shallowest first, each at the depth of snow that has landed on it since. A storm that fell straight onto a crust is one layer, not two
export function layersIn(list) {
  const end = list.length - 1, notes = daysThatMatter(list), out = [], fresh = sum(list, end - 2, end), put = (kind, depth, n) => { if ((kind === 'dump' || kind === 'new') && out.some(q => Math.abs(q.depth - depth) < FEW)) return; if (depth <= DEEP) out.push({ kind, depth: Math.round(depth), name: NAME[kind], what: WHAT[kind](n) }); };
  for (const k of ['crust', 'wet', 'cold', 'dump']) for (const n of notes) if (n.kind === k) put(k, sum(list, k === 'dump' ? n.a : n.b + 1, end), n);
  if (list.length === SPAN && fresh >= 4) put('new', fresh); return out.sort((a, b) => a.depth - b.depth);
}
// Light taps reach the shallow layers and hard ones the deep. A layer on top has nothing over it to slide
export function gaveWay(layers, taps) { const c = layers.filter(q => q.depth >= FEW); return c.length && taps != null ? c[Math.min(c.length - 1, Math.floor((taps - 1) / 30 * c.length))] : null; }
export const brokeText = q => (q ? ` Likely ${{ cold: 'in', wet: 'in', crust: 'on' }[q.kind] || 'at'} ${q.what}, about ${q.depth} in. down.` : " Nothing in the last ten days explains the layer it broke on. Older ones don't show up in the brief.");
const deep = q => (q.depth ? `about ${q.depth} in. down` : 'right on top');
export const GUESS = "The layers are a guess from ten days of weather. Snow changes from slope to slope.", NONE = 'Ten days of weather point to no layer in particular. Older ones can still be down there.';
// The same drawing in words
export const guessText = layers => (layers.length ? `Down there, going by ten days of weather: ${layers.map(q => `${q.what}, ${deep(q)}`).join('; ')}. That's a guess, and snow changes from slope to slope.` : NONE);
// The column in the drawing, 112 wide from y 62 to 232. Whole until it breaks, then cut at the layer that gave way
const L = 104, R = 216, T = 62, B = 232, INK = '#14202e';
const scale = layers => { const d = Math.max(24, ...layers.map(q => q.depth + 10)); return v => T + v / d * (B - T - 8); };
export function column(layers, broke = false, hit = null) {
  const y = scale(layers), cut = broke ? hit ? y(hit.depth) : 144 : 0, box = (a, b) => `<path d="M${L} ${a.toFixed(1)}H${R}V${b.toFixed(1)}H${L}z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  const mark = q => { const a = y(q.depth) + (q.depth ? 0 : 3), h = Math.min(17, B - 3 - a); return q.kind === 'cold' ? `<g fill="#6f87b3">${[4, 10, 16].filter(v => v < h).map((v, r) => Array.from({ length: 13 }, (_, i) => `<circle cx="${L + 8 + i * 8 + r % 2 * 4 - 1}" cy="${(a + v).toFixed(1)}" r="2.2"/>`).join('')).join('')}</g>` : q.kind === 'wet' ? `<path d="M${L + 3} ${a.toFixed(1)}h${R - L - 6}v${Math.min(12, h).toFixed(1)}h-${R - L - 6}z" fill="#8fb4ee"/>` : `<path d="M${L + 3} ${a.toFixed(1)}h${R - L - 6}" stroke="${q.kind === 'crust' ? INK : '#6f87b3'}" stroke-width="${q.kind === 'crust' ? 6 : 3}"${q.kind === 'crust' ? '' : ' stroke-dasharray="9 5"'}/>`; };
  if (!broke) return `<g id="pitTop">${box(T, B)}${layers.map(mark).join('')}</g>`;
  return `${box(cut, B)}${layers.filter(q => y(q.depth) >= cut - 0.1).map(mark).join('')}<path d="M${L} ${cut.toFixed(1)}H${R}" stroke="#d8432a" stroke-width="7"/><g id="pitTop">${box(T, cut)}${layers.filter(q => y(q.depth) < cut - 0.1).map(mark).join('')}</g>`;
}
// Names and depths beside it, pushed apart so they never sit on each other
export function labels(layers, hit = null) {
  const y = scale(layers), GAP = 38, at = layers.map(q => y(q.depth)); for (let i = 0; i < at.length; i++) at[i] = Math.max(at[i], T + 6, i ? at[i - 1] + GAP : 0); const over = at[at.length - 1] - (B - 14); if (over > 0) for (let i = at.length - 1, top = B - 14; i >= 0; i--, top -= GAP) at[i] = Math.min(at[i], top);
  return layers.map((q, i) => { const c = q === hit ? '#b8301a' : INK; return `<g fill="${c}"><path d="M118 ${at[i].toFixed(1)}L148 ${y(q.depth).toFixed(1)}" stroke="${c}" stroke-width="2.5"/><text x="12" y="${(at[i] + 1).toFixed(1)}" font-size="18" font-weight="800">${q.name}</text><text x="12" y="${(at[i] + 18).toFixed(1)}" font-size="17" font-weight="600">${q.depth ? `${q.depth} in. down` : 'On top'}</text></g>`; }).join('');
}
