// Look back up: at the bottom of a clean run, the same hill through the binoculars in the afternoon light, with the tracks you left on it. Pure.
// The signs are the morning's, made up from its wind, snow and sun and never from where the slab really is. A clean run is not proof the slope was good, and the words must say so.
import { walk } from './plan.js';
import { rise, set } from './daylight.js';
import { sunOn } from './corn.js';
import { compass } from './days.js';
import { HID, NAMES } from './glass.js';
export const SIDE = 4.5;
// Only after a real run with no slide, nobody hurt, and a hill you could see
export const offered = (t, how, slides) => !!t.real && how === 'road' && !slides && t.weather.flat <= HID;
// The sun has come round, but not gone down. `drop` is when you dropped in, if there was a climb
export const hourOf = (day, drop = 0) => Math.max(rise(day) + 1, Math.min(set(day) - 0.6, Math.max(14, (drop || 0) + 0.75)));
// The morning's hill and signs under the afternoon's sun
export const later = (t, o, hour) => ({ ...o, hour, sun: sunOn(t.dayInfo.day, hour, t.azimuth), list: o.list.map(q => ({ ...q })) });
// A partner skis beside your track. Drawn a little wider apart than it was, so you can tell the two from far away
export function beside(pts, off = SIDE) { return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; return { x: p.x + (b.z - a.z) / d * off, z: p.z - (b.x - a.x) / d * off }; }); }
export const dots = plan => (plan?.length > 1 ? walk(plan, 22).filter((_, i) => i) : []);
const num = n => ['none', 'one', 'two', 'three', 'four', 'five'][n] || String(n), up = s => s[0].toUpperCase() + s.slice(1);
// `seen` is what you noticed this morning, or null when you never took the binoculars out
export function backText(o, seen) {
  const all = o.list.length, got = o.list.filter(q => seen?.some(k => k.kind === q.kind)).length, left = all - got; if (!all) return 'Nothing stood out this morning, and nothing does now. That was never good news, just no news.';
  if (!seen) return `You didn't look this morning. ${up(num(all))} ${all === 1 ? 'thing was' : 'things were'} up there to notice.`; return !left ? `You noticed ${all === 1 ? 'the one thing' : `all ${num(all)} things`} this morning.` : got ? `You noticed ${num(got)} this morning. ${up(num(left))} more ${left === 1 ? 'is' : 'are'} pointed out now.` : `You looked this morning and missed ${all === 1 ? 'the one thing' : `all ${num(all)}`} up there.`;
}
// What each line on the hill is
export const key = (plan, pal) => [['you', 'Your tracks'], ...(pal ? [['pal', `${pal}'s tracks`]] : []), ...(plan ? [['plan', 'The line you planned']] : [])];
export function signBack(t, q, seen) {
  const face = q.face ? `${q.face}-facing` : 'steep', from = compass(t.dayInfo.windFrom), text = { lip: `The ${from} wind built that lip, and dropped more snow just below it.`, debris: `Those blocks slid off a ${face} slope before you came. Others like it had the same snow.`, plume: 'Snow was streaming off there this morning, and landing on the far side.', sun: 'The sun was on that slope this morning. If it warmed up, it showed there first.', tracks: "Those old tracks were there before you. Now yours are too, and they won't say anything about tomorrow." }[q.kind];
  return `${seen?.some(k => k.kind === q.kind) ? '' : 'You missed this one. '}${text}`;
}
// Under the picture. Always the date, and always what it is
export function pictureText(t, o, seen, how) {
  const b = t.dayInfo; return { name: t.meta.name, date: new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(b.day + 'T00:00:00Z')), title: how, text: backText(o, seen), made: "The hill is real. The signs are made up by the game. Tracks on a slope don't make it safe.", warn: 'Sidecountry. Game only. Not for trip planning. A past day, not today. Real forecast: nwac.us' };
}
export const label = (q, seen) => (seen?.some(k => k.kind === q.kind) ? NAMES[q.kind] : `Missed: ${NAMES[q.kind].toLowerCase()}`);
