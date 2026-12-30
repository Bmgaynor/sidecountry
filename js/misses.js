// What the drills say: the reasons behind every answer in the drills, added up, and the one drill worth doing next. Pure.
// From the player's own answers only, kept on this device. This is practice, never a measure of real skill, and the page must say so.
export const KEEP = 40, ENOUGH = 5;   // answers kept for each drill, so old habits fade out, and answers before there is anything to say
// What a drill can teach, the drill that works on it most directly, and what to try
export const SKILLS = {
  angle: { name: 'Judging how steep it is', drill: 'steep', tip: 'Steepness is what gets past you most.' },
  wind: { name: 'Finding the loaded side', drill: 'drill', tip: 'The wind side is what gets past you most. Snow ends up on the side facing away from the wind.' },
  reach: { name: 'Seeing what a slide could reach', drill: 'stops', tip: 'You often end up where a slide could run. Look above you and to both sides, not just under your feet.' },
  sight: { name: 'Staying in sight, close enough to help', drill: 'stops', tip: 'You keep losing sight of your partner. Pick a spot that looks back up the line.' },
  track: { name: 'A track that is easy to climb', drill: 'setskin', tip: 'Your skin tracks work too hard. Cross the lines on the map at a slant, in long legs.' },
  way: { name: 'Telling up from down on a map', drill: 'views', tip: 'Up and down get mixed up on the map. Read the heights on two thick lines first.' },
  shape: { name: 'Matching the shape of the ground', drill: 'where', tip: 'The shape of the ground is what gets past you most. Lines that bend uphill are a gully, downhill a ridge.' },
  signal: { name: 'Catching what matters in a forecast', drill: 'marks', tip: 'The lines that matter in a forecast slip past you most. Look for inches, wind speed, and a snow or freezing level that climbs.' },
  layer: { name: 'Spotting what a week leaves in the snow', drill: 'weak', tip: 'What the last ten days left behind slips past you. Take the snow, the rain and the cold one row at a time.' },
  sun: { name: 'Timing the sun', drill: 'ripe', tip: 'You miss the good hour on spring days. Find which way the slope faces first: east goes early, west late, and north may not go at all.' },
  noise: { name: 'Skipping what does not', drill: 'marks', tip: 'You mark a lot in a forecast. Sky, fog and small amounts can stay blank.' },
  clock: { name: 'Keeping to your own time', drill: 'turns', tip: 'You go past your own turnaround time. Pick it at the car, and keep it when you can see the top.' },
  why: { name: 'Knowing what decided it', drill: 'turns', tip: 'Your calls are fine, but the reasons wander. Say which one thing decided it before you move.' },
  proof: { name: 'Picking out what somebody saw', drill: 'tales', tip: 'In trip reports, the useful line slips past you. Look for what somebody saw or heard, even in the middle of bragging.' },
  match: { name: 'Checking how old, which side, how high', drill: 'tales', tip: 'You take trip reports from the wrong place or the wrong day. Check how old, which side and how high before you read on.' },
  talk: { name: 'Letting opinions go by', drill: 'tales', tip: 'Confident words in a trip report win you over. Ask what the writer actually saw.' },
  word: { name: 'Saying where, what and what to do', drill: 'radio', tip: 'Your radio calls leave something out. Say where it is, what it is, and what to do about it.' },
  theirs: { name: "Left and right from your partner's side", drill: 'radio', tip: 'Left and right get swapped on the radio. Your partner faces you, so say it from their side.' },
  change: { name: 'Noticing when a plan is out of date', drill: 'overnight', tip: "You hang on to yesterday's plan. Read each morning as if you had never seen the last one." },
  plan: { name: 'Checking the forecast against the morning', drill: 'missed', tip: 'A forecast that missed slips past you. Put it beside what you find at dawn, one row at a time.' },
  calm: { name: 'Leaving a good plan alone', drill: 'missed', tip: 'You change plans for things that do not touch your slope. Ask which way it loads and how much snow it had to move.' },
  ask: { name: 'Asking so people can answer', drill: 'car', tip: 'Worries in the car go unsaid. Ask the quiet one what is on their mind, then wait.' },
  hear: { name: 'Changing the plan when someone says no', drill: 'car', tip: 'You hear the worry and go anyway. One no is enough to change a plan.' },
  lead: { name: 'Saying the big thing first', drill: 'briefing', tip: 'The thing that decides the day comes out too late in your morning talk. Open with it.' },
  point: { name: 'Leaving out what changes nothing', drill: 'briefing', tip: 'Your morning talk has true things in it that change nothing. Ask what anyone would do differently.' },
  sit: { name: 'Doing the next thing when someone is late', drill: 'heads', tip: 'You wait too long for a late partner. Agree on a time, and when it is up, call.' },
  rush: { name: 'Trying the quick thing first', drill: 'heads', tip: 'You leave the stop too soon. Give it its time, call, look, and only then climb.' },
  climb: { name: 'Seeing the climb in the lines', drill: 'climbs', tip: 'The climb hides in the lines. Follow a track with a finger: many lines at once is steep, none at all is flat.' },
  shade: { name: 'Knowing when a slope gets the sun', drill: 'sunup', tip: 'The sun gets to slopes when you do not expect it. Start with the side they face, then look toward the sun for a ridge in the way.' },
  far: { name: 'Knowing how far a slide runs', drill: 'runout', tip: 'Slides run further, or less far, than you say. Count the drop first, then go a bit more than twice as far out.' },
  height: { name: 'Using the altitude', drill: 'where', tip: 'You had the altitude and landed at another one. It puts you on one line of the map, so start there.' },
};
const extra = (v, k) => v.why[k] > v.all * 0.2;
// Each drill: what it is called, what one answer can show, and what went wrong in it
export const DRILLS = {
  drill: { name: 'Which way did it blow?', of: ['wind'], missed: { wind: v => v.wind === 'no' || v.load === 'no' } },
  steep: { name: 'How steep is it?', of: ['angle'], missed: { angle: v => !v.right || Math.abs(v.off) > 7 } },
  paint: { name: 'Color in the wind side', of: ['angle', 'wind'], missed: { angle: v => extra(v, 'gentle'), wind: v => v.part < 0.6 || extra(v, 'wind') } },
  turns: { name: 'Turn around here?', of: ['reach', 'clock', 'why'], missed: { reach: v => v.push && v.kind !== 'clock' || v.kind === 'stuck' && v.go === 'way', clock: v => v.push && v.kind === 'clock', why: v => !v.push && !v.reason } },
  stops: { name: 'Where would you stop?', of: ['reach', 'sight'], missed: { reach: v => v.hit || v.over, sight: v => v.sight === 'no' || v.close === 'no' } },
  setskin: { name: 'Set a good skin track', of: ['reach', 'track'], missed: { reach: v => v.flags.under, track: v => v.flags.steep || v.flags.many || v.flags.late } },
  runout: { name: 'How far would it run?', of: ['far'], missed: { far: v => v.points < 2 } },
  marks: { name: 'Mark up the forecast', of: ['signal', 'noise'], missed: { signal: v => v.hit < v.of * 0.75, noise: v => v.over > 1 } },
  weak: { name: 'Which day left the weak layer?', of: ['layer'], missed: { layer: v => v.points < 2 } },
  ripe: { name: 'When does it turn to corn?', of: ['sun'], missed: { sun: v => v.points < 2 } },
  tales: { name: "Read a stranger's trip report", of: ['proof', 'match', 'talk'], missed: { proof: v => v.hit < v.of, match: v => v.match > 0, talk: v => v.talk > 0 } },
  overnight: { name: 'What changed overnight?', of: ['change', 'wind'], missed: { change: v => !!v.change, wind: v => !!v.wind } },
  missed: { name: 'The forecast missed', of: ['plan', 'calm', 'wind'], missed: { plan: v => !!v.less || !!v.blind, calm: v => !!v.more, wind: v => !!v.wind } },
  briefing: { name: 'Give the morning talk', of: ['lead', 'point', 'wind'], missed: { lead: v => !!v.lead, point: v => v.over > 0, wind: v => !!v.wind } },
  car: { name: 'Talk in the car', of: ['ask', 'hear'], missed: { ask: v => !!v.ask, hear: v => !!v.hear } },
  radio: { name: 'Say it over the radio', of: ['word', 'theirs'], missed: { word: v => v.points < 2 && !v.mirror, theirs: v => !!v.mirror } },
  heads: { name: 'Count heads', of: ['sit', 'rush'], missed: { sit: v => !!v.sit, rush: v => !!v.rush } },
  views: { name: 'Which view is this map?', of: ['way', 'shape'], missed: { way: v => !!v.way, shape: v => !v.good && !v.way } },
  climbs: { name: 'Which track is this profile?', of: ['climb'], missed: { climb: v => !v.good } },
  sketch: { name: 'Sketch the profile', of: ['climb'], missed: { climb: v => v.points < 2 } },
  sunup: { name: 'When does the sun get there?', of: ['shade'], missed: { shade: v => v.points < 2 } },
  where: { name: 'Where are you?', of: ['height', 'shape', 'way'], missed: { height: v => !v.spot && v.high, shape: v => !v.spot && !v.high, way: v => !v.way } },
};
// What one answer missed, from what the drill's own judge said about it
export const reasons = (k, v) => DRILLS[k].of.filter(s => DRILLS[k].missed[s](v));
// { drill: [[skills missed], ...] }, oldest first. It can come from a backup file, so anything odd is left out
export function parse(s) {
  let o = null; try { o = JSON.parse(s); } catch { /* nothing kept yet */ } const out = {};
  for (const k of Object.keys(DRILLS)) { const a = o && typeof o === 'object' && Object.hasOwn(o, k) && Array.isArray(o[k]) ? o[k].filter(Array.isArray).slice(-KEEP).map(m => DRILLS[k].of.filter(q => m.includes(q))) : []; if (a.length) out[k] = a; } return out;
}
export const add = (all, k, v) => ({ ...all, [k]: [...(all[k] || []), reasons(k, v)].slice(-KEEP) });
const times = (n, one) => `${n} ${n === 1 ? one : one + 's'}`;
// Everything added up. Null before the first answer
export function tally(all) {
  const did = Object.keys(DRILLS).filter(k => all[k]?.length), n = did.reduce((s, k) => s + all[k].length, 0); if (!n) return null;
  const skills = Object.entries(SKILLS).map(([k, s]) => { const a = did.filter(d => DRILLS[d].of.includes(k)).flatMap(d => all[d]), bad = a.filter(m => m.includes(k)).length; return { skill: k, name: s.name, n: a.length, got: a.length - bad, bad, rate: a.length ? bad / a.length : 0 }; }).filter(s => s.n).sort((a, b) => b.rate - a.rate || b.n - a.n);
  const worst = n >= ENOUGH ? skills.find(s => s.bad >= 2 && s.rate >= 0.3) : null, fresh = Object.keys(DRILLS).find(k => !did.includes(k)), early = n < ENOUGH;
  const next = early ? did[0] : worst ? SKILLS[worst.skill].drill : fresh || did.reduce((a, b) => (all[b].length < all[a].length ? b : a));
  const tip = early ? `Answer ${times(ENOUGH - n, 'more question')} and the game will say what stands out.` : worst ? SKILLS[worst.skill].tip : fresh ? 'Nothing stands out so far. Try a drill you have not done yet.' : 'Nothing stands out. Go back to the one you have done least.';
  return { n, skills, early, worst: worst?.skill || '', next, nextName: DRILLS[next].name, tip, text: `${times(n, 'answer')} in ${times(did.length, 'drill')}.` };
}
