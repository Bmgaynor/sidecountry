// The guided first day: one real day in five short steps. Pure. Says only what the brief and the map show, never what is coming.
import { compass } from './days.js';
import { FT, spot } from './plan.js';
// New snow, a clear west wind and a readable sky. The tempting face off the top is loaded, and the ridge beside it is not
export const DAY = { line: 'skyline', day: '2025-12-27' };
export const STEPS = ['wind', 'find', 'draw', 'ski', 'call'];
// Metres of suspect slope that a careful line can still brush past
export const LITTLE = 30;
const feet = m => `${(Math.round(m * FT / 10) * 10).toLocaleString('en-US')} ft`;
// Offered once, to someone with nothing saved, and only when that day is there to play
export const offered = ({ seen, played, lines, list }) => !seen && !played && lines.some(l => l.id === DAY.line) && list.includes(DAY.day);
export const OFFER = { title: 'First time here?', text: 'Lump will take you through one real day. Read the wind, find the trouble, draw a line, ski it. About three minutes.' };
export const sides = day => ({ from: compass(day.windFrom), loaded: compass(day.windFrom + 180) });
export function windSay(day, answer = null) {
  const { from, loaded } = sides(day); if (!answer) return `The wind is from the ${from}. Wind strips snow off one side of a ridge and packs it onto the other. Which slopes are getting loaded today?`;
  return `${answer === loaded ? 'Yes.' : 'Other side.'} Wind from the ${from} drops its snow on ${loaded}-facing slopes. It packs into a slab there, and slabs are what slide.`;
}
// What a tap on the map turned up. No spot means nothing has been tapped yet
export function findSay(day, s) {
  const { loaded } = sides(day); if (!s) return `Find some trouble. Tap a colored slope that faces ${loaded}. Color means steep enough to slide.`;
  if (s.suspect) return `That's it: ${Math.round(s.slope)}° and facing ${s.aspect}. Steep and loaded. A map can only say "suspect", so stay off it, and don't stop under it.`;
  return s.slope < 30 ? `${Math.round(s.slope)}° is too gentle to slide by itself. Try the orange and red.` : s.slope > 50 ? 'That is a cliff. Snow barely sticks to it, and neither will you.' : s.cover >= 0.55 ? 'Steep, but thick trees hold that snow in place. Try somewhere open.' : `Steep enough, but it faces ${s.aspect}. The wind isn't loading that side. Look for ${loaded}-facing.`;
}
// `a` is analyse()'s answer for the line so far, or nothing before the first tap
export function drawSay(a) {
  if (!a) return 'Now go around it. Tap below the start, then keep tapping down to the bottom.'; const bad = a.suspect > LITTLE;
  if (!a.complete) return bad ? `${feet(a.suspect)} of that is suspect. Undo and swing wider.` : 'Clean so far. Keep going to the bottom.';
  return bad ? `It reaches the bottom, but ${feet(a.suspect)} of it is suspect. Undo and find a way around.` : `That is a plan. ${a.suspect < 2 ? 'No suspect slopes' : `Only ${feet(a.suspect)} of suspect slope`}, top to bottom. Go ski it.`;
}
export function callSay(how, good) {
  if (how === 'buried' || how === 'caught') return { grim: true, text: 'The slope let go. Go back to the map and look at where. Finding that spot before you drop in is what the plan is for.' };
  if (good === false) return { text: 'You got down, but the verdict above is about the decision, not the luck. Take a second look at the map, then try the same day again.' };
  return { text: 'The verdict above is about your decision, not your luck or your points. You read the wind, found the loaded side and planned around it. That is the whole game.' };
}
export const NEXT = 'Next time, pick any day and draw a way up too. The climb tells you things the brief can\'t.';
// A clear example for anyone who can't find one: a suspect spot with the most suspect snow around it, near the top
export function example(t) {
  let best = null, most = 0; for (let z = 40; z < Math.min(420, t.length - 60); z += 20) for (let x = 60 - t.half; x <= t.half - 60; x += 20) {
    if (!spot(t, x, z).suspect) continue; let n = 0; for (const [a, b] of [[-18, 0], [18, 0], [0, -18], [0, 18], [-13, -13], [13, 13], [-13, 13], [13, -13]]) if (spot(t, x + a, z + b).suspect) n++; n -= Math.abs(x) / 400; if (n > most) { most = n; best = { x, z }; }
  } return best;
}
