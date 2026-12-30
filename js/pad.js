// Game controllers, in the browser's standard layout. Pure: give it what navigator.getGamepads() returns.
const DEAD = 0.16, on = (p, i) => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.35);
export const IDLE = { live: false, steer: 0, brake: false, tuck: false, pop: false, skid: false, lens: false, a: false, start: false, map: false, up: false, down: false, back: false, tilt: 0, high: false, low: false };
export function readPad(pads) {
  const p = [...pads || []].find(q => q && q.connected !== false && q.buttons?.length >= 10 && q.axes?.length >= 2); if (!p) return IDLE;
  const x = Number.isFinite(p.axes[0]) ? p.axes[0] : 0, y = Number.isFinite(p.axes[1]) ? p.axes[1] : 0, stick = Math.abs(x) < DEAD ? 0 : Math.sign(x) * Math.min(1, (Math.abs(x) - DEAD) / (0.92 - DEAD)) ** 1.3;
  return { live: true, steer: on(p, 14) ? -1 : on(p, 15) ? 1 : stick, brake: on(p, 6), tuck: on(p, 7), pop: on(p, 0), skid: on(p, 1) || on(p, 2), lens: on(p, 4) || on(p, 5), a: on(p, 0), back: on(p, 1), map: on(p, 3), start: on(p, 9), high: on(p, 12), low: on(p, 13), up: on(p, 12) || y < -0.6 || on(p, 14) || x < -0.7, down: on(p, 13) || y > 0.6 || on(p, 15) || x > 0.7, tilt: on(p, 12) ? 1 : on(p, 13) ? -1 : Math.abs(y) < DEAD ? 0 : -Math.max(-1, Math.min(1, y)) };
}
// Only the moment a button goes down
export const fresh = (now, was) => k => now[k] && !was[k];
