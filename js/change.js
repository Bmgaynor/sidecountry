// Changing over: skins on at the car, skins off at the top. A few taps in an order that would work, and a fumble costs minutes and nothing else. Pure.
// Only real dependencies count as wrong: where two steps could go either way round, both are fine.
import { rng } from './terrain.js';
export const USUAL = { car: 8, top: 10 }, EACH = 2, SLIP = 3;   // minutes: the usual time, a step done right, and a fumble
const STEPS = {
  skins: ['Stick the skins on', 'Skins grip the snow, so your skis slide up but not back.'], walk: ['Boots to walk mode', 'The cuff swings, so your ankle can move with every step.'], free: ['Click in, heels free', 'Toes held, heels loose. Every step lifts your heel.'],
  off: ['Peel the skins off', "Skins hold a ski back. You don't want that going down."], pack: ['Pack the skins away', 'Glue folded in, inside your jacket. Cold, snowy glue won\'t stick next time.'], ski: ['Boots to ski mode', 'A locked cuff holds your ankle, so you can steer.'], lock: ['Click in, heels locked', 'Held at both ends. Now the ski turns when you do.'],
};
const TODO = { car: ['skins', 'walk', 'free'], top: ['off', 'pack', 'ski', 'lock'] }, STRAY = { car: ['lock', 'Locked heels are for the way down. You need yours to lift.'], top: ['free', "Free heels are for the way up. You couldn't hold a turn."] };
// What has to come first, and why
const FIRST = { free: [['skins', 'Skins first. They go on while your skis are off your feet.'], ['walk', 'Boots first. In ski mode, every step is a fight.']], pack: [['off', "They're still on your skis."]], lock: [['off', "Skins off first. They'd stop you sliding."], ['ski', "Boots first. A loose cuff can't steer a ski."]] };
export const SAY = { car: ['At the car', 'Get set to walk uphill. Tap the steps in an order that works.'], top: ['At the top', 'Get set to ski down. Tap the steps in an order that works.'] };
export class Change {
  constructor(where, seed = 1) { this.where = where; this.todo = TODO[where]; this.done = []; this.slips = 0; const r = rng(seed >>> 0), a = [...this.todo, STRAY[where][0]]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } this.tiles = a.map(id => ({ id, name: STEPS[id][0] })); }
  get finished() { return this.done.length === this.todo.length; }
  get minutes() { return this.done.length * EACH + this.slips * SLIP; }
  press(id) {
    if (this.finished || this.done.includes(id) || !this.tiles.some(q => q.id === id)) return null; const [stray, no] = STRAY[this.where], early = (FIRST[id] || []).find(([k]) => this.todo.includes(k) && !this.done.includes(k));
    if (id === stray || early) { this.slips++; return { ok: false, text: `${id === stray ? no : early[1]} ${SLIP} minutes gone.` }; } this.done.push(id); return { ok: true, text: STEPS[id][1] };
  }
  get said() { return `${this.minutes} minutes. ${this.slips ? this.slips === 1 ? 'One fumble.' : `${this.slips} fumbles.` : 'No fumbles.'}`; }
}
// The boot and the ski, as they are right now
export function picture(c) {
  const has = id => c.done.includes(id), top = c.where === 'top', skin = top ? !has('off') : has('skins'), walk = top ? !has('ski') : has('walk'), on = has('free') || has('lock'), up = has('free'), I = 'stroke="#14202e" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const said = [skin ? 'skins on the skis' : top && has('pack') ? 'skins packed away' : 'no skins on the skis', walk ? 'boot in walk mode' : 'boot in ski mode', !on ? 'boot out of the binding' : up ? 'heel free' : 'heel locked'].join(', ');
  return `<svg viewBox="0 -12 320 160" role="img" aria-label="${said}">${skin ? `<path d="M34 128H286q8 0 12-6" fill="none" stroke="#14202e" stroke-width="13" stroke-linecap="round"/><path d="M34 128H286q8 0 12-6" fill="none" stroke="#f4c430" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 8"/>` : ''}<path d="M24 112H272q20 0 32-20l5 4q-10 26-36 26H24z" fill="#d8432a" ${I}/>
<path d="M186 112v-9h20v9z" fill="#9db4da" ${I}/><path d="M98 112V${on && !up ? 88 : 100}h18V112z" fill="#9db4da" ${I}/><g transform="translate(0 ${on ? 0 : -20}) rotate(${up ? 14 : 0} 200 103)"><path d="M116 103V74h38l22 12 26 5q6 2 6 12z" fill="#39404f" ${I}/><g transform="rotate(${walk ? -9 : 9} 136 78)"><path d="M112 80 116 22h40l-2 56z" fill="#2f5fc4" ${I}/><path d="M118 36h36M116 52h38" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g><path d="M112 ${walk ? 60 : 44}l-9 ${walk ? -12 : 14}" ${I}/></g>
${top && !skin ? has('pack') ? `<g><path d="M244 34h44v44h-44z" fill="#1f7f78" ${I}/><path d="M244 48h44" stroke="#14202e" stroke-width="4"/><path d="M254 34q12-16 24 0" fill="none" ${I}/></g>` : `<path d="M236 84q-4-46 22-46t20 26-18 16-6-18" fill="none" stroke="#14202e" stroke-width="13" stroke-linecap="round"/><path d="M236 84q-4-46 22-46t20 26-18 16-6-18" fill="none" stroke="#f4c430" stroke-width="6" stroke-linecap="round"/>` : ''}</svg>`;
}
