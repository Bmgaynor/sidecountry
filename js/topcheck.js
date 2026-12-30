// Talk before you drop: four things you and Robin settle at the top, and what it costs to skip one. Pure.
// Robin is never hurt by any of it. The arm signals are the game's own, and the words must say so. Nothing about it when someone was caught or buried.
import { rng } from './terrain.js';
export const ROWS = [['first', 'Who goes first'], ['stops', 'Where we stop'], ['wave', 'Arm signals'], ['beacon', 'Beacons on send']];
export const WAVES = [['up', 'Come down'], ['out', 'Stay put'], ['head', 'All good']], ROOM = 60, SHORT = 5, UNSURE = 3;
export class TopCheck {
  // stops: how many you planned on the map
  constructor(seed, stops = 0) { this.stops = stops; this.have = []; this.search = rng(seed ^ 0x51ab3d7)() < 0.3; }
  has(k) { return this.have.includes(k); }
  get done() { return this.have.length === ROWS.length; }
  // What Robin answers
  tap(k) {
    if (!ROWS.some(r => r[0] === k)) return ''; if (!this.has(k)) this.have.push(k); const n = this.stops;
    return { first: n ? "You first. I'll watch from here until you stop." : "You first. I'll give you plenty of room.",
      stops: n ? `${n === 1 ? 'The blue flag' : `The ${['two', 'three', 'four'][n - 2]} blue flags`}. I'll pull up right beside you.` : "No flags on the map, so wherever you pull over. I'll come right down to you.",
      wave: 'Got it. If I see that, I know what you want.', beacon: this.search ? 'Yours is sending. Mine was still on search. Fixed, and glad you asked.' : 'Both sending. I can pick up yours from here.' }[k];
  }
  // What was skipped shows on the way down: Robin sets off too early, pulls up short, or isn't sure what you meant
  start(pal, meets) {
    if (!this.has('stops')) pal.short = SHORT; if (!meets) { if (this.has('first')) pal.gap = ROOM; return; }
    if (!this.has('wave')) meets.unsure = UNSURE; if (!this.has('first')) { meets.early = true; pal.release(); pal.solo = 0; }
  }
}
// Small skiers and what each arm signal means. `wide` is only used in a live race (signals.js)
const ARM = { up: 'M-9-34-22-62M9-34 22-62', out: 'M-9-34-14-14M9-34 38-34', head: 'M-9-34-14-14M9-34 26-52 8-66', wide: 'M-9-34-38-34M9-34 38-34' }, HOW = { up: 'Both arms up', out: 'One arm out', head: 'A hand on your head', wide: 'Both arms out' };
const skier = k => `<path d="M-7-14-9 0M7-14 9 0" stroke-width="9"/><path d="M-20 1H20" stroke="#d8432a" stroke-width="5"/><rect x="-13" y="-42" width="26" height="30" rx="8" fill="#f07a1c" stroke-width="3"/><circle cy="-55" r="11" fill="#f5f1e6" stroke-width="3"/><path d="${ARM[k]}" fill="none" stroke-width="10"/><path d="${ARM[k]}" fill="none" stroke="#f07a1c" stroke-width="5"/>`, LINE = 'stroke="#14202e" stroke-linecap="round" stroke-linejoin="round"';
export const figure = k => `<svg viewBox="-44 -70 88 76" aria-hidden="true"><g ${LINE}>${skier(k)}</g></svg>`;
export const picture = (rows = WAVES) => `<svg viewBox="0 18 ${rows.length * 100} 100" role="img" aria-label="${rows.map(([k, s]) => `${HOW[k]}: ${s.toLowerCase()}`).join('. ')}">${rows.map(([k, s], i) => `<g transform="translate(${50 + i * 100} 92)" ${LINE}>${skier(k)}<text y="22" text-anchor="middle" font-size="19" font-weight="700" stroke="none" fill="#14202e">${s}</text></g>`).join('')}</svg>`;
// The end of the day. `lost`: Robin pulled up short. `asked`: Robin wasn't sure about a wave
export function said(c, how, { lost = false, asked = false } = {}, who = 'Robin') {
  if (!c || how !== 'road') return null; const n = c.have.length, bad = [];
  if (c.done) return { good: true, title: 'You talked first', text: `${c.stops ? `${who} waited at the top, knew where to stop and knew your wave.` : `${who} gave you room and came right down to you.`} ${c.search ? `And you caught a beacon on search. Nobody can find one that isn't sending.` : 'Both beacons were sending, and you know that because you checked.'}` };
  if (!c.has('first')) bad.push(`Nobody said who goes first, so ${who} set off right behind you. That puts two people on one slope.`);
  if (!c.has('stops') && lost) bad.push(`Nobody said where to stop, so ${who} pulled up short of you.`);
  if (!c.has('wave') && asked) bad.push(`${who} wasn't sure what your wave meant, and waited.`);
  if (!c.has('beacon')) bad.push(c.search ? `${who}'s beacon was on search all the way down. Nobody can find one that isn't sending.` : 'Nobody checked the beacons. They were both sending, but you only know that now.');
  return { good: n ? null : false, title: n ? 'Half a talk' : 'No talk at the top', text: bad.length ? bad.join(' ') : 'What you skipped never came up. Next time it might.' };
}
