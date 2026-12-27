// What the day looks like out there: falling snow, cloud, fog and how deep it is. Pure.
// Built from the morning brief alone (the forecast issued before 7 AM and the snow on the ground), so the view never gives away what the day really did.
import { clamp, smooth } from './terrain.js';
export const CLEAR = { kind: 'clear', fall: 0, cloud: 0.1, fog: 0, flat: 0, deep: 0 };
const SKY = [[/mostly sunny|mostly clear/i, 0.2], [/partly sunny|partly cloudy/i, 0.45], [/mostly cloudy/i, 0.75], [/sunny|clear/i, 0.05], [/cloudy/i, 1]];
// The sentences about the sky, without the ones about totals, temperatures, snow levels and wind
const skyText = t => t.split(/\.\s*/).filter(s => s && !/accumulation|temperature|level|amount|wind|visibilit/i.test(s)).join('. ');
// Whatever the forecast says about the sky first is the morning, which is when you ski
const opening = t => { let v = null, at = 1e9; for (const [re, c] of SKY) { const i = t.search(re); if (i >= 0 && i < at) { at = i; v = c; } } return v; };
// How sure the forecast is that something falls: 1 for certain, less for likely, little for a chance
function odds(t, what) {
  let best = 0; for (const s of t.split(/\.\s*|,\s*then\s+/)) { if (!what.test(s)) continue; best = Math.max(best, /slight chance|isolated/i.test(s) ? 0.1 : /chance|scattered/i.test(s) ? 0.3 : /likely/i.test(s) ? 0.7 : 1); } return best;
}
export function weather(b) {
  const text = b.forecast?.periods?.[0]?.[1], deep = clamp((b.new24 + Math.min(20, b.new72) * 0.25 + (b.forecast?.day?.[1] ?? 0) * 0.4) / 14, 0, 1);
  if (!text) { const fall = b.new24 >= 4 ? 0.6 : b.new24 >= 1 ? 0.3 : 0; return finish({ fall, cloud: fall ? 1 : 0.3, fog: 0, deep }); }
  const sky = skyText(text), due = b.forecast.day?.[1] ?? 0, snow = odds(sky, /snow|showers/i), rain = odds(sky, /rain|showers/i);
  let cloud = opening(sky) ?? (Math.max(snow, rain) >= 0.7 ? 1 : 0.5); cloud = Math.max(cloud, Math.max(snow, rain) >= 0.7 ? 0.95 : 0);
  const level = +(text.match(/snow level near (\d+) feet/i)?.[1] ?? 0), wet = !!b.forecast.warm || rain >= 0.7 && due < 1 && level >= 4500, fall = wet ? 0 : due >= 1 ? clamp(0.25 + due / 9, 0, 1) * Math.max(0.6, snow) : snow >= 0.7 ? 0.2 : 0;
  return finish({ fall, cloud, fog: /(widespread|areas of) dense[^.]*fog(?! late)/i.test(sky) ? 0.55 : /(^|\. )(widespread |areas of )[^.]*fog(?! late)/i.test(sky) ? 0.3 : wet ? 0.35 : 0, deep, wet });
}
function finish(w) {
  const flat = clamp(Math.max(smooth(0.1, 0.55, w.fall), w.fog * 1.3, smooth(0.8, 1, w.cloud) * 0.4), 0, 1);
  return { ...w, flat, kind: w.fall >= 0.45 ? 'storm' : w.wet ? 'wet' : flat >= 0.35 ? 'grey' : 'clear' };
}
// One or two lines for the brief
export function weatherText(w, corn) {
  if (corn) return ['Corn day', 'It froze overnight and the sun is out. East-facing snow softens first, then south, then west. Get there while it is soft on top, and be gone before it turns to mush.'];
  const deep = w.deep >= 0.55 ? 'Deep snow: slower, softer, and worth more per turn. ' : '';
  if (w.kind === 'storm') return ['Storm day', `${deep}Snowing, with flat light out in the open. Trees give you something to see by.`];
  if (w.kind === 'wet') return ['Wet and gray', 'Low cloud and rain or wet snow. Hard to see far.'];
  if (w.kind === 'grey') return ['Flat light', `${deep}Bumps and rolls are hard to see in the open.`];
  return [w.cloud < 0.3 ? 'Blue sky' : 'Some cloud', `${deep}You can see a long way.`];
}
// Share of the ground you would ski that is under real timber
export function timber(t) {
  if (!t.cover) return 0; let n = 0, k = 0; const w = Math.min(140, t.half - 30);
  for (let z = 40; z < t.length - 30; z += 24) for (let x = -w; x <= w; x += 24) { k++; if (t.cover(x, z) > 0.3) n++; } return n / k;
}
