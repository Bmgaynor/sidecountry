// What you carry and what you stand on, and what each choice costs. Pure. The stock setup (all-round skis, airbag pack) changes nothing.
export const RIDES = { all: 'All-round', fat: 'Fat', light: 'Light' };
export const RIDE_NOTE = { all: 'Best edge on ice. Good enough at everything.', fat: 'Float in deep snow and mush. Heavy on the climb, slow to turn, and poor on ice.', light: 'Quick up the hill and quick to turn. They sink in deep snow and forgive less on landings.' };
const LOAD = { fat: 1, all: 0, light: -1, twin: 0.8, airbag: 0, day: -0.5, none: -0.8 };
// weight: 0 is stock. up: how long the climb takes. quick: how fast you turn. float: under 1 sinks less. edge and tough move the limits on ice and landings.
export function gear(look = {}) {
  const w = (LOAD[look.ride] ?? 0) + (LOAD[look.pack] ?? 0);
  return { weight: w, up: 1 + 0.1 * w, quick: 1 - 0.06 * w, pop: 1 - 0.07 * w, float: { fat: 0.4, light: 1.4 }[look.ride] ?? 1, edge: { fat: -0.8, light: -0.35 }[look.ride] ?? 0, tough: { light: -3 }[look.ride] ?? 0, bags: { airbag: 1, twin: 2, day: 0, none: 0 }[look.pack] ?? 1 };
}
export const STOCK_GEAR = gear();
export function gearText(look) {
  const g = gear(look), p = Math.round((g.up - 1) * 100); return p ? `This setup climbs ${Math.abs(p)}% ${p > 0 ? 'slower' : 'faster'} and turns a little ${p > 0 ? 'slower' : 'quicker'}.` : 'This setup climbs and turns at the usual pace.';
}
