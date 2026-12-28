// The marks wind leaves in snow: ridges where it hit, ripples where it crossed, even snow where it dropped its load, and drift tails behind trees. Pure.
// Read from slope facing, tree cover and the same wind the game loads slopes with, never from where the slab really is. Drawing only: the ground stays as surveyed.
// The words teach the clue and must never say a slope is safe, or that it is loaded.
import { compass } from './days.js';
import { clamp, smooth } from './terrain.js';
// 0..1: how clear the marks are. Sun and rain wipe them out. With no speed on record, an ordinary breeze
export function strength(t) {
  const b = t.dayInfo; if (t.thaw || t.weather?.wet || b?.rain) return 0; if (!b) return 0.8;
  const mph = Math.max(b.windMph ?? -1, b.obs?.air?.[1] ?? -1); return mph < 0 ? 0.75 : 0.4 + 0.6 * smooth(6, 26, mph);
}
// How a spot faces the wind: from -1, square into it, to 1, square away. Flat ground is neither
export function facing(t, x, z, g = t.grad(x, z)) { const m = Math.hypot(g.x, g.z); return m ? clamp((-g.x * t.wind.x - g.z * t.wind.z) / Math.hypot(t.wind.x, t.wind.z) / m, -1, 1) * smooth(0.06, 0.2, m) : 0; }
// 0..1: how well the wind reaches in here. Timber stops it
export const open = (t, x, z) => (t.cover ? 1 - smooth(0.25, 0.6, t.cover(x, z)) : 1);
export const SCOUR = 0.35, LEE = 0.35;
// The drift behind a tree or a rock: how long and how wide it is, in metres
export const tail = (k, s) => (k.rock ? { long: clamp(k.r * 2.4, 1, 4) * (0.5 + s / 2), wide: k.r * 0.95 } : { long: clamp(1.8 + k.h * 0.11, 2, 4.6) * (0.5 + s / 2), wide: 0.55 + k.h * 0.03 });
function drift(t, x, z, s) {
  const w = Math.hypot(t.wind.x, t.wind.z), ux = t.wind.x / w, uz = t.wind.z / w;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of t.tile(Math.floor((x + i * 5) / 48), Math.floor((z + j * 5) / 48))) {
    const dx = x - k.x, dz = z - k.z, a = dx * ux + dz * uz, b = Math.abs(dx * uz - dz * ux), q = tail(k, s); if (a > -0.8 && a < q.long + 0.3 && b < q.wide * 0.7 + 0.3) return k;
  } return null;
}
// What one patch of snow says about the wind, in words
export function read(t, x, z) {
  const s = strength(t), from = t.dayInfo ? compass(t.dayInfo.windFrom) : '', kind = !s ? 'wiped' : open(t, x, z) < 0.35 ? 'timber' : drift(t, x, z, s) ? 'drift' : facing(t, x, z) < -SCOUR ? 'scour' : facing(t, x, z) > LEE ? 'lee' : 'ripple';
  const text = {
    wiped: t.thaw ? 'Sun and frost have remade this surface. Whatever the wind drew here is gone.' : 'Rain has soaked this surface. Whatever the wind drew here is gone.',
    timber: "Plain, even snow. The wind hardly gets in among these trees, so it can't tell you about the open slopes.",
    drift: `A drift tail. Snow settles in the shelter behind a trunk, so the tail points away from the wind. It came from the ${from}.`,
    scour: `Hard snow, carved into ridges. The wind hit this side, from the ${from}, and carried loose snow over to the far side. That tells you about the wind, not how solid this slope is.`,
    ripple: 'Ripples, like sand on a beach. They lie across the wind, so it blew along here. For which way, find the drift tail behind a tree.',
    lee: `Smooth, with no ripples. This side faces away from the ${from} wind, and blown snow settles on sides like this. Slabs can form that way, and they look just as smooth.`,
  }[kind];
  return { kind, text: `${text}${s && s < 0.6 && kind !== 'timber' ? ' The marks are faint, because the wind was light.' : ''}${t.old && s ? " It only shows the latest wind, not yesterday's." : ''}` };
}
