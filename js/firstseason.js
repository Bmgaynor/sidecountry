// Your first season: eight steps in a sensible order, for someone who can't tell where to start. Pure.
// Every tick comes from what is already kept on this device, so nothing new is stored and an old player's ticks are there from the start. It never locks anything.
import { DAY } from './guide.js';
export const STEPS = [
  { id: 'guide', name: 'Ski a first day with Lump', text: 'He shows you how. About three minutes.', go: 'Show me' },
  { id: 'call', name: 'Read a morning', text: 'Read the brief and make your own call before the game shows its estimate.', go: 'Read one' },
  { id: 'wind', name: 'Find the loaded side', text: 'Paint where the wind put the snow, on five pieces of map.', go: 'Get painting' },
  { id: 'track', name: 'Set a skin track', text: 'Draw a way up that is easy to climb and stays out from under trouble.', go: 'Draw one' },
  { id: 'stops', name: 'Plan your stops', text: 'Pick where to wait for your partner, on five slopes.', go: 'Pick a spot' },
  { id: 'day', name: 'Plan and ski a real day', text: 'Pick a morning, draw a way up and down, and ski it. Turning around counts too.', go: 'Open the map' },
  { id: 'week', name: 'Wait for the right morning', text: 'Seven mornings, one run. You may ski once.', go: 'Start the week' },
  { id: 'beacon', name: 'Practice with a beacon', text: 'Find the practice beacon hidden in a bag.', go: 'Start searching' },
];
const guided = e => e.day === DAY.day && e.line === DAY.line, down = e => e?.how === 'road' || e?.how === 'turned';
// `h`: the season log, how the guided day went ('done' or 'no'), mornings called, and finished sets, weeks and searches. A day that ended badly is simply not ticked
export function ticks(h) {
  const log = Array.isArray(h.log) ? h.log.filter(e => e && typeof e === 'object') : [], got = { guide: h.guide === 'done' || log.some(down), call: h.calls > 0, wind: h.wind > 0, track: h.track > 0, stops: h.stops > 0, day: log.some(e => down(e) && !guided(e)), week: h.weeks > 0, beacon: h.beacon > 0 };
  return STEPS.map(s => s.id).filter(k => got[k]);
}
// The first step not done yet. Someone who said no to Lump's day is not asked about it again until the rest is done
export function next(done, said = '') { const left = STEPS.filter(s => !done.includes(s.id)); return left.find(s => s.id !== 'guide' || said !== 'no') || left[0] || null; }
// What the card says. `was` is what was ticked the last time it was on the screen, so a new tick gets a word
export function card(done, was = done, said = '') {
  const s = next(done, said), fresh = STEPS.filter(q => done.includes(q.id) && !was.includes(q.id)), nice = fresh.length ? `Ticked off: ${fresh.at(-1).name.toLowerCase().replace('lump', 'Lump')}. ` : '';
  if (!s) return { step: null, title: 'That was your first season', text: `${nice}All eight steps done. They're practice, not training. The next step is a real one:`, count: '8 of 8' };
  return { step: s.id, title: s.name, text: nice + s.text, go: s.go, count: `${done.length} of ${STEPS.length}` };
}
