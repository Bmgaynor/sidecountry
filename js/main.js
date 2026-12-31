import { Sim, DT } from './sim.js';
import { RealTerrain } from './realterrain.js';
import { above, clock, verdict } from './tour.js';
import { KINDS, Terrain, rng } from './terrain.js';
import { FT, analyse, spot } from './plan.js';
import { safeSpots } from './safe.js';
import { COMPASS, compass, dawn, dusk, playable, sameDayLastYear, read, RATINGS, shift } from './days.js';
import { RATING, dial, facing, weighText } from './runs.js';
import { bugLink } from './version.js';
import { LOOK, NAME, Partner, SOLO } from './partner.js';
import { Recorder, Replay, keep, pack, recText, unpack } from './replay.js';
import { lump } from './lump.js';
import { HATS, PACKS, PACK_NOTE, SWATCH, parse, surprise } from './skier.js';
import { Renderer } from './render.js';
import { Sled, bumpBonus, bumpHill } from './sled.js';
import { IDLE, fresh, readPad } from './pad.js';
import { Audio } from './audio.js';
import { weather, weatherText } from './weather.js';
import { RIDES, RIDE_NOTE, gear, gearText } from './gear.js';
import { cornDay, dropTimes, nearestTime, sun as sunAt, sunOn } from './corn.js';
import * as meet from './meet.js';
import { PlanMap, setBands } from './planmap.js';
import { ACTIONS, BANDS, STOCK_KEYS, bind, keyName, parse as parseSettings, translate } from './settings.js';
import { GOALS, award, count, done, earned, merge, parse as parseGoals, tally } from './goals.js';
import { better, flat, lookBack } from './second.js';
import { drawBack, drawReport, drawSeason, drawTrip, reportText, tripText } from './report.js';
import { carryText, climbNotes, dayNow, grim as endedBadly, jot, judgeBoth, leftover, nextDay, note, noteText, over as tripOver, parse as parseTrip, quietText, start as startTrip, warns, weekday } from './weekend.js';
import { parseBest } from './beacon.js';
import * as firstSeason from './firstseason.js';
import * as elsewhere from './fresh.js';
import { DAY as FIRST, LITTLE, NEXT, OFFER, STEPS, callSay, drawSay, example, findSay, offered, sides, windSay } from './guide.js';
import { dailySay, mark, parse as parseDaily, pick as pickDaily, shareSay } from './daily.js';
import { FACE, PULLS, callText, logText, opinion, talkText } from './talk.js';
import { planText, signs, topText, weighUp } from './planb.js';
import { seasonText } from './season.js';
import { MOST, SIDES, TOP, add as addCall, afterText, callSaid, merge as mergeCalls, parse as parseCalls, record, strip, tally as tallyCalls, tallyText } from './call.js';
import * as weakday from './weakday.js';
import * as ripe from './ripe.js';
import { GUESS, QUIET, chart, dayText, daysThatMatter, headline, tenDays } from './tendays.js';
import { layersIn } from './layers.js';
import * as mornings from './morning.js';
import * as weeks from './week.js';
import { DARE, REFUSED, duel, hello, open as openDare, seal } from './dare.js';
import { Climb, Hiker, PACES, START, signText } from './climb.js';
import { Change, SAY, USUAL, picture as gearPicture } from './change.js';
import { TELL, TOLD, backAt, wordCard } from './word.js';
import { aheadText, bar, clockCard, late, leftText, outing, rise as sunrise, set as sunset } from './daylight.js';
import * as fnote from './fieldnote.js';
import * as drivehome from './drivehome.js';
import * as endcards from './endcards.js';
import { habits, keep as keepNote } from './habits.js';
import { leftOut } from './leftout.js';
import { read as readSnow } from './windsign.js';
import * as way from './whichway.js';
import { belowSaid } from './below.js';
import * as steep from './steep.js';
import * as stops from './stops.js';
import * as tinting from './paint.js';
import * as which from './whichview.js';
import * as profiles from './whichtrack.js';
import * as sketch from './sketch.js';
import * as sunup from './sunup.js';
import * as race2 from './live.js';
import * as signals from './signals.js';
import * as raceback from './raceback.js';
import * as pact from './pact.js';
import { Series, another } from './series.js';
import { Awake, wanted } from './awake.js';
import * as qr from './qr.js';
import { Wire, able } from './wire.js';
import * as winters from './winter.js';
import { Vista, drawAround, drawPatch, drawSelf, drawStretch, drawView, drawRadio, drawTurn, drawFacing, drawHeads, drawTracks, drawClimb, drawSketch, drawHill, drawSunup, drawPlot, plotAt, plotPart, plotHeight, TINTS } from './vista.js';
import * as me from './whereami.js';
import { endCard as longCard, tend } from './howlong.js';
import * as eyes from './glass.js';
import * as trail from './trail.js';
import * as oldtrack from './oldtrack.js';
import * as setskin from './setskin.js';
import * as bearing from './bearing.js';
import * as refix from './refix.js';
import * as cursor from './cursor.js';
import * as topcheck from './topcheck.js';
import * as three from './threedays.js';
import * as markup from './markup.js';
import * as turnback from './turnback.js';
import * as stranger from './stranger.js';
import * as overnight from './overnight.js';
import * as keeping from './keep.js';
import * as runout from './runout.js';
import * as skyMiss from './missed.js';
import * as carpark from './carpark.js';
import * as radio from './radio.js';
import * as heads from './heads.js';
import * as briefing from './briefing.js';
import { NOTE as PACKNOTE, packCard } from './packing.js';
import * as telling from './tell.js';
import * as friends from './friend.js';
import * as misses from './misses.js';
import * as mixed from './mixed.js';
import * as back from './lookback.js';
import { Scope } from './scope.js';
import { bestRun, checkTrack, nearest, parseGpx } from './gpx.js';

const $ = id => document.getElementById(id), body = document.body;
const store = { get(k) { try { return localStorage.getItem('sidecountry.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('sidecountry.' + k, v); } catch { /* private mode */ } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const query = new URLSearchParams(location.search).get('seed');
let seed = /^\d{1,9}$/.test(query || '') ? +query : today();
// Links from before there were kinds have none, and mean the classic one
const kindOf = k => (Object.hasOwn(KINDS, k || '') ? k : 'classic'); let kind = kindOf(query ? new URLSearchParams(location.search).get('kind') : store.get('kind')); const tail = k => (kindOf(k) === 'classic' ? '' : `&kind=${k}`);
// Stevens Pass is the game; a generated mountain is the practice hill
const params = new URLSearchParams(location.search), st = { on: !query, lines: [], trees: {}, grids: {}, peaks: {}, days: {}, list: [], line: params.get('line') || 'skyline', day: params.get('day') || '', hour: +params.get('at') || 0 };
const iso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// A morning a friend sent: the day, the run and their call, which stays covered until yours is in
const code = location.hash.match(/^#call=(.+)$/)?.[1]; let dare = null, refused = ''; const daring = () => !!dare && st.on && st.day === dare.day;
async function loadStevens() {
  const get = async (u, k = 'json') => { const q = await fetch(u); if (!q.ok) throw new Error(u); return q[k](); };
  // One download per run, however many ask for it. The run on the link starts right away, beside the snow records
  const busy = {}; st.fetch = id => (st.grids[id] ? Promise.resolve() : busy[id] ||= Promise.all([get(`data/lines/${id}.u16`, 'arrayBuffer'), get(`data/lines/${id}.trees`, 'arrayBuffer')]).then(([g, t]) => { st.trees[id] = t; st.grids[id] = new Uint16Array(g); }).finally(() => { delete busy[id]; }));
  if (!code && /^[a-z-]{3,24}$/.test(st.line)) st.fetch(st.line).catch(() => { /* asked for again below, where a miss is handled */ });
  const [lines, runs, snow, nws, obs] = await Promise.all([get('data/lines.json'), get('data/map/runs.json'), get('data/snotel-791.json'), get('data/nws-stevens.json').catch(() => ({ days: {} })), get('data/obs-stevens.json').catch(() => ({ days: {} }))]);
  st.nws = nws.days; st.obs = obs.days; st.runs = runs.runs; st.peaks = Object.fromEntries(runs.mountains.map(m => [m.id, m.name])); st.blurbs = Object.fromEntries(runs.mountains.map(m => [m.id, m.blurb])); st.home = id => runs.mountains.find(m => m.lines.includes(id))?.id || '';
  st.lines = lines; st.days = snow.days; st.list = playable(snow.days, iso());
  if (code) { dare = openDare(code, lines.map(l => l.id), st.list); if (dare) Object.assign(st, { on: true, line: dare.line, day: dare.day, hour: 0 }); }
  if (!lines.some(l => l.id === st.line)) st.line = lines[0].id;
  if (!st.list.includes(st.day)) st.day = sameDayLastYear(st.list, iso());
  trek = parseTrip(store.get('trek'), st.list); await st.fetch(st.line);
}
const place = () => (st.on ? `${st.line}.${st.day}` : seed + (kind === 'classic' ? '' : '.' + kind));
function build(hour = st.hour) { if (!st.on) return new Sim(seed, new Terrain(seed, kind)); const t = new RealTerrain(st.lines.find(l => l.id === st.line), st.grids[st.line], read(st.days, st.day, +store.get('rating.' + st.day) || 0, st.nws[st.day], st.obs[st.day]), st.trees[st.line], hour, oldSlab()); return new Sim(t.seed, t); }
const dayOf = d => read(st.days, d, +store.get('rating.' + d) || 0, st.nws[d], st.obs[d]);
const nice = d => new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'));
const at = () => (sim?.t.hour ? `&at=${+sim.t.hour.toFixed(1)}` : '');
const link = () => (st.on ? `?line=${st.line}&day=${st.day}${at()}` : `?seed=${seed}${tail(kind)}`);

let r;
try { r = new Renderer($('view')); } catch { $('nogl').hidden = false; }
const audio = new Audio(); let sim, state = 'title', acc = 0, last = 0, lensLock = false, overT = 0;
const keys = new Set(), touch = { l: false, r: false, pop: false, skid: false }, touchOff = [];
function clearTouch() { for (const f of touchOff) f(); for (const k in touch) touch[k] = false; }
const showMute = () => { $('bMute').setAttribute('aria-pressed', audio.muted); $('bMute').textContent = audio.muted ? 'Sound off' : 'Sound on'; };
audio.mute(store.get('mute') === '1');

const awake = new Awake(), stayUp = () => awake.set(wanted(live, state, sim?.replay) ? `${state} ${live?.step || ''}` : '');
function setState(s) { clearTimeout(overT); overT = 0; if (s !== 'play') clearTouch(); state = s; if (guide?.step === 'call' && s !== 'over' && s !== 'report') guideEnd(); body.classList.toggle('watch', !!sim?.replay && (s === 'play' || s === 'pause')); body.classList.toggle('sled', !!sim?.sled); body.classList.toggle('whiteout', !!sim?.nav); body.dataset.state = s; stayUp(); coach(); for (const a of document.querySelectorAll('[data-bug]')) a.href = bugLink(st.on ? `Game, ${st.line}, ${st.day}` : `Practice mountain ${seed}`); }
// The wardrobe
let look = parse(store.get('skier'));
function wear(o) { look = o; store.set('skier', JSON.stringify(o)); r.makeSkier(o); racks(); }
function closet() { setState('closet'); racks(); }
function racks() {
  const group = (label, key, kids) => { const d = document.createElement('div'), h = document.createElement('h3'), g = document.createElement('div'); d.className = 'rack'; h.textContent = label; g.setAttribute('role', 'group'); g.setAttribute('aria-label', label); g.append(...kids); d.append(h, g); return d; };
  const pick = (key, v, name, hex) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = `${key}.${v}`; b.setAttribute('aria-pressed', look[key] === v); if (hex != null) { b.className = 'dot'; b.style.background = '#' + hex.toString(16).padStart(6, '0'); b.setAttribute('aria-label', name); } else b.textContent = name; b.onclick = () => { wear({ ...look, [key]: v }); $('racks').querySelector(`[data-k="${key}.${v}"]`)?.focus({ preventScroll: true }); }; return b; };
  const names = (key, o) => Object.entries(o).map(([v, n]) => pick(key, v, n)), dots = (key, what) => Object.entries(SWATCH).map(([v, h]) => pick(key, v, `${v} ${what}`, h)), note = document.createElement('p'); note.textContent = PACK_NOTE[look.pack]; note.id = 'packNote';
  const pack = group('Pack', 'pack', names('pack', PACKS)); pack.append(note); if (look.pack !== 'none') { const d = document.createElement('div'); d.append(...dots('packColor', 'pack')); pack.append(d); }
  const ski = group('Skis', 'ride', names('ride', RIDES)), sn = document.createElement('p'), sd = document.createElement('div'); sn.id = 'rideNote'; sn.textContent = `${RIDE_NOTE[look.ride]} ${gearText(look)}`; sd.append(...dots('skis', 'skis')); ski.append(sn, sd);
  const hat = group('Hat', 'hat', names('hat', HATS)), hd = document.createElement('div'); hd.append(...dots('hatColor', 'hat')); hat.append(hd);
  const pals = [['1', `With ${NAME}`], ['0', 'Alone']].map(([v, n]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = `partner.${v}`; b.textContent = n; b.setAttribute('aria-pressed', (store.get('partner') ?? '1') === v); b.onclick = () => { store.set('partner', v); racks(); $('racks').querySelector(`[data-k="partner.${v}"]`)?.focus({ preventScroll: true }); }; return b; });
  map.pace = gear(look).up; $('racks').replaceChildren(group('Ski partner', 'partner', pals), hat, group('Jacket', 'jacket', dots('jacket', 'jacket')), group('Pants', 'pants', dots('pants', 'pants')), pack, ski);
}
let pal = null;
// A made-up friend you planned the day for skis with you instead of Robin (friend.js)
const along = () => (map.friend && map.seed === sim.t.seed && !rival && !guide ? map.friend : null), mateName = () => along()?.name || NAME, mateLook = () => along()?.look || LOOK, alone = () => store.get('partner') === '0' && !along();
const slim = () => innerWidth < innerHeight * 0.8;   // a tall screen shows less to either side, so your partner stands closer
// Two days in a row: `trek` is the trip, kept in this browser. It is live only while its own next day is the one on screen
let trek = null; const keepTrek = q => { trek = q; store.set('trek', q ? JSON.stringify(q) : ''); }, onTrek = () => !!trek && !guide && !daring() && st.on && dayNow(trek) === st.day;
// The second morning still has some of the first day's slab in it, for as long as the trip is, and on a second look at it later
function oldSlab() { const d = guide ? null : trek && trek.calls.length && !endedBadly(trek.calls[0].how) && trek.days[1] === st.day ? trek.days[0] : past()?.trip ? nextDay(st.list, past().trip) === st.day ? past().trip : null : null; return d ? leftover(dayOf(d)) : null; }
const takeNotes = more => { if (onTrek() && !trek.calls.length && more.length) keepTrek({ ...trek, notes: jot(trek.notes, more) }); };
function setOut() { if (trek && !tripOver(trek)) st.day = dayNow(trek); else if (nextDay(st.list, st.day)) keepTrek(startTrip(st.day)); st.hour = 0; rival = null; title(); $('title').scrollTop = 0; $('plan').focus({ preventScroll: true }); }
function showTrek(b) {
  const on = onTrek(), done = !!trek && st.on && tripOver(trek) && trek.days[trek.calls.length - 1] === st.day, open = trek && !tripOver(trek); body.classList.toggle('trek', on); $('trek').hidden = !on && !done;
  $('winterGo').hidden = !st.on || on || !!guide || daring(); $('days2').hidden = !st.on || on || !open && !nextDay(st.list, st.day); $('days2Name').textContent = open ? `Back to your trip: ${weekday(dayNow(trek))}` : 'Two days in a row'; if ($('trek').hidden) return;
  const [A, B] = trek.days.map(weekday), list = [], both = done && judgeBoth(trek), n = trek.calls.length; $('trekPic').hidden = !(done && n > 1); $('trekHead').textContent = done ? 'Two days, done' : `Day ${n + 1} of 2: ${n ? B : A}`; $('trekEnd').textContent = done ? 'Put it away' : 'End this trip';
  if (done) $('trekText').textContent = `${both.title}. ${both.text}`; else if (!n) $('trekText').textContent = `Two real days, ${A} and ${B}. Pick a run each day. What you notice on the climb, in a pit or on the way down goes into ${B}'s plan.${trek.notes.length ? ' So far:' : ''}`; else $('trekText').textContent = carryText(dayOf(trek.days[0]), b, st.runs[st.line].faces);
  if (!done) { list.push(...trek.notes); if (n && !list.some(q => q.aspect)) $('trekText').textContent += ` ${quietText(trek)}`; } $('trekSaw').hidden = !(n && list.length) || done; $('trekSaw').textContent = `What you noticed on ${A}`;
  $('trekNotes').replaceChildren(...list.map(q => { const li = document.createElement('li'); li.dataset.bad = warns(q); li.textContent = (q.line !== st.line ? `${st.lines.find(l => l.id === q.line)?.name || q.line}: ` : '') + noteText(q); return li; }));
}
function sweep() { drill = waits = tints = sight = shape = plot = rising = cold = lost = paper = weak = sunny = tale = eve = fault = pep = overdue = lift = moment = onAir = trio = map.stop = null; map.endTint(); }
function title() { duoStop(); liveStop(); bag = null; sweep(); undress(); ghost = null; pal = null; r.setGhost(null); sim = build(); body.classList.toggle('real', st.on); r.load(sim); setState('title'); brief(); showDaily(); showPath(); showFresh(); }
const span = a => (a[0] === a[1] ? `${a[0]}` : `${a[0]} to ${a[1]}`);
function skyLine(b, f) {
  const c = b.forecast, seen = b.windBy === 'balloon' ? `The dawn balloon measured wind from the ${f.windFrom} up high.` : `The game assumes loading from the ${f.windFrom}.`, w = b.windBy === 'forecast' ? `Wind from the ${f.windFrom}${b.windMph > 5 ? `, up to ${b.windMph} mph` : ', light'}.` : `Light wind forecast. ${seen}`;
  if (!c) return `No archived forecast for this morning. ${seen}`;
  const s = c.day?.[1] ? `${span(c.day)} in. of snow forecast today${c.night?.[1] ? `, ${span(c.night)} tonight` : ''}. ` : c.night?.[1] ? `Little snow forecast today, ${span(c.night)} in. tonight. ` : 'Little or no new snow in the forecast. ';
  return s + w;
}
const snowLine = b => `${Math.round(b.depth)} in. on the ground at the pass. ${Math.round(b.new72) < 1 ? 'Nothing new in three days.' : `${b.new24 >= 1 ? `${Math.round(b.new24)} in. new since yesterday` : 'Nothing new since yesterday'}, ${Math.round(b.new72)} in three days.`}${b.rain ? ' Rain on snow yesterday.' : ''}`;
const waterLine = b => (b.water >= 0.1 ? `${b.water.toFixed(1)} in. of water has landed in three days, as snow or rain.` : 'Next to no water has landed in three days.');
function showDawn(b) {
  const rows = dawn(b.obs); $('obs').hidden = !rows.length; const a = b.obs.air;
  $('obsHead').textContent = `Dawn readings${a?.[1] >= 8 ? `: ${a[1]} mph up high` : ''}`; $('obsText').replaceChildren(...rows.map(([n, t]) => { const p = document.createElement('p'), e = document.createElement('b'); e.textContent = n + ': '; p.append(e, t); return p; }));
}
function showForecast(b) {
  const c = b.forecast; $('nws').hidden = !c; if (!c) return;
  const at = new Date(c.issued + 'Z'); $('nwsHead').textContent = `Read the forecast issued at ${new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(at)}`;
  $('nwsText').replaceChildren(...[c.headline && ['', c.headline], ...c.periods].filter(Boolean).map(([n, t]) => { const p = document.createElement('p'); if (n) { const e = document.createElement('b'); e.textContent = n[0] + n.slice(1).toLowerCase() + '. '; p.append(e); } p.append(t); return p; }));
}
// The ten days before: a small chart, one tap for a day's numbers, and the days that matter
function showTen() {
  const list = tenDays(st.days, st.day), notes = daysThatMatter(list), box = document.createElement('div'); $('tend').hidden = !list.some(d => d.snow != null); $('tendHead').textContent = `The ten days before: ${headline(notes)}`; $('tendPic').innerHTML = chart(list, notes); $('tendSay').textContent = 'Tap a day for its numbers.'; $('tendGuess').textContent = GUESS;
  box.append(...list.map(d => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', dayText(d)); b.setAttribute('aria-pressed', false); b.onclick = () => { for (const q of box.children) q.setAttribute('aria-pressed', q === b); $('tendSay').textContent = dayText(d); }; return b; })); $('tendPic').append(box);
  $('tendNotes').replaceChildren(...(notes.length ? notes : [{ text: QUIET }]).map(n => { const li = document.createElement('li'), b = document.createElement('b'); if (n.head) { b.textContent = `${n.when}: ${n.head}. `; li.append(b); } li.append(n.text); return li; }));
}
// The run you picked: which way it faces, how steep it is, and how it sits with the day
function showRun(b, ask) {
  const l = st.lines.find(q => q.id === st.line), r = st.runs[st.line], w = weighText(b.danger, r, b.windFrom); $('runDial').innerHTML = dial(r.faces, ask ? null : b.windFrom, 96);
  $('runName').textContent = l.name; $('runFacts').textContent = `${r.max}° at its steepest, drops ${r.dropFt.toLocaleString()} ft. ${RATING[r.rating]} terrain, ${Math.round((1 - r.open) * 20) * 5}% timber.`;
  $('fitText').textContent = w.text; $('fitLump').innerHTML = lump(w.mood, 96); $('fit').dataset.fit = w.fit; $('pick').href = `map/index.html?day=${st.day}${at()}#${st.home(st.line)}/${st.line}`;
}
// When to drop in, on days with a choice
function when() {
  const { times, hour } = sim.t; $('when').hidden = !times.length; if (!times.length) return;
  // An hour set on the plan map, or by a link, that isn't one of the usual ones
  const all = sim.t.corn && times.every(([v]) => Math.abs(v - hour) > 0.13) ? [...times, [hour, clock(hour)]].sort((a, b) => a[0] - b[0]) : times; $('hour').replaceChildren(...all.map(([v, n]) => new Option(n, v))); $('hour').value = nearestTime(all, hour);
}
// Call the danger yourself: the estimate stays covered until you've made your own call. Only on days you have not already seen through
const calls = () => parseCalls(store.get('calls')); let guess = { day: '', level: 0, picks: [] };
let once = ''; const plainDay = () => st.on && !guide && !onTrek() && !past(), waiting = () => plainDay() && (store.get('call') === '1' || once === st.day || daring()) && !sim.t.dayInfo.danger.mine && !(st.day in calls()) && !log().some(e => e.day === st.day);
function showCall(b) {
  const ask = waiting(), r = plainDay() && calls()[st.day], on = store.get('call') === '1'; body.classList.toggle('calling', ask); $('ask').hidden = !ask; $('said').hidden = !r || b.danger.mine; $('callOn').hidden = on || ask || !plainDay() || !$('coach').hidden || b.danger.mine; $('callOff').hidden = !on; $('callOn').textContent = r ? 'Call another morning' : 'Make your own call first'; $('callSend').hidden = !r?.p; showDare(ask);
  if (r) { const s = callSaid(b, r); $('saidTitle').textContent = s.title; $('saidText').textContent = s.text; $('saidSide').textContent = s.side; $('said').dataset.d = Math.sign(r.d); } if (!ask) return ask;
  if (guess.day !== st.day) guess = { day: st.day, level: 0, picks: [] };
  const btn = (text, on, click, label) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = text; e.setAttribute('aria-pressed', on); if (label) e.setAttribute('aria-label', label); e.onclick = click; return e; }, redo = (box, i) => { showCall(b); $(box).querySelectorAll('button')[i]?.focus({ preventScroll: true }); };
  $('levels').replaceChildren(...RATINGS.slice(0, TOP).map((n, i) => { const e = btn(n, guess.level === i + 1, () => { guess.level = i + 1; redo('levels', i); }); e.dataset.level = i + 1; return e; }));
  $('rose').replaceChildren(...SIDES.map((n, i) => { const e = btn(n, guess.picks.includes(i), () => { guess.picks = guess.picks.includes(i) ? guess.picks.filter(p => p !== i) : [...guess.picks, i].slice(-MOST); redo('rose', i); }, `${COMPASS[i]}-facing`); e.dataset.at = n; return e; }));
  $('callGo').disabled = !guess.level || !guess.picks.length; return ask;
}
// Their call shows only once yours is in, or when there was nothing left to cover
function showDare(ask) {
  const on = daring(), bad = !!code && !dare && (refused ||= st.day) === st.day; $('dare').hidden = !(on && ask) && !bad; if (on && ask) { const h = hello(dare); $('dareTitle').textContent = h.title; $('dareText').textContent = h.text; } else if (bad) { $('dareTitle').textContent = 'That link is broken'; $('dareText').textContent = REFUSED; }
  $('duel').hidden = !on || ask; if (!on || ask) { $('duelCols').replaceChildren(); return; }
  const v = duel(read(st.days, st.day, 0, st.nws[st.day], st.obs[st.day]), calls()[st.day] || null, dare); $('duelTitle').textContent = v.title; $('duelText').textContent = v.text;
  $('duelCols').replaceChildren(...v.cols.map(c => { const d = document.createElement('div'), n = document.createElement('b'), l = document.createElement('span'), s = document.createElement('small'); n.textContent = c.name; l.textContent = c.level; l.dataset.level = RATINGS.indexOf(c.level) + 1; s.textContent = c.sides ? `${c.name === 'The game' ? 'Loaded' : 'Least trusted'}: ${c.sides}` : ''; d.append(n, l, s); return d; }));
}
async function sendDare(btn) {
  const c = calls()[st.day], u = new URL(location.href), was = btn.textContent, say = t => { btn.textContent = t; setTimeout(() => { btn.textContent = was; }, 2000); }; if (!c?.p) return; u.search = ''; u.hash = 'call=' + seal({ day: st.day, line: st.line, level: c.l, p: c.p, name: store.get('who') });
  try { if (navigator.share) await navigator.share({ title: 'Sidecountry', text: DARE, url: u.href }); else { await navigator.clipboard.writeText(`${DARE} ${u.href}`); say('Copied. Paste it to a friend'); } } catch (e) { if (e?.name !== 'AbortError') say('Could not share'); }
}
function makeCall(skip) { once = ''; store.set('calls', JSON.stringify(addCall(calls(), st.day, skip ? 0 : record(sim.t.dayInfo, guess.level, guess.picks)))); brief(); showPath(); const e = skip ? $('day') : $('said'); if (!skip) e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'center' }); }
// Turning it on moves you to a day you have not seen, because this one's answer is already on the screen
function callMode(on, one = false) {
  if (!one) store.set('call', on ? '1' : '0'); if (!on) { brief(); return; } const known = calls(), had = new Set(log().map(e => e.day)), left = st.list.filter(d => d !== st.day && !(d in known) && !had.has(d) && !+store.get('rating.' + d)); if (left.length) { st.day = left[Math.floor(Math.random() * left.length)]; st.hour = 0; rival = null; } once = one ? st.day : '';
  tab = 'day'; title(); $('title').scrollTop = 0; if (one) $('day').closest('section').scrollIntoView({ block: 'start' }); $('levels').querySelector('button')?.focus({ preventScroll: true });
}
// Your best on each drill, on its button
const drillKeys = [['blowGo', 'drill', way], ['eyeGo', 'steep', steep], ['tintsGo', 'paint', tinting], ['turnsGo', 'turns', turnback], ['stopsGo', 'stops', stops], ['laysGo', 'setskin', setskin], ['farGo', 'runout', runout], ['marksGo', 'marks', markup], ['weakGo', 'weak', weakday], ['ripeGo', 'ripe', ripe], ['talesGo', 'tales', stranger], ['nightGo', 'overnight', overnight], ['missGo', 'missed', skyMiss], ['talkGo', 'briefing', briefing], ['liftGo', 'car', carpark], ['countGo', 'heads', heads], ['radioGo', 'radio', radio], ['viewsGo', 'views', which], ['climbsGo', 'climbs', profiles], ['plotGo', 'sketch', sketch], ['sunGo', 'sunup', sunup], ['whereGo', 'where', me]];
// Why each answer went wrong, for the season log. Best scores alone don't say what to work on
const drillLog = () => misses.parse(store.get('misses')), learn = (k, v) => { store.set('misses', JSON.stringify(misses.add(drillLog(), k, v))); bag?.says.push(mixed.mark(k, v)); };
// On a phone the drills fold up under their three headings, and the one worth doing next stays out. Open ones stay open until you leave the page
const pocket = matchMedia('(max-width:639px)'), openDrills = new Set();
function foldDrills() {
  const on = pocket.matches && window.__fold !== false; $('drills').toggleAttribute('data-folds', on);
  for (const h of $('drills').querySelectorAll('h4')) {
    const name = h.dataset.name ||= h.textContent, group = []; for (let e = h.nextElementSibling; e && e.tagName !== 'H4'; e = e.nextElementSibling) group.push(e); const open = openDrills.has(name), show = () => { for (const e of group) e.toggleAttribute('data-shut', on && !openDrills.has(name)); }; show(); if (!on) { h.textContent = name; continue; }
    const b = made('button', name); b.type = 'button'; b.append(made('span', `${group.length} drills`)); b.setAttribute('aria-expanded', open); b.onclick = () => { openDrills.has(name) ? openDrills.delete(name) : openDrills.add(name); b.setAttribute('aria-expanded', openDrills.has(name)); show(); audio.blip(openDrills.has(name) ? 560 : 420); }; h.replaceChildren(b);
  }
}
pocket.addEventListener('change', foldDrills);
function showDrills() { const m = misses.tally(drillLog()); $('drillsSay').textContent = `A couple of minutes each.${m && !m.early ? ` Worth doing next: ${m.nextName}` : ''}`; for (const [id, key] of drillKeys) $(id).toggleAttribute('data-next', !!m && !m.early && m.next === key); for (const [id, key, m] of drillKeys) { const t = m.tallyText(m.parse(store.get(key))).match(/: (.+? out of \d+)/); $(id + 'Best').textContent = t ? `Best: ${t[1]}` : ''; } $('mixGoBest').textContent = mixed.tallyText(mixed.parse(store.get('mixed'))); foldDrills(); showTabs(); }
// Two halves of the start screen: Ski a day and Practice. The drill worth doing next shows on both. Someone new only sees the first until there is a day or a drill behind them. In the browser tests everything shows at once
let tab = params.get('tab') === 'practice' ? 'practice' : 'day'; const asked = tab;
function showTabs() {
  const can = window.__fold !== false && st.on && !guide && !onTrek() && !daring() && !waiting(), old = asked === 'practice' || log().length || runs().length || drillKeys.some(([, key]) => store.get(key)) || store.get('mixed') || store.get('misses'), on = can && !!old, now = on ? tab : 'day', next = !!$('drills').querySelector('[data-next]');
  $('tabs').hidden = !on; if (window.__fold === false) delete $('title').dataset.tab; else $('title').dataset.tab = now; $('title').toggleAttribute('data-next', next); $('tabDay').setAttribute('aria-pressed', now === 'day'); $('tabDrills').setAttribute('aria-pressed', now !== 'day'); $('drillsHead').textContent = now === 'day' && window.__fold !== false ? 'A drill worth doing next' : 'Quick drills';
}
function openTab(k) { if (tab === k) return; tab = k; showTabs(); $('title').scrollTop = 0; audio.blip(k === 'day' ? 420 : 560); }
function brief() {
  showDrills();
  const f = sim.t.forecast();
  if (st.on) {
    const b = sim.t.dayInfo, i = st.list.indexOf(st.day);
    $('day').textContent = nice(st.day); $('dayPrev').disabled = i <= 0; $('dayNext').disabled = i >= st.list.length - 1;
    $('danger').textContent = f.danger.name; $('danger').dataset.level = f.danger.level;
    $('rateNote').textContent = b.danger.mine ? 'the rating you entered' : 'game estimate, not a real forecast'; $('mine').value = store.get('rating.' + st.day) || '0';
    $('snow').textContent = snowLine(b);
    $('wind').textContent = skyLine(b, f); const [head, said] = weatherText(sim.t.weather, sim.t.corn), e = document.createElement('b'); e.textContent = head + '. '; $('look').replaceChildren(e, said); $('look').dataset.kind = sim.t.corn ? 'corn' : sim.t.weather.kind; when();
    showForecast(b); showDawn(b); showTen(); showTrek(b); const ask = showCall(b);
    $('advice').textContent = `Yesterday ran ${b.lo}° to ${b.hi}°. ${ask ? waterLine(b) : f.danger.level > 1 ? `Expect slab on steep ${f.faces}-facing slopes.` : `Mostly settled. Old slab may linger on ${f.faces}-facing slopes.`}`;
    showRun(b, ask);
    $('modeName').textContent = 'Practice mountain'; $('modeSay').textContent = 'A made-up hill with jumps. Just ski.'; $('new').textContent = 'Random day'; const cur = st.lines.find(l => l.id === st.line); $('note').textContent = `${cur.note}${cur.estimated ? ` Trees on ${Math.round((1 - cur.cover) * 100)}% of the map are estimated from a photo.` : ''}`;
    const best = store.get('best.' + place()); $('best').textContent = best ? `Your best here: ${(+best).toLocaleString()}` : ''; history.replaceState(null, '', daring() ? `${location.pathname}#call=${code}` : location.pathname + link()); return;
  }
  body.classList.remove('trek', 'calling'); $('ask').hidden = $('said').hidden = $('callOn').hidden = true; $('trek').hidden = $('days2').hidden = $('winterGo').hidden = true; $('snow').textContent = $('note').textContent = $('look').textContent = ''; $('nws').hidden = $('obs').hidden = $('tend').hidden = true;
  $('day').textContent = seed === today() ? 'Practice mountain' : `Practice mountain ${seed}`;
  $('danger').textContent = f.danger.name; $('danger').dataset.level = f.danger.level;
  $('wind').textContent = `Wind from the ${f.windFrom}`; $('kind').value = kind; $('kindNote').textContent = KINDS[kind].note;
  $('modeName').textContent = 'Back to Stevens Pass'; $('modeSay').textContent = 'Real terrain on real past days.'; $('new').textContent = 'New mountain'; $('advice').textContent = `Slab is building on slopes that drop to your ${f.loadedSide}. Slopes that drop to your ${f.loadedSide === 'left' ? 'right' : 'left'} are scoured and safer.`;
  const b = store.get('best.' + place()); $('best').textContent = b ? `Your best here: ${(+b).toLocaleString()}` : '';
}
// You drop in under the sun you climbed up to. Only the light: on corn days the hour was yours already. The run keeps the hour as `lit`, so a replay or a race looks like the day did
function lightAt(t, h) { if (!h || !t.real || t.hour) return; const { day } = t.dayInfo; t.lit = h; t.sun = sunOn(day, h, t.azimuth); t.lamp = h > sunset(day) - 0.4 || h < sunrise(day) + 0.4; }
function arrive() { if (rival) lightAt(sim.t, rival.lit); else if (climb?.ended === 'top' && st.on) lightAt(sim.t, climb.dropAt); }
function drop() {
  audio.start(); undress(); sim = build(climb?.late && climb.plannedHour && sim?.t.corn ? climb.plannedHour + climb.late / 60 : st.hour); rec = new Recorder(); saved = null; ghost = rival ? new Replay(sim.t, rival) : null; r.setGhost(ghost, rival?.look); if (map.plan && map.seed === sim.t.seed) sim.setPlan(map.plan); sim.setSpots(safeSpots(sim.t)); const stops = !rival && map.seed === sim.t.seed && sim.t.real ? meet.fits(map.plan, map.meets) : []; if (stops.length) sim.meets = new meet.Relay(stops); if (!rival && !guide && map.seed === sim.t.seed && map.bearings?.length) { sim.nav = new bearing.Nav(sim.t, map.bearings); sim.sure = new refix.Sure(sim.t, sim.p); needleTape(); } if (climb) climb.extra = 0; arrive(); r.load(sim); sim.setGear(gear(look)); if (rival) guideEnd(); else if (guide) guide.step = 'ski'; pal = !rival && !alone() ? new Partner(sim) : null; if (pal) { r.setGhost(pal, mateLook(), true); if (slim()) pal.beside = 1.3; $('bWait').textContent = `${mateName()}, wait here`; } lensLock = false; setState('play'); toast(sim.nav ? 'Turn until the yellow arrow meets the red line.' : coarse ? 'Hold a side to turn. Link your turns.' : 'Arrow keys to turn. Link your turns.', 'info', 3200);
  const c = ready?.go && pal && !rival ? ready : null; ready = c; if (c) c.go = false;
  if (sim.meets) sim.meets.start(pal); if (c) c.check.start(pal, sim.meets);
  if (c?.check.stops && !c.check.has('first')) toast(`${mateName()}: "Oh, are we going?"`, 'info', 3200); else if (sim.meets) { toast(pal ? `${mateName()}: "I'll watch from here. Stop at the blue flag."` : 'Your stops are the blue flags.', 'info', 3200); } else if (st.on && !rival && map.meets.length && map.seed === sim.t.seed) toast('Your planned stops were for another line.', 'info', 3200);
}
// The planned stops, one after the other. Robin waits until you are at the next one
function relay(dt) {
  const m = sim.meets, e = m.step(sim, pal, dt); if (!e) return; if (e === 'stop' || e === 'call') { r.markStops(m.list); audio.blip(780); navigator.vibrate?.(30); }
  if (e === 'call') { if (pal.solo > (m.paid || 0)) { m.paid = pal.solo; sim.score += SOLO; toast(`${mateName()}: "Nice spot. Coming down!"  +${SOLO}`, 'good', 2400); } else toast(`${mateName()}: "Coming down!"`, 'good', 2000); }
  if (e === 'unsure') toast(`${mateName()}: "Is that a wave? Hang on..."`, 'info', 2800);
  if (e === 'stop') toast(live ? `Stop made. Signal ${live.name || 'your friend'} when it looks clear.` : pal ? 'You stopped where you planned' : 'Stop made. Look again before you go.', 'good', 2200); if (e === 'hold') toast(`${mateName()}: "I'll watch. Go when you're ready."`, 'info', 2400); if (e === 'past') toast('You skied past a stop. Look for the next flag.', 'bad', 2600); if (e === 'last') toast(pal ? `You skied past a stop. ${mateName()} is on the way.` : 'You skied past a stop', 'bad', 2600);
}
// The ride back up. A quick one gives your next run a head start
function bump() { audio.start(); undress(); ghost = rival = pal = rec = saved = null; r.setGhost(null); r.makeSkier({ ...look, sled: true }); dressed = false; sim = new Sled(bumpHill(seed, kind)); r.load(sim); lensLock = false; setState('play'); toast(coarse ? 'Hold a side to steer. Go around the trees.' : 'Arrow keys to steer. Go around the trees.', 'info', 3200); }
function bumped() { const s = sim, n = bumpBonus(s.time); climb = null; drop(); sim.score = sim.bank = n; toast(n ? `Up in ${s.time.toFixed(0)} s. +${n} to start` : 'Up you go. Quicker next time for a head start', n ? 'good' : 'info', 3200); }
const map = new PlanMap(); let mapFrom = 'title', climb = null;
function openMap() {
  if (duo || live || sim?.sled || sim?.replay || !['title', 'play', 'pause', 'over'].includes(state) || state === 'title' && waiting()) return;
  mapFrom = state === 'play' ? 'pause' : state; if (mapFrom !== 'pause') unsettle(); setState('map'); map.flags = sim.t.old && trek ? trek.notes : []; const old = past()?.look || null; lastWord();
  map.open(sim.t, mapFrom === 'pause' ? { x: sim.p.x, z: sim.p.z, heading: sim.heading, trail: sim.trail, ...(sim.nav && { ft: sim.nav.ft, leg: sim.nav.at, legs: sim.nav.legs, ask: refix.canAsk(sim) ? { p: { x: sim.p.x, z: sim.p.z }, sure: sim.sure.at, ft: bearing.altitude(sim.t, sim.p) } : null }) } : null, old, !!sim.nav); $('mapEnd').focus({ preventScroll: true });
}
// Stopped in the cloud: say where you are on the map and get new bearings from there, or climb back to the last place you were sure of. Whether you had it right waits for the end of the day
function newLegs(list, next) { const v = sim.nav; v.past = [...(v.past || []), { legs: v.legs, from: v.past?.at(-1)?.next || 0, to: v.end ?? sim.trail.length, next }]; v.legs = list; v.at = 0; v.end = null; v.step(sim.p, sim.heading, 0); toast(bearing.turnText(v.leg), 'info', 3200); }
function placed() { const f = map.fix; if (!f?.at) return; const v = sim.nav; (v.fixes ||= []).push({ back: false, right: f.at.me, off: Math.hypot(f.at.x - sim.p.x, f.at.z - sim.p.z) }); map.fix = null; closeMap(true); newLegs(f.legs, sim.trail.length); }
function goBackUp() {
  const f = map.fix; if (!f) return; const v = sim.nav, at = f.sure, mins = refix.minutes(sim.t, sim.p, at); (v.fixes ||= []).push({ back: true, mins }); if (climb) climb.extra = (climb.extra || 0) + mins; v.end = sim.trail.length; refix.goBack(sim, rec, at); pal?.regroup(sim.p, sim.heading); r.first = true; r.trackLast = null; map.fix = null; closeMap(true);
  newLegs(at.top ? bearing.legs(sim.t, map.pts) : refix.again(sim.t, map.pts, at), sim.trail.length); sim.sure.at.i = sim.trail.length - 1;
}
// Second look: a day from the log that went badly, opened on the map with the line you took
let again = null, missed = null; const past = () => (st.on && again?.line === st.line && again.day === st.day ? again : null);
const canLook = e => e.good === false && st.list.includes(e.day) && st.lines.some(l => l.id === e.line);
// Days logged before lines were kept may still have their run saved
function lineOf(e) { if (e.way || e.up) return e; const q = runs().find(k => k.line === e.line && k.day === e.day), u = q && unpack(pack(q)); if (!u) return e; const s = u.pts[u.ev.find(k => k[1] === 2)?.[0]]; return { ...e, hour: u.hour || 0, way: flat(u.pts), slid: s ? [s.x, s.z] : null }; }
async function secondLook(e, from) {
  try { await st.fetch(e.line); } catch { $('logSum').textContent = 'That day did not load. Try again.'; return; } if (state !== from) return;
  const o = lineOf(e); rival = null; st.on = true; st.line = e.line; st.day = e.day; st.hour = Number.isFinite(o.hour) ? o.hour : 0; again = o; title(); o.look = lookBack(sim.t, o); openMap();
}
// Talk before you drop: four taps at the top with Robin, the first time you ski a run on a day. `go` is true from the talk until you drop in
let ready = null;
function dropIn() {
  if (window.__check === false || !st.on || guide || rival || past() || along() || store.get('partner') === '0' || !map.plan || !map.carried || log().some(e => e.day === st.day && e.line === st.line)) { drop(); return; }
  ready = { check: new topcheck.TopCheck(sim.t.seed, map.stops.length), go: false }; if (document.body.dataset.state !== 'map') { setState('map'); map.paint(); } map.climbing = { pos: { x: 0, z: 6 } }; map.setMode('look'); $('mapBox').scrollTop = 0;
  $('checkFace').innerHTML = FACE; $('checkSay').textContent = 'Before we drop, four quick things.'; $('checkPic').innerHTML = ''; $('checkRows').replaceChildren(...topcheck.ROWS.map(([k, name]) => { const b = made('button', name); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', false); b.onclick = () => checkTap(k, b); return b; })); $('checkGo').textContent = 'Skip the talk'; $('checkGo').classList.remove('main'); $('check').hidden = false; $('checkRows').firstChild.focus({ preventScroll: true });
}
function checkTap(k, b) {
  const c = ready.check, had = c.has(k); $('checkSay').textContent = `"${c.tap(k)}"`; $('checkPic').innerHTML = k === 'wave' ? topcheck.picture() : ''; b.setAttribute('aria-pressed', true); if (!had) audio.blip(520 + c.have.length * 70);
  $('checkGo').textContent = c.done ? 'Drop in' : 'Skip the rest'; $('checkGo').classList.toggle('main', c.done); (c.done && !had ? $('checkGo') : b).focus({ preventScroll: true });
}
function checkDone() { if (!ready || $('check').hidden) return; $('check').hidden = true; map.climbing = null; ready.go = true; drop(); }
// Robin has an opinion: now and then your partner wants another line before you set off. One answer per run and day
let chat = null; const pushy = () => st.on && !guide && !rival && !past() && !along() && store.get('partner') !== '0' && mapFrom !== 'pause';
function unsettle() { $('talk').hidden = true; if (chat?.kept && map.seed === chat.seed) map.pts = chat.kept; if (look2?.kept && map.seed === look2.seed && !chat?.kept) map.pts = look2.kept; chat = look2 = null; }
function askRobin() {
  if (!pushy() || chat || !map.plan || !analyse(sim.t, map.plan).complete || log().some(e => e.day === st.day && e.line === st.line)) return false;
  const o = opinion(sim.t, map.plan, { last: onTrek() && trek.calls.length === 1, always: !!window.__robin }); if (!o) return false; chat = { o, seed: sim.t.seed, place: place(), talked: false, yes: null };
  $('talkFace').innerHTML = FACE; $('talkText').textContent = PULLS[o.pull].ask; $('talkOver').hidden = false; $('talk').hidden = false; map.ask(o.line); $('talk').scrollIntoView({ block: 'start' }); const s = o.worst || o.line[Math.floor(o.line.length / 2)]; $('mapBox').scrollTop = Math.max(0, s.z * map.k - $('mapBox').clientHeight * 0.5); $('talkOver').focus({ preventScroll: true }); return true;
}
function talkOver() { chat.talked = true; $('talkText').textContent = talkText(sim.t, chat.o); $('talkOver').hidden = true; $('talk').scrollIntoView({ block: 'start' }); $('talkNo').focus({ preventScroll: true }); }
function settle(yes) { chat.yes = yes; $('talk').hidden = true; map.idea = null; if (yes) { chat.kept = map.pts; map.pts = chat.o.line; } map.draw(); closeMap(quick ? 'quick' : true); }
// Plan B: one last look at the top, with what the climb showed you
let look2 = null;
function lastLook(up) {
  look2 = { ...weighUp(sim.t, map.plan, map.backup), saw: signs(up.met).length > 0, place: place(), pick: null }; map.climbing = { pos: up.samples[up.samples.length - 1] }; map.draw(); $('mapBox').scrollTop = 0; $('spot').textContent = '';
  $('topText').textContent = topText(up.met); $('top').hidden = false; $('topA').focus({ preventScroll: true });
}
function choose(pick) {
  look2.pick = pick; $('top').hidden = true; map.climbing = null; if (pick === 'down') { endDay('turned'); return; } if (pick === 'b') { const alt = map.alt; look2.kept = map.pts; look2.seed = sim.t.seed; map.pts = alt; if (chat) { chat.done = true; } } dropIn();
}
function judgeTop(how) {
  const c = look2 && !look2.done && look2.pick && look2.place === place() && !rival ? look2 : null, w = c && planText(c, how); $('last').hidden = !w; if (c) c.done = true; if (!w) return; $('last').dataset.good = w.good; $('lastTitle').textContent = w.title; $('lastText').textContent = w.text;
}
// The end of the day looks at who made the call, once
function judgeChat(how, entry) {
  const c = chat && !chat.done && chat.yes != null && chat.place === place() && !rival ? chat : null, w = c && callText(c.o, { ...c, how }); $('who2').hidden = !w; if (c) { c.done = true; entry.robin = logText(c); } if (!w) return;
  $('who2').dataset.good = w.good; $('who2Title').textContent = w.title; $('who2Text').textContent = w.text;
}
function closeMap(go) {
  if (state !== 'map' || map.climbing) return; if (map.stop?.pact) { liveHome(); return; } if (map.stop || map.tint) { title(); return; } if (map.site) { map.closeSite(); return; } if (map.fix) { $('fixNo').click(); return; } if (map.what) { map.closeWhat(); return; } if (map.side) { map.closeKeep(); return; } if (map.sky) { map.closeSky(); return; } if (map.over) { map.closeAbove(); return; } if (map.idea) { if (go) return; map.idea = null; unsettle(); map.draw(); return; } if (go && askRobin()) { quick = go === 'quick'; return; }
  if (go && mapFrom !== 'pause' && map.upDone) { audio.start(); const done = (how, up) => { climb = up; up.day ||= outing(map.lastClimb); up.word = map.note; up.kit = map.lastClimb.kit; up.told = map.lastClimb.told; up.guess = map.guessing && map.guess?.seed === map.seed && map.guess.said ? map.guess : null; up.miles = sim.t.meta.walk || 0; up.friend = along(); up.leads = map.lastClimb.leads; if (how === 'top' && !guide && !rival && map.plan && map.backup) lastLook(up); else if (how === 'top') dropIn(); else endDay(how); }; if (go === 'quick') map.climb(done); else hikeUp(done); return; }
  climb = null; if (mapFrom === 'pause') { if (go && sim?.over && !duo && !sim.replay && !sim.sled) ended(); else setState(go ? 'play' : 'pause'); } else if (go) dropIn(); else setState(mapFrom); }
// The climb in 3D. The same climb the map walks, seen from behind the skier or through their eyes. You can hand it to the map at any point
let quick = false, hiker = null, mate = null, hikeDone = null, day3 = null; const sunNow = c => sunOn(sim.t.dayInfo.day, c.hour, sim.t.azimuth);
function hikeUp(done) {
  undress(); r.setGhost(null); hikeDone = done; const c = map.newClimb(), h = hiker = new Hiker(c); h.skin = map.skin; h.first = store.get('climbView') === 'first'; h.pace = Math.max(0, Math.min(PACES.length - 1, +(store.get('climbPace') ?? 1) || 0)); map.pick = null; day3 = outing(c); sim.t.lamp = c.from < day3.rise + 0.4 || day3.top > day3.set - 0.4; r.load(h); mate = map.partner() && !guide ? new trail.Mate(h, slim() ? 1.35 : 2) : null; r.setGhost(mate, mateLook(), true); if (c.leads) c.leads.auto = !!guide; r.setSun(sunNow(c)); r.stream(true); $('white').className = ''; $('hikeAsk').hidden = true; $('hikeAsk').dataset.kind = ''; setState('hike'); hikeHud(); changeOver('car', () => { day3 = outing(c); h.shown = 0; $('hikeSay').textContent = START(sim.t, c) + (along() ? ` ${mateName()}: "Right behind you."` : ''); hikeSayFor = 5; h.going = true; $('hGo').focus({ preventScroll: true }); });
}
// Skins on at the car, skins off at the top. Fumbles cost minutes on the clock
let over2 = null;
function changeOver(where, then) { const c = hiker.climb; hiker.going = false; over2 = { c: new Change(where, sim.t.seed + (where === 'top' ? 7 : 0)), then, where }; $('hikeSay').textContent = ''; $('changeTitle').textContent = SAY[where][0]; $('changeSay').textContent = SAY[where][1]; $('changeSkip').textContent = `Skip it, ${USUAL[where]} min`; delete $('change').dataset.ok; c.gear[where] = 0; $('change').hidden = false; showChange(); $('changeTiles').querySelector('button').focus({ preventScroll: true }); }
function showChange() {
  const { c, where } = over2; $('changePic').innerHTML = gearPicture(c); hiker.climb.gear[where] = c.minutes; $('changeTiles').hidden = c.finished; $('changeSkip').hidden = c.finished; $('changeGo').hidden = !c.finished; $('changeGo').textContent = where === 'car' ? 'Start walking' : 'Ready'; if (c.finished) $('changeSay').textContent = `${$('changeSay').textContent} ${c.said}`;
  $('changeTiles').replaceChildren(...c.tiles.map(q => { const b = document.createElement('button'), on = c.done.includes(q.id); b.type = 'button'; b.dataset.step = q.id; b.textContent = q.name; b.disabled = on; b.onclick = () => { const a = c.press(q.id); if (!a) return; audio.thump(a.ok ? 190 : 70, a.ok ? 0.08 : 0.3, a.ok ? 0.35 : 0.6); if (!a.ok) navigator.vibrate?.(60); $('change').dataset.ok = a.ok; $('changeSay').textContent = a.text; showChange(); (c.finished ? $('changeGo') : $('changeTiles').querySelector(a.ok ? 'button:not(:disabled)' : `[data-step=${q.id}]`)).focus({ preventScroll: true }); }; return b; })); hikeHud();
}
function changeDone(skip) { const o = over2; if (!o) return; over2 = null; $('change').hidden = true; hiker.climb.changed(o.where, skip ? USUAL[o.where] : o.c.minutes, skip ? 0 : o.c.slips); hikeHud(); o.then(); }
let hikeSayFor = 0;
// Tap the snow on the climb and hear what the wind did there. With no point given, the patch just ahead of where you look
function snowRead(at) {
  const h = hiker; if (state !== 'hike' || over2 || h.climb.over) return; const a = h.view + h.look.yaw - 0.55, q = at ? r.pick(at[0], at[1]) : { x: h.p.x + Math.sin(a) * 4, z: h.p.z + Math.cos(a) * 4 }; if (!q) return;
  r.point(q); const small = made('small', "Drawn by the game from the day's wind."); $('hikeSay').replaceChildren(readSnow(h.t, q.x, q.z).text, small); hikeSayFor = 11;
}
function hikeAsk(e, kind) { $('hikeAsk').hidden = false; $('hikeAsk').dataset.kind = kind; $('hikeAskText').textContent = kind === 'back' ? 'Turn around here and call it a day?' : e.text; $('hikeMade').hidden = kind === 'back' || !!e.clock; $('hOn').textContent = kind === 'sign' && e.cross ? 'Cross it' : 'Keep going'; $('hBack').focus({ preventScroll: true }); hikeHud(); }
function hikeAnswer(go) {
  const h = hiker, kind = $('hikeAsk').dataset.kind; if ($('hikeAsk').hidden) return; $('hikeAsk').hidden = true; $('hikeSay').textContent = ''; if (kind === 'sign') h.climb.answer(go); else if (!go) h.climb.back(); h.going = go; if (go) { $('hGo').focus({ preventScroll: true }); hikeHud(); }
}
function hikeMain() { const h = hiker; if (state !== 'hike' || over2 || !$('hikeAsk').hidden || h.climb.over) return; if (h.tap()) { audio.thump(150, 0.09, 0.3); hikeHud(); return; } h.going = !h.going; h.rush = false; hikeHud(); }
function hikeMap() { if (state !== 'hike' || over2 || hiker.climb.over) return; const c = hiker.climb; mate = null; r.setGhost(null); setState('map'); map.paint(); map.climb(hikeDone, c); }
// Change places with Robin when there is trail to break
function hikeSwap() { const h = hiker, q = h?.climb.leads; if (state !== 'hike' || over2 || !q || q.auto || !$('hikeAsk').hidden || h.turning || h.climb.over) return; h.swap(); audio.thump(130, 0.09, 0.3); $('hikeSay').textContent = trail.swapped(q, NAME); hikeSayFor = 4; hikeHud(); }
function hikeHud() {
  const h = hiker, c = h.climb, k = h.turning, busy = !$('hikeAsk').hidden || !!over2 || !!c.over || c.fate != null && !!h.ended, put = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
  const hour = over2?.where === 'top' || c.over === 'top' ? c.dropAt : c.hour, now = Math.round(hour * 30) / 30; put('hikeTime', clock(hour)); put('hikeFt', `${c.ft(h.who).toLocaleString()} ft`); if (h.shown !== now) { h.shown = now; if (c.leads) day3 = outing(c); $('hikeBar').innerHTML = bar(day3, now); $('hikeLate').hidden = !late(day3); } put('hikeAhead', aheadText(day3)); put('hikeLeft', leftText(day3, hour)); $('hSkip').hidden = !!k || h.rush; const q = c.leads && !c.leads.auto ? c.leads : null; $('hikeLegs').hidden = !q && !c.broken; $('hSwap').hidden = !q || !!k; if (c.broken) { put('hikeLegs', `On the old track${q && q.legs !== 'fresh' ? `, ${q.front === 'you' ? '' : `${NAME} has `}${q.legs} legs` : ''}`); $('hikeLegs').dataset.legs = ''; $('hSwap').dataset.due = false; } else if (q) { put('hikeLegs', trail.legsText(q, NAME)); $('hikeLegs').dataset.legs = q.legs; $('hSwap').dataset.due = q.heavy; } $('hikeActs').hidden = busy; put('hGo', k ? h.swing ? 'Bring the other' : 'Kick turn' : h.going ? 'Stop' : 'Walk'); $('hGo').disabled = !!k && h.swing?.taps > 1; put('hPace', `Pace: ${PACES[h.pace][0].toLowerCase()}`); $('hPace').hidden = !!k; $('hTurn').hidden = h.going && !k; put('hView', h.first ? 'From behind' : 'First person'); $('hView').setAttribute('aria-pressed', h.first); $('hMap').hidden = busy;
}
function hikeTick(dt) {
  const h = hiker, turn = (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0) - (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0); if (turn) hikeTurn(turn * dt * 1.5, 0); h.held = !!turn || h.drag; if ($('hikeAsk').hidden || h.climb.ask) { h.update(dt); mate?.update(dt); } if (hikeSayFor > 0 && (hikeSayFor -= dt) <= 0) $('hikeSay').textContent = ''; if (r.ring?.visible && !$('hikeSay').querySelector('small')) r.point();
  for (const e of h.ev.splice(0)) {
    if (e.type === 'sign') { const s = signText(e.e); if (s === 'cracks') r.crack(h); if (s) { audio.thump(s === 'cracks' ? 52 : 74, s === 'cracks' ? 0.9 : 0.5, s === 'cracks' ? 1 : 0.6); r.shake = s === 'cracks' ? 0.6 : 0.25; navigator.vibrate?.(s === 'cracks' ? 120 : 50); } hikeAsk(e.e, 'sign'); }
    if (e.type === 'heavy') { $('hikeSay').textContent = trail.say(h.climb.leads, NAME); hikeSayFor = 7; if (!h.going) $('hSwap').focus({ preventScroll: true }); }
    if (e.type === 'turn') { $('hikeSay').textContent = 'Kick turn. Tap to swing one ski round, then the other.'; hikeSayFor = 6; } if (e.type === 'kicked') { hikeSayFor = 0.01; r.crack(null); }
    if (e.type === 'over') { const how = e.how; if (how === 'top') { changeOver('top', () => hikeEnd('top')); return; } if (how !== 'caught') { hikeEnd(how); return; } mate = null; r.setGhost(null); audio.thump(40, 1.6, 1); r.shake = calm ? 0 : 1; $('white').className = 'on'; hikeHud(); setTimeout(() => { if (hiker === h && state === 'hike') hikeEnd(how); }, 1500); }
  }
  const say = h.climb.packSay?.[0]; if (state === 'hike' && say && $('hikeAsk').hidden && !h.turning && h.climb.lead.i >= say.at * h.climb.last) { h.climb.packSay.shift(); $('hikeSay').textContent = say.text; hikeSayFor = 6; }
  const back = h.climb.recall; if (state === 'hike' && back && $('hikeAsk').hidden && !h.turning && h.climb.fate == null && h.climb.lead.i >= back.at) { h.climb.recall = null; $('hikeSay').textContent = `${NAME}: "${back.text(h.climb)}"`; hikeSayFor = 8; }
  if (state === 'hike') r.setSun(sunNow(h.climb)); hikeHud();
}
// Skip to the next decision. With reduced motion it is a cut, not a rush
function hikeSkip() { const h = hiker; if (state !== 'hike' || over2 || !$('hikeAsk').hidden || !h.skip()) return; $('hikeSay').textContent = ''; if (calm) { const q = h.climb.leads; h.climb.walk(q && !q.auto && !q.heavy ? q.left / trail.STEP + 1e-6 : 1e9, h.who); mate?.place(); h.put(h.i); h.heading = h.climb.way(h.i); h.view = h.climb.way(h.i, 2, 6); r.first = true; r.setSun(sunNow(h.climb)); r.stream(true); } $('hGo').focus({ preventScroll: true }); hikeHud(); }
function hikeEnd(how) { const c = hiker.climb, done = hikeDone; mate = null; r.setGhost(null); if (how === 'top' && map.plan && map.backup) { setState('map'); map.paint(); } else state = 'map'; done(how, c.result); $('white').className = ''; }
function hikeTurn(yaw, tilt) { const l = hiker.look; l.yaw = Math.max(-2.9, Math.min(2.9, l.yaw + yaw)); l.tilt = Math.max(-0.6, Math.min(0.7, l.tilt + tilt)); }
// Which way did it blow? Five slopes with the wind covered. Look around, read the marks, point into the wind, then say which side it loaded
let drill = null; const windyDay = d => { const b = plainRead(d), w = weather(b); return way.fair(b, w, !!dropTimes(b, w).corn) ? b : null; };
function openDrill() {
  const now = todays()?.day, had = calls(), set = way.deal(st.list.filter(d => d !== now), windyDay, st.lines.map(l => l.id), Math.random, d => d in had); if (!set) return;
  audio.start(); undress(); r.setGhost(null); drill = { set: one(set), at: -1, says: [], step: 'wait', s: null }; setState('drill'); drillNext();
}
const drillText = (text, small = '') => $('drSay').replaceChildren(text, ...(small ? [made('small', small)] : []));
async function drillNext() {
  const q = drill, i = ++q.at, { line, day } = q.set[i]; q.step = 'wait'; r.point(); drillText('Off to the next slope.'); showDrill();
  try { await st.fetch(line); } catch { if (drill === q) { q.at--; q.step = 'lost'; drillText('That slope did not load.'); showDrill(); } return; } await new Promise(f => setTimeout(f, 40)); if (drill !== q || state !== 'drill') return;
  const b = plainRead(day), t = new RealTerrain(st.lines.find(l => l.id === line), st.grids[line], b, st.trees[line]); t.sun = way.light(sunOn(day, 11, t.azimuth)); const at = way.stand(t); if (!at) { q.set[i] = { line: st.lines[(st.lines.findIndex(l => l.id === line) + 1) % st.lines.length].id, day }; q.at--; drillNext(); return; }
  q.b = b; q.from = null; q.s = new way.Stander(t, at); r.load(q.s); q.step = 'look'; drillText(i ? 'Which way did it blow here?' : `${coarse ? 'Drag' : 'Drag, or use the arrow keys,'} to look around. Tap the snow to read it. When you know where the wind came from, face it.`); showDrill(); $('drGo').focus({ preventScroll: true });
}
function drillRead(at) {
  const q = drill; if (state !== 'drill' || !q.s || q.step !== 'look') return; const s = q.s, a = s.view + s.look.yaw, p = at ? r.pick(at[0], at[1], 45) : { x: s.p.x + Math.sin(a) * 5, z: s.p.z + Math.cos(a) * 5 }; if (!p) return;
  r.point(p); drillText(way.clue(s.t, p.x, p.z).text, 'Drawn by the game from the day\'s wind.');
}
function drillTurn(yaw, tilt) { if (drill?.s) drill.s.turn(yaw, tilt); }
function drillPoint() { const q = drill; if (q.step === 'lost') { (q.eye ? eyeNext : drillNext)(); return; } if (q.step !== 'look') return; q.from = q.s.facing; q.step = 'side'; r.point(); drillText(''); showDrill(); $('drRose').querySelector('button').focus({ preventScroll: true }); }
function drillSide(i) {
  const q = drill, v = way.judge(q.b, q.from, i); q.side = i; q.says.push(v); learn('drill', v); q.step = 'said'; store.set('calls', JSON.stringify(addCall(calls(), q.b.day, 0)));   // the wind is out now, so the game never asks for your own call on this one
  if (q.says.length === q.set.length) setDone('drill', JSON.stringify(way.add(way.parse(store.get('drill')), way.endSay(q.says).sum))); showDrill(); $('drNext').focus({ preventScroll: true });
}
function showDrill() {
  if (drill.eye) { showEye(); return; } $('drill').dataset.kind = ''; $('drill').setAttribute('aria-label', 'Which way did it blow?'); $('drGuess').hidden = true;
  const q = drill, { step } = q, last = q.says.length === q.set.length; $('drRound').textContent = step === 'end' ? 'Five slopes, done' : roundSay(`Slope ${q.at + 1} of ${q.set.length}`); $('drWhere').textContent = step === 'end' ? '' : st.lines.find(l => l.id === q.set[Math.max(0, q.at)].line).name; $('drActs').hidden = step !== 'look' && step !== 'lost'; $('drRead').hidden = step === 'lost'; $('drStrip').hidden = step === 'wait' || step === 'lost' || step === 'end';
  if (step === 'lost') $('drGo').textContent = 'Try again'; $('drAsk').hidden = step !== 'side'; $('drSaid').hidden = step !== 'said' && step !== 'end'; if (step === 'side') $('drAskText').textContent = `You say it blew from the ${compass(q.from)}. Which way do the slopes it loaded face?`;
  if (step === 'said') { const v = q.says[q.says.length - 1]; $('drSaid').dataset.good = v.good; $('drPic').innerHTML = way.rose(q.b, q.from, q.side); $('drTitle').textContent = v.title; $('drText').textContent = v.text; $('drSource').textContent = `${nice(q.b.day)}. ${way.sourceText(q.b)} The game drew the marks from that. They show the wind, never whether a slope is solid.`; $('drNext').textContent = onward(last, 'Next slope'); $('drQuit').hidden = true; }
  if (step === 'end') { const e = way.endSay(q.says); $('drSaid').dataset.good = e.good; $('drPic').innerHTML = lump(e.good ? 'happy' : e.good === false ? 'side' : 'neutral', 96); $('drTitle').textContent = e.title; $('drText').textContent = e.text; $('drSource').textContent = `${way.tallyText(way.parse(store.get('drill')))} Practice with marks the game drew. Not avalanche training.`; $('drNext').textContent = 'Five more'; $('drQuit').hidden = false; }
}
function drillOn() { if (bagOn()) return; const q = drill; if (q.step === 'end') { (q.eye ? openEye : openDrill)(); return; } if (q.says.length === q.set.length) { q.step = 'end'; showDrill(); $('drNext').focus({ preventScroll: true }); } else (q.eye ? eyeNext : drillNext)(); }
function drillBack() { drill.step = 'look'; drillText('Take another look.'); showDrill(); $('drGo').focus({ preventScroll: true }); }
function drillTick(dt) {
  const q = drill, s = q.s; if (!s) { r.frame(dt, { calm, paused: true, title: true }); return; } const left = keys.has('ArrowLeft') || keys.has('KeyA'), right = keys.has('ArrowRight') || keys.has('KeyD'), up = keys.has('ArrowUp') || keys.has('KeyW'), down = keys.has('ArrowDown') || keys.has('KeyS'); s.time += dt;
  const slider = document.activeElement === $('eyDeg'); if (!slider && (q.step === 'look' || q.step === 'guess' || q.step === 'said')) s.turn(((left ? 1 : 0) - (right ? 1 : 0) - pad.steer) * dt * 1.5, ((up ? 1 : 0) - (down ? 1 : 0)) * dt * 0.8); const d = Math.round(s.facing); if (q.shown !== d) { q.shown = d; $('drStrip').innerHTML = way.strip(d); } if (q.step === 'look') { const t = `Wind from the ${compass(d)}`; if ($('drGo').textContent !== t) $('drGo').textContent = t; } audio.update(s, true); r.frame(dt, { calm, paused: true, lens: q.eye && q.step === 'said' });
}
// How steep is it, by eye? The same standing skier on five slopes, with a ring on the patch to judge. The slope lens shows the answer
function openEye() {
  const now = todays()?.day, set = steep.deal(st.lines.map(l => l.id), st.list.filter(d => d !== now && windyDay(d))); if (!set) return;
  audio.start(); undress(); r.setGhost(null); drill = { eye: true, set: one(set), at: -1, says: [], step: 'wait', s: null }; setState('drill'); eyeNext();
}
async function eyeNext() {
  const q = drill, i = ++q.at, { line, day, want, view } = q.set[i]; q.step = 'wait'; r.point(); drillText('Off to the next slope.'); showDrill();
  try { await st.fetch(line); } catch { if (drill === q) { q.at--; q.step = 'lost'; drillText('That slope did not load.'); showDrill(); } return; } await new Promise(f => setTimeout(f, 40)); if (drill !== q || state !== 'drill') return;
  // No slab on it: this is about the shape of the hill, and the slope lens should show the angle and nothing else
  const t = new RealTerrain(st.lines.find(l => l.id === line), st.grids[line], { ...plainRead(day), k: 0 }, st.trees[line]); t.sun = way.light(sunOn(day, 11, t.azimuth)); const p = steep.find(t, want, view) || steep.find(t, want, 'up', Math.random, 9000) || steep.find(t, [14, 26], 'down', Math.random, 9000); if (!p) { q.set[i] = { ...q.set[i], line: st.lines[(st.lines.findIndex(l => l.id === line) + 1) % st.lines.length].id }; q.at--; eyeNext(); return; }
  q.p = p; q.s = new way.Stander(t, p.at); q.s.look.tilt = 0; q.s.turn(0, steep.aim(t, p)); r.load(q.s); r.point({ ...p, big: 1.8 }); q.step = 'guess'; $('eyDeg').value = steep.START; eyeDeg(); drillText(i ? steep.askText(p.view) : `${steep.askText(p.view)} Drag to look around.`); showDrill(); $('eyDeg').focus({ preventScroll: true });
}
function eyeDeg(by = 0) { const e = $('eyDeg'); if (by) e.value = +e.value + by; $('eyNum').textContent = `${e.value}°`; e.setAttribute('aria-valuetext', `${e.value} degrees`); }
function eyeSay(slides) {
  const q = drill; if (!q.eye || q.step !== 'guess') return; q.says.push(steep.judge(q.p, +$('eyDeg').value, slides)); learn('steep', q.says.at(-1)); q.step = 'said'; drillText('');
  if (q.says.length === q.set.length) setDone('steep', JSON.stringify(steep.add(steep.parse(store.get('steep')), steep.endSay(q.says)))); showDrill(); $('drNext').focus({ preventScroll: true });
}
function showEye() {
  const q = drill, { step } = q; $('drill').dataset.kind = 'eye'; $('drill').setAttribute('aria-label', 'How steep is it?'); $('drRound').textContent = step === 'end' ? 'Five slopes, done' : roundSay(`Slope ${q.at + 1} of ${q.set.length}`); $('drWhere').textContent = step === 'end' ? '' : st.lines.find(l => l.id === q.set[Math.max(0, q.at)].line).name;
  $('drActs').hidden = step !== 'lost'; $('drRead').hidden = $('drAsk').hidden = true; $('drGuess').hidden = step !== 'guess'; $('drSaid').hidden = step !== 'said' && step !== 'end'; if (step === 'lost') $('drGo').textContent = 'Try again';
  if (step === 'said') { const v = q.says[q.says.length - 1]; $('drSaid').dataset.good = v.good; $('drPic').innerHTML = steep.wedge(v.angle, v.says, set.alt ? BANDS.alt : BANDS.stock); $('drTitle').textContent = v.title; $('drText').textContent = v.text; $('drSource').textContent = 'Measured on lidar, over about 80 ft of slope at the ring. The snow now shows the slope colors. An angle alone never makes a slope safe.'; $('drNext').textContent = onward(q.says.length === q.set.length, 'Next slope'); $('drQuit').hidden = true; }
  if (step === 'end') { const e = steep.endSay(q.says), a = made('a', 'a class'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; a.target = '_blank'; a.rel = 'noopener'; $('drSaid').dataset.good = e.good; $('drPic').innerHTML = lump(e.good ? 'happy' : e.good === false ? 'side' : 'neutral', 96); $('drTitle').textContent = e.title; $('drText').textContent = e.text; $('drSource').replaceChildren(`${steep.tallyText(steep.parse(store.get('steep')))} Game practice, not avalanche training. On real snow, don't guess: carry a slope meter, and learn to use it in `, a, '.'); $('drNext').textContent = 'Five more'; $('drQuit').hidden = false; }
}
// Where would you stop? Five slopes on the topo map: tap a place to wait, then see what the map says about it
let waits = null;
function openStops() {
  const now = todays()?.day, more = st.list.filter(d => d !== now && windyDay(d)), set = stops.deal(st.lines.map(l => l.id), more); if (!set) return;
  audio.start(); undress(); r.setGhost(null); mapFrom = 'title'; map.flags = []; waits = { set: one(set), at: -1, says: [], days: more }; setState('map'); $('mapSide').scrollTop = 0; stopNext();
}
// Set a good skin track: the same five rounds on the same card, but you draw the way up
function openLays() {
  const now = todays()?.day, more = st.list.filter(d => d !== now && windyDay(d)), set = setskin.deal(st.lines.map(l => l.id), more); if (!set) return;
  audio.start(); undress(); r.setGhost(null); mapFrom = 'title'; map.flags = []; waits = { lay: true, set: one(set), at: -1, says: [], days: more }; setState('map'); $('mapSide').scrollTop = 0; stopNext();
}
// How far would it run? The same card again: a flag where you think a slide would stop
function openRuns() {
  const now = todays()?.day, more = st.list.filter(d => d !== now), set = runout.deal(st.lines.map(l => l.id), more); if (!set) return;
  audio.start(); undress(); r.setGhost(null); mapFrom = 'title'; map.flags = []; waits = { run: true, set: one(set), at: -1, says: [], days: more }; setState('map'); $('mapSide').scrollTop = 0; stopNext();
}
function runOn(q, s) {
  const v = runout.judge(s.q, s.at), last = q.says.push(v) === q.set.length; learn('runout', v); s.next = onward(last, 'Next slope'); s.note = [`${runout.RULE} ${runout.NOTE}`];
  if (last) setDone('runout', JSON.stringify(runout.add(runout.parse(store.get('runout')), runout.endSay(q.says).sum))); map.stopSaid(v); $('stop').scrollIntoView({ block: 'nearest' }); $('stopGo').focus({ preventScroll: true });
}
const waitKind = q => (q.lay ? setskin : q.run ? runout : stops);
function layOn(q, s) {
  const v = setskin.judge(map.t, s.q, s.pts), last = q.says.push(v) === q.set.length; learn('setskin', v); s.next = onward(last, 'Next slope'); s.note = [`${nice(q.set[q.at].day)}. Striped: suspect. On your track, red is on or under it, yellow is too steep to skin.${v.better ? ' Blue is another way.' : ''} From the map and the wind side only, so it can be wrong.`];
  if (last) setDone('setskin', JSON.stringify(setskin.keep(setskin.parse(store.get('setskin')), setskin.endSay(q.says).sum))); map.stopSaid(v); $('stop').scrollIntoView({ block: 'nearest' }); $('stopGo').focus({ preventScroll: true });
}
async function stopNext() {
  const q = waits, i = ++q.at, head = () => `${roundSay(`Slope ${i + 1} of ${q.set.length}`)}: ${st.lines.find(l => l.id === q.set[i].line).name}`; map.stop = { head: head() }; map.draw();
  let t = null, p = null;
  for (let n = 0; n < stops.TRIES && !p; n++) {
    if (n) q.set[i] = stops.swap(q.set, i, n, st.lines.map(l => l.id), q.days);
    const { line, day } = q.set[i]; try { await st.fetch(line); } catch { if (waits === q) { q.at--; map.stop = { head: head(), lost: true }; map.draw(); } return; } await new Promise(f => setTimeout(f, 30)); if (waits !== q || state !== 'map') return;
    t = new RealTerrain(st.lines.find(l => l.id === line), st.grids[line], plainRead(day), st.trees[line]); p = waitKind(q).find(t);
  }
  if (!p) { q.at--; map.stop = { head: head(), lost: true }; map.draw(); return; }
  if (!q.run) store.set('calls', JSON.stringify(addCall(calls(), q.set[i].day, 0)));   // the wind is on show here, so the game never asks for your own call on this one
  if (q.lay) map.openLay(t, p); else if (q.run) map.openRun(t, p); else map.openStop(t, p); map.stop.head = head(); map.stopPanel(); $('stopHead').scrollIntoView({ block: 'nearest' });
}
function stopOn() {
  if (bagOn()) return; const q = waits, s = map.stop; if (!q) return; if (s.end) { (q.lay ? openLays : q.run ? openRuns : openStops)(); return; } if (s.lost) { stopNext(); return; } if (!s.said && q.lay) { if (s.q && setskin.there(s.q, s.pts)) layOn(q, s); return; } if (!s.said && q.run) { if (s.at) runOn(q, s); return; } if (!s.said) {
    if (!s.at) return; const v = stops.judge(map.t, s.q, s.at.x, s.at.z), last = q.says.push(v) === q.set.length; learn('stops', v); s.next = onward(last, 'Next slope'); s.note = [`${nice(q.set[q.at].day)}. Hatched: where a slide on that slope could run. ${v.seen.every(Boolean) ? '' : 'Dark parts of the line are out of your sight. '}From the map and the wind side only, so it can be wrong.`];
    if (last) setDone('stops', JSON.stringify(stops.add(stops.parse(store.get('stops')), stops.endSay(q.says).sum))); map.stopSaid(v); $('stop').scrollIntoView({ block: 'nearest' }); $('stopGo').focus({ preventScroll: true }); return;
  }
  if (q.says.length < q.set.length) { stopNext(); return; }
  const a = made('a', 'a class'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; a.target = '_blank'; a.rel = 'noopener'; Object.assign(s, { head: 'Five slopes, done', end: waitKind(q).endSay(q.says), next: 'Five more', note: q.run ? [`${runout.tallyText(runout.parse(store.get('runout')))} Game practice, not avalanche training. The angles are the game's own estimate. Learn where slides reach in `, a, '.'] : q.lay ? [`${setskin.tallyText(setskin.parse(store.get('setskin')))} Game practice, not avalanche training. Learn to choose a way up in `, a, '.'] : [`${stops.tallyText(stops.parse(store.get('stops')))} Game practice, not avalanche training. Learn to move as a group in `, a, '.'] }); map.draw(); $('stopGo').focus({ preventScroll: true });
}
// One run, three kinds of day: draw the same run for a storm, for wind and for spring sun. Nothing is said until all three are in
let trio = null;
async function openTrio(line) {
  const kinds = {}, kind = d => (kinds[d] ??= three.kindOf(plainRead(d))), seen = calls(), had = new Set(log().map(e => e.day)), now = todays()?.day, skip = d => d === now || d in seen || had.has(d), ids = st.lines.map(l => l.id); audio.start(); undress(); r.setGhost(null); mapFrom = 'title'; map.flags = [];
  const q = trio = { line, at: 0, lines: [] }, wait = (o = {}) => { map.stop = { trio: true, ...o }; map.draw(); }, gone = () => trio !== q || state !== 'map'; wait(); setState('map'); $('mapSide').scrollTop = 0;
  for (let n = 0, id = line; n < three.TRIES * 2; n++) {
    if (n >= 2) { const left = ids.filter(v => v !== id); id = left[Math.floor(Math.random() * left.length)]; } const days = three.deal(st.list, kind, Math.random, skip); if (!days) break; try { await st.fetch(id); } catch { if (!gone()) { q.bad = true; wait({ lost: true }); } return; }
    const ts = [], ways = []; for (const [i, d] of days.entries()) { await new Promise(f => setTimeout(f, 20)); if (gone()) return; const t = new RealTerrain(st.lines.find(l => l.id === id), st.grids[id], plainRead(d), st.trees[id], i === 2 ? three.HOUR : 0); ts.push(t); ways.push(three.best(t, three.survey(t, three.KINDS[i]))); }
    if (!three.fair(ts, ways)) continue; Object.assign(q, { line: id, days, ts, ways }); store.set('calls', JSON.stringify(days.reduce((a, d) => addCall(a, d, 0), calls()))); trioNext(); return;   // each morning is on show here, so the game never asks for your own call on them
  }
  if (!gone()) { q.bad = true; wait({ lost: true }); }
}
function trioNext() {
  const q = trio, i = q.at, k = three.KINDS[i]; map.openTrio(q.ts[i], { head: `${st.lines.find(l => l.id === q.line).name}, morning ${i + 1} of 3: ${nice(q.days[i])}`, title: three.NAME[k], ask: three.ask(k, plainRead(q.days[i])) }); $('mapSide').scrollTop = 0; $('stopHead').scrollIntoView({ block: 'nearest' });
}
function trioOn() {
  const q = trio, s = map.stop; if (q.bad) { openTrio(q.line); return; } if (s.end) { const left = st.lines.map(l => l.id).filter(id => id !== q.line); openTrio(left[Math.floor(Math.random() * left.length)]); return; } if (!s.ask || !three.done(map.t, s.pts)) return;
  q.lines.push(s.pts); if (++q.at < 3) { audio.blip(520); trioNext(); return; }
  const says = q.lines.map((p, i) => three.judge(q.ts[i], three.KINDS[i], p, q.ways[i])), end = three.endSay(q.ts, q.lines, says), day = says.findIndex(v => v.grade !== 'good'), a = made('a', 'a class'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; a.target = '_blank'; a.rel = 'noopener'; store.set('trio', JSON.stringify(three.add(three.parse(store.get('trio')), end.sum))); audio.blip(end.good ? 660 : 400);
  map.openTrio(q.ts[0], { ts: q.ts, lines: q.lines, ways: q.ways, says, end, day: 0, pts: null, head: `${st.lines.find(l => l.id === q.line).name}, all three mornings`, note: [`Striped: ground to stay off that day. Red is your line on it. From the map, the wind side and the sun only, so it can be wrong. ${three.tallyText(three.parse(store.get('trio')))} Game practice, not avalanche training. Learn to match a line to the day in `, a, '.'] }); map.trioDay(Math.max(0, day)); $('mapSide').scrollTop = 0; $('stopHead').scrollIntoView({ block: 'nearest' }); $('trioDays').children[map.stop.day].focus({ preventScroll: true });
}
// Color in the wind side: five stretches of topo map, a finger for a brush, then the map's own stripes over it
let tints = null;
function openTint() {
  const now = todays()?.day, more = st.list.filter(d => d !== now && windyDay(d)), set = stops.deal(st.lines.map(l => l.id), more); if (!set) return;
  audio.start(); undress(); r.setGhost(null); mapFrom = 'title'; map.flags = []; tints = { set: one(set), at: -1, says: [], days: more }; setState('map'); $('mapSide').scrollTop = 0; tintNext();
}
async function tintNext() {
  const q = tints, i = ++q.at, head = () => `${roundSay(`Slope ${i + 1} of ${q.set.length}`)}: ${st.lines.find(l => l.id === q.set[i].line).name}`, wait = o => { map.tint = { cells: new Set(), head: head(), ...o }; map.draw(); }; wait();
  let t = null, p = null;
  for (let n = 0; n < stops.TRIES && !p; n++) {
    if (n) q.set[i] = stops.swap(q.set, i, n, st.lines.map(l => l.id), q.days);
    const { line, day } = q.set[i]; try { await st.fetch(line); } catch { if (tints === q) { q.at--; wait({ lost: true }); } return; } await new Promise(f => setTimeout(f, 30)); if (tints !== q || state !== 'map') return;
    t = new RealTerrain(st.lines.find(l => l.id === line), st.grids[line], plainRead(day), st.trees[line]); p = tinting.find(t);
  }
  if (!p) { q.at--; wait({ lost: true }); return; }
  store.set('calls', JSON.stringify(addCall(calls(), q.set[i].day, 0)));   // the wind is on show here, so the game never asks for your own call on this one
  map.openTint(t, p, head()); $('tint').scrollIntoView({ block: 'nearest' });
}
function tintOn() {
  if (bagOn()) return; const q = tints, s = map.tint; if (!q || !s) return; if (s.end) { openTint(); return; } if (s.lost) { tintNext(); return; } if (!s.said) {
    if (!s.cells.size) return; const v = tinting.judge(map.t, s.q, s.cells), last = q.says.push(v) === q.set.length; learn('paint', v); s.next = onward(last, 'Next slope'); s.note = [`${nice(q.set[q.at].day)}. From the map and the wind side only, so it can be wrong. What you left blank is not a green light.`];
    if (last) setDone('paint', JSON.stringify(tinting.add(tinting.parse(store.get('paint')), tinting.endSay(q.says).sum))); map.tintSaid(v); $('mapSide').scrollTop = 0; $('tintGo').focus({ preventScroll: true }); return;
  }
  if (q.says.length < q.set.length) { tintNext(); return; }
  const a = made('a', 'a class'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; a.target = '_blank'; a.rel = 'noopener'; Object.assign(s, { head: 'Five slopes, done', end: tinting.endSay(q.says), next: 'Five more', note: [`${tinting.tallyText(tinting.parse(store.get('paint')))} Game practice, not avalanche training. Learn to read real terrain in `, a, '.'] }); map.draw(); $('tintGo').focus({ preventScroll: true });
}
// Look before you climb: from the plan map, a minute with binoculars near the bottom of the run. What you notice goes on the map
let glass = null; map.seen = new Map();
// When you'd be standing there. You wait until you can see
function glassHour(t) { const up = map.upDone ? new Climb(t, map.upSaid, 1, map.leave).from : map.leave + (t.meta.walk || 0) * 1.609 / 4; return Math.max(Math.min(up, t.hour || 24), sunrise(t.dayInfo.day) + 0.6); }
function openGlass() {
  if (state !== 'map' || map.climbing || map.you || !sim.t.real) return; const t = sim.t, b = t.dayInfo, hour = glassHour(t);
  audio.start(); undress(); glass = { t, seen: [...map.seen.get(t.seed) || []], scope: null }; setState('glass'); $('glEnd').hidden = $('glPic').hidden = $('glKey').hidden = true; $('glAsk').hidden = false; $('glRings').replaceChildren(); $('glTime').textContent = clock(Math.round(hour * 12) / 12); $('glWhere').textContent = `${nice(b.day)}. ${t.meta.name}`; glassText('Finding an opening in the trees.'); glassMask();
  const q = glass; setTimeout(() => { if (glass !== q) return; q.o = eyes.look(t, hour); q.scope = new Scope(r.gl, t, q.o); glassText(q.o.hidden ? 'Cloud is down on the hill. Drag to look around anyway.' : `${coarse ? 'Drag' : 'Drag, or use the arrow keys,'} to look over the hill. Tap anything that stands out.`); glassMarks(); $('glAsk').focus({ preventScroll: true }); }, 60);
}
// At the bottom of a clean run: the same hill that afternoon, with your tracks on it
const TRACKS = { you: 0x1d4fb0, pal: 0xc23fa6, plan: 0xf4c430 }, hex = c => `#${c.toString(16).padStart(6, '0')}`;
function offerBack(how) { $('backUp').hidden = !!guide || !!rival || !back.offered(sim.t, how, sim.slides); }
function openBack() {
  if (state !== 'over' || $('backUp').hidden) return; const t = sim.t, day = t.dayInfo.day, hour = back.hourOf(day, climb?.ended === 'top' ? climb.dropAt : t.hour), took = map.looked?.seed === t.seed ? map.looked : null, seen = took ? map.seen.get(t.seed) || [] : null, run = [...sim.trail], plan = sim.plan?.length > 1 ? sim.plan : null, who = pal ? mateName() : '';
  audio.start(); undress(); glass = { t, seen: [], scope: null, back: { seen, run, plan, who } }; setState('glass'); $('glEnd').hidden = $('glAsk').hidden = true; $('glPic').hidden = false; $('glPic').disabled = true; $('glRings').replaceChildren(); $('glKey').hidden = true; $('glTime').textContent = clock(Math.round(hour * 12) / 12); $('glWhere').textContent = `${nice(day)}. ${t.meta.name}`; glassText('Finding your tracks.'); glassMask();
  const q = glass; setTimeout(() => {
    if (glass !== q) return; const o = q.o = back.later(t, took?.o || eyes.look(t, glassHour(t)), hour), s = q.scope = new Scope(r.gl, t, o); s.ski(back.beside(run), TRACKS.pal, who ? 0.6 : 0); s.ski(run, TRACKS.you); s.spots(back.dots(plan), TRACKS.plan); q.seen = o.list; const f = s.fit([...run, ...o.list], s.cam.aspect); s.yaw = f.yaw; s.tilt = f.tilt; s.mid = { yaw: f.yaw, tilt: f.tilt }; s.wide = f.fov; s.zoom(false);
    $('glKey').replaceChildren(...back.key(plan, who).map(([k, name]) => { const li = made('li', name); li.dataset.k = k; li.style.setProperty('--c', hex(TRACKS[k])); return li; })); $('glKey').hidden = false; $('glPic').disabled = false; glassText(back.backText(o, seen), o.list.length ? 'Tap a mark to read it. Signs are made up by the game.' : ''); glassMarks(); $('glPic').focus({ preventScroll: true });
  }, 60);
}
function backPicture() {
  const g = glass, k = g?.back; if (!g?.scope || !k || state !== 'glass') return; const shot = g.scope.shot(968, 900, [...k.run, ...g.o.list]); shot.pins = shot.pins.map(p => ({ ...p, seen: !!k.seen?.some(e => e.kind === p.q.kind), label: back.label(p.q, k.seen) })); g.moved = true;
  picture(`sidecountry-look-back-${g.t.meta.id}-${g.t.dayInfo.day}.png`, w => `${w.name}, ${w.date}, seen from the bottom with your tracks on it. ${w.text}`, '', c => { const w = back.pictureText(g.t, g.o, k.seen); drawBack(c, shot, w, back.key(k.plan, k.who), { you: hex(TRACKS.you), pal: hex(TRACKS.pal), plan: hex(TRACKS.plan) }); return w; });
}
const glassText = (text, small = '') => $('glSay').replaceChildren(text, ...(small ? [made('small', small)] : []));
function glassMask() {
  const w = innerWidth, h = innerHeight, R = Math.min(w * 0.6, h * 0.47), d = Math.max(0, Math.min(R * 0.62, w / 2 - R * 0.55)), y = h * (w < h ? 0.46 : 0.5), e = $('glMask'); e.setAttribute('viewBox', `0 0 ${w} ${h}`);
  e.innerHTML = `<defs><mask id="glHole"><path d="M0 0H${w}V${h}H0z" fill="#fff"/><circle cx="${w / 2 - d}" cy="${y}" r="${R}"/><circle cx="${w / 2 + d}" cy="${y}" r="${R}"/></mask></defs><path d="M0 0H${w}V${h}H0z" fill="#0d1522" mask="url(#glHole)"/><path d="M${w / 2 - 17} ${y}h11M${w / 2 + 6} ${y}h11M${w / 2} ${y - 17}v11M${w / 2} ${y + 6}v11" stroke="#14202e" stroke-width="2.5" stroke-linecap="round"/>`; if (glass) Object.assign(glass, { mid: [w / 2, y], inside: (p, q) => Math.min(Math.hypot(p - w / 2 + d, q - y), Math.hypot(p - w / 2 - d, q - y)) < R - 6 });
}
function glassMarks() { $('glRings').replaceChildren(...glass.scope.pins.filter(k => glass.seen.some(q => q.kind === k.q.kind)).map(k => { const b = glass.back, e = made('span', b ? back.label(k.q, b.seen) : k.q.name); if (b) e.dataset.missed = !b.seen?.some(q => q.kind === k.q.kind); e.pin = k; return e; })); glass.moved = true; }
// Tapped, or whatever sits under the cross
function glassAt(p) {
  const g = glass; if (state !== 'glass' || !g?.scope || !$('glEnd').hidden) return; if (g.back) { const [x, y] = p || g.mid, q = g.inside(x, y) && g.scope.hit(x, y); if (q) glassText(back.signBack(g.t, q, g.back.seen), 'Made up by the game from that morning.'); return; } const [x, y] = p || g.mid; if (!g.inside(x, y)) return; let q = g.scope.hit(x, y); if (g.o.hidden) { glassText('Nothing but cloud.'); return; }
  if (!q) { const s = g.scope.pick(x, y), k = g.o.list.find(e => e.kind === 'sun'); if (s && k && eyes.sunny(g.t, g.o, s.x, s.z)) { q = k; if (!g.seen.some(e => e.kind === 'sun')) g.scope.move(k, s); } else glassText(s ? eyes.plain(g.t, s.x, s.z) : 'Sky.'); if (!q) return; } if (!g.seen.some(k => k.kind === q.kind)) { g.seen.push(q); audio.blip(660); } glassText(eyes.signText(g.t, q), `${eyes.feet(g.t, g.o.from, q)}. Made up by the game from that morning.`); glassMarks();
}
function glassTurn(yaw, tilt) { if (glass?.scope && $('glEnd').hidden) glass.scope.turn(yaw, tilt); }
function glassZoom() { const s = glass?.scope; if (!s) return; s.zoom(!s.near); $('glZoom').textContent = s.near ? 'Wider' : 'Closer'; }
function glassDone() { const g = glass; if (!g?.scope || g.back) { glassLeave(); return; } const e = eyes.endText(g.o, g.seen); $('glTitle').textContent = e.title; $('glText').textContent = e.text; $('glAgain').hidden = g.o.hidden; glassText(''); $('glEnd').hidden = false; $('glBack').focus({ preventScroll: true }); }
function glassLeave() { const g = glass; glass = null; if (g.scope) { g.scope.free(); if (!g.back) { map.seen.set(g.t.seed, g.seen); map.looked = { seed: g.t.seed, o: g.o }; } } r.first = true; r.resize(); $('glZoom').textContent = 'Closer'; if (g.back) { setState('over'); $('backGo').focus({ preventScroll: true }); return; } setState('map'); map.draw(); $('mGlass').focus({ preventScroll: true }); }
function glassTick(dt) {
  const s = glass?.scope; if (!s) return; const k = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0); glassTurn((k('ArrowLeft', 'KeyA') - k('ArrowRight', 'KeyD') - pad.steer) * dt * 0.9, (k('ArrowUp', 'KeyW') - k('ArrowDown', 'KeyS') + pad.tilt) * dt * 0.7);
  const at = [s.yaw, s.tilt, s.near, innerWidth, innerHeight].join(); if (at === glass.at && !glass.moved && (calm || !s.puffs)) return; glass.at = at; glass.moved = false; s.frame(dt, calm);
  for (const e of $('glRings').children) { const p = s.at(e.pin); e.hidden = !p || !glass.inside(p.x, p.y); if (p) e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; }
}
// Your own GPX track. It stays in this browser: not in backups, and never sent.
const say = t => { map.pick = null; map.draw(); $('spot').textContent = t; };
async function openGpx(f) {
  let o = null; try { if (f.size < 3e7) o = parseGpx(await f.text()); } catch { /* unreadable */ } if (state !== 'map' || map.climbing) return;
  if (!o) { say('No track in that file. Export a GPX track or route and try again.'); return; }
  const b = bestRun(o, st.lines, st.line); if (!b) { const q = nearest(o, st.lines), mi = q.metres / 1609.34; say(`${o.name} does not cross any run in the game. ${mi < 30 ? `It gets within ${mi < 1 ? 'a mile' : `${Math.round(mi)} miles`} of ${q.name}.` : 'It is a long way from Stevens Pass.'}`); return; }
  store.set('gpx', JSON.stringify(o)); map.track = o;
  if (b.id !== st.line) { try { await st.fetch(b.id); } catch { say('That run did not load. Try again.'); return; } if (state !== 'map') return; rival = null; st.line = b.id; title(); openMap(); say(`Your track is on ${sim.t.meta.name}, so here is that map.`); return; }
  map.setTrack(o); map.setMode('look'); say('');
}
function newDay(n) { st.hour = 0; const i = st.list.indexOf(st.day) + n; if (st.list[i]) { st.day = st.list[i]; title(); } }
function newZone() { if (st.on) { st.hour = 0; st.day = st.list[Math.floor(Math.random() * st.list.length)]; title(); return; } seed = 1 + Math.floor(Math.random() * 99999); history.replaceState(null, '', link()); title(); }
const coarse = matchMedia('(pointer: coarse)').matches; body.classList.toggle('touch', coarse);

// Two players side by side: the same mountain, two skiers, two views. Nothing is saved and nobody is judged
let duo = null, r2 = null; const held = new Set(), SECOND = { hat: 'pom', hatColor: 'yellow', jacket: 'green', pants: 'black', pack: 'airbag', packColor: 'red', skis: 'yellow', ride: 'all' };
function duoAsk() { $('duoTitle').textContent = 'Two players'; $('duoText').textContent = `Race down ${st.on ? sim.t.meta.name : 'the practice mountain'} side by side, on one keyboard. Highest score at the bottom wins.`; $('duoGo').textContent = 'Drop in'; $('duoKeys').hidden = false; setState('duo'); $('duoGo').focus(); }
function duoStart() {
  audio.start(); undress(); ghost = rival = pal = rec = saved = null; const c = $('view2'); c.hidden = false; if (!r2) { try { r2 = new Renderer(c); } catch { $('duoText').textContent = 'This device could not open a second view.'; c.hidden = true; return; } }
  body.classList.add('duo'); sim = build(); const two = new Sim(sim.t.seed, sim.t); sim.setGear(gear(look)); two.setGear(gear(SECOND)); sim.p.x += 2.5; two.p.x -= 2.5; for (const s of [sim, two]) { s.setSpots(safeSpots(sim.t)); s.p.y = sim.t.height(s.p.x, s.p.z); }
  duo = { two }; r.share = r2.share = 0.5; r2.dpr = Math.min(r2.dpr, 1.5); r.dpr = Math.min(r.dpr, 1.5); r.resize(); r2.resize(); r2.alt.value = r.alt.value; r2.setReal(set.real); r2.makeSkier(SECOND); r.load(sim); r2.load(two); r.setGhost(two, SECOND, true); r2.setGhost(sim, look, true); setState('play');
}
function duoStop() { if (!duo) return; duo = null; body.classList.remove('duo'); $('view2').hidden = true; r.share = 1; r.dpr = Math.min(devicePixelRatio || 1, 2); r.resize(); r.setGhost(null); }
let toast2T; function toast2(t, bad) { const e = $('toast2'); e.textContent = t; e.className = bad ? 'show bad' : 'show'; clearTimeout(toast2T); toast2T = setTimeout(() => e.classList.remove('show'), 1700); }
const hands = (l, rt, up, down, skid, pop, more = IDLE) => ({ steer: (held.has(rt) ? 1 : 0) - (held.has(l) ? 1 : 0) || more.steer, tuck: held.has(up) || more.tuck, brake: held.has(down) || more.brake, skid: held.has(skid) || more.skid, pop: held.has(pop) || more.pop });
function duoTick(dt, forced) {
  const a = forced || hands('KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyQ', 'KeyE'), b = forced || hands('ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Slash', 'ShiftRight', pad), on = state === 'play', { two } = duo;
  if (on) {
    acc += dt; while (acc >= DT) { sim.step(a); two.step(b); acc -= DT; }
    for (const [s, say, R] of [[sim, (t, bad) => toast(t, bad ? 'bad' : 'good'), r], [two, toast2, r2]]) { for (const e of s.ev) {
      if (e.type === 'score') say(`${e.label}  +${e.n}`); else if (e.type === 'turn' && e.links > 1 && e.links % 4 === 0) say(`${e.links} linked turns`); else if (e.type === 'crash') { say(e.why === 'tree' ? 'Tree' : e.why === 'rock' ? 'Rock' : 'Yard sale', true); R.burst(110, 7); R.shake = 0.6; audio.thump(70, 0.35, 0.6); } else if (e.type === 'land') R.burst(Math.min(90, 14 + e.impact * 7), 5);
      else if (e.type === 'whumpf') { say('WHUMPF. Get off this slope.', true); audio.thump(52, 0.9, 1); } else if (e.type === 'release') { say('AVALANCHE. Ride out to the side!', true); audio.thump(40, 1.6, 1); R.shake = 1; } else if (e.type === 'airbag') { say('Airbag out', true); R.burst(160, 9); } else if (e.type === 'bank') { say('Regrouped'); R.bankSpot(s.spots); } else if (e.type === 'over' && e.how === 'road') say('Down. Nice.');
    } s.ev.length = 0; }
    $('score').textContent = Math.round(sim.score).toLocaleString(); $('mult').textContent = ''; $('speed').textContent = Math.round(sim.speed * 2.237); $('gap').textContent = ''; $('score2').textContent = Math.round(two.score).toLocaleString(); $('speed2').textContent = Math.round(two.speed * 2.237);
    if (sim.over && two.over) { duoEnd(); return; }
  }
  audio.update(sim.over ? two : sim, on); const o = { paused: !on, calm }, t = state === 'pause' ? 0 : dt; r.frame(t, { ...a, ...o, lens: on && held.has('KeyF') }); r2.frame(t, { ...b, ...o, lens: on && (held.has('Period') || pad.lens) });
}
function duoEnd() {
  const two = duo.two, a = Math.round(sim.score), b = Math.round(two.score), lost = [sim, two].filter(s => s.over === 'buried').length, n = v => v.toLocaleString(); duoStop();
  $('duoTitle').textContent = lost === 2 ? 'Neither of you made it down' : lost ? 'Only one of you made it down' : a === b ? 'A dead heat' : `${a > b ? 'Left' : 'Right'} side wins`; const tell = s => (s.over === 'road' ? `${n(Math.round(s.score))} points in ${secs(s.time)}` : 'buried');
  $('duoText').textContent = `Left: ${tell(sim)}. Right: ${tell(two)}.${lost ? ' The slope let go. Look at the slope lens together before the next one.' : ''}`; $('duoGo').textContent = 'Go again'; $('duoKeys').hidden = true; setState('duo'); $('duoGo').focus();
}
// Live racing: a friend on their own screen, same run and same day. live.js has the codes and the marking, wire.js the connection. Nothing is saved and nobody is judged on the day
let live = null; const invited = location.hash.match(/^#race=(.+)$/)?.[1] || '', liveClock = () => (performance.now() - live.t0) / 1000, foe = () => live?.name || 'Your friend';
const livePlace = () => (st.on ? { line: st.line, day: st.day, mine: +store.get('rating.' + st.day) || 0, hour: sim?.t.hour ? Math.round(sim.t.hour * 10) / 10 : 0 } : { seed, kind });
function liveAsk() { $('lvName').value = store.get('who') || ''; live = { step: 'ask', far: true, mode: 'first', place: livePlace(), host: true }; setState('live'); showLive(); $('lvHead').focus({ preventScroll: true }); }
// A place sent by the other side has to be one this game has
const liveKnown = p => (p.line ? st.lines.some(l => l.id === p.line) && st.list.includes(p.day) : kindOf(p.kind) === p.kind);
function liveOpened() {
  if (store.get('reply') && race2.stale(store.get('reply'), Date.now())) store.set('reply', ''); if (!invited) return; const v = race2.open(invited); if (v?.reply) { liveHand(); return; } $('lvName').value = store.get('who') || ''; const ok = v?.place && liveKnown(v.place);
  live = ok ? { step: 'join', far: v.far, mode: v.mode, place: v.place, name: v.name, theirs: v.wire, host: false } : { step: 'bad', why: v?.old ? 'That invite is from another version of the game. Refresh this page, then ask for a new one.' : 'That invite did not come through whole. Ask for it again.' }; setState('live'); showLive(); $('lvHead').focus({ preventScroll: true });
}
// Your friend's reply, opened as a link or scanned: hand it to the page that made the invite, which is waiting in this same browser
function liveHand() {
  store.set('reply', race2.leave(invited, Date.now())); const q = live = { step: 'hand', code: invited }; setState('live'); showLive(); $('lvHead').focus({ preventScroll: true });
  const t = setInterval(() => { if (live !== q) clearInterval(t); else if (!store.get('reply')) { clearInterval(t); q.took = true; showLive(); } }, 400);
}
function liveWait() { const q = live, look = () => { const text = store.get('reply'), code = text && q.me && race2.pickUp(text, q.me.u, Date.now()); if (!code) return; store.set('reply', ''); $('lvPaste').value = code; livePaste(); }, t = setInterval(() => { if (live !== q || q.step !== 'invite') clearInterval(t); else look(); }, 500); }
function liveWire() {
  const q = live; q.wire?.close(); const w = q.wire = new Wire(q.far, { open: () => liveUp(q), message: m => { if (live === q && q.wire === w) liveHear(m); }, lost: () => { if (live === q && q.wire === w) liveLost(); }, quiet: on => { if (live === q && q.wire === w) liveQuiet(on); } }); return w;
}
// The host makes the invite. The friend's answer is a code too, because there is no server to carry it back
async function liveMake() {
  const q = live; audio.start(); $('lvPaste').value = $('lvPasteSay').textContent = ''; store.set('who', race2.cleanName($('lvName').value)); q.step = 'wait'; showLive();
  try { const wire = await liveWire()[q.host ? 'offer' : 'answer'](q.theirs); if (live !== q) return; q.me = wire; const v = { name: store.get('who') || '', wire }; q.seen = wire.c.some(c => c[0] > 0); q.code = race2.seal(q.host ? { ...v, place: q.place, mode: q.mode, far: q.far } : { ...v, reply: q.theirs.u }); q.step = q.host ? 'invite' : 'reply'; if (q.host) liveWait(); }
  catch { if (live !== q) return; q.wire?.close(); q.step = 'bad'; q.why = 'This browser could not get ready to connect. A strict network or a privacy setting can block it.'; }
  showLive(); ($('lvSend').hidden ? $('lvHead') : $('lvSend')).focus({ preventScroll: true });
}
const liveText = () => { const q = live, u = new URL(location.href); u.search = ''; u.hash = 'race=' + q.code; return u.href; };
async function liveSend(copy) {
  const b = $(copy ? 'lvCopy' : 'lvSend'), text = liveText(); try { if (!copy && navigator.share) { await navigator.share(live.host ? { title: 'Sidecountry', text: 'Race me in Sidecountry. Open this, then send me the reply code.', url: text } : { title: 'Sidecountry', text: 'My reply. Open this on the device you sent the invite from.', url: text }); live.sent = true; } else { await navigator.clipboard.writeText(text); live.sent = true; const was = b.textContent; b.textContent = 'Copied'; setTimeout(() => { b.textContent = was; }, 2000); } } catch (e) { if (e?.name !== 'AbortError') { $('lvCode').focus(); $('lvCode').select(); $('lvNote').textContent = 'Copying did not work here. Select the text above and copy it yourself.'; } }
}
function livePaste() {
  const q = live, text = $('lvPaste').value; if (q?.step !== 'invite' || !text.trim()) return; const v = race2.open(text), bad = !v ? "That isn't a whole reply code. Copy the entire message." : v.old ? 'Your friend has another version of the game. Both refresh, then start over.' : !v.reply ? "That's an invite. You need the reply your friend gets after opening yours." : v.reply !== q.me.u ? 'That reply is for another invite. Send this one and use the new reply.' : '';
  $('lvPasteSay').textContent = bad; if (bad) return; q.name = v.name; q.step = 'link'; showLive(); setTimeout(() => { if (live === q && q.step === 'link') { q.slow = true; showLive(); } }, race2.SLOW * 1000); q.wire.accept(v.wire).catch(() => { if (live === q) liveLost(); });
}
async function liveUp(q) {
  if (live !== q) return; q.up = true; q.pact = new pact.Pact(q.host, race2.placeOf(q.place)); q.series = new Series(q.host); q.step = 'load'; q.wire.send(race2.hello(store.get('who'), look)); livePing(); showLive();
  try { await goTo(q.place); } catch { if (live === q) { q.wire.send('{"k":"bye"}'); q.wire.close(); q.step = 'bad'; q.why = 'The run did not load. Check your connection and try again.'; showLive(); } return; }
  if (live !== q || q.step !== 'load') return; q.step = 'linked'; audio.blip(780); showLive(); $('lvGo').focus({ preventScroll: true });
}
function livePing() { const q = live; for (let i = 0; i < 4; i++) setTimeout(() => { if (live === q) q.wire?.send(JSON.stringify({ k: 'ping', t: Math.round(performance.now()) })); }, i * 250); }
function liveHear(m) {
  const q = live; q.heard = performance.now() / 1000; if (m.k === 'away') q.away = true; else if (m.k === 'back' || m.k === 'pos') q.away = false; if (q.race && q.mine && q.you && (m.k === 'plan' || m.k === 'ready')) { q.late.push(m); return; }   // their end page came up a moment before yours
  if (m.k === 'pos') { if (q.fresh && q.race && !q.host) { q.fresh = false; const d = m.t - liveClock(); if (d > 1.5) q.t0 -= d * 1000; } q.rival?.tell(m); if (q.race && !q.you && m.t <= liveClock() + 5) q.theirAt.see(m.t, m.x, m.z, m.air, m.head); return; } if (m.k === 'ping') { q.wire.send(JSON.stringify({ k: 'pong', t: m.t })); return; } if (m.k === 'pong') { const d = performance.now() - m.t; if (d >= 0 && d < 5000) q.lag = Math.min(q.lag ?? 5000, d); return; }
  if (m.k === 'hi') { q.name = m.name || q.name; q.look = m.look; showLive(); } else if (m.k === 'plan') livePlan(m); else if (m.k === 'ready') { if (!q.pact || m.n !== q.pact.n || q.pact.ask || q.race) return; q.off = false; q.theyGo = true; if (state === 'play' && sim?.twin) toast(`${foe()} is ready to go again`, 'info', 2600); if (map.stop?.pact) { map.stop.note = `${foe()} is ready to go.`; map.draw(); } showLive(); liveStart(); }
  else if (m.k === 'go' && !q.host && (q.iGo || q.wasGo) && !q.race) liveDrop(m.in); else if (m.k === 'bye') { q.left = true; q.wire.drop(); }
  else if (!q.race && (m.k === 'away' || m.k === 'back')) { q.off = m.k === 'away'; if (q.off) q.theyGo = false; else liveAgain(); liveOff(); }
  else if (!q.race) return; else if (m.k === 'sign') { if (!q.you && q.ears.ok(liveClock())) { q.rival.arms.show(m.s); audio.blip(700); navigator.vibrate?.(30); toast(`${foe()}: ${signals.SIGNALS[m.s][0]}`, 'info', 2800); } } else if (m.k === 'slide') { q.theirAt.slide(liveClock(), m.snow); sim.snow.push(...m.snow); audio.thump(44, 1.2, 0.7); toast(`${foe()} set off a slide. Look up!`, 'bad', 3000); } else if (m.k === 'end') { if (!q.you) { q.you = { ...m, slides: q.theirSlides || 0 }; if (!q.mine) toast(m.how === 'road' ? `${foe()} is down` : `${foe()} was buried`, m.how === 'road' ? 'info' : 'bad', 3000); liveDone(); } }
  else if (m.k === 'away') toast(`${foe()} stopped for a moment`, 'info', 2400); else if (m.k === 'back') toast(`${foe()} is skiing again`, 'info', 1800); if (m.k === 'slide') q.theirSlides = (q.theirSlides || 0) + 1;
}
// They left the page, or can't be reached: say so wherever you are, and don't let the race start without them
function liveOff() { const q = live, s = race2.absent(q, foe()); if (map.stop?.pact) { map.stop.note = s; map.draw(); } else if (state === 'play' && s) toast(s, 'info', 2800); showLive(); }
// Often only one side noticed. Each says it is back, and whoever is still ready says so again
const liveAgain = () => { const q = live; if (q.iGo && !q.race) q.wire.send(JSON.stringify({ k: 'ready', n: q.pact.n })); };
function liveQuiet(on) {
  const q = live; q.quiet = on; q.quietAt = performance.now(); if (!q.race || q.mine && q.you) { if (on) q.theyGo = false; else { q.wire.send('{"k":"back"}'); liveAgain(); } liveOff(); return; }
  if (!q.you) toast(on ? `Can't reach ${foe()}. Still trying, so keep skiing.` : `${foe()} is back`, 'info', 2800);
}
// You went to another app or tab, and came back. Whoever was ready isn't any more, so a race never starts with one of you looking elsewhere
function liveAway(gone) {
  const q = live; if (!q) return; if (gone) { q.wall = Date.now() - performance.now(); if (q.up && !q.race && !q.gone) { q.wasGo = q.iGo; q.iGo = false; q.went = true; q.wire.send('{"k":"away"}'); showLive(); } return; }
  if (q.race && q.wall != null) q.t0 -= race2.slept(q.wall, Date.now() - performance.now()); q.wall = null; if (q.went) { q.went = false; q.wire.send('{"k":"back"}'); }
}
function liveReady() { const q = live; if (q?.step !== 'linked' && q?.step !== 'end' || q.iGo || q.pact.ask || q.loading) return; q.draft = null; audio.start(); q.iGo = true; q.wire.send(JSON.stringify({ k: 'ready', n: q.pact.n })); showLive(); liveStart(); }
// The host says go, a little early by the time a message takes, so both start on the same count
function liveStart() { const q = live; if (!q.host || !q.iGo || !q.theyGo || q.race || q.quiet) return; const early = Math.min(1, (q.lag ?? 0) / 2000); q.wire.send(JSON.stringify({ k: 'go', in: race2.HOLD - early })); liveDrop(race2.HOLD); }
function liveDrop(wait) {
  const q = live; undress(); ghost = rival = pal = rec = saved = climb = null; Object.assign(q, { race: true, iGo: false, wasGo: false, theyGo: false, off: false, fresh: true, mine: null, you: null, theirSlides: 0, gone: false, away: false, heard: performance.now() / 1000 + wait, told: '', late: [], ranAt: JSON.stringify(q.pact.place), next: 0, was: 0, mineAt: new raceback.Track(), theirAt: new raceback.Track(), hands: new signals.Hands(), ears: new signals.Ears(), t0: performance.now() + wait * 1000 });
  const t = terrainFor(q.place, { mine: q.place.mine, hour: q.place.hour }); sim = new Sim(t.seed, t); sim.setGear(gear(look)); sim.setSpots(safeSpots(t)); const side = q.host ? 1 : -1; sim.p.x += side * race2.SIDE; sim.p.y = t.height(sim.p.x, sim.p.z); q.rival = new race2.Rival(t, q.look || SECOND, -side); q.rival.p.z = sim.p.z; q.rival.start.z = sim.p.z; q.turns = new signals.Turns(t); sim.arms = q.hands.arms; q.rival.arms = new signals.Arms(); q.stops = q.mode === 'both' ? q.pact.list : []; q.route = q.mode === 'both' && q.pact.done ? pact.route(t, q.pact) : null; q.risky = !!q.route && pact.weigh(t, q.route).bad; if (q.route) sim.setPlan(q.route); if (q.stops.length) { sim.meets = new meet.Relay(q.stops); q.poor = q.stops.filter(s => pact.check(t, q.stops.filter(o => o !== s), s, foe(), q.route).bad).length; } r.setGhost(null); r.load(sim); r.setGhost(q.rival, q.look || SECOND, true); acc = 0; lensLock = false; q.step = 'race'; body.classList.add('live'); setState('play');
}
// Runs every frame, paused or not: your friend's clock doesn't stop when yours does
function liveTick() {
  const q = live, t = liveClock(); if (t < 0) { const n = String(Math.min(3, Math.ceil(-t))); if ($('lvCount').textContent !== n) { $('lvCount').textContent = n; audio.blip(440); } return; }
  if (q.told !== 'go') { q.told = 'go'; $('lvCount').textContent = ''; audio.blip(880); toast('Go!', 'good', 1100); }
  for (let n = 0; q.rival.clock < t && n < 1200; n++) q.rival.step(); if (q.rival.clock < t) q.rival.clock = t;
  const dt = Math.min(0.25, t - q.was), off = q.rival.speed; q.was = t; if (!sim.over) q.mineAt.see(t, sim.p.x, sim.p.z, sim.grounded ? 0 : Math.max(0, sim.p.y - sim.t.height(sim.p.x, sim.p.z)), sim.heading + (sim.grounded ? sim.yaw : 0)); if (state === 'play') q.hands.step(sim, dt); if (off > 5) q.rival.arms.drop(); q.rival.arms.step(dt); q.turns.step(dt, { p: sim.p, moving: state === 'play' && !sim.over && sim.speed > 2 }, { p: q.rival.p, moving: !q.you && !q.gone && off > 2 });
  if (q.quiet && q.mine && !q.you && t - q.mine.t > race2.PATIENT && performance.now() - q.quietAt > race2.PATIENT * 1000) { q.wire.drop(); return; }
  if (state === 'play' && !sim.over && t >= q.next) { q.next = t + 1 / race2.RATE; q.wire.place(race2.posOf(sim, t)); }
}
// The race just run, from out over the valley at four times the speed: both lines, on one clock. Both tracks are only in this page
function liveBack() {
  const q = live; if (!liveBacked()) return; audio.start(); undress(); ghost = rival = pal = rec = null; show = null; const theirs = q.look || SECOND; sim = new raceback.Rewind(sim.t, { ...q.mine, look }, { ...q.you, look: theirs }, q.mineAt, q.theirAt, foe()); sim.stops = q.stops; sim.route = q.route; ghost = sim.twin; acc = 0; r.setGhost(null); r.load(sim); r.setGhost(ghost, theirs, true); r.setFlyZoom(Math.max(1, Math.min(2.4, sim.wide / 150))); fromAbove(true); lensLock = false;
  $('watchText').replaceChildren(...['You', foe()].map((s, i) => { const b = made('span', s, i ? 'theirs' : 'mine'); b.prepend(made('i')); return b; })); setState('play'); $('watchStop').focus({ preventScroll: true });
}
const liveBacked = () => live?.step === 'end' && !live.iGo && raceback.offered(live.mineAt, live.theirAt, live.mine, live.you);
function liveBackEnd() { sim.ev.length = 0; ghost = null; r.setGhost(null); setState('live'); showLive(); $('lvBack').focus({ preventScroll: true }); }
// Three buttons, there when you have stopped. Your skier makes the signal, and your friend sees it on the hill and reads it
function liveSign(k) { const q = live; if (state !== 'play' || !q?.race || q.gone || q.you || !q.hands.give(k, liveClock())) return; q.wire.send(JSON.stringify({ k: 'sign', s: k })); audio.blip(620); toast(`You signal: ${signals.SIGNALS[k][0]}`, 'info', 1500); }
const liveGap = () => { const q = live, hush = race2.word(q, performance.now() / 1000), d = Math.round((sim.p.z - q.rival.p.z) * 3.28); return q.gone ? 'Racing alone' : q.quiet && !q.you ? `Can't reach ${foe()}` : q.mine ? hush === 'quiet' ? `No word from ${foe()}` : `Waiting for ${foe()}` : q.you ? `${foe()} is down` : hush ? hush === 'away' ? `${foe()} has stopped` : `No word from ${foe()}` : `${foe()}: ${Math.abs(d)} ft ${d >= 0 ? 'back' : 'ahead'}`; };
function liveDown(how) { const q = live; if (q.mine) return; q.mine = { how, t: Math.max(0, liveClock()), score: Math.max(0, Math.round(sim.score)), slides: sim.slides, made: (sim.meets?.list || []).map(s => (s.done ? 1 : 0)), held: q.route ? Math.round(sim.held * 100) : null }; q.wire.send(JSON.stringify({ k: 'end', how, t: q.mine.t, score: q.mine.score, m: q.mine.made, l: q.mine.held })); toast(how === 'road' ? 'Down. Nice.' : 'Buried', how === 'road' ? 'good' : 'bad', 2400); liveDone(); }
function liveDone() { const q = live; if (!q.race || !q.mine || !q.you && !q.gone) return; const job = q.t0; setTimeout(() => { if (live !== q || q.t0 !== job || !q.race) return; q.race = false; body.classList.remove('live'); q.step = 'end'; if (q.you) q.series.add(race2.verdict(q.mode, q.mine, q.you, q.name)); setState('live'); showLive(); $('live').scrollTop = 0; $(q.gone && !race2.again(q) ? 'lvLeave' : 'lvGo').focus({ preventScroll: true }); for (const m of q.late.splice(0)) liveHear(m); }, 1400); }
// Agree before you race: one map each, and the same few facts on both. Every change clears who was ready, so nobody sets off on an old plan
function liveAgree(way = false) {
  const q = live; if (!q?.up || q.race || q.gone || q.iGo || q.mode !== 'both') return; audio.start(); q.hill ||= terrainFor(q.place, { mine: q.place.mine, hour: q.place.hour }); map.flags = []; setState('map'); map.openPact(q.hill, q.pact, foe(), livePick, way); $('mapSide').scrollTop = 0; $(q.pact.yours && !way ? 'stopGo' : 'stopLeave').focus({ preventScroll: true });
}
function livePick(a) {
  const q = live, p = q?.pact, s = map.stop; if (!s?.pact || q.race) return; const was = p.n, had = p.list.length; if (s.way) { if (a === 'no') p.back(); else if (s.at) p.add(q.hill, s.at.x, s.at.z); else { liveHome(); return; } } else if (a === 'no') { if (!p.no()) p.over(); } else if (s.at) p.offer(s.at.x, s.at.z); else if (!p.yes()) { if (p.list.length) liveHome(); return; }
  if (p.n === was) return; s.at = null; s.note = s.way && p.list.length < had ? GONE : ''; q.iGo = q.theyGo = false; q.wire.send(p.text); audio.blip(620); map.draw(); if ($('stopGo').disabled) $('stopLeave').focus({ preventScroll: true });
}
const GONE = "A stop you agreed on isn't beside this line, so it's off the plan.";
function livePlan(m) {
  const q = live; if (!q.pact || q.race) return; const moved = q.pact.other(m); if (moved ? !liveKnown(m.place) || q.series.myTurn && !q.pact.undone(m) : q.mode !== 'both') return; const had = q.pact.list.length, what = q.pact.take(m); if (!what) return; q.iGo = q.theyGo = false;
  if (what === 'place') { q.draft = null; liveMove(q); audio.blip(700); navigator.vibrate?.(30); if (map.stop?.pact) liveHome(); else if (state === 'play') toast(`${foe()} picked ${whereText(q.place)}`, 'info', 3000); return; }
  const say = pact.told(what, foe()); if (map.stop?.pact) { map.stop.note = what === 'ask' ? '' : what === 'done' && q.pact.list.length < had ? GONE : say && `${say}.`; map.pactNews(what); } else if (state === 'play' && say) toast(say, 'info', 2800); audio.blip(what === 'no' || what === 'away' ? 400 : 700); navigator.vibrate?.(30); showLive();
}
// The next place, picked in turns. Both sides load it, and only then can anyone be ready
async function liveMove(q) {
  const to = q.place = q.pact.place, gone = () => live !== q || q.pact.place !== to; q.hill = null; q.loading = true; showLive();
  try { if (to.line) await st.fetch(to.line); if (gone()) return; await goTo(to); } catch { if (gone()) return; if (state === 'play') liveBackEnd(); q.wire.send('{"k":"bye"}'); q.wire.close(); q.loading = false; q.step = 'bad'; q.why = 'The run did not load. Check your connection and try again.'; showLive(); return; }
  if (gone()) return; q.loading = false; showLive();
}
const liveCan = q => q.step === 'end' && !q.gone && !q.iGo && !q.pact.ask && q.series.myTurn;
function liveDraft(line) {
  const q = live; if (!q || !liveCan(q)) return; const now = q.draft || q.place, real = line === undefined ? now.line : st.lines.some(l => l.id === line) && line, day = another(st.list, now.day || q.place.day);
  q.draft = real ? { line: real, day: line !== undefined && now.day ? now.day : day, mine: 0, hour: 0 } : { seed: 1 + Math.floor(Math.random() * 99999), kind: kindOf(line === undefined ? now.kind : line) }; if (q.draft.line) q.draft.mine = +store.get('rating.' + q.draft.day) || 0; showLive();
}
function liveUse() { const q = live; if (!q?.draft || !liveCan(q) || !q.pact.move(q.draft)) return; q.draft = null; q.theyGo = false; q.wire.send(q.pact.text); audio.blip(620); liveMove(q); $('lvPick').focus({ preventScroll: true }); }
function showNext(q) {
  const on = q.step === 'end' && !q.gone && !!q.series?.raced, new1 = on && JSON.stringify(q.pact.place) !== q.ranAt; $('lvNext').hidden = !on; if (!on) return;
  $('lvNextSay').textContent = [q.series.say(q.mode, foe()), q.loading ? `Loading ${whereText(q.place)}.` : new1 ? `Next: ${whereText(q.place)}.` : q.series.myTurn ? 'Your turn to pick the next run. Or race here again.' : `${foe()}'s turn to pick the next run. Or race here again.`].filter(Boolean).join(' ');
  $('lvPick').hidden = !liveCan(q) || !!q.draft; $('lvPick').textContent = new1 ? 'Pick another' : 'Pick a run'; const d = liveCan(q) && q.draft; $('lvPicker').hidden = !d; if (!d) return;
  if (!$('lvRun').options.length) $('lvRun').append(...st.lines.map(l => new Option(l.name, l.id)), ...Object.entries(KINDS).map(([k, v]) => new Option(k === 'classic' ? 'Practice mountain' : `Practice: ${v.name}`, k))); $('lvRun').value = d.line || d.kind; $('lvDaySay').textContent = d.line ? nice(d.day) : `Mountain ${d.seed}`; $('lvShuffle').textContent = d.line ? 'Another morning' : 'Another mountain';
}
function liveHome() { map.stop = null; setState('live'); showLive(); const q = live; $(q.up && !q.gone && !q.pact.ask ? 'lvGo' : q.gone ? 'lvLeave' : 'lvPact').focus({ preventScroll: true }); }
function liveLost() {
  const q = live; q.gone = true; if (q.race) { if (!q.you) toast(`Lost touch with ${foe()}.${q.mine ? '' : ' Finish your run.'}`, 'bad', 3200); liveDone(); return; }
  if (state === 'map') { map.stop = null; setState('live'); }
  if (q.step === 'end') { q.iGo = false; showLive(); return; } q.why = q.up ? q.left ? `${foe()} left.` : `Lost touch with ${foe()}. It can happen when a phone goes to sleep or changes network. One of you can make a new invite.` : q.far ? 'Your browsers could not reach each other. Some mobile and office networks block direct connections. Try home wifi, or start over with a new invite.' : 'Your browsers could not reach each other. Check you are both on the same wifi. Guest networks often keep devices apart.'; q.step = 'bad'; showLive();
}
// The same race over again, after a link that broke. A new code each way, because the old ones only work once
function liveRedo() { const next = race2.again(live); if (!next || next.place.line && !liveKnown(next.place)) return; liveStop(); live = next; setState('live'); showLive(); $('live').scrollTop = 0; $('lvHead').focus({ preventScroll: true }); }
function liveStop() { const q = live; if (!q) return; live = null; body.classList.remove('live'); $('lvCount').textContent = ''; if (q.wire) { q.wire.send('{"k":"bye"}'); const w = q.wire; w.shut = true; clearInterval(w.nudge); clearTimeout(w.late); setTimeout(() => w.close(), 300); } if (q.rival) r.setGhost(null); }
function showLive() {
  const q = live; if (!q) return; stayUp(); const { step } = q, is = (...a) => a.includes(step), where = q.place ? whereText(q.place) : '', v = step === 'end' && q.you && q.mine ? race2.verdict(q.mode, q.mine, q.you, q.name) : null, one = step === 'end' && !v; $('live').dataset.step = step;
  $('lvHead').textContent = { ask: 'Race a friend', join: `${foe()} wants to race`, wait: 'Getting ready', invite: 'Send the invite', hand: q.took ? 'Got it' : 'Your reply is here', reply: `Send this back to ${q.name || 'your friend'}`, link: 'Connecting', load: 'Connected', linked: `You and ${q.name || 'your friend'}`, end: v ? v.title : 'You raced on alone', bad: 'No race this time' }[step] || '';
  $('lvText').textContent = { ask: `${where}. You each ski on your own screen, and see each other on the hill.`, join: `${where}. ${race2.MODES[q.mode]}. You each ski on your own screen, and see each other on the hill.`, wait: 'A few seconds.', invite: 'Your friend opens it and sends you back a reply. Open that on this device, or paste it below. Keep this page open.', reply: 'They open it and the race is on. Keep this page open.', hand: q.took ? 'The page that made the invite has it. Go back to that one to race. You can close this one.' : 'Go back to the page where you made the invite. It picks the reply up by itself.', link: q.slow ? `Still trying. ${q.name || 'Your friend'} needs the game open on their screen, not their messages. ${q.far ? 'Some mobile and office networks block this, and home wifi often works.' : 'You both need to be on the same wifi, and guest networks often keep devices apart.'}` : 'This can take half a minute.', load: 'Loading the run.', linked: `${where}. ${q.mode === 'both' ? 'You both have to make it to the road. ' : 'First one to the road wins. '}A slide you set off can catch your friend too, so leave room.`, end: v ? v.text : `${q.left ? `${foe()} dropped out.` : `The link to ${foe()} broke.`} ${q.mine?.how === 'road' ? `You got down in ${race2.secs(q.mine.t)}.` : 'The slope let go. Look at the wind side before the next one.'}`, bad: q.why }[step] || '';
  const mood = v && !v.grim ? v.good ? 'happy' : 'neutral' : ''; $('lvLump').innerHTML = mood ? lump(mood, 96) : ''; $('lvLump').hidden = !mood; $('lvLines').hidden = !v; if (v) $('lvLines').replaceChildren(...[...v.lines, ...(q.mode === 'both' && !v.grim ? [pact.kept(q.mine.held, q.you.held, [q.mine.how, q.you.how], foe(), q.risky), pact.said(q.stops, q.mine.made, q.you.made, [q.mine.how, q.you.how], foe(), q.poor), q.turns.say()].filter(Boolean) : [])].map(s => made('li', s))); $('lvArms').hidden = !is('linked'); if (is('linked') && !$('lvArmsPic').childElementCount) $('lvArmsPic').innerHTML = topcheck.picture(Object.values(signals.SIGNALS).map(([s, k]) => [k, s])); $('lvArmsSay').hidden = !is('linked') && !(v && !v.grim && q.mode === 'both');
  $('lvOpts').hidden = !is('ask'); $('lvNameBox').hidden = !is('ask', 'join'); if (is('ask')) for (const b of $('lvOpts').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.far ? (b.dataset.far === '1') === q.far : b.dataset.mode === q.mode);
  $('lvCodeBox').hidden = !is('invite', 'reply') && !(is('hand') && !q.took); $('lvQr').hidden = !is('invite', 'reply'); $('lvSend').hidden = is('hand'); if (is('hand')) { $('lvCode').value = liveText(); $('lvCode').setAttribute('aria-label', 'The reply'); $('lvCopy').hidden = false; } if (is('invite', 'reply')) { if ($('lvQr').dataset.of !== q.code) { $('lvQr').dataset.of = q.code; $('lvQrPic').innerHTML = qr.picture(liveText(), q.host ? 'Your invite as a QR code' : 'Your reply as a QR code'); $('lvQr').open = !q.far; $('lvQrSay').textContent = q.host ? "Your friend points their camera at this. Then you point yours at the code they get." : 'Your friend points their camera at this, on the phone that made the invite.'; } $('lvCode').value = liveText(); $('lvCode').setAttribute('aria-label', q.host ? 'Your invite link' : 'Your reply code'); $('lvSend').textContent = navigator.share ? q.host ? 'Send the invite' : 'Send the reply' : q.host ? 'Copy the invite' : 'Copy the reply'; $('lvCopy').hidden = !navigator.share; } $('lvPasteBox').hidden = !is('invite');
  const redo = !!race2.again(q); $('lvGo').hidden = !redo && (!is('ask', 'join', 'linked', 'end') || step === 'end' && q.gone); showNext(q); $('lvGo').disabled = !redo && (!!q.iGo || !!q.pact?.ask || !!q.loading); const p = q.pact, plan = q.mode === 'both' && !q.gone && is('linked', 'end') && !q.iGo && !q.loading; $('lvStops').hidden = $('lvLine').hidden = !plan; if (plan) { const n = p.line.length; $('lvLineSay').textContent = p.done ? 'One line agreed. Look for the yellow wands.' : !n ? 'Want to draw one way down together?' : p.lastMine ? `Your line isn't finished. ${foe()} has the next point.` : `${foe()} put down a point. Your turn.`; $('lvDraw').textContent = p.done ? 'See the line' : !n ? 'Draw a line together' : p.lastMine ? 'See it so far' : 'Add yours'; $('lvDraw').disabled = !!p.ask; $('lvStopsSay').textContent = p.yours ? `${foe()} picked a place to stop.` : p.mine ? `${foe()} is looking at the place you picked.` : p.list.length ? `${p.list.length === 1 ? 'One stop' : 'Two stops'} agreed. Look for the blue ${p.list.length === 1 ? 'flag' : 'flags'}.` : 'Want to agree where to stop first?'; $('lvPact').textContent = p.yours ? 'See where' : p.list.length ? 'Change the stops' : 'Pick stops together'; } $('lvGo').textContent = redo ? 'New invite' : is('ask') ? 'Make an invite' : is('join') ? "I'm in" : q.iGo ? `Waiting for ${q.name || 'your friend'}` : step === 'end' && JSON.stringify(q.pact.place) === q.ranAt ? 'Race again' : "I'm ready"; $('lvBack').hidden = !liveBacked(); { const s = is('linked', 'end') && !q.gone ? race2.absent(q, foe()) : ''; if ($('lvOff').textContent !== s) $('lvOff').textContent = s; } $('lvThey').hidden = !(is('linked', 'end') && q.theyGo && !q.iGo); $('lvThey').textContent = `${foe()} is ready.`; $('lvLeave').textContent = is('ask', 'bad', 'hand') ? 'Back' : is('join') ? 'Not now' : 'Leave';
  $('lvNote').textContent = is('ask', 'join') ? race2.PRIVATE[q.far ? 'far' : 'wifi'] : is('invite', 'reply') ? `${q.far && !q.seen ? 'No address came back from the outside, so this may only work on the same wifi. ' : ''}The ${q.host ? 'invite' : 'code'} works once, and has your network address in it. Send it to your friend only.` : is('hand') && !q.took ? "Nothing happening over there? It may be open in another browser. Copy this and paste it there." : is('linked') ? 'Pausing stops you, not the race. Nothing is saved.' : v?.grim ? 'This is a game, not avalanche training.' : '';
}
// Which morning would you pick? Two past days you have not seen through, the same run, and the estimates covered until you choose
let round = null; const made = (tag, text = '', name = '') => { const e = document.createElement(tag); e.textContent = text; if (name) e.className = name; return e; };
function pairUp(line) {
  const seen = calls(), had = new Set(log().map(e => e.day)), now = pickDaily(iso(), st.list, st.lines.map(l => l.id))?.day, all = st.list.filter(d => d !== now && d !== st.day), fresh = all.filter(d => !(d in seen) && !had.has(d) && !+store.get('rating.' + d));
  const ids = st.lines.map(l => l.id).filter(id => id !== round?.line), id = line || ids[Math.floor(Math.random() * ids.length)], day = d => read(st.days, d, 0, st.nws[d], st.obs[d]), q = mornings.deal(fresh.length > 40 ? fresh : all, day, st.runs[id]); if (!q) return;
  round = { ...q, line: id, briefs: q.days.map(day), pick: null }; showPair(); $('pair').scrollTop = 0; $('pairHead').focus({ preventScroll: true });
}
// One past morning as a card, from what was known before 7 AM. The estimate is never in here
function pastMorning(b) {
  const w = weather(b), [head, said] = weatherText(w, dropTimes(b, w).corn), look = made('p'), list = tenDays(st.days, b.day), notes = daysThatMatter(list), more = made('details'), pic = made('div');
  look.append(made('b', `${head}. `), said); pic.innerHTML = chart(list, notes); more.append(made('summary', `The ten days before: ${headline(notes)}`), pic, ...notes.map(n => { const p = made('p'); p.append(made('b', `${n.when}: ${n.head}. `), n.text); return p; }), made('small', GUESS));
  const early = dawn(b.obs).map(([n, t]) => { const p = made('p'); p.append(made('b', `${n}: `), t); return p; });
  const out = [look, made('p', snowLine(b)), made('p', skyLine(b, { windFrom: compass(b.windFrom) })), made('p', `Yesterday ran ${b.lo}° to ${b.hi}°. ${waterLine(b)}`), ...early.slice(0, 1), more]; if (early.length > 1) { const d = made('details'); d.append(made('summary', 'More dawn readings'), ...early.slice(1)); out.push(d); } return out;
}
function morningCard(b, i) {
  const c = made('article', '', 'card'); c.dataset.at = i; c.append(made('h3', `Morning ${'AB'[i]}`), made('small', nice(b.day)));
  if (round.pick != null) { const a = mornings.after(b), p = made('p', '', 'rate'), s = made('span', b.danger.name, 'chip'), go = made('button', 'Open this morning'), why = made('p'), did = made('p'); s.dataset.level = b.danger.level; p.append(s, ' ', made('small', "the game's estimate")); why.append(made('b', 'What gave it away. '), a.clue); did.append(made('b', 'What the day did. '), a.did); go.type = 'button'; go.onclick = () => openMorning(b.day, round.line, 'pair', 'pairSum'); c.dataset.mine = round.pick === i; c.append(p, why, did, go); return c; }
  c.append(...pastMorning(b)); return c;
}
function showPair() {
  const q = round, run = st.runs[q.line], done = q.pick != null, v = done && mornings.say(...q.briefs, run, q.best, q.pick); $('pairText').hidden = done; $('pairText').textContent = 'Read both, look at the run, and pick the day you would rather go. Or neither.'; $('pairSaid').hidden = !done;
  if (done) { $('pairSaid').dataset.good = v.good; $('pairTitle').textContent = v.title; $('pairWhy').textContent = v.text; $('pairLump').innerHTML = lump(v.good ? 'happy' : v.good === false ? 'nope' : 'side', 84); }
  $('pairDial').innerHTML = dial(run.faces, null, 84); $('pairName').textContent = st.lines.find(l => l.id === q.line).name; $('pairFacts').textContent = `${RATING[run.rating]} terrain, ${run.max}° at its steepest, ${Math.round((1 - run.open) * 20) * 5}% timber. Faces ${facing(run.faces)}.`;
  $('mornings').replaceChildren(...q.briefs.map(morningCard)); for (const id of ['pairA', 'pairB', 'pairNone']) $(id).hidden = done; $('pairNext').hidden = !done; $('pairSum').textContent = mornings.tallyText(mornings.parse(store.get('picks'))); setState('pair');
}
// The estimates are out now, so the game never asks for your own call on these two again
function pickMorning(p) {
  round.pick = p; const v = mornings.say(...round.briefs, st.runs[round.line], round.best, p); store.set('picks', JSON.stringify(mornings.add(mornings.parse(store.get('picks')), v.good === true))); store.set('calls', JSON.stringify(round.days.reduce((a, d) => addCall(a, d, 0), calls())));
  showPair(); $('pair').scrollTop = 0; $('pairNext').focus({ preventScroll: true });
}
async function openMorning(d, id, from, tell) { try { await st.fetch(id); } catch { $(tell).textContent = 'That run did not load. Try again.'; return; } if (state !== from) return; Object.assign(st, { on: true, line: id, day: d, hour: 0 }); rival = null; title(); $('title').scrollTop = 0; }
// One run, one week: seven mornings in a row, one at a time, and you may ski it once. A week you leave half way waits for you
let wk = null; const chip = b => { const e = made('span', b.danger.name, 'chip'); e.dataset.level = b.danger.level; return e; };
const weekKept = () => weeks.parse(store.get('week'), st.lines.map(l => l.id), st.list), keepWeek = q => store.set('week', JSON.stringify(q)), plainRead = d => read(st.days, d, 0, st.nws[d], st.obs[d]);
function openWeek(line, again = false) {
  const kept = weekKept(); let now = kept.now; if (!now) {
    const seen = calls(), had = new Set(log().map(e => e.day)), today = pickDaily(iso(), st.list, st.lines.map(l => l.id))?.day, ids = st.lines.map(l => l.id).filter(id => id !== wk?.line), id = again ? ids[Math.floor(Math.random() * ids.length)] : line, read1 = {}, start = weeks.deal(st.list, d => read1[d] ||= plainRead(d), st.runs[id], Math.random, d => d === today || d in seen || had.has(d)); if (!start) return; now = { line: id, start, at: 0 }; keepWeek({ ...kept, now });
  }
  wk = { ...now, briefs: weeks.days(now.start).map(plainRead), end: null, went: null, look: null }; showWeek(); setState('week'); $('week').scrollTop = 0; $('weekHead').focus({ preventScroll: true });
}
function showWeek() {
  const q = wk, run = st.runs[q.line], end = q.end, b = q.briefs[q.at], short = d => new Intl.DateTimeFormat('en-US', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z')).replace(/^(\d+) (\w+)$/, '$2 $1');
  $('weekText').hidden = !!end; $('weekText').textContent = q.at === 0 ? "Seven real mornings in a row, one at a time. You may ski this run once. Go today, or wait for something better? You won't know what's coming, but the forecast has an idea." : `Morning ${q.at + 1} of ${weeks.LONG}. ${q.at === weeks.LONG - 1 ? 'The last one.' : 'You waited, so here is the next.'}`;
  $('weekSaid').hidden = !end; if (end) { $('weekSaid').dataset.good = end.good; $('weekTitle').textContent = end.title; $('weekWhy').textContent = end.text; $('weekLump').innerHTML = lump(end.good ? 'happy' : end.good === false ? 'nope' : 'side', 84); }
  $('weekDial').innerHTML = dial(run.faces, null, 84); $('weekName').textContent = st.lines.find(l => l.id === q.line).name; $('weekFacts').textContent = `${RATING[run.rating]} terrain, ${run.max}° at its steepest, ${Math.round((1 - run.open) * 20) * 5}% timber. Faces ${facing(run.faces)}.`;
  // The strip fills in as the mornings go by. At the end it holds the whole week, and a tap says what a day did
  $('weekStrip').hidden = !end && !q.at; $('weekStrip').replaceChildren(...q.briefs.slice(0, end ? weeks.LONG : q.at).map((m, i) => {
    const li = made('li'), e = made(end ? 'button' : 'div'), f = weeks.fit(m, run); li.dataset.went = q.went === i; e.append(made('b', short(m.day)), chip(m), made('span', m.new24 >= 1 ? `${Math.round(m.new24)} in. new` : 'None new'));
    if (end) { const w = made('i', weeks.FIT[f]); w.dataset.fit = f; e.type = 'button'; e.append(w); if (m.reveal.worse) e.append(made('small', `Turned out ${m.reveal.name}`)); if (q.went === i) e.append(made('strong', 'You went')); e.setAttribute('aria-pressed', q.look === i); e.onclick = () => { q.look = i; showWeek(); $('weekStrip').children[i].firstChild.focus({ preventScroll: true }); }; } li.append(e); return li; }));
  $('weekPick').hidden = !end; if (end) { const m = q.briefs[q.look], a = mornings.after(m), did = made('p'); did.append(made('b', 'What the day did. '), a.did); $('weekPick').replaceChildren(made('h3', nice(m.day)), made('p', weeks.why(m, run)), did); }
  $('weekDay').hidden = !!end; if (!end) {
    const c = made('article', '', 'card'), rate = made('p', '', 'rate'), fc = made('details'); rate.append(chip(b), ' ', made('small', "the game's estimate")); c.append(made('h3', nice(b.day)), rate, ...pastMorning(b)); if (b.forecast) { fc.append(made('summary', "Read that morning's forecast"), ...b.forecast.periods.map(([n, t]) => { const p = made('p'); p.append(made('b', `${n[0] + n.slice(1).toLowerCase()}. `), t); return p; }), made('small', 'National Weather Service, Seattle. A past forecast.')); c.append(fc); } $('weekDay').replaceChildren(c);
    store.set('calls', JSON.stringify(addCall(calls(), b.day, 0)));   // its estimate is on the screen, so the game never asks for your own call on it
  }
  for (const id of ['weekYes', 'weekNo']) $(id).hidden = !!end; $('weekNo').textContent = q.at === weeks.LONG - 1 ? 'Stay home' : 'Wait a day'; $('weekNext').hidden = !end; $('weekSki').hidden = !end || q.went == null; $('weekSum').textContent = weeks.tallyText(weekKept().done);
}
function weekMove(go) {
  const q = wk, kept = weekKept(); if (go || q.at === weeks.LONG - 1) { q.went = go ? q.at : null; q.look = go ? q.at : 0; q.end = weeks.judge(q.briefs, st.runs[q.line], q.went); keepWeek(weeks.finish(kept, q.end.good)); store.set('calls', JSON.stringify(q.briefs.reduce((a, b) => addCall(a, b.day, 0), calls()))); }
  else { q.at++; keepWeek({ ...kept, now: { line: q.line, start: q.start, at: q.at } }); }
  showWeek(); $('week').scrollTop = 0; $(q.end ? 'weekNext' : 'weekHead').focus({ preventScroll: true });
}
// Settings: colors, size and keys
let set = parseSettings(store.get('settings')), setFrom = 'title', asking = null;
function apply() { body.classList.toggle('alt', set.alt); body.classList.toggle('big', set.big); setBands(set.alt); if (r) { r.alt.value = set.alt ? 1 : 0; r.setReal(set.real); } if (r2) { r2.alt.value = set.alt ? 1 : 0; r2.setReal(set.real); } $('oAlt').setAttribute('aria-checked', set.alt); $('oBig').setAttribute('aria-checked', set.big); $('oTime').setAttribute('aria-checked', set.time); $('oReal').setAttribute('aria-checked', set.real); map.guessing = set.time; const c = Object.entries(ACTIONS), k = q => keyName(set.keys[q]);
  $('keyList').replaceChildren(...c.map(([a, [name]]) => { const b = document.createElement('button'), e = document.createElement('b'), s = document.createElement('span'); b.type = 'button'; b.dataset.act = a; s.textContent = name; e.textContent = asking === a ? 'Press a key' : k(a); b.className = asking === a ? 'wait' : ''; b.append(s, e); b.onclick = () => { asking = a; apply(); $('keyList').querySelector(`[data-act=${a}]`).focus(); }; return b; }));
  document.querySelector('.keyboard').replaceChildren(...[['left', ''], ['right', 'turn'], ['tuck', 'tuck'], ['brake', 'brake'], ['skid', 'skid'], ['pop', 'jump'], ['lens', 'slope lens'], ['map', 'map']].flatMap(([a, t]) => { const e = document.createElement('kbd'); e.textContent = { Left: '←', Right: '→', Up: '↑', Down: '↓', 'Left shift': 'Shift' }[k(a)] || k(a); return [e, ` ${t} `]; })); }
function change(o) { set = { ...set, ...o }; store.set('settings', JSON.stringify(set)); apply(); }
function settings() { setFrom = state; asking = null; apply(); $('keySay').textContent = 'Choose one, then press the key you want.'; setState('settings'); $('setBack').focus({ preventScroll: true }); $('settings').scrollTop = 0; }
let toastT; function toast(text, kind = '', ms = 1500) { const e = $('toast'); e.textContent = text; e.className = 'show ' + kind; clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), ms); }

// A controller: stick to steer, left trigger brakes, right trigger tucks. In menus, A presses and the pad moves between buttons
let pad = IDLE, padNap = 0;
const PADKEYS = 'Stick moves the cursor. A taps, B takes the last point back, Y goes to the buttons.', MAPKEYS = 'Arrow keys move the cursor, Shift goes further. Enter taps, Backspace takes the last point back.';
function pads(dt) {
  const was = pad; try { pad = readPad(navigator.getGamepads?.()); } catch { pad = IDLE; } const hit = fresh(pad, was); if (!pad.live) return; if (!was.live) body.classList.add('padded'); padNap = Math.max(0, padNap - dt);
  if (hit('start')) { if (state === 'play' || state === 'pause') pause(state === 'play'); } else if (state === 'play') { if (live?.race) { if (hit('high')) liveSign('come'); else if (hit('map')) liveSign('wait'); else if (hit('low')) liveSign('here'); } else if (hit('map')) openMap(); return; }
  if (state === 'play') { padNap = 0.3; return; } if (padNap > 0) return;
  if (state === 'glass' && $('glEnd').hidden) { if (hit('a')) glassAt(); else if (hit('map')) glassZoom(); else if (hit('back')) glassDone(); if (hit('a') || hit('back')) padNap = 0.25; return; }   // the stick looks around, so it can't also walk the buttons
  // On the map, Y goes between the buttons and a cursor
  if (state === 'map' && map.canCursor) {
    const on = document.activeElement === map.top; if (hit('map')) { if (on) $('mapEnd').getClientRects().length ? $('mapEnd').focus() : map.top.blur(); else { map.top.focus({ preventScroll: true }); if (!map.cur) map.aimCursor(0, 0); } $('mapKeys').textContent = PADKEYS; padNap = 0.2; return; }
    if (on) { $('mapKeys').textContent = PADKEYS; if (hit('a')) { map.tapCursor(); padNap = 0.2; } else if (hit('back')) { map.backCursor(); padNap = 0.2; } else if (pad.steer || pad.tilt) map.aimCursor(pad.steer * cursor.SPEED * dt, -pad.tilt * cursor.SPEED * dt); return; }
  }
  const box = { title: 'title', pause: 'paused', over: 'over', log: 'season', pair: 'pair', week: 'week', views: 'views', climbs: 'climbs', sketch: 'sketch', sunup: 'sunup', winter: 'winter', where: 'where', marks: 'marks', weak: 'weak', ripe: 'ripe', tales: 'tales', overnight: 'overnight', missed: 'missed', car: 'car', turns: 'turns', radio: 'radio', briefing: 'briefing', heads: 'heads', mixed: 'mixed', drill: 'drill', glass: 'glEnd', closet: 'closet', settings: 'settings', duo: 'duo', live: 'live', guest: 'guest', report: 'report', note: 'fieldnote', ride: 'ride', hike: over2 ? 'change' : $('hikeAsk').hidden ? 'hike' : 'hikeAsk', map: map.hole ? 'pit' : map.noting ? 'word' : map.packing ? 'pack' : map.telling ? 'tell' : map.asking ? 'friend' : 'mapSide' }[state], all = box ? [...$(box).querySelectorAll('button,a[href],select,summary,[role=checkbox]')].filter(e => !e.disabled && e.getClientRects().length) : []; if (!all.length) return;
  if (document.activeElement?.dataset.dot && pad.steer && !hit('a')) { sketchNudge(+document.activeElement.dataset.dot, Math.sign(pad.steer) * 10); padNap = 0.09; return; }
  const i = all.indexOf(document.activeElement); if (hit('up') || hit('down')) { const q = all[i < 0 ? Math.max(0, all.findIndex(e => e.classList.contains('main'))) : (i + (pad.down ? 1 : -1) + all.length) % all.length]; q.focus(); q.scrollIntoView({ block: 'nearest' }); padNap = 0.12; }
  else if (hit('a')) { const q = all[i] || all.find(e => e.classList.contains('main')) || all[0]; if (q.tagName === 'SELECT') { q.selectedIndex = (q.selectedIndex + 1) % q.options.length; q.dispatchEvent(new Event('change')); } else q.click(); padNap = 0.25; } else if (hit('back')) leaveScreen();
}
function input() {
  const L = keys.has('ArrowLeft') || keys.has('KeyA') || touch.l, R = keys.has('ArrowRight') || keys.has('KeyD') || touch.r;
  return { steer: (R ? 1 : 0) - (L ? 1 : 0) || pad.steer, brake: !!live?.race && live.hands.arms.up && !L && !R && !pad.steer && !keys.has('ArrowUp') && !keys.has('KeyW') || pad.brake || keys.has('ArrowDown') || keys.has('KeyS') || (touch.l && touch.r), tuck: pad.tuck || keys.has('ArrowUp') || keys.has('KeyW'), pop: padNap <= 0 && pad.pop || keys.has('Space') || touch.pop, skid: keys.has('KeyX') || keys.has('Slash') || touch.skid || pad.skid };
}
const lensOn = () => lensLock || pad.lens || keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyE');

function events() {
  for (const e of sim.ev) {
    rec?.mark(e.type); if (e.type === 'over' && e.how === 'top') { sim.ev.length = 0; bumped(); return; }
    if (e.type === 'bog') toast('Bogged down. Cut across the hill.', 'bad', 1700); if (e.type === 'bonk') { r.burst(50, 5); r.shake = 0.4; audio.thump(80, 0.3, 0.7); toast('Bonk', 'bad', 1100); }
    if (e.type === 'replayed') { replayed(); break; }
    if (e.type === 'moment') { const bad = e.kind === 'slide' || e.kind === 'buried'; if (e.kind === 'slide') audio.thump(44, 1.2, 0.7); toast(e.text, bad ? 'bad' : 'info', 1800); }
    if (e.type === 'turn') { audio.blip(330 + Math.min(e.links, 16) * 28); if (e.links > 1 && e.links % 4 === 0) toast(`${e.links} linked turns`, 'good', 1100); }
    if (e.type === 'score') toast(`${e.label}  +${e.n}`, 'good');
    if (e.type === 'land') { r.burst(Math.min(90, 14 + e.impact * 7), 5); audio.thump(90, 0.18, Math.min(0.6, e.impact * 0.06)); }
    if (e.type === 'skid') { r.shake = Math.max(r.shake, Math.min(0.22, e.speed * 0.012)); navigator.vibrate?.(25); }
    if (e.type === 'snow') toast(e.kind === 'corn' ? 'Corn!' : e.kind === 'ice' ? 'Frozen hard. Easy on the edges.' : 'Mush. Get off anything steep.', e.kind === 'corn' ? 'good' : 'info', 1900);
    if (e.type === 'chute') toast('Into the couloir. The way out is down.', 'info', 2200);
    if (e.type === 'gate') { audio.blip(660); toast('Out the gate  +150', 'good', 1800); }
    if (e.type === 'rope') { audio.thump(110, 0.2, 0.5); toast('Caught the rope. Next time, use the gate.', 'bad', 2400); }
    if (e.type === 'bank') { audio.blip(880); r.bankSpot(sim.spots); toast(`Regrouped. ${e.n.toLocaleString()} banked`, 'good', 2000); navigator.vibrate?.(30); }
    if (e.type === 'crash') { r.burst(110, 7); r.shake = 0.6; audio.thump(70, 0.35, 0.8); toast(e.why === 'tree' ? 'Tree. Shake it off.' : e.why === 'rock' ? 'Found a rock' : 'Yard sale', 'bad'); }
    if (e.type === 'whumpf' && !sim.replay && sim.t.real) (sim.felt ||= []).push(note(sim.t, 'whumpf', sim.p.x, sim.p.z));
    if (e.type === 'whumpf' && !sim.replay && sim.t.real && !rival && !live) takeNotes([note(sim.t, 'whumpf', sim.p.x, sim.p.z)]);
    if (e.type === 'whumpf') { audio.thump(52, 0.9, 1); r.shake = 0.7; toast('WHUMPF. Get off this slope.', 'bad', 2200); navigator.vibrate?.(120); }
    if (e.type === 'release') { if (live?.race) { const s = race2.slideOf(sim); live.wire.send(s); live.mineAt.slide(liveClock(), race2.hear(s)?.snow || []); } sim.slid ||= { x: e.x, z: e.z }; audio.thump(40, 1.6, 1); r.shake = 1; toast('AVALANCHE. Ride out to the side!', 'bad', 3000); navigator.vibrate?.([80, 40, 200]); }
    if (e.type === 'airbag') { r.burst(160, 9); audio.thump(120, 0.5, 1); toast(e.lost ? `Airbag out. ${sim.airbag ? 'One left' : 'Last one'}.  −${e.lost}` : 'Airbag out', 'bad', 3000); }
    if (e.type === 'bank' && !sim.meets?.holding || e.type === 'over' && e.how === 'road') robin();
    if (e.type === 'over') { if (live) liveDown(e.how); else over(e.how); }
  }
  sim.ev.length = 0;
}
// Robin comes down once you are clear, and the pair of you get credit for going one at a time
function robin() { if (!pal?.call()) return; sim.score += SOLO; if (!sim.over) { sim.bank = sim.score; toast(`${mateName()}: "Nice. Coming down!"  +${SOLO}`, 'good', 2400); } }
function askWait() { if (!duo && state === 'play' && !sim.meets?.holding && pal?.ask()) { toast(`${mateName()}: "I'll watch. Go when you're ready."`, 'info', 2400); hud(); } }
// The season so far, kept on this device
const log = () => { try { return JSON.parse(store.get('log') || '[]'); } catch { return []; } };
function judge(how) {
  const t = sim.t; $('both').hidden = $('onward').hidden = true; $('dayDone').hidden = true; $('call').hidden = !t.real; $('goal').hidden = $('who2').hidden = $('last').hidden = $('ownTime').hidden = $('longEnd').hidden = $('frEnd').hidden = $('packEnd').hidden = $('tellEnd').hidden = $('oldEnd').hidden = $('trailEnd').hidden = $('meetEnd').hidden = $('cloudEnd').hidden = $('checkEnd').hidden = $('backUp').hidden = $('wordEnd').hidden = $('noteCard').hidden = $('rideCard').hidden = $('moreGo').hidden = true; field = ride = null; missed = trip = null; $('oMap').textContent = 'Plan a line'; $('trip').hidden = !t.real; if (!t.real) return;
  let m = climb?.exposed || 0; for (const q of sim.trail) if (spot(t, q.x, q.z).suspect || above(t, q.x, q.z, 90).exposed) m += 6;
  const v = verdict(t.dayInfo, how, m, sim.slides, weighText(t.danger, st.runs[st.line], t.dayInfo.windFrom).fit); $('callTitle').textContent = v.title; $('callText').textContent = v.text; const grim = how === 'buried' || how === 'caught'; $('callLump').innerHTML = grim ? '' : lump(how === 'home' ? 'sleepy' : v.good === false ? 'nope' : v.good ? 'happy' : 'neutral', 110); $('call').dataset.good = v.good;
  trip = { t, title: v.title, text: v.text, how, good: v.good, score: sim.score, time: sim.time, trail: how === 'road' || how === 'buried' ? [...sim.trail] : [], up: climb?.walked || [], mood: grim ? '' : how === 'home' ? 'sleepy' : v.good === false ? 'nope' : v.good ? 'happy' : 'neutral' };
  const old = log(), first = !old.some(e => e.day === st.day), called = first && !t.dayInfo.danger.mine && calls()[st.day]; $('callMine').hidden = !called; if (called) $('callMine').textContent = afterText(called, t.dayInfo.reveal); judgeDaily(how, v); const skied = how === 'road' ? tally(t, sim.trail) : {};
  const won = award(parseGoals(store.get('goals')), earned({ how, good: v.good, slides: sim.slides, level: t.dayInfo.reveal.level, first, kind: t.weather.kind, ...skied, held: sim.held, mountain: st.home(st.line) }), st.line, st.day);
  if (won.moved.length) { store.set('goals', JSON.stringify(won.have)); $('goal').hidden = false; $('goalText').replaceChildren(...won.moved.map(g => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = g.name; p.append(done(won.have, g) ? 'Season goal done: ' : `Season goal, ${count(won.have, g)} of ${g.need}: `, b); return p; })); }
  const mine = e => e.day === st.day && e.line === st.line, was = old.find(mine), then = past()?.look, entry = { day: st.day, line: st.line, brief: t.danger.name, turned: t.dayInfo.reveal.name, how, good: v.good, title: v.title }; if (was?.good === false || was?.was) entry.was = was.good === false ? was.title : was.was; if (was?.fn) entry.fn = was.fn; if (was?.talk) entry.talk = was.talk; if (was?.home) entry.home = was.home; if (was?.time) entry.time = was.time;
  const said = then && how === 'road' ? better(then.metres, m) : ''; $('callThen').hidden = !said; $('callThen').textContent = said;
  const under = belowSaid(t, how === 'road' ? sim.trail : [], how); $('callBelow').hidden = !under; if (under) $('callBelow').replaceChildren(made('b', 'What was below you. '), under.text);
  // Keep the line only when there is something to learn from it
  if (v.good === false) { const up = climb?.walked || climb?.samples || [], hit = how === 'caught' ? up[up.length - 1] : sim.slid; Object.assign(entry, { hour: t.hour || 0, way: how === 'caught' ? [] : flat(sim.trail), up: flat(up), ...(how !== 'caught' && { m: Math.round(m) }), ...(hit && { slid: [Math.round(hit.x), Math.round(hit.z)] }) }); }
  const back = climb?.word && !rival ? backAt(climb, how, how === 'road' ? sim.crashes : 0) : null, told = back && wordCard(climb.word, how, back, sim.trail); if (told) { climb.day.back = back.hour; entry.word = told.title; $('wordEnd').hidden = false; $('wordEnd').dataset.good = told.good; $('wordTitle').textContent = told.title; $('wordText').textContent = told.text; $('wordTell').textContent = TELL; $('wordTell').disabled = false; }
  const kept = sim.meets && meet.said(sim.meets, how, sim.meets.list.map(q => meet.check(t, sim.plan, sim.meets.list, q)), pal ? mateName() : ''); $('meetEnd').hidden = !kept; if (kept) { $('meetEnd').dataset.good = kept.good; $('meetTitle').textContent = kept.title; $('meetSaid').textContent = kept.text; }
  const blind = sim.nav && bearing.judge(t, sim.nav.legs, sim.trail, how, sim.nav.past); $('cloudEnd').hidden = !blind; if (blind) { $('cloudEnd').dataset.good = blind.good; $('cloudTitle').textContent = blind.title; $('cloudSaid').textContent = blind.text; $('cloudRows').replaceChildren(...blind.rows.map(w => { const li = made('li', w.text); li.dataset.ok = w.good; return li; })); const f = refix.said(sim.nav.fixes, how); $('cloudFix').hidden = !f; $('cloudFix').textContent = f?.text || ''; }
  const talked = ready && !ready.go && pal ? topcheck.said(ready.check, how, { lost: pal.lost, asked: !!sim.meets?.asked }, NAME) : null; $('checkEnd').hidden = !talked; if (talked) { $('checkEnd').dataset.good = talked.good; $('checkTitle').textContent = talked.title; $('checkText').textContent = talked.text; }
  const own = climb?.day && !rival ? clockCard(climb, how) : null; $('ownTime').hidden = !own; if (own) { $('ownTime').dataset.good = own.good; $('ownTitle').textContent = own.title; $('ownText').textContent = own.text; entry.clock = own.title; }
  const someone = rival || guide ? null : oldtrack.endCard(climb, how); $('oldEnd').hidden = !someone; if (someone) { $('oldEnd').dataset.good = someone.good; $('oldEndTitle').textContent = someone.title; $('oldEndText').textContent = someone.text; }
  const dug = rival || guide ? null : trail.endCard(climb?.leads, how, NAME); $('trailEnd').hidden = !dug; if (dug) { $('trailEnd').dataset.good = dug.good; $('trailEndTitle').textContent = dug.title; $('trailEndText').textContent = dug.text; }
  const bag = rival || guide ? null : packCard(climb?.kit, how); $('packEnd').hidden = !bag; if (bag) { $('packEnd').dataset.good = bag.good; $('packEndTitle').textContent = bag.title; $('packEndText').textContent = bag.text; $('packRows').replaceChildren(...bag.rows.map(q => { const li = made('li', ` ${q.text}`); li.dataset.ok = q.ok; li.prepend(made('b', `${q.name}.`)); return li; })); $('packNote').textContent = PACKNOTE; }
  const heard = rival || guide ? null : telling.card(t, climb?.told, { walked: climb?.walked || [], trail: how === 'road' ? sim.trail : [], met: climb?.met || [], day: climb?.day, passed: climb?.turn ? climb.passed : null }, how, v.good); $('tellEnd').hidden = !heard; if (heard) { $('tellEnd').dataset.good = heard.good; $('tellEndTitle').textContent = heard.title; $('tellEndText').textContent = heard.text; $('tellRows').replaceChildren(...heard.rows.map(q => { const li = made('li', ` ${q.text}`); li.dataset.mark = q.mark; li.prepend(made('b', `${q.head}.`)); return li; })); $('tellNote').textContent = telling.NOTE; entry.talk ||= heard.keep; }
  const suits = rival || guide || past() ? null : friends.endCard(climb?.friend, { ...climb, up: climb, how, line: sim.plan || [], stops: sim.meets?.list || [] }, v.good); $('frEnd').hidden = !suits; if (suits) { $('frEnd').dataset.good = suits.good; $('frEndTitle').textContent = suits.title; $('frEndText').textContent = suits.text; $('frRows').replaceChildren(...suits.rows.map(q => { const li = made('li', q.text); li.dataset.ok = q.ok; return li; })); entry.friend = suits.title; }
  const long = rival ? null : longCard(climb?.guess, how, climb); $('longEnd').hidden = !long; if (long) { $('longEnd').dataset.good = long.good; $('longEndTitle').textContent = long.title; $('longEndText').textContent = long.text; entry.time ||= [climb.guess.said, long.real]; }
  missed = canLook(entry) ? entry : null; $('oMap').textContent = missed ? 'Take a second look' : 'Plan a line'; if (t.old) entry.trip = t.old.day; judgeTop(how); judgeChat(how, entry); offerNote(how); offerRide(how, { down: m - (climb?.exposed || 0), up: climb?.exposed || 0, kept: kept?.good === true, talked: talked?.good === true, clock: own, long: long ? long.real - climb.guess.said : 0 }); offerBack(how); foldCards(how); both(how, v, entry); if (then) again = v.good === false ? { ...entry, look: lookBack(t, entry) } : null;
  const all = old.filter(e => !mine(e)); all.push(entry); store.set('log', JSON.stringify(all.slice(-200)));
}
// One card worth reading today, and the rest under a button
function foldCards(how) {
  const ids = Object.keys(endcards.CARDS), up = ids.map($).filter(e => !e.hidden).map(e => ({ id: e.id, good: { true: true, false: false }[e.dataset.good] ?? null })), { first, fold } = window.__fold === false ? { first: '', fold: [] } : endcards.pick(up, how), b = $('moreGo');
  b.after(...ids.map($)); if (first) b.before($(first)); const set = open => { for (const id of ids) $(id).toggleAttribute('data-fold', !open && fold.includes(id)); b.setAttribute('aria-expanded', open); b.textContent = endcards.label(fold.length, open); }; b.hidden = !fold.length; set(false); b.onclick = () => set(b.getAttribute('aria-expanded') !== 'true');
}
// Write down what you saw. The game's list stays covered until your own note is in
let field = null;
function offerNote(how) {
  if (!fnote.offered(sim.t, how) || guide || rival) return; const felt = [...(sim.felt || []), ...(sim.slid && how === 'road' ? [note(sim.t, 'slide', sim.slid.x, sim.slid.z)] : [])];
  field = { day: st.day, line: st.line, got: fnote.truth(sim.t, { met: climb?.met, samples: climb?.samples, felt, trail: how === 'road' ? sim.trail : [] }), n: { signs: [], snow: '', side: null, sure: '' }, end: null }; noteCard();
}
function noteCard() { const v = field.end; $('noteCard').hidden = false; $('noteHead').textContent = v ? v.title : 'Write down what you saw'; $('noteSay').textContent = v ? v.text : "Signs, snow, wind. Then see the game's list beside yours."; $('noteGo').textContent = v ? 'Read it again' : 'Fill in a field note'; $('noteCard').dataset.good = v ? v.good : ''; if (ride) rideCard(); }
function openNote() { $('fnText').textContent = `${st.lines.find(l => l.id === field.line).name}, ${nice(field.day)}. From memory, before you see the game's list.`; showNote(); setState('note'); $('fieldnote').scrollTop = 0; $('fnHead').focus({ preventScroll: true }); }
function showNote() {
  const { n, end } = field, fill = (box, all, on, set) => $(box).replaceChildren(...Object.entries(all).map(([k, name], i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.textContent = name; b.setAttribute('aria-pressed', on(k)); if (box === 'fnSide') { b.dataset.at = name; b.setAttribute('aria-label', `${COMPASS[k]}-facing`); } b.onclick = () => { set(k); showNote(); $(box).children[i].focus({ preventScroll: true }); }; return b; }));
  $('fnForm').hidden = $('fnGo').hidden = $('fnText').hidden = !!end; $('fnBack').hidden = !end; $('fnHead').textContent = end ? "Your note and the game's" : 'What did you see?'; $('fnNo').classList.toggle('main', !!end); $('fnNo').textContent = end ? 'Back to the day' : 'Back';
  if (!end) { fill('fnSigns', { ...fnote.SIGNS, [fnote.NONE]: 'No signs at all' }, k => n.signs.includes(k), k => { n.signs = fnote.tick(n.signs, k); }); fill('fnSnow', fnote.SNOW, k => n.snow === k, k => { n.snow = k; }); fill('fnSide', { ...SIDES }, k => n.side === +k, k => { n.side = +k; }); fill('fnSure', fnote.SURE, k => n.sure === k, k => { n.sure = k; }); $('fnGo').disabled = !fnote.ready(n); return; }
  $('fnSum').dataset.good = end.good; $('fnTitle').textContent = end.title; $('fnWhy').textContent = end.text; const MARK = { both: 'Got it', near: 'Close', missed: 'Missed', extra: 'Only yours' };
  $('fnRows').replaceChildren(...end.rows.map(q => { const li = made('li'); li.dataset.mark = q.mark; li.append(made('b', q.what), made('i', q.mark === 'missed' && !Object.values(fnote.SIGNS).includes(q.what) ? 'Not quite' : MARK[q.mark]), made('span', q.text)); return li; }));
}
function sendNote() {
  field.end = fnote.compare(field.got, field.n); store.set('log', JSON.stringify(log().map(e => (e.day === field.day && e.line === field.line ? { ...e, seen: field.end.log, fn: e.fn || keepNote(field.got, field.n, field.end) } : e)))); noteCard(); showNote(); $('fieldnote').scrollTop = 0; $('fnHead').focus({ preventScroll: true });
}
// Three questions on the drive home, from things that really happened today. Needs Robin in the car
let ride = null;
function offerRide(how, q) {
  if (!fnote.offered(sim.t, how) || guide || rival || !field || along() || store.get('partner') === '0') return; const bad = q.clock?.good === false, late = bad && !!climb.passed;
  const day = drivehome.moments({ how, signs: field.got.signs.map(s => s.kind), down: q.down, up: q.up, skipped: how === 'road' && sim.meets ? sim.meets.list.filter(k => !k.done).length : 0, falls: how === 'road' ? sim.crashes : 0, late, dark: bad && !late, worse: !!sim.t.dayInfo.reveal.worse, long: q.long, kept: q.kept, ontime: q.clock?.good === true, talked: q.talked, line: how === 'road' && !!sim.planDone && sim.held >= 0.6, note: !!climb?.word });
  if (day) { ride = { day: st.day, line: st.line, q: day, at: 0, said: {} }; rideCard(); }
}
function rideCard() { const done = ride.at >= 3; $('rideCard').hidden = false; $('rideSay').textContent = done ? drivehome.card(ride.said).close : `${NAME} has three questions. A minute, tops.${field && !field.end ? ' They give away the field note, so write that first if you want to.' : ''}`; $('rideGo').textContent = done ? 'Read it again' : 'Drive home'; }
function openRide() { if (!ride) return; if (field && !field.end) { field = null; $('noteCard').hidden = true; } setState('ride'); showRide(); $('ride').scrollTop = 0; $('rhHead').focus({ preventScroll: true }); }
function showRide() {
  const q = ride, end = q.at >= 3, k = drivehome.ORDER[q.at], v = end ? drivehome.endSay(q.q, q.said) : null; $('ride').dataset.step = end ? 'done' : 'ask'; $('rhRound').textContent = end ? 'Nearly home' : `Question ${q.at + 1} of 3`; $('rhWhere').textContent = `${st.lines.find(l => l.id === q.line).name}, ${nice(q.day)}`; $('rhFace').innerHTML = FACE;
  $('rhTalk').replaceChildren(...drivehome.ORDER.slice(0, q.at + 1).flatMap(o => { const s = q.said[o], a = made('p', drivehome.ASK[o], 'pal'); return s ? [a, made('p', drivehome.textOf(o, s), 'me2'), made('p', drivehome.reply(q.q, o, s), 'pal')] : [a]; }));
  $('rhPicks').hidden = end; if (!end) $('rhPicks').replaceChildren(...q.q[k].map(m => { const b = made('button', drivehome.textOf(k, m)); b.type = 'button'; b.dataset.k = m.k; b.onclick = () => rideSay(m); return b; }));
  verdictBox('rh', v, false); $('rhGo').hidden = !end; $('rhLeave').textContent = end ? 'Done' : 'Not now'; $('rhNote').hidden = !end;
}
function rideSay(m) {
  const q = ride; q.said[drivehome.ORDER[q.at++]] = m; audio.blip(520 + q.at * 40); if (q.at === 3) { store.set('log', JSON.stringify(log().map(e => (e.day === q.day && e.line === q.line ? { ...e, home: drivehome.keep(q.said) } : e)))); shut.delete(q.line); rideCard(); }
  showRide(); const heard = $('rhTalk').children; heard[(q.at - 1) * 3 + 1].scrollIntoView({ block: 'start' }); (q.at === 3 ? $('rhGo') : $('rhPicks').children[0]).focus({ preventScroll: true });
}
function rideOut() { setState('over'); $('rideGo').focus({ preventScroll: true }); }
// What you said last time, first thing on the plan map for the same run. Put away, it stays away for this visit
const shut = new Set();
function lastWord() {
  const h = st.on && !guide && !past() && mapFrom !== 'pause' && !shut.has(st.line) && drivehome.last(log(), st.line); $('lastWord').hidden = !h; if (!h) return; const c = drivehome.card(h); $('lwHead').textContent = `Last time here, ${nice(h.day)}`; $('lwClose').textContent = c.close; $('lwAgain').textContent = c.again;
}
// A day of the trip is over: write down the call and the last notes, and after the second one, judge the pair
function both(how, v, entry) {
  const live = onTrek() && !rival;
  if (live) {
    if (!trek.calls.length) takeNotes([...(climb?.met ? climbNotes(sim.t, climb.met, climb.samples) : []), ...(sim.slid && how === 'road' ? [note(sim.t, 'slide', sim.slid.x, sim.slid.z)] : [])]);
    let old = 0; if (sim.t.old && how === 'road') for (const q of sim.trail) if (spot(sim.t, q.x, q.z).old || above(sim.t, q.x, q.z, 90).old) old += 6;
    keepTrek({ ...trek, calls: [...trek.calls, { line: st.line, how, good: v.good, name: sim.t.dayInfo.reveal.name, ...(old && { old }), title: v.title, hour: sim.t.hour || 0, way: how === 'road' || how === 'buried' ? flat(sim.trail) : [], up: flat(climb?.walked || []) }] });
  }
  if (!trek || !trek.calls.length) return; const next = dayNow(trek);
  if (next && trek.days[0] === st.day) { $('onward').hidden = false; $('onward').textContent = `On to ${weekday(next)}`; }
  if (live && !next) { const j = judgeBoth(trek); $('both').hidden = false; $('both').dataset.good = j.good; $('bothTitle').textContent = j.title; $('bothText').textContent = j.text; $('tripBoth').hidden = trek.calls.length < 2; if (trek.calls.length > 1) entry.both = j.title; }
}
function reveal() {
  const rv = sim.t.dayInfo?.reveal; $('reveal').hidden = !rv; if (!rv) return;
  $('revealText').textContent = `${rv.fell >= 1 ? `${Math.round(rv.fell)} in. of new snow fell` : 'No new snow settled'}, and it ran ${rv.lo}° to ${rv.hi}°. ${rv.missed == null ? '' : rv.missed ? `That was ${rv.missed} than forecast. ` : 'The forecast had it about right. '}${dusk(rv)} ${rv.worse ? `Conditions got worse than the morning brief: ${rv.name}.` : 'The danger held where the brief put it.'}`;
}
// Lines you have skied: saved here, watched again, raced, or sent as a link. No server: the whole run is in the link.
let rec = null, ghost = null, rival = null, saved = null, dressed = true;
const runs = () => { try { const a = JSON.parse(store.get('runs') || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const whereText = q => (q.line ? `${st.lines.find(l => l.id === q.line)?.name || q.line}, ${nice(q.day)}` : `${kindOf(q.kind) === 'classic' ? 'Practice mountain' : KINDS[q.kind].name} ${q.seed}`), secs = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function undress() { if (!dressed) { r.makeSkier(look); dressed = true; } }
function saveRun(how) {
  if (!rec || sim.replay) return; rec.see(sim, true); const run = { place: place(), ...(st.on ? { line: st.line, day: st.day } : { seed, kind }), score: Math.round(sim.score), how, time: sim.time, when: new Date().toISOString(), look, mine: st.on ? +store.get('rating.' + st.day) || 0 : 0, hour: sim.t.hour || 0, lit: sim.t.lit || 0, plan: map.plan && map.seed === sim.t.seed ? map.plan : [], ev: rec.ev, rec: recText(rec) }; rec = null; saved = run;
  store.set('runs', JSON.stringify(keep(runs(), run))); navigator.storage?.persist?.().catch(() => {});
}
const runLink = q => { const u = new URL(location.href); u.search = q.line ? `?line=${q.line}&day=${q.day}` : `?seed=${q.seed}${tail(q.kind)}`; u.hash = 'watch=' + pack({ ...q, name: store.get('who') || '' }); return u.href; };
async function shareRun(q, btn) {
  const url = runLink(q), text = `Watch my line: ${whereText(q)}, ${q.score.toLocaleString()} points in Sidecountry`, was = btn.textContent;
  try { if (navigator.share) await navigator.share({ title: 'Sidecountry', text, url }); else { await navigator.clipboard.writeText(url); btn.textContent = 'Link copied'; setTimeout(() => { btn.textContent = was; }, 2000); } } catch (e) { if (e?.name !== 'AbortError') { btn.textContent = 'Could not share'; setTimeout(() => { btn.textContent = was; }, 2000); } }
}
async function goTo(q) { if (q.line) { await st.fetch(q.line); st.on = true; st.line = q.line; st.day = q.day; } else { st.on = false; seed = q.seed; kind = kindOf(q.kind); map.seed = null; } body.classList.toggle('real', st.on); }
function terrainFor(q, run) { if (!q.line) return build().t; return new RealTerrain(st.lines.find(l => l.id === q.line), st.grids[q.line], read(st.days, q.day, run.mine, st.nws[q.day], st.obs[q.day]), st.trees[q.line], run.hour); }
let show = null, sent = location.hash.match(/^#watch=(.+)$/);
// From above: the same recording at four times the speed, seen from out over the valley
let fly = false;
function syncZoom() { $('watchOut').disabled = r.flyZoom >= 3.49; $('watchIn').disabled = r.flyZoom <= 0.71; }
function zoomFly(z) { if (!fly || !sim?.replay) return; r.setFlyZoom(z); syncZoom(); }
function fromAbove(on) { fly = on; r.setFly(on); $('watchCam').textContent = on ? 'Follow' : 'From above'; $('watchCam').setAttribute('aria-pressed', on); $('watchZoom').hidden = !on; syncZoom(); }
async function watch(q, run, high = false) {
  await goTo(q); show = { q, run }; audio.start(); ghost = null; pal = null; rec = null; { const t = terrainFor(q, run); lightAt(t, run.lit); sim = new Replay(t, run); } if (run.plan.length > 1) sim.setPlan(run.plan);
  r.setGhost(null); r.makeSkier(run.look); dressed = false; r.load(sim); r.setFlyZoom(1); fromAbove(high); lensLock = false; $('watchText').textContent = `${run.name ? run.name + ' on ' : ''}${whereText(q)}`; setState('play');
}
async function race(q, run) { await goTo(q); st.hour = run.hour || 0; rival = run; drop(); toast(`Racing ${run.name || 'the ghost'}. Get down in one piece.`, 'info', 2600); }
function guest(q, run, done) {
  show = { q, run }; undress(); const who = run.name || 'Someone'; $('guestTitle').textContent = done ? (run.how === 'buried' ? 'That line ended in a burial' : run.name ? `That was ${run.name}'s line` : 'That was the line') : `${who} sent you a line`;
  $('guestText').textContent = `${whereText(q)}. ${run.how === 'road' ? `${run.score.toLocaleString()} points in ${secs(run.time)}.` : 'The slope let go and it did not end well. Worth watching for where it went wrong.'}`; $('guestWatch').textContent = done ? 'Watch again' : 'Watch it'; $('guestNo').textContent = done ? 'Done' : 'Not now'; setState('guest'); $('guestWatch').focus();
}
function replayed() { if (live) { liveBackEnd(); return; } sim.ev.length = 0; guest(show.q, show.run, true); }
function runList() {
  const all = runs(); $('who').value = store.get('who') || ''; $('runSum').textContent = all.length ? `${all.length} saved. Your best on each run is always kept.` : 'Ski a run and it is saved here, ready to watch, race or share.';
  $('runList').replaceChildren(...all.slice(0, 60).map(q => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), d = document.createElement('div'), run = unpack(pack(q)); b.textContent = whereText(q); s.textContent = `${q.score.toLocaleString()} points, ${q.how === 'road' ? secs(q.time) : 'buried'}. Skied ${new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(q.when))}.`; d.className = 'mini';
    const btn = (t, f) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = t; e.onclick = () => f(e); d.append(e); };
    if (run && (!q.line || st.lines.some(l => l.id === q.line))) { btn('Watch', () => watch(q, run)); btn('Fly over', () => watch(q, run, true)); btn('Race it', () => race(q, run)); btn('Share', e => shareRun(q, e)); } btn('Delete', e => { if (e.dataset.sure) { store.set('runs', JSON.stringify(runs().filter(x => x.when !== q.when))); runList(); } else { e.dataset.sure = 1; e.textContent = 'Really delete?'; } }); li.append(b, s, d); return li; }));
}
// A shared link, opened. Checked before anything is drawn.
function opened() {
  const m = sent; sent = null; if (!m) return; const run = unpack(m[1]), q = query ? { seed, kind } : { line: params.get('line'), day: params.get('day') };
  if (!run || !query && !(st.lines.some(l => l.id === q.line) && st.list.includes(q.day))) { $('note').textContent = 'That shared line did not come through whole. Ask for the link again.'; return; } guest(q, run, false);
}
const FILE = /^(week|weak|ripe|mixed|heads|briefing|misses|tales|overnight|missed|car|turns|radio|setskin|runout|views|climbs|sketch|sunup|where|marks|trio|drill|steep|stops|paint|call|calls|picks|runs|beacon|daily|log|goals|skier|kind|settings|who|mute|partner|best\..+|rating\..+|plan\..+|spare\..+)$/;
const HOWS = ['road', 'home', 'turned', 'caught', 'buried'];
const okDay = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
const okWhen = w => typeof w === 'string' && w.length <= 40 && !Number.isNaN(Date.parse(w));
function backup() {
  const o = { sidecountry: 1, saved: new Date().toISOString(), data: {} };
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith('sidecountry.') && k !== 'sidecountry.gpx') o.data[k.slice(12)] = localStorage.getItem(k); } }
  catch { $('runSum').textContent = 'Could not read saved data in this browser.'; return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = `sidecountry-backup-${iso()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function restore(f) {
  try {
    if (!f || f.size > 1e7) throw 0;
    const o = JSON.parse(await f.text()); if (!o || typeof o !== 'object' || o.sidecountry !== 1 || !o.data || typeof o.data !== 'object' || Array.isArray(o.data)) throw 0;
    const parseArr = k => { if (o.data[k] == null) return []; if (typeof o.data[k] !== 'string') throw 0; const a = JSON.parse(o.data[k]); if (!Array.isArray(a)) throw 0; return a; };
    const parseObj = k => { if (o.data[k] == null) return null; if (typeof o.data[k] !== 'string') throw 0; const v = JSON.parse(o.data[k]); if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0; return o.data[k]; };
    const rawRuns = parseArr('runs'), rawLog = parseArr('log'), rawGoals = parseObj('goals'), rawDaily = parseObj('daily'), rawBeacon = parseObj('beacon'), rawCalls = parseObj('calls');
    const mine = runs(), have = new Set(mine.map(q => q.when)), addRuns = [];
    for (const q of rawRuns) {
      if (!q || typeof q !== 'object' || Array.isArray(q) || !Number.isFinite(q.score) || q.score < 0 || !Number.isFinite(q.time) || q.time < 0 || q.how !== 'road' && q.how !== 'buried' || !okWhen(q.when) || have.has(q.when)) continue;
      if (q.line ? typeof q.line !== 'string' || !okDay(q.day) : !Number.isFinite(q.seed)) continue;
      if (!q.look || typeof q.look !== 'object') continue;
      let ok = false; try { ok = !!unpack(pack(q)); } catch { ok = false; } if (!ok) continue;
      const p = typeof q.place === 'string' && q.place && !/^(__proto__|constructor|prototype)$/.test(q.place) ? q.place : q.line ? `${q.line}.${q.day}` : q.seed + (Object.hasOwn(KINDS, q.kind) && q.kind !== 'classic' ? '.' + q.kind : '');
      have.add(q.when); addRuns.push(p === q.place ? q : { ...q, place: p });
    }
    const mergedRuns = [...mine, ...addRuns].sort((a, b) => (a.when < b.when ? 1 : -1)), nextRuns = mergedRuns.length ? keep(mergedRuns.slice(1), mergedRuns[0]) : [];
    const days = log(), key = e => `${e.day}|${e.line}`, had = new Set(days.map(key)), addLog = [];
    for (const e of rawLog) {
      if (!e || typeof e !== 'object' || Array.isArray(e) || !okDay(e.day) || typeof e.line !== 'string' || !e.line || !HOWS.includes(e.how) || ![true, false, null].includes(e.good) || typeof e.title !== 'string' || typeof e.brief !== 'string' || typeof e.turned !== 'string' || had.has(key(e))) continue;
      had.add(key(e)); addLog.push(e);
    }
    const nextLog = [...days, ...addLog].slice(-200);
    const cleanGoals = g => Object.fromEntries(Object.entries(g).map(([id, m]) => [id, Object.fromEntries(Object.entries(m).filter(([, v]) => okDay(v.split('|')[1])))]).filter(([, m]) => Object.keys(m).length));
    const nextGoals = merge(parseGoals(store.get('goals')), cleanGoals(parseGoals(rawGoals)));
    const nextCalls = mergeCalls(calls(), parseCalls(rawCalls));
    const incDaily = Object.fromEntries(Object.entries(parseDaily(rawDaily)).filter(([d]) => okDay(d)));
    const nextDaily = parseDaily(JSON.stringify({ ...incDaily, ...parseDaily(store.get('daily')) }));
    const nextBeacon = { ...parseBest(store.get('beacon')) };
    for (const [k, v] of Object.entries(parseBest(rawBeacon))) if (!nextBeacon[k] || v < nextBeacon[k]) nextBeacon[k] = v;
    const writes = [];
    for (const [k, v] of Object.entries(o.data)) {
      if (!FILE.test(k) || typeof v !== 'string' || ['runs', 'beacon', 'log', 'goals', 'daily', 'calls'].includes(k)) continue;
      if (k.startsWith('best.')) { const n = v.trim() === '' ? NaN : Number(v), cur = store.get(k); if (Number.isFinite(n) && n >= 0 && (cur == null || !Number.isFinite(+cur) || n > +cur)) writes.push([k, String(n)]); continue; }
      if ((k === 'settings' || k === 'skier') && v) JSON.parse(v);
      if (store.get(k) != null) continue;
      if (k === 'call' || k === 'mute' || k === 'partner') { if (v === '0' || v === '1') writes.push([k, v]); }
      else if (k === 'kind') { if (Object.hasOwn(KINDS, v)) writes.push([k, v]); }
      else if (k === 'settings') { if (v) writes.push([k, JSON.stringify(parseSettings(v))]); }
      else if (k === 'skier') { if (v) writes.push([k, JSON.stringify(parse(v))]); }
      else if (k === 'who') writes.push([k, v.trim().slice(0, 16)]);
      else if (k.startsWith('rating.')) { if (okDay(k.slice(7)) && /^[0-5]$/.test(v)) writes.push([k, v]); }
      else if (k.startsWith('plan.') && v) { try { const p = JSON.parse(v); if (Array.isArray(p) && p.length >= 2 && p.length <= 4 && p.every(Array.isArray)) writes.push([k, v]); } catch { /* ignore bad plan */ } }
      else if (k.startsWith('spare.')) { if (v && v.length <= 2e5 && Array.isArray(JSON.parse(v))) writes.push([k, v]); }
      else if (v.length <= 2e5) writes.push([k, v]);
    }
    for (const [k, v] of writes) store.set(k, v);
    store.set('goals', JSON.stringify(nextGoals)); store.set('runs', JSON.stringify(nextRuns)); store.set('log', JSON.stringify(nextLog));
    if (rawCalls != null || Object.keys(nextCalls).length) store.set('calls', JSON.stringify(nextCalls));
    if (rawDaily != null || Object.keys(nextDaily).length) store.set('daily', JSON.stringify(nextDaily));
    if (rawBeacon != null && Object.keys(nextBeacon).length) store.set('beacon', JSON.stringify(nextBeacon));
    look = parse(store.get('skier')); r.makeSkier(look); map.pace = gear(look).up; set = parseSettings(store.get('settings')); apply(); audio.mute(store.get('mute') === '1'); showMute(); showLog(); $('runSum').textContent = 'Backup loaded.';
  } catch { $('runSum').textContent = 'That file is not a Sidecountry backup. Nothing was changed.'; }
}
function ended() { overT = 0; setState('over'); const on = !$('onward').hidden; $('again').classList.toggle('main', !on); $(on ? 'onward' : 'again').focus({ preventScroll: true }); $('over').scrollTop = 0; $('over').querySelector('.acts').scrollLeft = 0; }
// Days that end without skiing down
function endDay(how) {
  if (state === 'title') { climb = null; sim = build(); }
  $('endTitle').textContent = how === 'home' ? 'You stayed home' : how === 'turned' ? 'You turned around' : 'Caught on the way up';
  $('endNote').textContent = how === 'caught' ? 'The slope above your track let go.' : ''; $('final').hidden = $('stats').hidden = $('share').hidden = $('rewatch').hidden = $('flyover').hidden = $('bump').hidden = true; $('again').textContent = 'Try this day again';
  judge(how); reveal(); ended();
}
// The trip report: a picture of the day, drawn on this device and only sent if you send it
let trip = null, tripFile = null, tripFrom = 'over', tripJob = 0;
async function picture(name, alt, mood, draw) {
  $('report').firstElementChild.textContent = name.includes('season') ? 'Your season' : name.includes('look-back') ? 'Look back up' : 'Trip report';
  const c = document.createElement('canvas'), job = ++tripJob, late = () => job !== tripJob; tripFrom = state; setState('report'); $('report').scrollTop = 0; $('tripSay').textContent = 'Drawing it.'; $('tripPic').style.visibility = 'hidden'; $('tripSend').hidden = $('tripSave').hidden = true; tripFile = null; $('tripBack').focus({ preventScroll: true });
  try {
    await Promise.all(['40px "Bagel Fat One"', '500 40px "Barlow Condensed"', '700 40px "Barlow Condensed"', '800 40px "Barlow Condensed"'].map(f => document.fonts.load(f))); let pic = null;
    if (mood) { pic = new Image(); pic.src = 'data:image/svg+xml,' + encodeURIComponent(lump(mood, 340).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')); await pic.decode(); }
    const text = await draw(c, pic), blob = await new Promise(ok => c.toBlob(ok, 'image/png')); if (late()) return;
    tripFile = new File([blob], name, { type: 'image/png' }); if ($('tripPic').src) URL.revokeObjectURL($('tripPic').src); $('tripPic').src = URL.createObjectURL(blob); $('tripPic').alt = alt(text); await $('tripPic').decode(); if (late()) return; $('tripPic').style.visibility = '';
    let send = false; try { send = !!navigator.canShare?.({ files: [tripFile] }); } catch { /* cannot send files */ } $('tripSend').hidden = !send; $('tripSave').hidden = false; $('tripSave').classList.toggle('main', !send); $('tripSay').textContent = 'Made on this device. Nobody sees it unless you send it.';
  } catch { if (!late()) $('tripSay').textContent = 'The picture could not be drawn on this device.'; }
}
function report() {
  if (!trip) return; const o = trip; picture(`sidecountry-${o.t.meta.id}-${o.t.dayInfo.day}.png`, w => `${w.name}, ${w.date}. ${w.title}. ${w.text}`, o.mood, (c, pic) => { const w = reportText(o.t, o); drawReport(c, o.t, { ...w, good: o.good, trail: o.trail, up: o.up, lump: pic }, set.alt); return w; });
}
// Both days on one picture. The first day's ground is put back together from its run, its day and its hour
function reportBoth() {
  const q = trek, j = q && judgeBoth(q); if (!q || q.calls.length < 2) return; const line = id => st.lines.find(l => l.id === id);
  picture(`sidecountry-two-days-${q.days[0]}.png`, w => `${w.name}, ${w.date}. ${w.days.map(d => `${d.head}: ${d.run}, ${d.title}`).join('. ')}. ${w.title}. ${w.text}`, j.grim ? '' : j.good === false ? 'nope' : j.good ? 'happy' : 'neutral', async (c, pic) => {
    await Promise.all(q.calls.map(k => st.fetch(k.line))); const ts = q.calls.map((k, i) => new RealTerrain(line(k.line), st.grids[k.line], dayOf(q.days[i]), st.trees[k.line], k.hour || 0, i ? leftover(dayOf(q.days[0])) : null)), w = tripText(q, j, ts, id => line(id)?.name || id); drawTrip(c, ts, { ...w, lump: pic }, set.alt); return w;
  });
}
// The whole season on one picture, from the log alone. Lump stays off it if any day ended badly
function reportSeason() {
  const have = parseGoals(store.get('goals')), q = seasonText(log(), { runs: st.runs, nameOf: id => st.lines.find(l => l.id === id)?.name || id, goals: [GOALS.filter(g => done(have, g)).length, GOALS.length], calls: tallyCalls(calls()) }); if (!q) return;
  picture('sidecountry-season.png', w => `${w.name}. ${w.good} ${w.head} ${w.of} ${w.tiles.map(([n, t]) => `${t}: ${n}`).join(', ')}.`, q.grim ? '' : q.good ? 'happy' : 'neutral', (c, pic) => { drawSeason(c, { ...q, lump: pic }, set.alt); return q; });
}
function tripSave() { if (!tripFile) return; const a = document.createElement('a'); a.href = URL.createObjectURL(tripFile); a.download = tripFile.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
// Season goals: what is left, and the day each mark was earned
function goalList() {
  const have = parseGoals(store.get('goals')), n = GOALS.filter(g => done(have, g)).length, name = (g, k) => (g.id === 'corn' ? `${k[0].toUpperCase()}${k.slice(1)}` : g.id === 'round' ? st.peaks[k] || k : '');
  $('goalSum').textContent = n === GOALS.length ? 'All done. Go back to a day you got wrong and have another go.' : `${n} of ${GOALS.length} done. They pay for good calls, not points.`;
  $('goalList').replaceChildren(...GOALS.map(g => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), d = document.createElement('i'), got = Object.entries(have[g.id] || {}); li.dataset.done = done(have, g); b.textContent = g.name; s.textContent = g.text; d.className = 'pips'; d.setAttribute('role', 'img'); d.setAttribute('aria-label', `${count(have, g)} of ${g.need}`); for (let i = 0; i < g.need; i++) { const e = document.createElement('i'); if (i < got.length) e.className = 'on'; d.append(e); }
    li.append(b, d, s); if (got.length) { const w = document.createElement('small'); w.textContent = got.map(([k, v]) => [name(g, k), nice(v.split('|')[1])].filter(Boolean).join(' on ')).join('. ') + '.'; li.append(w); } return li; }));
}
// Your field notes added up: one bar a sign, as long as the times it came up and filled as far as you caught it
function habitList(all) {
  const h = habits(all); $('habits').hidden = !h; if (!h) return; const most = Math.max(1, ...h.signs.map(s => s.had)); $('habitSum').textContent = h.text; $('habitTip').textContent = h.tip;
  $('habitBars').replaceChildren(...h.signs.filter(s => s.had).map(s => { const li = made('li'), bar = made('i'), on = made('i'); bar.style.width = `${s.had / most * 100}%`; on.style.width = `${s.got / s.had * 100}%`; bar.append(on); li.append(made('b', s.name), made('span', `${s.got} of ${s.had}`), bar); return li; }));
}
// And for your talks with Robin: how often each kind of thing was there, and how often you had said it
function talkList(all) {
  const h = leftOut(all); $('talks').hidden = !h; if (!h) return; const met = h.kinds.filter(k => k.met), most = Math.max(1, ...met.map(k => k.met)); $('talkSum').textContent = h.text; $('talkTip').textContent = h.tip;
  $('talkBars').replaceChildren(...met.map(k => { const li = made('li'), bar = made('i'), on = made('i'); bar.style.width = `${k.met / most * 100}%`; on.style.width = `${k.got / k.met * 100}%`; bar.append(on); li.append(made('b', k.name), made('span', `${k.got} of ${k.met}`), bar); return li; }));
  $('talkDo').hidden = $('talkDrill').hidden = !h.drill; if (h.drill) { $('talkDrill').textContent = misses.DRILLS[h.drill].name; $('talkDrill').onclick = () => { title(); $(drillKeys.find(q => q[1] === h.drill)[0]).click(); }; }
}
// The same for the drills: what each answer could show, how often it did, and one drill to do next
function drillList() {
  const h = misses.tally(drillLog()); $('drillSum').hidden = !h; if (!h) return; const most = Math.max(1, ...h.skills.map(s => s.n)); $('drillTip').textContent = h.tip; $('drillSaid').textContent = h.text; $('drillNext').textContent = h.nextName; $('drillNext').onclick = () => { title(); $(drillKeys.find(q => q[1] === h.next)[0]).click(); };
  $('drillBars').replaceChildren(...h.skills.map(s => { const li = made('li'), bar = made('i'), on = made('i'); bar.style.width = `${s.n / most * 100}%`; on.style.width = `${s.got / s.n * 100}%`; bar.append(on); li.append(made('b', s.name), made('span', `${s.got} of ${s.n}`), bar); return li; }));
}
// On a phone the cards in the log keep to what they say, and the bars and lists behind it open with a tap. A long season shows its newest days first, on any screen
const openLog = new Set(), FEW = 8;
function foldLog() {
  const small = pocket.matches && window.__fold !== false, turn = id => () => { openLog.has(id) ? openLog.delete(id) : openLog.add(id); foldLog(); audio.blip(openLog.has(id) ? 560 : 420); };
  for (const [id, more] of [['goals', 'Show the goals'], ['habits', 'Show the numbers'], ['talks', 'Show the numbers'], ['drillSum', 'Show the numbers']]) {
    const box = $(id), shut = small && !openLog.has(id); let b = box.querySelector('.moreLog'); if (!b) { b = made('button'); b.type = 'button'; b.className = 'moreLog'; b.onclick = turn(id); const s = box.querySelector(':scope>small'); s ? s.before(b) : box.append(b); }
    b.hidden = !small; b.textContent = shut ? more : 'Show less'; b.setAttribute('aria-expanded', !shut); b.setAttribute('aria-label', `${b.textContent}: ${box.querySelector('h3').textContent}`); box.toggleAttribute('data-short', shut);
  }
  const n = $('logList').children.length, long = window.__fold !== false && n > FEW + 2, short = long && !openLog.has('days'); $('logList').toggleAttribute('data-short', short); $('daysAll').hidden = !long; $('daysAll').textContent = short ? `Show all ${n} days` : 'Show fewer days'; $('daysAll').setAttribute('aria-expanded', !short); $('daysAll').onclick = () => { turn('days')(); if (!openLog.has('days')) $('daysHead').scrollIntoView({ block: 'start' }); };
}
pocket.addEventListener('change', foldLog);
function showLog() {
  const all = log().sort((a, b) => (a.day < b.day ? 1 : -1)), good = all.filter(e => e.good === true).length, bad = all.filter(e => e.good === false).length;
  $('seasonPic').hidden = !seasonText(all); $('logSum').textContent = all.length ? `${all.length} ${all.length === 1 ? 'day' : 'days'} out. ${good} good ${good === 1 ? 'call' : 'calls'}, ${bad} to learn from.` : 'No days yet. Plan one, or stay home and see what you missed.';
  $('logList').replaceChildren(...all.map(e => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); li.dataset.good = e.good; b.textContent = `${nice(e.day)}: ${e.title}`; s.textContent = `${st.lines.find(l => l.id === e.line)?.name || e.line}. ${{ road: 'Skied', home: 'Stayed home', turned: 'Turned around', caught: 'Caught', buried: 'Buried' }[e.how]}. Brief said ${e.brief}, turned out ${e.turned}.`; li.append(b, s); if (typeof e.was === 'string') { const w = document.createElement('small'); w.textContent = `Before that: ${e.was}.`; li.append(w); } if (typeof e.clock === 'string') { const w = document.createElement('small'); w.textContent = `${e.clock.slice(0, 60)}.`; li.append(w); } if (typeof e.friend === 'string') { const w = document.createElement('small'); w.textContent = `${e.friend.slice(0, 60)}.`; li.append(w); } if (typeof e.word === 'string') { const w = document.createElement('small'); w.textContent = `The note at home: ${e.word.slice(0, 60)}.`; li.append(w); } if (typeof e.seen === 'string') { const w = document.createElement('small'); w.textContent = `Field note: ${e.seen.slice(0, 80)}.`; li.append(w); } if (drivehome.clean(e.home)) li.append(made('small', `${drivehome.logText(drivehome.clean(e.home))}.`)); if (typeof e.robin === 'string') { const w = document.createElement('small'); w.textContent = e.robin.slice(0, 90); li.append(w); } if (typeof e.both === 'string') { const w = document.createElement('small'); w.textContent = `Two days in a row: ${e.both}.`; li.append(w); } if (canLook(e)) { const k = document.createElement('button'); k.type = 'button'; k.textContent = 'Second look'; k.setAttribute('aria-label', `Second look at ${nice(e.day)}`); k.onclick = () => secondLook(e, 'log'); li.append(k); } return li; }));
  const c = tallyCalls(calls()); $('calls').hidden = !c.n; if (c.n) { $('callSum').textContent = tallyText(c); $('callStrip').innerHTML = strip(c.steps); }
  const lean = tend(all); $('paces').hidden = !lean; if (lean) $('paceSum').textContent = lean.text;
  habitList(all); talkList(all); drillList(); goalList(); runList(); foldLog(); setState('log'); $('logBack').focus({ preventScroll: true }); $('season').scrollTop = 0;
}
function over(how) {
  saveRun(how); $('rewatch').hidden = $('flyover').hidden = !saved;
  $('final').hidden = $('stats').hidden = $('share').hidden = false; $('bump').hidden = st.on || how !== 'road'; $('again').textContent = 'Lap it';
  const prev = +(store.get('best.' + place()) || 0), best = sim.score > prev && how === 'road'; if (best) store.set('best.' + place(), sim.score);
  const faces = sim.t.forecast();
  $('endTitle').textContent = how === 'road' ? (sim.slides ? 'Made it down, barely' : 'Clean to the bottom') : 'Buried';
  $('endNote').textContent = how === 'road' ? (sim.slides ? 'You set off a slide on the way down. Check the slope lens before you commit.' : sim.t.real ? '' : 'Good read.') : sim.t.real ? `The slab was on ${faces.faces}-facing slopes${sim.t.old ? `, and what ${weekday(sim.t.old.day)} left was on ${compass(sim.t.old.windFrom + 180)}-facing ones` : ''}. Look for a line on the map that stays off them.` : `Slab was sitting on slopes that drop to your ${faces.loadedSide}. Hold the slope lens and stay off the hatching.`;
  if (rival) { const d = sim.score - rival.score, who = rival.name || 'the ghost'; $('endNote').textContent = how !== 'road' ? $('endNote').textContent : `${d >= 0 ? `You beat ${who}` : `${who[0].toUpperCase() + who.slice(1)} beat you`} by ${Math.abs(d).toLocaleString()} points${rival.how === 'road' ? `, and you were ${Math.abs(sim.time - rival.time).toFixed(1)} s ${sim.time <= rival.time ? 'faster' : 'slower'}` : ''}.`; }
  judge(how); reveal();
  $('endScore').textContent = sim.score.toLocaleString(); $('endBest').textContent = best ? 'New best for this zone' : prev ? `Best ${prev.toLocaleString()}` : '';
  const m = Math.floor(sim.time / 60), s = Math.floor(sim.time % 60);
  const rows = [['Untracked', `${Math.round(sim.freshDist)} m`], ['Longest link', `${sim.bestLinks} turns`], ['Top speed', `${Math.round(sim.top * 2.237)} mph`], ['Air', `${sim.airTotal.toFixed(1)} s`], ['Biggest drop', `${Math.round(sim.bestDrop * 3.28)} ft`], ['Time', `${m}:${String(s).padStart(2, '0')}`]];
  if (sim.bonus?.clean) rows.push(['No slides', '+1,500']); if (sim.bonus?.up) rows.push(['No falls', '+1,000']);
  if (sim.gaps) rows.push(['Tree gaps', sim.gaps]); if (sim.pillowed) rows.push(['Pillows', sim.pillowed]);
  if (sim.t.corn) rows.push(['Corn', `${Math.round(sim.cornDist)} m`]);
  if (sim.treed) rows.push(['Storm trees', `+${sim.treed.toLocaleString()}`]);
  if (sim.spots.length) rows.push(['Safe spots', `${sim.spots.filter(q => q.done).length} of ${sim.spots.length}`]);
  if (pal?.solo) rows.push(['One at a time', `+${pal.solo * SOLO}`]);
  if (climb?.gear) rows.push(['Dropped in', clock(climb.dropAt)], ['Changeovers', `${climb.gear.car + climb.gear.top} min`]);
  if (sim.marks) rows.push(['Held your line', `${Math.round(sim.held * 100)}%${sim.bonus?.plan ? ` +${sim.bonus.plan.toLocaleString()}` : ''}`]);
  $('stats').replaceChildren(...rows.map(([a, b]) => { const d = document.createElement('div'), x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; d.append(x, y); return d; }));
  clearTimeout(overT); overT = setTimeout(ended, how === 'road' ? 500 : 1300);
}
function hud() {
  $('score').textContent = Math.round(sim.score).toLocaleString(); $('mult').textContent = sim.mult > 1 ? `×${sim.mult}` : '';
  $('speed').textContent = Math.round(sim.speed * 2.237); if (sim.nav) needle();
  if (sim.twin) { const d = Math.round((sim.p.z - sim.twin.p.z) * 3.28); $('gap').textContent = `${foe()}: ${Math.abs(d)} ft ${d >= 0 ? 'back' : 'ahead'}`; } else if (live?.rival) $('gap').textContent = liveGap(); else if (ghost && !ghost.over) { const d = Math.round((sim.p.z - ghost.p.z) * 3.28); $('gap').textContent = `${rival.name || 'Ghost'}: ${Math.abs(d)} ft ${d >= 0 ? 'back' : 'ahead'}`; } else $('gap').textContent = sim.sled ? `${sim.time.toFixed(1)} s` : '';
  if (sim.speed > 15.5 && !sim.replay && !sim.sled && !store.get('skidTip') && !$('toast').classList.contains('show')) { store.set('skidTip', '1'); toast(coarse ? 'Too fast? Tap Skid.' : `Too fast? Press ${keyName(set.keys.skid)} to skid.`, 'info', 3000); }
  const gate = sim.t.rope && !sim.out && !sim.replay && sim.p.z > 40, q = gate ? { x: sim.sled ? sim.p.x : 0, z: sim.t.rope } : sim.spots.find(s => !s.done && s.z > sim.p.z - 14), own = !gate && sim.meets?.next, sight = sim.nav ? bearing.NEAR : 160, to = own && Math.hypot(own.x - sim.p.x, own.z - sim.p.z) < sight ? own : q, far = to ? Math.hypot(to.x - sim.p.x, to.z - sim.p.z) : 1e9; $('safe').classList.toggle('on', far < sight);
  if (far < sight) { $('safe').firstElementChild.style.transform = `rotate(${-(Math.atan2(to.x - sim.p.x, to.z - sim.p.z) - r.camYaw)}rad)`; $('safe').lastElementChild.textContent = to === own ? far < meet.RADIUS ? 'Stop here' : `Your stop ${Math.round(far * 3.28)} ft` : sim.sled ? `Top ${Math.round(far * 3.28)} ft` : gate ? `Gate ${Math.round(far * 3.28)} ft` : sim.inSpot ? 'Stop here to bank' : `Safe spot ${Math.round(far * 3.28)} ft`; }
  $('signs').hidden = !(live?.race && live.hands.ready && !live.gone && !live.you); $('bWait').hidden = !pal?.canAsk || !!sim.meets?.holding; $('bLost').hidden = !(sim.nav && sim.speed < 2 && refix.canAsk(sim));
  $('drop').style.transform = `translateY(${Math.max(0, Math.min(1, sim.p.z / sim.t.length)) * 100}%)`;
  $('stress').style.opacity = sim.stress > 0.06 ? 1 : 0; $('stressBar').style.transform = `scaleX(${sim.stress})`; $('stress').classList.toggle('hot', sim.stress > 0.42);
  const c = $('chase'), near = sim.nearest ?? 999; if (guide) nudge(); c.classList.toggle('on', near < 90);
  if (near < 90) { let x = 0, z = 0; for (const d of sim.snow) { x += d.x; z += d.z; } const n = sim.snow.length || 1, q = Math.atan2(x / n - sim.p.x, z / n - sim.p.z) - r.camYaw; c.firstElementChild.style.transform = `rotate(${-q}rad)`; c.lastElementChild.textContent = `Slide ${Math.round(near * 3.28)} ft`; }
  // Arrow points where the wind is blowing, relative to the view
  const a = Math.atan2(sim.t.wind.x, sim.t.wind.z) - r.camYaw; $('windArrow').style.transform = `rotate(${-a}rad)`;
  body.classList.toggle('lens', lensOn()); $('bLens').classList.toggle('on', lensLock); $('bLens').setAttribute('aria-pressed', lensLock);
}
// In the cloud: a strip of compass with the leg's bearing marked on it, and the altimeter
const TAPE = 1.7;
function needleTape() { if (!$('ndTape').childElementCount) $('ndTape').innerHTML = `<svg width="${1080 * TAPE}" height="34" viewBox="0 0 ${1080 * TAPE} 34">${Array.from({ length: 72 }, (_, i) => { const d = i * 15, x = d * TAPE, name = d % 45 ? '' : bearing.point(d); return `<path d="M${x} 34v${name ? -7 : -11}" stroke="#14202e" stroke-width="${name ? 3 : 2}"/>${name ? `<text x="${x}" y="22" text-anchor="middle" font-size="19" font-weight="800" fill="#14202e">${name}</text>` : ''}`; }).join('')}</svg>`; }
function needle() {
  const v = sim.nav, q = v.leg; if (!q || v.deg == null) return;
  const half = $('ndTape').parentNode.clientWidth / 2, off = bearing.apart(q.deg, v.deg) * TAPE, edge = half - 12; $('ndTape').style.transform = `translateX(${(half - (v.deg + 360) * TAPE).toFixed(1)}px)`; $('ndMark').style.transform = `translateX(${Math.max(-edge, Math.min(edge, off)).toFixed(1)}px)`; $('ndMark').dataset.on = Math.abs(off) < 12 * TAPE;
  const ft = `${(Math.round(v.ft / 10) * 10).toLocaleString('en-US')} ft`, say = `Leg ${v.at + 1}: ${bearing.degrees(q.deg)} ${v.at === v.legs.length - 1 ? 'to the bottom' : `until ${q.ft.toLocaleString('en-US')} ft`}`; if ($('ndFt').textContent !== ft) $('ndFt').textContent = ft; if ($('ndSay').textContent !== say) $('ndSay').textContent = say;
}
// Two reminders on the way down, once each, and never over a warning
function nudge() {
  if (sim.over || sim.replay || sim.snow.length || sim.stress > 0.06) return; if (!guide.a && sim.time > 4) { guide.a = 1; toast('Your line is flagged. Follow it down.', 'info', 3000); }
  if (!guide.b && sim.time > 13) { guide.b = 1; toast(coarse ? 'Tap Slope lens to see loaded snow.' : `Hold ${keyName(set.keys.lens)} to see loaded snow.`, 'info', 3000); }
}
// The ground for the next round of a map drill. Some runs are too deep in the trees to see far from. Those go to another run. Null when it didn't load, or the player has left
// Now and then no run has what is asked for on that morning. Then it is another morning's turn, where the drill deals mornings (`any`)
async function nextRun(q, find, here, show, more = 3) {
  for (let n = 0; n < st.lines.length; n++) {
    if (n) { q.skip.push(q.set[q.at]); const left = st.lines.map(l => l.id).filter(id => !q.skip.includes(id)), fresh = left.filter(id => !q.set.includes(id)), from = fresh.length ? fresh : left; if (!from.length) break; q.set[q.at] = from[Math.floor(Math.random() * from.length)]; show(); }
    const line = q.set[q.at]; try { await st.fetch(line); } catch { if (here()) { q.at--; q.step = 'lost'; show(); } return null; } await new Promise(f => setTimeout(f, 40)); if (!here()) return null;
    const t = new RealTerrain(st.lines.find(l => l.id === line), st.grids[line], { ...plainRead(q.day || st.day), k: 0 }, st.trees[line]), p = find(t); if (p) return { t, p };
  }
  if (q.any && more) { q.day = q.days[q.at] = q.any(q.kinds[q.at]); q.skip = []; return nextRun(q, find, here, show, more - 1); }
  q.at--; q.step = 'lost'; show(); return null;
}
// Mark up the forecast: five real forecasts, as issued. Tap the lines that matter, then see what each one means
let paper = null;
function openMarks() {
  const seen = calls(), had = new Set(log().map(e => e.day)), day = pickDaily(iso(), st.list, st.lines.map(l => l.id))?.day, kept = {}, set = markup.deal(st.list.filter(d => st.nws[d]), d => kept[d] ||= markup.sheet(plainRead(d)), Math.random, d => d === day || d in seen || had.has(d)); if (!set) return;
  audio.start(); paper = { set: one(set), at: 0, mine: new Set(), says: [], step: 'look' }; setState('marks'); showMarks(); $('marks').scrollTop = 0; $('mkHead').focus({ preventScroll: true });
}
function showMarks() {
  const q = paper, s = q.set[q.at], b = plainRead(s.day), end = q.step === 'end', said = q.step === 'said', v = said ? q.says.at(-1) : end ? markup.endSay(q.says) : null; $('marks').dataset.step = q.step;
  $('mkRound').textContent = end ? 'Five forecasts, done' : roundSay(`Forecast ${q.at + 1} of ${q.set.length}`); $('mkDay').textContent = end ? '' : nice(s.day); $('mkAsk').hidden = !!v; $('mkText').textContent = 'Tap the lines that matter for avalanches. Leave the rest.'; $('mkPaper').hidden = end; $('mkNotes').hidden = !said;
  $('mkSaid').hidden = !v; if (v) { $('mkSaid').dataset.good = end ? v.good : v.points === 2 ? true : v.points ? null : false; $('mkTitle').textContent = v.title; $('mkWhy').textContent = v.text; $('mkLump').innerHTML = lump($('mkSaid').dataset.good === 'true' ? 'happy' : $('mkSaid').dataset.good === 'false' ? 'side' : 'neutral', end ? 96 : 64); }
  if (!end) {
    $('mkIssued').textContent = `Stevens Pass, issued at ${new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(new Date(s.issued + 'Z'))}`; $('mkWarn').textContent = b.forecast.headline; $('mkGround').textContent = `On the ground at the pass: ${Math.round(b.depth)} in. of snow, ${b.new72 >= 1 ? `${Math.round(b.new72)} in. of it new in three days` : 'none of it new in three days'}.`; let i = 0;
    $('mkLines').replaceChildren(...s.parts.map(p => { const e = made('p'); e.append(made('b', p.name), ' '); for (const l of p.all) { const at = i++, c = made('span', l.text.trimEnd()), on = q.mine.has(at); if (said) { const how = l.say === 'yes' ? on ? 'hit' : 'missed' : on && l.say === 'no' ? 'over' : ''; if (how) { c.dataset.how = how; c.append(made('i', { hit: ' Matters. You marked it.', missed: ' Matters. You missed it.', over: ' You could have skipped it.' }[how])); } } else tapLine(c, q.mine, at); e.append(c, l.text.slice(l.text.trimEnd().length)); } return e; }));
  }
  if (said) { $('mkList').replaceChildren(...markup.notes(s, q.mine).map(n => { const li = made('li'); li.dataset.how = n.how; li.append(made('b', n.line), made('span', n.why)); return li; })); $('mkDid').replaceChildren(made('b', 'How the day went. '), mornings.after(b).did); }
  $('mkGo').textContent = end ? 'Five more' : !said ? 'Check my marks' : onward(q.at === q.set.length - 1, 'Next forecast'); $('mkLeave').textContent = end ? 'Done' : 'Leave';
  if (end) { const a = made('a', 'a class'), f = made('a', 'the current avalanche forecast'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; f.href = 'https://nwac.us/avalanche-forecast/'; for (const e of [a, f]) { e.target = '_blank'; e.rel = 'noopener'; } $('mkNote').replaceChildren(`${markup.tallyText(markup.parse(store.get('marks')))} A weather forecast is not an avalanche forecast. For a real day, read `, f, '. This is game practice, not avalanche training. Learn the real thing in ', a, '.'); } else $('mkNote').textContent = said ? "The game's own reading of the text. Lines left plain could go either way, or can be skipped. A quiet forecast never makes a slope safe." : '';
}
function marksOn() {
  if (bagOn()) return; const q = paper; if (q.step === 'end') { openMarks(); return; }
  if (q.step === 'look') { const s = q.set[q.at], v = markup.judge(s, q.mine); q.says.push(v); learn('marks', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330); store.set('calls', JSON.stringify(addCall(calls(), s.day, 0))); if (q.says.length === q.set.length) setDone('marks', JSON.stringify(markup.add(markup.parse(store.get('marks')), markup.endSay(q.says).sum))); }   // how the day went is out now, so the game never asks for your own call on it
  else if (q.at === q.set.length - 1) q.step = 'end'; else { q.at++; q.mine = new Set(); q.step = 'look'; }
  showMarks(); $('marks').scrollTop = 0; $(q.step === 'look' ? 'mkHead' : 'mkGo').focus({ preventScroll: true });
}
// Which day left the weak layer? Ten days of weather with no words on them. Tap the day that left something bad in the snow, or say nothing stands out
let weak = null;
function openWeak() {
  const seen = calls(), had = new Set(log().map(e => e.day)), kept = {}, set = weakday.deal(st.list, d => (d in kept ? kept[d] : kept[d] = weakday.sheet(st.days, d)), Math.random, d => d in seen || had.has(d)); if (!set) return;
  audio.start(); weak = { set: one(set), at: 0, pick: null, says: [], step: 'look' }; setState('weak'); showWeak(); $('weak').scrollTop = 0; $('wlHead').focus({ preventScroll: true });
}
function weakPick(i) { const q = weak; if (q?.step !== 'look') return; q.pick = q.pick === i ? null : i; audio.blip(440); for (const [k, b] of [...$('wlDays').children].entries()) b.setAttribute('aria-pressed', q.pick === k); $('wlNone').setAttribute('aria-pressed', q.pick === -1); $('wlTell').textContent = q.pick >= 0 && q.pick !== null ? dayText(q.set[q.at].list[q.pick]) : ''; $('wlGo').disabled = q.pick === null; }
function showWeak() {
  const q = weak, s = q.set[q.at], end = q.step === 'end', said = q.step === 'said', v = said ? q.says.at(-1) : end ? weakday.endSay(q.says) : null; $('weak').dataset.step = q.step; $('wlRound').textContent = end ? 'Five mornings, done' : roundSay(`Morning ${q.at + 1} of ${q.set.length}`); $('wlDay').textContent = end ? '' : nice(s.day);
  $('wlAsk').hidden = !!v; verdictBox('wl', v, end); $('wlPic').hidden = end; $('wlNone').hidden = !!v; $('wlTell').hidden = !!v; $('wlNotes').hidden = !said; $('wlGo').textContent = end ? 'Five more' : !said ? 'Check it' : onward(q.at === q.set.length - 1, 'Next morning'); $('wlLeave').textContent = end ? 'Done' : 'Leave'; $('wlGo').disabled = q.step === 'look';
  if (!end) {
    $('wlPic').innerHTML = chart(s.list, said ? s.notes : []); const box = made('div'); box.id = 'wlDays'; if (said) { if (q.pick >= 0) { const m = made('i', 'You'); m.style.gridColumn = q.pick + 1; box.append(m); } } else box.append(...s.list.map((d, i) => { const b = made('button'); b.type = 'button'; b.setAttribute('aria-label', dayText(d)); b.setAttribute('aria-pressed', false); b.onclick = () => weakPick(i); return b; })); $('wlPic').append(box);
    $('wlNone').setAttribute('aria-pressed', false); $('wlTell').textContent = "Tap a day to see its numbers. That's your pick until you tap another.";
  }
  if (said) $('wlNotes').replaceChildren(...weakday.notesOf(s).map(n => { const li = made('li'); if (n.head) li.append(made('b', `${n.when}: ${n.head}. `)); li.append(n.text); return li; }));
  if (end) classNote($('wlNote'), `${weakday.tallyText(weakday.parse(store.get('weak')))} Weather is a hint. Only looking at the snow tells you what's in it.`); else $('wlNote').textContent = said ? GUESS : 'Real readings from the Stevens Pass SNOTEL station, 3,940 ft, up to midnight before that morning.';
}
function weakOn() {
  if (bagOn()) return; const q = weak; if (q.step === 'end') { openWeak(); return; }
  if (q.step === 'look') { if (q.pick === null) return; const v = weakday.judge(q.set[q.at], q.pick); q.says.push(v); learn('weak', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330); if (q.says.length === q.set.length) setDone('weak', JSON.stringify(weakday.add(weakday.parse(store.get('weak')), weakday.endSay(q.says).sum))); }
  else if (q.at === q.set.length - 1) q.step = 'end'; else { q.at++; q.pick = null; q.step = 'look'; }
  showWeak(); $('weak').scrollTop = 0; $(q.step === 'look' ? 'wlHead' : 'wlGo').focus({ preventScroll: true });
}
// Which view is this map? A dot and an arrow on a piece of topo map, and three stills of the real hill to choose from
let sight = null;
function openViews() { const set = which.deal(st.lines.map(l => l.id)); if (!set) return; audio.start(); undress(); r.setGhost(null); sight = { set: one(set), at: -1, says: [], step: 'wait', skip: [] }; setState('views'); viewNext(); $('vwHead').focus({ preventScroll: true }); }
async function viewNext() {
  const q = sight; q.at++; q.step = 'wait'; q.q = q.pick = null; showViews(); $('views').scrollTop = 0; const got = await nextRun(q, which.find, () => sight === q && state === 'views', showViews); if (!got) return; const { t, p } = got;
  const v = new Vista(r.gl, t), w = coarse && innerWidth < 860 ? 760 : 1000; q.shots = p.views.map(o => v.shot(o, w, Math.round(w / 2.9))); v.free(); r.first = true; r.resize(); q.t = t; q.q = p; q.step = 'look'; showViews();
}
function viewPick(i) {
  const q = sight; if (q?.step !== 'look') return; q.pick = i; q.says.push(which.judge(q.q, i)); learn('views', q.says.at(-1)); q.step = 'said'; audio.blip(q.says.at(-1).good ? 660 : 330);
  if (q.says.length === q.set.length) setDone('views', JSON.stringify(which.add(which.parse(store.get('views')), which.endSay(q.says).sum))); showViews(); $('views').scrollTop = 0; $('vwNext').focus({ preventScroll: true });
}
function viewOn() { if (bagOn()) return; const q = sight; if (q.step === 'end') openViews(); else if (q.step === 'said' && q.says.length === q.set.length) { q.step = 'end'; showViews(); $('views').scrollTop = 0; $('vwNext').focus({ preventScroll: true }); } else { viewNext(); $('vwHead').focus({ preventScroll: true }); } }
function showViews() {
  const q = sight, { step } = q, end = step === 'end', said = step === 'said', v = said ? q.says.at(-1) : end ? which.endSay(q.says) : null, live = said || step === 'look'; $('views').dataset.step = step;
  $('vwRound').textContent = end ? 'Five maps, done' : roundSay(`Map ${Math.min(q.set.length, q.at + (step === 'lost' ? 2 : 1))} of ${q.set.length}`); $('vwWhere').textContent = live ? q.t.meta.name : ''; $('vwAsk').hidden = end; $('vwText').textContent = step === 'lost' ? 'That map did not load.' : step === 'wait' ? 'Off to the next spot.' : said ? '' : "Stand on the dot and look where the arrow points. Tap what you'd see."; $('vwText').hidden = said;
  $('vwSaid').hidden = !v; if (v) { $('vwSaid').dataset.good = v.good; $('vwTitle').textContent = v.title; $('vwWhy').textContent = v.text; $('vwLump').innerHTML = lump(v.good ? 'happy' : v.good === false ? 'side' : 'neutral', end ? 96 : 64); }
  $('vwMap').style.visibility = live ? '' : 'hidden'; if (live) drawPatch($('vwMap'), q.t, q.q, said);
  $('vwPics').hidden = end; $('vwPics').replaceChildren(...[0, 1, 2].map(i => { const b = made('button'), c = made('canvas'), right = live && i === q.q.right, mine = i === q.pick; b.type = 'button'; b.dataset.at = 'ABC'[i]; b.disabled = step !== 'look'; if (live) drawView(c, q.shots[i], q.q.views[i], said); if (said) { b.dataset.right = right; b.hidden = !right && !mine; } const tag = said ? mine ? 'Your pick' : 'From the dot' : 'ABC'[i]; b.setAttribute('aria-label', said ? mine && right ? 'Your pick, and the right one' : tag : `View ${tag}`); b.append(c, made('b', tag)); b.onclick = () => viewPick(i); return b; }));
  $('vwNext').parentElement.hidden = step === 'look' || step === 'wait'; $('vwNext').textContent = end ? 'Five more' : step === 'lost' ? 'Try again' : onward(q.says.length === q.set.length, 'Next map'); $('vwLeave').textContent = end ? 'Done' : 'Leave';
  if (end) { const a = made('a', 'a class'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; a.target = '_blank'; a.rel = 'noopener'; $('vwNote').replaceChildren(`${which.tallyText(which.parse(store.get('views')))} Drawn from lidar. Game practice, not navigation or avalanche training. Learn to use a real map in `, a, '.'); } else $('vwNote').textContent = said ? '' : 'Up the run is at the top of the map. 40 ft between lines.';
}
// Which track is this profile? One climb from the side, and three ways up on the map to match it with
let shape = null;
function openClimbs() { const set = profiles.deal(st.lines.map(l => l.id)); if (!set) return; audio.start(); shape = { set: one(set), kinds: profiles.kinds(), at: -1, says: [], step: 'wait', skip: [] }; setState('climbs'); climbsNext(); $('ctHead').focus({ preventScroll: true }); }
async function climbsNext() { const q = shape; q.at++; q.step = 'wait'; q.q = q.pick = null; showClimbs(); $('climbs').scrollTop = 0; const got = await nextRun(q, t => profiles.find(t, q.kinds[q.at]), () => shape === q && state === 'climbs', showClimbs); if (!got) return; q.t = got.t; q.q = got.p; q.step = 'look'; showClimbs(); }
function climbPick(i) {
  const q = shape; if (q?.step !== 'look') return; const v = profiles.judge(q.q, i); q.pick = i; q.says.push(v); learn('climbs', v); q.step = 'said'; audio.blip(v.good ? 660 : 330);
  if (q.says.length === q.set.length) setDone('climbs', JSON.stringify(profiles.add(profiles.parse(store.get('climbs')), profiles.endSay(q.says).sum))); showClimbs(); $('climbs').scrollTop = 0; $('ctNext').focus({ preventScroll: true });
}
// A tap on the map picks the track under it
function climbTap(e) { const q = shape; if (q?.step !== 'look') return; const b = $('ctMap').getBoundingClientRect(), k = profiles.SIZE / b.width, x = q.q.patch.x + (e.clientX - b.left) * k, z = q.q.patch.z + (e.clientY - b.top) * k, far = q.q.tracks.map(a => Math.min(...a.S.map(p => Math.hypot(p.x - x, p.z - z)))), i = far.indexOf(Math.min(...far)); if (far[i] < 24 * k) climbPick(i); }
function climbsOn() { if (bagOn()) return; const q = shape; if (q.step === 'end') openClimbs(); else if (q.step === 'said' && q.says.length === q.set.length) { q.step = 'end'; showClimbs(); $('climbs').scrollTop = 0; $('ctNext').focus({ preventScroll: true }); } else { climbsNext(); $('ctHead').focus({ preventScroll: true }); } }
function showClimbs() {
  const q = shape, { step } = q, end = step === 'end', said = step === 'said', live = said || step === 'look', v = said ? q.says.at(-1) : end ? profiles.endSay(q.says) : null; $('climbs').dataset.step = step; verdictBox('ct', v, end);
  $('ctRound').textContent = end ? 'Five climbs, done' : roundSay(`Climb ${Math.min(q.set.length, q.at + (step === 'lost' ? 2 : 1))} of ${q.set.length}`); $('ctWhere').textContent = live ? q.t.meta.name : ''; $('ctAsk').hidden = !!v; $('ctText').textContent = step === 'lost' ? 'That map did not load.' : step === 'wait' ? 'Off to the next climb.' : 'One climb, seen from the side. Which track on the map climbs like that?';
  for (const id of ['ctSide', 'ctMap']) { $(id).hidden = end || step === 'lost'; $(id).style.visibility = live ? '' : 'hidden'; } if (live) { drawClimb($('ctSide'), q.q, q.pick); drawTracks($('ctMap'), q.t, q.q, q.pick); $('ctSide').setAttribute('aria-label', `A climb seen from the side, ${profiles.feet(q.q.tracks[q.q.right].len)} ft long and ${profiles.feet(q.q.tracks[q.q.right].gain)} ft up`); }
  $('ctPicks').hidden = !live || said; if (live && !said) $('ctPicks').replaceChildren(...q.q.tracks.map((_, i) => { const b = made('button', profiles.LETTERS[i]); b.type = 'button'; b.style.setProperty('--tint', TINTS[i]); b.setAttribute('aria-label', `Track ${profiles.LETTERS[i]}`); b.onclick = () => climbPick(i); return b; }));
  $('ctNext').hidden = step === 'look' || step === 'wait'; $('ctNext').textContent = end ? 'Five more' : step === 'lost' ? 'Try again' : onward(q.says.length === q.set.length, 'Next climb'); $('ctLeave').textContent = end ? 'Done' : 'Leave';
  if (end) classNote($('ctNote'), profiles.tallyText(profiles.parse(store.get('climbs')))); else $('ctNote').textContent = said ? `${v.good ? '' : `Dashes: track ${profiles.LETTERS[q.pick]}, your pick. `}A profile shows how hard a way up is. It says nothing about the slopes above it.` : live ? 'Lines are 40 ft apart, on the map and on the profile. Up the run is at the top.' : '';
}
// When does it turn to corn? A ringed slope on a real spring morning. Read which way it faces, then set the clock. The estimate is never on this page
let sunny = null;
function openRipe() {
  const seen = calls(), had = new Set(log().map(e => e.day)), kept = {}, brief = d => (kept[d] ??= (b => ({ b, w: weather(b) }))(plainRead(d))), all = st.list.filter(d => { const m = +d.slice(5, 7); return m >= 3 && m <= 6 && ripe.cornWorthy(brief(d).b, brief(d).w); }), can = {};
  const set = ripe.deal(st.lines.map(l => l.id), all, d => (can[d] ??= ripe.offers(brief(d).b, brief(d).w)), Math.random, d => d in seen || had.has(d)); if (!set) return; const five = one(set);
  audio.start(); sunny = { set: five.map(s => s.line), kinds: five.map(s => s.kind), days: five.map(s => s.day), brief, any: k => { const fit = all.filter(d => can[d]?.has(k) || (can[d] ??= ripe.offers(brief(d).b, brief(d).w)).has(k)); return fit[Math.floor(Math.random() * fit.length)]; }, at: -1, says: [], step: 'wait', skip: [] }; setState('ripe'); ripeNext(); $('rpHead').focus({ preventScroll: true });
}
async function ripeNext() {
  const q = sunny; q.at++; q.step = 'wait'; q.q = null; q.day = q.days[q.at]; q.skip = []; $('rpHour').value = ripe.START; ripeHour(); showRipe(); $('ripe').scrollTop = 0; const got = await nextRun(q, t => ripe.find(t, q.brief(q.day).b, q.brief(q.day).w, q.kinds[q.at]), () => sunny === q && state === 'ripe', showRipe); if (!got) return; q.t = got.t; q.q = got.p; q.step = 'look'; showRipe();
}
function ripeHour(by = 0) { const e = $('rpHour'); if (by) e.value = +e.value + by * ripe.STEP; const s = clock(+e.value); $('rpClock').textContent = s; e.setAttribute('aria-valuetext', s); }
function ripeSay(hour) {
  const q = sunny; if (q?.step !== 'look') return; const v = ripe.judge(q.q, hour); q.hour = hour; q.says.push(v); learn('ripe', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330);
  if (q.says.length === q.set.length) setDone('ripe', JSON.stringify(ripe.add(ripe.parse(store.get('ripe')), ripe.endSay(q.says).sum))); showRipe(); $('ripe').scrollTop = 0; $('rpNext').focus({ preventScroll: true });
}
function ripeOn() { if (bagOn()) return; const q = sunny; if (q.step === 'end') openRipe(); else if (q.step === 'said' && q.says.length === q.set.length) { q.step = 'end'; showRipe(); $('ripe').scrollTop = 0; $('rpNext').focus({ preventScroll: true }); } else { ripeNext(); $('rpHead').focus({ preventScroll: true }); } }
function showRipe() {
  const q = sunny, { step } = q, end = step === 'end', said = step === 'said', live = said || step === 'look', v = said ? q.says.at(-1) : end ? ripe.endSay(q.says) : null; $('ripe').dataset.step = step; verdictBox('rp', v, end);
  $('rpRound').textContent = end ? 'Five slopes, done' : roundSay(`Slope ${Math.min(q.set.length, q.at + (step === 'lost' ? 2 : 1))} of ${q.set.length}`); $('rpWhere').textContent = said ? `${q.t.meta.name}, ${nice(q.day)}` : live ? nice(q.day) : ''; $('rpAsk').hidden = !!v; $('rpText').textContent = step === 'lost' ? 'That map did not load.' : step === 'wait' ? 'Off to the next slope.' : 'It froze last night and the sun is coming. When would you ski the slope in the ring?';
  $('rpMap').hidden = end || step === 'lost'; $('rpMap').style.visibility = live ? '' : 'hidden'; $('rpDay').hidden = !live; $('rpPick').hidden = step !== 'look'; $('rpStrip').hidden = !said;
  if (live) { const { b, w } = q.brief(q.day); drawFacing($('rpMap'), q.t, q.q, said); $('rpMap').setAttribute('aria-label', `Topo map with a ring on the slope${said ? `. It faces ${q.q.side}` : ' and an arrow to the north'}`); $('rpDay').replaceChildren(made('b', ripe.morning(b, w)), ` ${ripe.place(q.q)}`); } if (said) $('rpStrip').innerHTML = ripe.strip(q.q, q.hour);
  $('rpNext').hidden = step === 'look' || step === 'wait'; $('rpNext').textContent = end ? 'Five more' : step === 'lost' ? 'Try again' : onward(q.says.length === q.set.length, 'Next slope'); $('rpLeave').textContent = end ? 'Done' : 'Leave';
  if (end) classNote($('rpNote'), `${ripe.tallyText(ripe.parse(store.get('ripe')))} The hours are the game's own estimate. On a real hill, push a pole in and see.`); else $('rpNote').textContent = said ? "The hours are the game's own estimate, and shade from ridges isn't counted. Corn is not the same as safe." : live ? 'Lines are 40 ft apart. N points north.' : '';
}
// Sketch the profile: one track on the map, and a chart to draw its climb on. Every dot on the map is a line on the chart// When does the sun get there? Four slopes on one real mountain, tapped in the order the sun reaches them. Then the clock slides and the shade moves
let rising = null; const hills = {};
const hillGrid = async id => hills[id] ||= sunup.read(await fetch(`data/map/${id}.u16`).then(f => { if (!f.ok) throw 0; return f.arrayBuffer(); })), springs = () => st.list.filter(d => /-0[3-6]-/.test(d) && (b => cornDay(b, weather(b)))(plainRead(d)));
function openSun() { const set = sunup.deal(Object.keys(st.peaks), springs()); if (!set) return; audio.start(); rising = { set: one(set), kinds: sunup.kinds(), at: -1, says: [], mine: [], step: 'wait' }; setState('sunup'); sunNext(); $('suHead').focus({ preventScroll: true }); }
async function sunNext() {
  const q = rising, here = () => rising === q && state === 'sunup'; q.at++; q.step = 'wait'; q.q = q.base = null; q.mine = []; showSun(); $('sunup').scrollTop = 0; const s = q.set[q.at];
  try { q.h = await hillGrid(s.hill); await new Promise(f => setTimeout(f, 40)); if (!here()) return; q.q = sunup.find(q.h, s.day, q.kinds[q.at]); if (!q.q) throw 0; q.step = 'look'; } catch { if (!here()) return; q.at--; q.step = 'lost'; } showSun();
}
function sunPick(i) { const q = rising; if (q?.step !== 'look') return; const n = q.mine.indexOf(i); n < 0 ? q.mine.push(i) : q.mine.splice(n, 1); if (n < 0 && q.mine.length === sunup.SPOTS - 1) q.mine.push([0, 1, 2, 3].find(k => !q.mine.includes(k))); audio.blip(440 + 50 * q.mine.length); sunMap(); sunPicks(); }
function sunTap(e) { const q = rising; if (q?.step !== 'look') return; const b = $('suMap').getBoundingClientRect(), k = b.width / sunup.VIEW, far = q.q.spots.map(p => Math.hypot((p.i - q.q.x) * k - e.clientX + b.left, (p.j - q.q.y) * k - e.clientY + b.top)), i = far.indexOf(Math.min(...far)); if (far[i] < 34) sunPick(i); }
function sunHour(t) { const q = rising; if (q?.step !== 'said') return; q.hour = t; $('suHour').value = t; $('suClock').textContent = sunup.quarter(t); $('suHour').setAttribute('aria-valuetext', sunup.quarter(t)); sunMap(); [...$('suRows').children].forEach(b => { b.dataset.lit = t >= +b.dataset.at - 0.01; }); }
function sunMap() { const q = rising, w = $('suMap').clientWidth || 340; if (q.base?.wide !== w) q.base = drawHill(q.h, q.q, w); drawSunup($('suMap'), q.h, q.q, q.base, q.mine, q.step === 'said' ? q.hour : null, q.step === 'said' ? sunAt(q.q.day, q.hour) : null); }
function sunPicks() { const q = rising; $('suGo').disabled = q.step === 'look' && q.mine.length < sunup.SPOTS; [...$('suPicks').children].forEach((b, i) => { const n = q.mine.indexOf(i); b.setAttribute('aria-pressed', n >= 0); b.lastChild.textContent = n < 0 ? '' : ['1st', '2nd', '3rd', '4th'][n]; }); }
function sunOnward() {
  if (rising.step !== 'look' && bagOn()) return; const q = rising; if (q.step === 'end') { openSun(); return; }
  if (q.step === 'look') { if (q.mine.length < sunup.SPOTS) return; const v = sunup.judge(q.q, q.mine); q.says.push(v); learn('sunup', v); q.step = 'said'; q.hour = q.q.spots[q.q.real[1]].at + 0.1; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330); if (q.says.length === q.set.length) setDone('sunup', JSON.stringify(sunup.add(sunup.parse(store.get('sunup')), sunup.endSay(q.says).sum))); }
  else if (q.step === 'said' && q.says.length === q.set.length) q.step = 'end'; else { sunNext(); $('suHead').focus({ preventScroll: true }); return; }
  showSun(); $('sunup').scrollTop = 0; $('suGo').focus({ preventScroll: true });
}
function showSun() {
  const q = rising, { step } = q, end = step === 'end', said = step === 'said', live = said || step === 'look', v = said ? q.says.at(-1) : end ? sunup.endSay(q.says) : null; $('sunup').dataset.step = step; verdictBox('su', v, end);
  $('suRound').textContent = end ? 'Five mornings, done' : roundSay(`Morning ${Math.min(q.set.length, q.at + (step === 'lost' ? 2 : 1))} of ${q.set.length}`); $('suWhere').textContent = live ? st.peaks[q.set[q.at].hill] : ''; $('suAsk').hidden = !!v; $('suText').textContent = step === 'lost' ? 'That map did not load.' : step === 'wait' ? 'Off to the next mountain.' : `${nice(q.q.day)}, clear sky. ${sunup.intro(q.q)} Tap the slopes in the order they get it.`;
  $('suMap').hidden = end || step === 'lost'; $('suMap').style.visibility = live ? '' : 'hidden'; $('suPicks').hidden = step !== 'look'; $('suTime').hidden = $('suRows').hidden = !said;
  if (step === 'look') $('suPicks').replaceChildren(...[...sunup.LETTERS].map((l, i) => { const b = made('button', l); b.type = 'button'; b.setAttribute('aria-label', `Slope ${l}, faces ${sunup.way(q.q.spots[i].faces)}`); b.append(made('small')); b.onclick = () => sunPick(i); return b; }));
  if (said) { const lo = Math.floor(q.q.rise * 4) / 4; $('suHour').min = lo; $('suHour').max = Math.max(12, Math.ceil(q.q.spots[q.q.real.at(-1)].at + 1)); $('suHour').value = q.hour; $('suRows').replaceChildren(...q.q.real.map((i, n) => { const p = q.q.spots[i], b = made('button'), at = q.mine.indexOf(i); b.type = 'button'; b.dataset.at = p.at; const t = made('span', sunup.why(p, q.q)); if (at !== n) t.append(' ', made('em', `You said ${['first', 'second', 'third', 'last'][at]}.`)); b.append(made('i', sunup.LETTERS[i]), made('b', sunup.quarter(p.at)), t); b.onclick = () => { sunHour(p.at + 0.1); audio.blip(560); }; return b; })); }
  if (live) { sunPicks(); said ? sunHour(q.hour) : sunMap(); }
  $('suGo').hidden = step === 'wait'; $('suGo').disabled = step === 'look' && q.mine.length < sunup.SPOTS; $('suGo').textContent = end ? 'Five more' : step === 'lost' ? 'Try again' : step === 'look' ? 'Check it' : onward(q.says.length === q.set.length, 'Next morning'); $('suLeave').textContent = end ? 'Done' : 'Leave';
  if (end) classNote($('suNote'), `${sunup.tallyText(sunup.parse(store.get('sunup')))} Sun on a slope changes the snow, for better and for worse.`); else $('suNote').textContent = said ? 'Worked out from the map and the date. Trees and far-off ridges make it later. Sun is no promise of good snow: it softens it, then it can set it sliding.' : live ? 'North is at the top. Lines are 80 ft apart.' : '';
}
// Sketch the profile: one track on the map, and a chart to draw its climb on. Every dot on the map is a line on the chart
let plot = null;
function openSketch() { const set = sketch.deal(st.lines.map(l => l.id)); if (!set) return; audio.start(); plot = { set: one(set), kinds: sketch.kinds(), at: -1, says: [], step: 'wait', skip: [] }; setState('sketch'); sketchNext(); $('skHead').focus({ preventScroll: true }); }
async function sketchNext() { const q = plot; q.at++; q.step = 'wait'; q.q = q.mine = null; q.moved = false; showSketch(); $('sketch').scrollTop = 0; const got = await nextRun(q, t => sketch.find(t, q.kinds[q.at]), () => plot === q && state === 'sketch', showSketch); if (!got) return; q.t = got.t; q.q = got.p; q.mine = sketch.straight(q.q.gain); q.step = 'look'; showSketch(); }
function sketchSet(i, h) { const q = plot; if (q?.step !== 'look') return; q.mine = sketch.pull(q.mine, i, h); q.moved = true; $('skGo').disabled = false; drawPlot($('skChart'), q.q, q.mine); sketchDots(); }
function sketchNudge(i, ft) { if (plot?.step === 'look') sketchSet(i, plot.mine[i] + ft / FT); }
function sketchDots() { const q = plot, c = $('skChart'); [...$('skDots').children].forEach((b, n) => { const i = n + 1, [x, y] = plotAt(c, q.q, i, q.mine[i]), ft = sketch.feet(q.mine[i]); b.style.transform = `translate(${x}px,${y}px)`; b.setAttribute('aria-valuenow', ft); b.setAttribute('aria-valuemax', sketch.feet(q.q.gain)); b.setAttribute('aria-valuetext', `${ft} ft up`); }); }
// A finger or a mouse takes the nearest dot and keeps it until it lets go. Arrow keys move the dot in focus, or go to the next one
function sketchPad() {
  const box = $('skPlot'); let on = 0; $('skDots').append(...Array.from({ length: sketch.PARTS - 1 }, (_, n) => { const b = made('span'), i = n + 1; b.dataset.dot = i; b.tabIndex = 0; b.setAttribute('role', 'slider'); b.setAttribute('aria-orientation', 'vertical'); b.setAttribute('aria-valuemin', 0); b.setAttribute('aria-label', `Dot ${i}`); return b; }));
  const move = e => { const b = $('skChart').getBoundingClientRect(); sketchSet(on, plotHeight($('skChart'), plot.q, e.clientY - b.top)); };
  box.addEventListener('pointerdown', e => { if (plot?.step !== 'look' || e.button) return; e.preventDefault(); const b = $('skChart').getBoundingClientRect(); on = Math.max(1, Math.min(sketch.PARTS - 1, Math.round(plotPart($('skChart'), e.clientX - b.left)))); try { box.setPointerCapture(e.pointerId); } catch { /* already gone */ } $('skDots').children[on - 1].focus({ preventScroll: true }); move(e); });
  box.addEventListener('pointermove', e => { if (on && plot?.step === 'look') move(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(t, () => { if (on) audio.blip(420 + 40 * on); on = 0; });
  $('skDots').addEventListener('keydown', e => { const i = +e.target.dataset.dot, by = e.shiftKey ? 40 : 10; if (!i) return; if (e.code === 'ArrowUp' || e.code === 'ArrowDown') sketchNudge(i, e.code === 'ArrowUp' ? by : -by); else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') $('skDots').children[i - 1 + (e.code === 'ArrowRight' ? 1 : -1)]?.focus(); else return; e.preventDefault(); });
}
function sketchOn() {
  if (plot.step !== 'look' && bagOn()) return; const q = plot; if (q.step === 'end') { openSketch(); return; }
  if (q.step === 'look') { if (!q.moved) return; const v = sketch.judge(q.q, q.mine); q.says.push(v); learn('sketch', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330); if (q.says.length === q.set.length) setDone('sketch', JSON.stringify(sketch.add(sketch.parse(store.get('sketch')), sketch.endSay(q.says).sum))); }
  else if (q.step === 'said' && q.says.length === q.set.length) q.step = 'end'; else { sketchNext(); $('skHead').focus({ preventScroll: true }); return; }
  showSketch(); $('sketch').scrollTop = 0; $('skGo').focus({ preventScroll: true });
}
function showSketch() {
  const q = plot, { step } = q, end = step === 'end', said = step === 'said', live = said || step === 'look', v = said ? q.says.at(-1) : end ? sketch.endSay(q.says) : null; $('sketch').dataset.step = step; verdictBox('sk', v, end);
  $('skRound').textContent = end ? 'Five climbs, done' : roundSay(`Climb ${Math.min(q.set.length, q.at + (step === 'lost' ? 2 : 1))} of ${q.set.length}`); $('skWhere').textContent = live ? q.t.meta.name : ''; $('skAsk').hidden = !!v; $('skText').textContent = step === 'lost' ? 'That map did not load.' : step === 'wait' ? 'Off to the next climb.' : `This track climbs ${sketch.feet(q.q.gain)} ft. Where is it steep, and where is it flat? Drag the dots up and down.`;
  for (const id of ['skPlot', 'skMap']) { $(id).hidden = end || step === 'lost'; $(id).style.visibility = live ? '' : 'hidden'; } $('skDots').hidden = step !== 'look'; if (live) { drawPlot($('skChart'), q.q, q.mine, v); drawSketch($('skMap'), q.t, q.q, v); sketchDots(); $('skChart').setAttribute('aria-label', said ? 'The real climb, with yours in dashes' : 'An empty chart with your line on it, from the start to the top'); }
  $('skGo').hidden = step === 'wait'; $('skGo').disabled = step === 'look' && !q.moved; $('skGo').textContent = end ? 'Five more' : step === 'lost' ? 'Try again' : step === 'look' ? 'Check my line' : onward(q.says.length === q.set.length, 'Next climb'); $('skLeave').textContent = end ? 'Done' : 'Leave';
  if (end) classNote($('skNote'), sketch.tallyText(sketch.parse(store.get('sketch')))); else $('skNote').textContent = said ? 'Dashes: your line. A profile shows how hard a way up is. It says nothing about the slopes above it.' : live ? 'Lines are 40 ft apart, on the map and on the chart. Up the run is at the top.' : '';
}
// One winter on one page: every morning you can play, and a finger to pick one with
let cold = null;
const calledIt = d => store.get('call') === '1' && !(d in calls()) && !log().some(e => e.day === d) && !+store.get('rating.' + d);
function openWinter() { audio.start(); cold = { id: winters.winterOf(st.day), days: null, at: 0 }; winterLoad(st.day); setState('winter'); showWinter(); $('winter').scrollTop = 0; $('wiPic').focus({ preventScroll: true }); }
function winterLoad(day) { const q = cold, had = new Set(log().map(e => e.day)); q.days = winters.winter(st.days, st.list, q.id, d => { const b = plainRead(d); return dropTimes(b, weather(b)).corn; }, had); const i = q.days.findIndex(d => d.day === day); q.at = i < 0 ? winters.near(q.days, q.days.length >> 1) : i; }
function showWinter() {
  const q = cold, all = winters.winters(st.list); $('wiYears').replaceChildren(...all.map(id => { const b = made('button', winters.nameOf(id)); b.type = 'button'; b.setAttribute('aria-pressed', id === q.id); b.onclick = () => { if (id === q.id) return; const old = q.days[q.at].day, same = shift(`${id + +old.slice(0, 4) - q.id}${old.slice(4)}`, 0); q.id = id; winterLoad(''); const i = q.days.findIndex(d => d.day >= same); q.at = winters.near(q.days, i < 0 ? q.days.length - 1 : i); showWinter(); audio.blip(500); $('wiYears').children[all.indexOf(id)].focus({ preventScroll: true }); }; return b; }));
  q.w = Math.floor($('wiPic').clientWidth) || 340; const than = winters.other(st.list, q.id); q.over = q.both && than != null ? winters.beside(st.days, st.list, q.days, q.id, than) : null; $('wiArt').innerHTML = winters.chart(q.days, q.w, q.over); $('wiPic').setAttribute('aria-valuemax', q.days.length - 1);
  const both = made('button'); both.type = 'button'; both.id = 'wiBoth'; both.hidden = than == null; both.append(made('i'), made('b', than == null ? '' : `Next to ${winters.nameOf(than)}`)); both.setAttribute('aria-pressed', !!q.both); both.onclick = () => { q.both = !q.both; showWinter(); $('wiBoth').focus({ preventScroll: true }); audio.blip(q.both ? 560 : 420); };
  $('wiJumps').replaceChildren(...Object.entries(winters.KINDS).map(([k, name]) => { const n = winters.count(q.days, k), b = made('button'); b.type = 'button'; b.dataset.kind = k; b.disabled = !n; b.append(made('i'), made('b', k === 'snow' ? `${winters.BIG} in. or more` : name), made('span', n)); b.setAttribute('aria-label', `Next: ${k === 'snow' ? `${winters.BIG} in. or more of new snow` : name}, ${n} ${n === 1 ? 'morning' : 'mornings'}`); b.onclick = () => { q.at = winters.next(q.days, q.at, k); winterAt(); audio.blip(560); }; return b; }), both); winterAt();
}
function winterAt() {
  const q = cold, d = q.days[q.at], b = plainRead(d.day), mine = +store.get('rating.' + d.day), where = [...new Set(log().filter(e => e.day === d.day).map(e => st.lines.find(l => l.id === e.line)?.name).filter(Boolean))], rate = mine ? `The rating you entered: ${RATINGS[mine - 1]}.` : calledIt(d.day) ? "The game's estimate stays covered until you make your call." : `Game estimate: ${b.danger.name}.`;
  $('wiMark').style.transform = `translateX(${winters.xOf(q.days, q.at, q.w).toFixed(1)}px)`; $('wiDay').textContent = nice(d.day); $('wiSay').textContent = winters.say(d) + (q.over ? ` ${winters.besideSay(d, q.over[q.at])}` : ''); $('wiRate').textContent = `${rate}${where.length ? ` In your log: ${where.join(', ')}.` : ''}`; $('wiPic').setAttribute('aria-valuenow', q.at); $('wiPic').setAttribute('aria-valuetext', `${nice(d.day)}. ${$('wiSay').textContent}`);
  $('wiPrev').disabled = winters.step(q.days, q.at, -1) === q.at; $('wiNext').disabled = winters.step(q.days, q.at, 1) === q.at;
}
function winterStep(n) { cold.at = winters.step(cold.days, cold.at, n); winterAt(); }
function winterPad() {
  const box = $('wiPic'); let on = false; const move = e => { const i = winters.atX(cold.days, e.clientX - box.getBoundingClientRect().left, cold.w); if (i !== cold.at) { cold.at = i; winterAt(); } };
  box.addEventListener('pointerdown', e => { if (!cold || e.button) return; on = true; try { box.setPointerCapture(e.pointerId); } catch { /* already gone */ } move(e); }); box.addEventListener('pointermove', e => { if (on && cold) move(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(t, () => { on = false; });
  box.addEventListener('keydown', e => { const n = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: -30, PageDown: 30, Home: -999, End: 999 }[e.code]; if (!n || !cold) return; e.preventDefault(); winterStep(Math.abs(n) === 1 && e.shiftKey ? n * 7 : n); });
}
function winterTake() { st.day = cold.days[cold.at].day; st.hour = 0; rival = null; tab = 'day'; title(); $('day').closest('section').scrollIntoView({ block: 'start' }); $('winterGo').focus({ preventScroll: true }); }
// Turn around here? Part way up a real run: the map, the clock, what you've met. Go on, go gentler or head down, and say what decided it
let moment = null;
function openTurns() {
  const kinds = one(turnback.deal()), ids = st.lines.map(l => l.id), plain = st.list.filter(d => { const b = plainRead(d); return !b.rain && b.windBy !== 'guess' && !dropTimes(b, weather(b)).corn; }), windy = plain.filter(d => { const b = plainRead(d); return b.new72 >= 4 && (b.windMph ?? 0) >= 12; }), any = k => (a => a[Math.floor(Math.random() * a.length)])(k === 'way' || k === 'stuck' ? windy : plain); if (!windy.length) return;
  audio.start(); moment = { kinds, any, days: kinds.map(any), set: which.deal(ids), at: -1, says: [], step: 'wait', skip: [] }; setState('turns'); turnNext(); $('tbHead').focus({ preventScroll: true });
}
async function turnNext() {
  const q = moment; q.at++; q.step = 'wait'; q.q = q.go = q.why = null; q.day = q.days[q.at]; q.skip = []; showTurns(); $('turns').scrollTop = 0; const got = await nextRun(q, t => turnback.find(t, q.kinds[q.at]), () => moment === q && state === 'turns', showTurns); if (!got) return; q.t = got.t; q.q = got.p; q.step = 'look'; showTurns();
}
function turnsOn() {
  if (bagOn()) return; const q = moment; if (q.step === 'end') { openTurns(); return; }
  if (q.step === 'look') { if (!q.go || !q.why) return; const v = turnback.judge(q.q, q.go, q.why); q.says.push(v); learn('turns', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330); if (q.says.length === q.kinds.length) setDone('turns', JSON.stringify(turnback.add(turnback.parse(store.get('turns')), turnback.endSay(q.says).sum))); showTurns(); $('turns').scrollTop = 0; $('tbNext').focus({ preventScroll: true }); }
  else if (q.step === 'said' && q.says.length === q.kinds.length) { q.step = 'end'; showTurns(); $('turns').scrollTop = 0; $('tbNext').focus({ preventScroll: true }); } else { if (q.step === 'lost') q.days[q.at + 1] = q.any(q.kinds[q.at + 1]); turnNext(); $('tbHead').focus({ preventScroll: true }); }
}
function showTurns() {
  const q = moment, { step } = q, end = step === 'end', said = step === 'said', live = said || step === 'look', v = said ? q.says.at(-1) : end ? turnback.endSay(q.says) : null; $('turns').dataset.step = step;
  $('tbRound').textContent = end ? 'Five moments, done' : roundSay(`Moment ${Math.min(q.kinds.length, q.at + (step === 'lost' ? 2 : 1))} of ${q.kinds.length}`); $('tbWhere').textContent = live ? `${q.t.meta.name}, ${nice(q.day)}` : ''; $('tbHead').hidden = $('tbText').hidden = !!v; $('tbText').textContent = step === 'lost' ? 'That run did not load.' : step === 'wait' ? 'Climbing to the spot. This can take a few seconds.' : 'Yellow: your track. Blue: gentler. Color: 30° and up.';
  $('tbSaid').hidden = !v; if (v) { $('tbSaid').dataset.good = v.good; $('tbTitle').textContent = v.title; $('tbWhy').textContent = v.text; $('tbLump').innerHTML = lump(v.good ? 'happy' : v.good === false ? 'side' : 'neutral', end ? 96 : 64); }
  $('tbMap').hidden = end || step === 'lost'; $('tbMap').style.visibility = live ? '' : 'hidden'; $('tbFacts').hidden = $('tbGo').hidden = $('tbFor').hidden = step !== 'look';
  if (live) { drawTurn($('tbMap'), q.t, q.q, said, set.alt); $('tbMap').setAttribute('aria-label', `Topo map with uphill at the top. You are at ${q.q.ft.toLocaleString('en-US')} ft with ${q.q.gain.toLocaleString('en-US')} ft to go, by a yellow track or a gentler blue one.${said ? ' Suspect slopes are striped.' : ''}`); }
  if (step === 'look') {
    $('tbFacts').replaceChildren(...turnback.facts(q.t, q.q).flatMap(([a, b]) => [made('dt', a), made('dd', b)]));
    const row = (box, list, key) => { const at = document.activeElement?.parentElement === box ? [...box.children].indexOf(document.activeElement) : -1; box.replaceChildren(...list.map(([k, s]) => { const b = made('button', s); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', q[key] === k); b.onclick = () => { q[key] = k; audio.blip(520); showTurns(); }; return b; })); if (at >= 0) box.children[at].focus({ preventScroll: true }); }; row($('tbGo'), Object.entries(turnback.CHOICES), 'go'); row($('tbReasons'), q.q.reasons, 'why');
  }
  $('tbNext').parentElement.hidden = step === 'wait'; $('tbNext').disabled = step === 'look' && !(q.go && q.why); $('tbNext').textContent = end ? 'Five more' : step === 'lost' ? 'Try again' : step === 'look' ? "That's my call" : onward(q.says.length === q.kinds.length, 'Next moment'); $('tbLeave').textContent = end ? 'Done' : 'Leave';
  if (end) { const a = made('a', 'a class'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; a.target = '_blank'; a.rel = 'noopener'; $('tbNote').replaceChildren(`${turnback.tallyText(turnback.parse(store.get('turns')))} Marked on what was in front of you, never on luck. This is game practice, not avalanche training. Learn the real thing in `, a, '.'); } else $('tbNote').textContent = !live ? '' : said ? 'Stripes are what the map would call suspect, from slope angle and wind side only. It can be wrong, and no way up is a sure one.' : "The run, the date and the snow record are real. The climb and what you've met on it are made up by the game.";
}
// Count heads: at the stop, and Robin isn't. Wait, call, go and look, or start back up? No Lump and no jokes here
let overdue = null;
function openHeads() {
  const kinds = one(heads.deal()), days = st.list.filter(d => { const b = plainRead(d); return !b.rain && b.windBy !== 'guess'; }), any = () => days[Math.floor(Math.random() * days.length)]; if (!days.length) return;
  audio.start(); overdue = { kinds, any, days: kinds.map(any), set: which.deal(st.lines.map(l => l.id)), at: -1, says: [], step: 'wait', skip: [] }; setState('heads'); headsNext(); $('hdHead').focus({ preventScroll: true });
}
async function headsNext() {
  const q = overdue; q.at++; q.step = 'wait'; q.q = q.go = q.why = null; q.day = q.days[q.at]; q.skip = []; showHeads(); $('heads').scrollTop = 0; const got = await nextRun(q, t => heads.find(t, q.kinds[q.at]), () => overdue === q && state === 'heads', showHeads); if (!got) return; q.t = got.t; q.q = got.p; q.step = 'look'; showHeads();
}
function headsOn() {
  if (bagOn()) return; const q = overdue; if (q.step === 'end') { openHeads(); return; }
  if (q.step === 'look') { if (!q.go || !q.why) return; const v = heads.judge(q.q, q.go, q.why); q.says.push(v); learn('heads', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330); if (q.says.length === q.kinds.length) setDone('heads', JSON.stringify(heads.add(heads.parse(store.get('heads')), heads.endSay(q.says).sum))); }
  else if (q.step === 'said' && q.says.length === q.kinds.length) q.step = 'end'; else { if (q.step === 'lost') q.days[q.at + 1] = q.any(); headsNext(); $('hdHead').focus({ preventScroll: true }); return; }
  showHeads(); $('heads').scrollTop = 0; $('hdNext').focus({ preventScroll: true });
}
function showHeads() {
  const q = overdue, { step } = q, end = step === 'end', said = step === 'said', live = said || step === 'look', v = said ? q.says.at(-1) : end ? heads.endSay(q.says) : null; $('heads').dataset.step = step;
  $('hdRound').textContent = end ? 'Five stops, done' : roundSay(`Stop ${Math.min(q.kinds.length, q.at + (step === 'lost' ? 2 : 1))} of ${q.kinds.length}`); $('hdWhere').textContent = live ? `${q.t.meta.name}, ${nice(q.day)}` : ''; $('hdHead').hidden = $('hdText').hidden = !!v; $('hdText').textContent = step === 'lost' ? 'That run did not load.' : step === 'wait' ? 'Skiing down to the stop.' : "You're at the stop. Robin isn't, and you can't see them. Dashes: hidden from you.";
  $('hdSaid').hidden = !v; if (v) { $('hdSaid').dataset.good = v.good; $('hdTitle').textContent = v.title; $('hdWhy').textContent = v.text; } $('hdAfter').hidden = !said; if (said) $('hdAfter').textContent = heads.after(q.q);
  $('hdMap').hidden = end || step === 'lost'; $('hdMap').style.visibility = live ? '' : 'hidden'; $('hdFacts').hidden = $('hdGo').hidden = $('hdFor').hidden = step !== 'look';
  if (live) { drawHeads($('hdMap'), q.t, q.q, said); $('hdMap').setAttribute('aria-label', `Topo map with uphill at the top. Robin's line comes down to you at the bottom, and about ${Math.round(q.q.hid * 10) * 10}% of it is hidden from your stop. A ring marks where you last saw Robin, and a blue spot is somewhere else to look from.`); }
  if (step === 'look') {
    $('hdFacts').replaceChildren(...heads.facts(q.q).flatMap(([a, b]) => [made('dt', a), made('dd', b)]));
    const row = (box, list, key) => { const at = document.activeElement?.parentElement === box ? [...box.children].indexOf(document.activeElement) : -1; box.replaceChildren(...list.map(([k, s]) => { const b = made('button', s); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', q[key] === k); b.onclick = () => { q[key] = k; audio.blip(520); showHeads(); }; return b; })); if (at >= 0) box.children[at].focus({ preventScroll: true }); }; row($('hdGo'), Object.entries(heads.CHOICES), 'go'); row($('hdReasons'), q.q.reasons, 'why');
  }
  $('hdNext').parentElement.hidden = step === 'wait'; $('hdNext').disabled = step === 'look' && !(q.go && q.why); $('hdNext').textContent = end ? 'Five more' : step === 'lost' ? 'Try again' : step === 'look' ? "That's my call" : onward(q.says.length === q.kinds.length, 'Next stop'); $('hdLeave').textContent = end ? 'Done' : 'Leave';
  if (end) { const a = made('a', 'a class'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; a.target = '_blank'; a.rel = 'noopener'; $('hdNote').replaceChildren(`${heads.tallyText(heads.parse(store.get('heads')))} This is about a partner who is late, not about a slide. For real, call for help early: you can always call it off. This is game practice, not rescue training. Learn the real thing in `, a, '.'); } else $('hdNote').textContent = !live ? '' : said ? 'Marked on what you knew, never on luck. The map can be wrong, and no way across a slope is a sure one.' : 'The hill is from lidar. The line, the times and the wait are made up by the game.';
}
// Read a stranger's trip report: three made-up reports, a run and a real morning. Tap the lines that tell you something about your run
let tale = null;
const tapLine = (c, mine, at) => { c.setAttribute('role', 'checkbox'); c.tabIndex = 0; c.setAttribute('aria-checked', mine.has(at)); c.onclick = () => { mine.has(at) ? mine.delete(at) : mine.add(at); c.setAttribute('aria-checked', mine.has(at)); audio.blip(mine.has(at) ? 560 : 420); }; c.onkeydown = o => { if (o.code === 'Space' || o.code === 'Enter') { o.preventDefault(); o.stopPropagation(); c.click(); } }; };
function openTales() {
  const kept = {}, brief = d => (d in kept ? kept[d] : kept[d] = st.list.includes(d) ? plainRead(d) : null), today = pickDaily(iso(), st.list, st.lines.map(l => l.id))?.day, make = (id, d) => stranger.round({ id, ...st.runs[id] }, brief(d), n => brief(shift(d, -n))), set = stranger.deal(st.lines.map(l => l.id).filter(id => st.runs[id]), st.list, make, Math.random, d => d === today); if (!set) return;
  audio.start(); tale = { set: one(set), at: 0, mine: new Set(), says: [], step: 'look' }; setState('tales'); showTales(); $('tales').scrollTop = 0; $('tlHead').focus({ preventScroll: true });
}
function showTales() {
  const q = tale, s = q.set[q.at], end = q.step === 'end', said = q.step === 'said', v = said ? q.says.at(-1) : end ? stranger.endSay(q.says) : null; $('tales').dataset.step = q.step;
  $('tlRound').textContent = end ? 'Four mornings, done' : roundSay(`Morning ${q.at + 1} of ${q.set.length}`); $('tlDay').textContent = end ? '' : nice(s.day); $('tlAsk').hidden = !!v; $('tlText').textContent = 'Tap the lines that tell you something about the snow on your run. Leave the rest.'; $('tlPlan').hidden = $('tlCards').hidden = end; $('tlNotes').hidden = !said;
  $('tlSaid').hidden = !v; if (v) { $('tlSaid').dataset.good = v.good; $('tlTitle').textContent = v.title; $('tlWhy').textContent = v.text; $('tlLump').innerHTML = lump(v.good ? 'happy' : v.good === false ? 'side' : 'neutral', end ? 96 : 64); }
  if (!end) {
    const [faces, snow] = stranger.facts(s.run, s.b); $('tlRun').textContent = `Your run: ${st.lines.find(l => l.id === s.run.id).name}.`; $('tlFaces').textContent = faces; $('tlSnow').textContent = snow;
    $('tlCards').replaceChildren(...s.reports.map(p => {
      const e = made('article'), h = made('h3', p.who), lines = made('p'); h.append(made('small', 'Made up')); e.append(h, made('p', stranger.header(p), 'when')); if (said) { const c = made('p', '', 'chips2'); c.append(...stranger.checks(p, s.run).map(k => { const m = made('em', k.text); m.dataset.ok = k.ok; m.prepend(made('i', k.ok ? 'Fits: ' : 'Careful: ')); return m; })); e.append(c); }
      for (const l of p.lines) { const c = made('span', l.text), on = q.mine.has(l.at); if (said) { const how = l.say === 'yes' ? on ? 'hit' : 'missed' : on && l.say === 'no' ? 'over' : ''; if (how) { c.dataset.how = how; c.append(made('i', { hit: ' Tells you something. You marked it.', missed: ' Tells you something. You missed it.', over: ' You could have skipped it.' }[how])); } } else tapLine(c, q.mine, l.at); lines.append(c, ' '); } e.append(lines); return e;
    }));
  }
  if (said) $('tlList').replaceChildren(...stranger.notes(s, q.mine).map(n => { const li = made('li'); li.dataset.how = n.how; li.append(made('b', n.line), made('span', n.why)); return li; }));
  $('tlGo').textContent = end ? 'Four more' : !said ? 'Check my marks' : onward(q.at === q.set.length - 1, 'Next morning'); $('tlLeave').textContent = end ? 'Done' : 'Leave';
  if (end) { const a = made('a', 'a class'), f = made('a', 'the current avalanche forecast'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; f.href = 'https://nwac.us/avalanche-forecast/'; for (const e of [a, f]) { e.target = '_blank'; e.rel = 'noopener'; } $('tlNote').replaceChildren(`${stranger.tallyText(stranger.parse(store.get('tales')))} A stranger's report never replaces `, f, '. This is game practice, not avalanche training. Learn the real thing in ', a, '.'); } else $('tlNote').textContent = said ? 'Lines left plain could go either way, or can be skipped. No report makes a slope safe, and no news is not good news.' : 'The writers and what they saw are made up by the game. The run, the date and the snow record are real.';
}
function talesOn() {
  if (bagOn()) return; const q = tale; if (q.step === 'end') { openTales(); return; }
  if (q.step === 'look') { const v = stranger.judge(q.set[q.at], q.mine); q.says.push(v); learn('tales', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330); if (q.says.length === q.set.length) setDone('tales', JSON.stringify(stranger.add(stranger.parse(store.get('tales')), stranger.endSay(q.says).sum))); }
  else if (q.at === q.set.length - 1) q.step = 'end'; else { q.at++; q.mine = new Set(); q.step = 'look'; }
  showTales(); $('tales').scrollTop = 0; $(q.step === 'look' ? 'tlHead' : 'tlGo').focus({ preventScroll: true });
}
// What both morning drills need: every run with its walk in, briefs read once, and today's day kept for last
const hillRuns = () => st.lines.filter(l => st.runs[l.id]).map(l => ({ ...st.runs[l.id], id: l.id, name: l.name, walk: l.walk || 0 })), dayBriefs = () => { const kept = {}; return d => (d in kept ? kept[d] : kept[d] = st.list.includes(d) ? plainRead(d) : null); }, notToday = () => { const now = todays()?.day; return d => d === now; };
const classNote = (box, before) => { const a = made('a', 'a class'), f = made('a', 'the current avalanche forecast'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; f.href = 'https://nwac.us/avalanche-forecast/'; for (const e of [a, f]) { e.target = '_blank'; e.rel = 'noopener'; } box.replaceChildren(`${before} For a real day, start with `, f, '. This is game practice, not avalanche training. Learn the real thing in ', a, '.'); };
const verdictBox = (id, v, end) => { $(id + 'Said').hidden = !v; if (v) { $(id + 'Said').dataset.good = v.good; $(id + 'Title').textContent = v.title; $(id + 'Why').textContent = v.text; $(id + 'Lump').innerHTML = lump(v.good ? 'happy' : v.good === false ? 'side' : 'neutral', end ? 96 : 64); } };
// What changed overnight? Two mornings in a row beside each other: tap the changes that matter on your run, then say what becomes of the plan
let eve = null;
function openEve() {
  const set = overnight.deal(hillRuns(), st.list, d => shift(d, -1), dayBriefs(), Math.random, notToday()); if (!set) return;
  audio.start(); eve = { set: one(set), at: 0, mine: new Set(), plan: '', says: [], step: 'look' }; setState('overnight'); showEve(); $('overnight').scrollTop = 0; $('ovHead').focus({ preventScroll: true });
}
function showEve() {
  const q = eve, s = q.set[q.at], end = q.step === 'end', said = q.step === 'said', v = said ? q.says.at(-1) : end ? overnight.endSay(q.says) : null; $('overnight').dataset.step = q.step; verdictBox('ov', v, end);
  $('ovRound').textContent = end ? 'Five mornings, done' : roundSay(`Morning ${q.at + 1} of ${q.set.length}`); $('ovDay').textContent = end ? '' : nice(s.day); $('ovAsk').hidden = !!v; $('ovPlan').hidden = $('ovRows').hidden = end; $('ovPick').hidden = !!v;
  if (!end) {
    $('ovRun').textContent = `Yesterday's plan: ${s.run.name}.`; $('ovFacts').textContent = said ? overnight.levels(s) : `It fit. ${overnight.facts(s)}`; $('ovDial').innerHTML = said ? `<span>${dial(s.run.faces, s.a.windFrom, 84)}<i>Yesterday</i></span><span>${dial(s.run.faces, s.b.windFrom, 84)}<i>Today</i></span>` : `<span>${dial(s.run.faces, null, 84)}<i>It faces</i></span>`;
    const top = made('div', '', 'ovTop'); top.setAttribute('aria-hidden', 'true'); top.append(made('span'), made('b', 'Yesterday'), made('b', 'Today'));
    $('ovRows').replaceChildren(top, ...s.rows.map(w => {
      const e = made(said ? 'div' : 'button', '', 'ovRow'), on = q.mine.has(w.key), cell = (k, t) => { const c = made('span', '', k); c.append(made('i', k === 'was' ? 'Yesterday: ' : 'Today: '), t); return c; }; e.dataset.k = w.key; const name = made('b', w.name); if (w.key === 'start') name.append(' ', made('small', 'Made up')); e.append(name, cell('was', w.was), cell('now', w.now));
      if (said) { const how = w.say === 'yes' ? on ? 'hit' : 'missed' : w.say === 'no' ? on ? 'over' : 'fine' : 'either'; e.dataset.how = how; const p = made('p'); p.append(made('b', { hit: 'It matters. You had it.', missed: 'It matters. You missed it.', over: 'Not much here.', fine: 'Not much here.', either: 'Could go either way.' }[how]), ` ${w.why}`); e.append(p); }
      else { e.type = 'button'; e.setAttribute('aria-pressed', on); e.onclick = () => { q.mine.has(w.key) ? q.mine.delete(w.key) : q.mine.add(w.key); e.setAttribute('aria-pressed', q.mine.has(w.key)); audio.blip(q.mine.has(w.key) ? 560 : 420); }; } return e;
    }));
    $('ovPlans').replaceChildren(...Object.entries(overnight.PLANS).map(([k, t]) => { const b = made('button', t); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', q.plan === k); b.onclick = () => { q.plan = k; for (const c of $('ovPlans').children) c.setAttribute('aria-pressed', c === b); $('ovGo').disabled = false; audio.blip(520); }; return b; }));
  }
  $('ovGo').disabled = !v && !q.plan; $('ovGo').textContent = end ? 'Five more' : !said ? 'Check it' : onward(q.at === q.set.length - 1, 'Next morning'); $('ovLeave').textContent = end ? 'Done' : 'Leave';
  if (end) classNote($('ovNote'), overnight.tallyText(overnight.parse(store.get('overnight')))); else $('ovNote').textContent = said ? 'Marked on the two mornings and the map, never on how the day turned out. A plan that still stands is not a promise.' : 'Real readings from two real mornings. The start times are made up by the game.';
}
function eveOn() {
  if (bagOn()) return; const q = eve; if (q.step === 'end') { openEve(); return; }
  if (q.step === 'look') { if (!q.plan) return; const v = overnight.judge(q.set[q.at], q.mine, q.plan); q.says.push(v); learn('overnight', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330); if (q.says.length === q.set.length) setDone('overnight', JSON.stringify(overnight.add(overnight.parse(store.get('overnight')), overnight.endSay(q.says).sum))); }
  else if (q.at === q.set.length - 1) q.step = 'end'; else { q.at++; q.mine = new Set(); q.plan = ''; q.step = 'look'; }
  showEve(); $('overnight').scrollTop = 0; $(q.step === 'look' ? 'ovHead' : 'ovGo').focus({ preventScroll: true });
}
// The forecast missed: yesterday's forecast beside what you found at dawn. Pick what becomes of the plan, and the one row that decides it
let fault = null;
function openMiss() {
  const now = notToday(), seen = calls(), had = new Set(log().map(e => e.day)), set = skyMiss.deal(hillRuns(), st.list, dayBriefs(), st.nws, Math.random, d => now(d) || d in seen || had.has(d)); if (!set) return;
  audio.start(); fault = { set: one(set), at: 0, why: '', plan: '', says: [], step: 'look' }; setState('missed'); showMiss(); $('missed').scrollTop = 0; $('msHead').focus({ preventScroll: true });
}
function missMarks() {
  const q = fault, need = q.plan && q.plan !== 'same'; for (const b of $('msRows').querySelectorAll('button')) b.setAttribute('aria-pressed', q.why === b.dataset.k); for (const b of $('msPlans').children) b.setAttribute('aria-pressed', q.plan === b.dataset.k);
  $('msGo').disabled = !q.plan || need && !q.why; $('msTell').textContent = need && !q.why ? 'Because of what? Tap that row.' : '';
}
function showMiss() {
  const q = fault, s = q.set[q.at], end = q.step === 'end', said = q.step === 'said', v = said ? q.says.at(-1) : end ? skyMiss.endSay(q.says) : null; $('missed').dataset.step = q.step; verdictBox('ms', v, end);
  $('msRound').textContent = end ? 'Five mornings, done' : roundSay(`Morning ${q.at + 1} of ${q.set.length}`); $('msDay').textContent = end ? '' : nice(s.day); $('msAsk').hidden = $('msPick').hidden = !!v; $('msPlan').hidden = $('msRows').hidden = $('msText').hidden = end;
  if (!end) {
    $('msRun').textContent = `Your plan: ${s.run.name}.`; $('msFacts').textContent = said ? skyMiss.level(s) : `You made it from yesterday's forecast. ${skyMiss.facts(s)}`; $('msDial').innerHTML = `<span>${dial(s.run.faces, said && s.b.obs.air[1] >= 8 ? s.b.obs.air[0] : null, 84)}<i>${said ? 'Wind up high' : 'It faces'}</i></span>`;
    const top = made('div', '', 'ovTop'); top.setAttribute('aria-hidden', 'true'); top.append(made('span'), made('b', 'Forecast'), made('b', 'Found at dawn'));
    $('msRows').replaceChildren(top, ...s.rows.map(w => {
      const e = made(said ? 'div' : 'button', '', 'ovRow'), on = q.plan !== 'same' && q.why === w.key, cell = (k, t) => { const c = made('span', '', k); c.append(made('i', k === 'was' ? 'Forecast: ' : 'Found: '), t); return c; }; e.dataset.k = w.key; e.append(made('b', w.name), cell('was', w.was), cell('now', w.now));
      if (said) { const how = w.say === 'yes' ? on ? 'hit' : 'missed' : w.say === 'no' ? on ? 'over' : 'fine' : 'either', p = made('p'); e.dataset.how = how; p.append(made('b', { hit: 'It matters. You had it.', missed: 'It matters.', over: 'Not a reason here.', fine: 'Not much here.', either: 'Could go either way.' }[how]), ` ${w.why}`); e.append(p); }
      else { e.type = 'button'; e.onclick = () => { q.why = q.why === w.key ? '' : w.key; missMarks(); audio.blip(q.why ? 560 : 420); }; } return e;
    }));
    $('msPlans').replaceChildren(...Object.entries(skyMiss.PLANS).map(([k, t]) => { const b = made('button', t); b.type = 'button'; b.dataset.k = k; b.onclick = () => { q.plan = k; missMarks(); audio.blip(520); }; return b; })); if (!said) missMarks();
    const when = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(new Date(s.issued + ':00Z')); $('msFull').replaceChildren(...s.texts.map(([n, t]) => { const p = made('p'); p.append(made('b', `${n} `), t); return p; }), made('small', `National Weather Service Seattle, issued ${nice(s.issued.slice(0, 10))}, ${when}`));
  }
  if (v) { $('msGo').disabled = false; $('msTell').textContent = ''; } $('msGo').textContent = end ? 'Five more' : !said ? 'Check it' : onward(q.at === q.set.length - 1, 'Next morning'); $('msLeave').textContent = end ? 'Done' : 'Leave';
  if (end) classNote($('msNote'), skyMiss.tallyText(skyMiss.parse(store.get('missed')))); else $('msNote').textContent = said ? 'Marked on what was known before 7 AM and the map, never on how the day turned out. A plan that still stands is not a promise.' : 'A real forecast and real readings. New snow since midnight is worked out from the water in the gauge. The plan is made up.';
}
function missOn() {
  if (bagOn()) return; const q = fault; if (q.step === 'end') { openMiss(); return; }
  if (q.step === 'look') { if ($('msGo').disabled) return; const s = q.set[q.at], v = skyMiss.judge(s, q.plan, q.plan === 'same' ? '' : q.why); q.says.push(v); learn('missed', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330); store.set('calls', JSON.stringify(addCall(calls(), s.day, 0))); if (q.says.length === q.set.length) setDone('missed', JSON.stringify(skyMiss.add(skyMiss.parse(store.get('missed')), skyMiss.endSay(q.says).sum))); }   // the estimate is out now, so the game never asks for your own call on this day
  else if (q.at === q.set.length - 1) q.step = 'end'; else { q.at++; q.why = q.plan = ''; q.step = 'look'; $('msText').open = false; }
  showMiss(); $('missed').scrollTop = 0; $(q.step === 'look' ? 'msHead' : 'msGo').focus({ preventScroll: true });
}
// Give the morning talk: seven true lines, three to say, and the one that decides the day first
let pep = null;
function openPep() {
  const set = briefing.deal(hillRuns(), st.list, dayBriefs(), Math.random, notToday()); if (!set) return;
  audio.start(); pep = { set: one(set), at: 0, mine: [], says: [], step: 'look' }; setState('briefing'); showPep(); $('briefing').scrollTop = 0; $('bfHead').focus({ preventScroll: true });
}
function showPep() {
  const q = pep, s = q.set[q.at], end = q.step === 'end', said = q.step === 'said', v = said ? q.says.at(-1) : end ? briefing.endSay(q.says) : null, N = briefing.SAY; $('briefing').dataset.step = q.step; verdictBox('bf', v, end);
  $('bfRound').textContent = end ? 'Five talks, done' : roundSay(`Talk ${q.at + 1} of ${q.set.length}`); $('bfDay').textContent = end ? '' : nice(s.day); $('bfAsk').hidden = !!v; $('bfPlan').hidden = $('bfLines').hidden = end; $('bfBack').hidden = $('bfModel').hidden = !said;
  if (!end) {
    $('bfRun').textContent = `The run: ${s.run.name}.`; $('bfFace').textContent = `Faces mostly ${facing(s.run.faces)}.`; $('bfDial').innerHTML = dial(s.run.faces, said ? s.b.windFrom : null, 84);
    const mark = () => { for (const e of $('bfLines').children) { const i = q.mine.indexOf(e.dataset.k); e.setAttribute('aria-pressed', i >= 0); e.querySelector('i').textContent = i < 0 ? '' : i + 1; e.setAttribute('aria-label', `${i < 0 ? '' : i ? `Said number ${i + 1}: ` : 'Said first: '}${s.lines.find(l => l.key === e.dataset.k).text}${e.dataset.k === 'clock' ? ' Made up' : ''}`); } const n = N - q.mine.length; $('bfGo').disabled = n > 0; $('bfGo').textContent = n ? `Pick ${n === N ? 'three' : n === 2 ? 'two more' : 'one more'}` : 'Say it'; };
    $('bfLines').replaceChildren(...s.lines.map(l => {
      const e = made(said ? 'div' : 'button', '', 'bfLine'), i = q.mine.indexOf(l.key), t = made('span', l.text); e.dataset.k = l.key; if (l.key === 'clock') t.append(' ', made('small', 'Made up')); e.append(made('i', i < 0 ? '' : i + 1), t);
      if (said) { const how = l.say === 'yes' ? i < 0 ? 'missed' : 'hit' : l.say === 'no' ? i < 0 ? 'fine' : 'over' : 'either'; e.dataset.how = how; const p = made('p'); p.append(made('b', { hit: 'It matters. You said it.', missed: 'It matters. You left it out.', over: 'True, and it changes nothing.', fine: 'True, and it changes nothing.', either: 'Could go either way.' }[how]), ` ${l.why}`); e.append(p); }
      else { e.type = 'button'; e.onclick = () => { const at = q.mine.indexOf(l.key); if (at >= 0) q.mine.splice(at, 1); else if (q.mine.length < N) q.mine.push(l.key); else { $('bfFull').textContent = 'Three is all they will remember. Take one out first.'; audio.blip(300); return; } $('bfFull').textContent = ''; audio.blip(at < 0 ? 560 : 420); mark(); }; } return e;
    })); $('bfFull').textContent = ''; if (!said) mark();
    if (said) { const who = made('b', q.who.name); who.append(' ', made('small', 'Made up')); const talk = made('span', '', 'talk'), face = made('span', '', 'face'); face.innerHTML = carpark.head(q.who.kind); talk.append(who, made('span', v.ask)); $('bfBack').replaceChildren(face, talk); $('bfOl').replaceChildren(...briefing.model(s).map(m => made('li', m.text))); }
  }
  if (v) { $('bfGo').disabled = false; $('bfGo').textContent = end ? 'Five more' : onward(q.at === q.set.length - 1, 'Next talk'); } $('bfLeave').textContent = end ? 'Done' : 'Leave';
  if (end) classNote($('bfNote'), briefing.tallyText(briefing.parse(store.get('briefing')))); else $('bfNote').textContent = said ? 'Marked on that morning and this run, never on how the day turned out. A good talk is a start. It makes no slope a sure one.' : 'Every line is true. The readings and the run are real, and only the start time is made up by the game.';
}
function pepOn() {
  if (bagOn()) return; const q = pep; if (q.step === 'end') { openPep(); return; }
  if (q.step === 'look') { if (q.mine.length < briefing.SAY) return; const v = briefing.judge(q.set[q.at], q.mine); q.who = [{ kind: 'quiet', name: 'June' }, { kind: 'keen', name: 'Olly' }, { kind: 'saw', name: 'Wren' }, { kind: 'clock', name: 'Hank' }][Math.floor(Math.random() * 4)]; q.says.push(v); learn('briefing', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330); if (q.says.length === q.set.length) setDone('briefing', JSON.stringify(briefing.add(briefing.parse(store.get('briefing')), briefing.endSay(q.says).sum))); }
  else if (q.at === q.set.length - 1) q.step = 'end'; else { q.at++; q.mine = []; q.step = 'look'; }
  showPep(); $('briefing').scrollTop = 0; $(q.step === 'look' ? 'bfHead' : 'bfGo').focus({ preventScroll: true });
}
// Talk in the car: four people, two questions, and a plan everyone says yes to out loud
let lift = null;
function openLift() {
  const set = carpark.deal(hillRuns(), st.list, dayBriefs(), Math.random, notToday()); if (!set) return;
  audio.start(); lift = { set: one(set), at: 0, asked: [], who: null, says: [], step: 'ask' }; setState('car'); showLift(); $('car').scrollTop = 0; $('crHead').focus({ preventScroll: true });
}
function showLift() {
  const q = lift, s = q.set[q.at], end = q.step === 'end', said = q.step === 'said', plan = q.step === 'plan', v = said ? q.says.at(-1) : end ? carpark.endSay(q.says) : null, left = carpark.ASKS - q.asked.length; $('car').dataset.step = q.step; verdictBox('cr', v, end);
  $('crRound').textContent = end ? 'Four mornings, done' : roundSay(`Morning ${q.at + 1} of ${q.set.length}`); $('crDay').textContent = end ? '' : nice(s.day); $('crAsk').hidden = !!v; $('crPlan').hidden = $('crFolk').hidden = end; $('crDo').hidden = !!v;
  $('crText').textContent = plan ? 'Pick a plan. Then everyone says yes or no, out loud.' : left === carpark.ASKS ? 'Four of you, five minutes, engine still warm. You can ask two people one question each. Who, and what?' : 'One more question. Who, and what?';
  if (!end) {
    const [way, snow] = carpark.facts(s), round = said ? carpark.goRound(s, q.plan) : null; $('crRun').textContent = `The plan: ${s.run.name}.`; $('crWay').textContent = way; $('crSnow').textContent = snow;
    $('crFolk').replaceChildren(...s.people.map((p, i) => {
      const e = made(q.step === 'ask' ? 'button' : 'div', '', 'crOne'), a = q.asked.find(z => z.at === i), face = made('span', '', 'face'), talk = made('span', '', 'talk'), name = made('b', p.who); face.innerHTML = carpark.head(p.kind); name.append(' ', made('small', 'Made up')); talk.append(name, made('span', p.line)); if (a) { talk.append(made('em', `You: ${carpark.ASK[a.how]}`), made('span', carpark.answer(p, a.how), 'back')); e.dataset.asked = a.how; }
      if (round) { const y = made('strong', round[i].say); e.dataset.ok = round[i].ok; talk.append(y); } e.append(face, talk); e.dataset.i = i;
      if (q.step === 'ask') { e.type = 'button'; e.disabled = !!a; e.setAttribute('aria-pressed', q.who === i); e.onclick = () => { q.who = i; audio.blip(520); showLift(); $('crDo').querySelector('button')?.focus({ preventScroll: true }); $('crDo').scrollIntoView({ block: 'nearest' }); }; } return e;
    }));
    const pick = (list, f) => $('crPicks').replaceChildren(...Object.entries(list).map(([k, t]) => { const b = made('button', t); b.type = 'button'; b.dataset.k = k; b.onclick = () => f(k); return b; }));
    if (plan) { $('crWho').textContent = 'So, what are we doing?'; pick(carpark.PLANS, settleLift); } else if (q.who == null) { $('crWho').textContent = 'Tap someone to ask them something.'; $('crPicks').replaceChildren(); } else { $('crWho').textContent = `Ask ${s.people[q.who].who}:`; pick(carpark.ASK, askLift); }
    $('crTell').hidden = !said || !v.tell; $('crTell').textContent = v?.tell || '';
  } else $('crTell').hidden = true;
  $('crGo').hidden = plan; $('crGo').textContent = end ? 'Four more' : said ? onward(q.at === q.set.length - 1, 'Next morning') : 'Settle on a plan'; $('crGo').classList.toggle('main', q.step !== 'ask'); $('crLeave').textContent = end ? 'Done' : 'Leave';
  if (end) classNote($('crNote'), carpark.tallyText(carpark.parse(store.get('car')))); else $('crNote').textContent = said ? 'Marked on whether the worry got said and what you did with it, never on how the day turned out. A plan everyone likes can still be wrong about the snow.' : 'The people and what they say are made up by the game. The run, the date, the snow and the wind are real.';
}
function askLift(how) {
  const q = lift, i = q.who; q.asked.push({ at: i, how }); q.who = null; if (q.asked.length === carpark.ASKS) q.step = 'plan'; audio.blip(600); showLift(); const e = $('crFolk').children[i]; e.tabIndex = -1; e.scrollIntoView({ block: 'nearest' }); $('crHeard').textContent = `${q.set[q.at].people[i].who}: ${carpark.answer(q.set[q.at].people[i], how)}`; if (e.disabled) $('crHead').focus({ preventScroll: true }); else e.focus({ preventScroll: true });
}
function settleLift(plan) {
  const q = lift, v = carpark.judge(q.set[q.at], q.asked, plan); q.plan = plan; q.says.push(v); learn('car', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330); if (q.says.length === q.set.length) setDone('car', JSON.stringify(carpark.add(carpark.parse(store.get('car')), carpark.endSay(q.says).sum)));
  showLift(); $('car').scrollTop = 0; $('crGo').focus({ preventScroll: true });
}
function liftOn() {
  if (bagOn()) return; const q = lift; if (q.step === 'end') { openLift(); return; }
  if (q.step === 'ask') { q.step = 'plan'; q.who = null; } else if (q.at === q.set.length - 1) q.step = 'end'; else { q.at++; q.asked = []; q.who = null; q.plan = ''; q.step = 'ask'; }
  $('crHeard').textContent = ''; showLift(); if (q.step === 'plan') { $('crDo').scrollIntoView({ block: 'nearest' }); $('crPicks').querySelector('button').focus({ preventScroll: true }); } else { $('car').scrollTop = 0; $(q.step === 'ask' ? 'crHead' : 'crGo').focus({ preventScroll: true }); }
}
// A mixed bag: five questions, each from its own drill, asked and marked by that drill. Answers count for the season log, never for a drill's own best
let bag = null;
const one = set => (bag && set ? [set[Math.floor(Math.random() * set.length)]] : set), setDone = (k, v) => { if (!bag) store.set(k, v); }, roundSay = text => (bag ? `Question ${bag.at + 1} of ${bag.keys.length}` : text), onward = (last, next) => (bag ? bag.at < bag.keys.length - 1 ? 'Next question' : 'How did I do?' : last ? 'How did I do?' : next);
const bagOpen = { drill: () => openDrill(), steep: () => openEye(), paint: () => openTint(), turns: () => openTurns(), stops: () => openStops(), setskin: () => openLays(), runout: () => openRuns(), marks: () => openMarks(), weak: () => openWeak(), ripe: () => openRipe(), tales: () => openTales(), overnight: () => openEve(), missed: () => openMiss(), car: () => openLift(), radio: () => openRadio(), heads: () => openHeads(), briefing: () => openPep(), views: () => openViews(), climbs: () => openClimbs(), sketch: () => openSketch(), sunup: () => openSun(), where: () => openWhere() };
function openBag() { bag = { keys: window.__bag || mixed.deal(drillLog()), at: 0, says: [] }; bagAsk(); }
function bagAsk() {
  const q = bag, asked = () => drill || waits || tints || sight || shape || plot || rising || lost || paper || weak || sunny || tale || eve || fault || pep || overdue || lift || moment || onAir; sweep(); for (let n = 0; n < 4; n++) { bagOpen[q.keys[q.at]](); if (asked()) return; q.keys[q.at] = mixed.swap(q.keys, drillLog()); } title();
}
// The button after an answer: on to the next drill, or to the score. False while the question is still open, so the drill's own button works as ever
function bagOn() {
  const q = bag; if (!q || q.says.length <= q.at) return false; if (++q.at < q.keys.length) { bagAsk(); return true; }
  sweep(); store.set('mixed', JSON.stringify(mixed.add(mixed.parse(store.get('mixed')), mixed.endSay(q.says).sum))); setState('mixed'); showBag(); $('mixed').scrollTop = 0; $('mxHead').focus({ preventScroll: true }); return true;
}
function showBag() {
  const v = mixed.endSay(bag.says); verdictBox('mx', v, true); $('mxAll').replaceChildren(...bag.says.map(s => { const li = made('li'); li.dataset.good = s.points >= 2 ? 'yes' : s.points ? 'part' : 'no'; li.append(made('b', s.name), made('strong', s.got), made('span', s.title)); if (s.why) li.append(made('em', s.why)); return li; }));
  $('mxBack').hidden = !v.next; if (v.next) { $('mxBack').textContent = misses.DRILLS[v.next].name; $('mxBack').onclick = () => { const k = v.next; title(); bagOpen[k](); }; } $('mxNext').hidden = !v.next;
  classNote($('mxNote'), `${mixed.tallyText(mixed.parse(store.get('mixed')))} This says how five questions went, not how good you are out there.`);
}
// Say it over the radio: you can see something Robin can't. Four ways to say it, and what Robin does with each
let onAir = null;
function openRadio() {
  const set = radio.deal(st.lines.map(l => l.id)); if (!set) return; const windy = st.list.filter(d => { const b = plainRead(d); return !b.rain && b.new72 >= 4 && (b.windMph ?? 0) >= 12; });   // a morning with wind and new snow, so there can be a lip to talk about. It's never named
  audio.start(); undress(); r.setGhost(null); onAir = { set: one(set), day: windy[Math.floor(Math.random() * windy.length)], at: -1, says: [], had: [], step: 'wait', skip: [] }; setState('radio'); radioNext(); $('rdHead').focus({ preventScroll: true });
}
async function radioNext() {
  const q = onAir; q.at++; q.step = 'wait'; q.q = q.pick = null; showRadio(); $('radio').scrollTop = 0; const got = await nextRun(q, t => radio.find(t, Math.random, q.had), () => onAir === q && state === 'radio', showRadio); if (!got) return; const { t, p } = got; q.had.push(p.tell.kind);
  q.t = t; q.q = p; q.step = 'look'; showRadio(); const box = $('rdView').getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2), v = new Vista(r.gl, t, p.tell.kind === 'cliff'), s = p.side === 'left' ? -1 : 1; v.put(p.tell, rng(t.seed ^ p.ft), { x: (p.me.z - p.pal.z) * s, z: (p.pal.x - p.me.x) * s }); q.shot = v.shot(p.me, Math.round(box.width * k), Math.round(box.height * k)); v.free(); r.first = true; r.resize(); showRadio();
}
function radioPick(i) {
  const q = onAir; if (q?.step === 'said') { q.look = i; showRadio(); return; } if (q?.step !== 'look' || !q.shot) return; q.pick = q.look = i; const v = radio.judge(q.q, i); q.says.push(v); learn('radio', v); q.step = 'said'; audio.blip(v.points > 1 ? 660 : v.points ? 500 : 330);
  if (q.says.length === q.set.length) setDone('radio', JSON.stringify(radio.add(radio.parse(store.get('radio')), radio.endSay(q.says).sum))); showRadio(); $('radio').scrollTop = 0; $('rdNext').focus({ preventScroll: true });
}
function radioOn() { if (bagOn()) return; const q = onAir; if (q.step === 'end') openRadio(); else if (q.step === 'said' && q.says.length === q.set.length) { q.step = 'end'; showRadio(); $('radio').scrollTop = 0; $('rdNext').focus({ preventScroll: true }); } else { q.shot = null; radioNext(); $('rdHead').focus({ preventScroll: true }); } }
function showRadio() {
  const q = onAir, { step } = q, end = step === 'end', said = step === 'said', live = said || step === 'look', v = said ? q.says.at(-1) : end ? radio.endSay(q.says) : null; $('radio').dataset.step = step;
  $('rdRound').textContent = end ? 'Five calls, done' : roundSay(`Call ${Math.min(q.set.length, q.at + (step === 'lost' ? 2 : 1))} of ${q.set.length}`); $('rdWhere').textContent = live ? q.t.meta.name : ''; $('rdAsk').hidden = !!v; $('rdText').textContent = step === 'lost' ? 'That run did not load.' : step === 'wait' ? 'Skiing down to your stop.' : `You went first, and now you can see ${{ cliff: 'a cliff', lip: 'a drift lip', debris: 'fresh slide debris', people: 'two skiers cutting in' }[q.q.tell.kind]}. Robin can't. What do you say?`;
  $('rdSaid').hidden = !v; if (v) { $('rdSaid').dataset.good = v.good; $('rdTitle').textContent = v.title; $('rdWhy').textContent = v.text; $('rdLump').innerHTML = lump(v.good ? 'happy' : v.good === false ? 'side' : 'neutral', end ? 96 : 64); }
  $('rdSee').hidden = end || step === 'lost'; $('rdSee').style.visibility = live ? '' : 'hidden'; $('rdSay').hidden = !live;
  if (live) {
    const c = $('rdView'); if (q.shot) drawView(c, q.shot, q.q.me, q.shot.c.width / (c.clientWidth || 300) * (c.clientWidth > 400 ? 1.05 : 0.8)); else c.width = c.width; c.style.objectPosition = `50% ${q.shot ? Math.max(0, Math.min(100, Math.round(q.shot.at.y * 160 - 40))) : 50}%`; c.setAttribute('aria-label', `The hill above you, with ${radio.NAMES[q.q.tell.kind].toLowerCase()} ringed`); drawRadio($('rdMap'), q.t, q.q, said ? radio.path(q.q, q.q.says[q.look].how) : []);
    $('rdMap').setAttribute('aria-label', `Map. Robin is uphill, facing you. With uphill at the top, the thing you see is to the ${q.q.side === 'left' ? 'right' : 'left'} of the line between you`);
    const on = document.activeElement?.closest?.('#rdSay button'), at = on ? [...$('rdSay').children].indexOf(on) : -1;
    $('rdSay').replaceChildren(...q.q.says.map((m, i) => {
      const b = made('button'); b.type = 'button'; b.append(made('span', m.text)); b.onclick = () => radioPick(i); if (!said) return b; b.dataset.points = m.points; b.setAttribute('aria-pressed', i === q.look); if (i === q.pick) b.prepend(made('b', 'You said')); else if (m.how === 'good') b.prepend(made('b', 'Says it all'));
      const row = made('i'); for (const [k, s] of [['where', 'Where'], ['what', 'What'], ['act', 'What to do']]) { const e = made('em', s); e.dataset.ok = m[k]; e.append(made('u', { yes: ': yes', no: ': missing', wrong: ': wrong' }[m[k]])); row.append(e); } b.append(row, made('small', radio.answer(q.q, m.how))); return b;
    })); if (at >= 0) $('rdSay').children[at].focus({ preventScroll: true });
  }
  $('rdCap').textContent = said && radio.path(q.q, q.q.says[q.look].how).length ? 'Blue: where Robin goes' : 'Uphill is at the top'; $('rdNext').parentElement.hidden = step === 'look' || step === 'wait'; $('rdNext').textContent = end ? 'Five more' : step === 'lost' ? 'Try again' : onward(q.says.length === q.set.length, 'Next call'); $('rdLeave').textContent = end ? 'Done' : 'Leave';
  if (end) { const a = made('a', 'a class'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; a.target = '_blank'; a.rel = 'noopener'; $('rdNote').replaceChildren(`${radio.tallyText(radio.parse(store.get('radio')))} With a real partner, agree on the words before you split up, and have them say it back. This is game practice, not avalanche training. Learn the real thing in `, a, '.'); } else $('rdNote').textContent = !live ? '' : `${q.q.tell.kind === 'cliff' ? 'The hill and the cliff are from lidar. Robin is' : 'The hill is from lidar. What you see on it, and Robin, are'} made up by the game.${said ? ' Tap a message to see where it sends Robin. No way down is a sure one.' : ''}`;
}
// Where are you on the map? You turn round on a real run, and put a dot and an arrow on a bare map. The arrow turns as you do
let lost = null;
const WIDE2 = 78, turned = a => Math.atan2(Math.sin(a), Math.cos(a));
function openWhere() { const set = me.deal(st.lines.map(l => l.id)); if (!set) return; audio.start(); undress(); r.setGhost(null); lost = { set: one(set), at: -1, says: [], step: 'wait', skip: [] }; setState('where'); whereNext(); $('waHead').focus({ preventScroll: true }); }
async function whereNext() {
  const q = lost; q.at++; q.step = 'wait'; q.q = q.mine = q.map = null; showWhere(); $('where').scrollTop = 0; const got = await nextRun(q, me.find, () => lost === q && state === 'where', showWhere); if (!got) return; const { t, p } = got;
  const v = new Vista(r.gl, t); q.strip = v.pano(p.v); v.free(); r.first = true; r.resize(); q.t = t; q.q = p; q.yaw = p.v.yaw; q.tips = Array.from({ length: 24 }, (_, i) => Math.max(-me.TIP, Math.min(me.TIP, me.pitchAt(t, p.v, i * Math.PI / 12) * 0.62))); q.step = 'look'; showWhere();
}
// How far the view tips at this bearing: part of the way with the ground, and smooth as you turn
function whereTip(q) { const f = ((q.yaw / (Math.PI / 12)) % 24 + 24) % 24, i = Math.floor(f); return q.tips[i] + (q.tips[(i + 1) % 24] - q.tips[i]) * (f - i); }
function drawWhere() {
  const q = lost; if (!q?.q || q.step === 'end') return; const said = q.step === 'said', { v, patch } = q.q, eye = q.t.height(v.x, v.z) + which.EYE;
  drawAround($('waView'), q.strip, q.yaw, whereTip(q), WIDE2, said ? { ...v.tell, yaw: v.yaw + v.tell.bear * Math.PI / 180, rise: (q.t.height(v.tell.x, v.tell.z) + 1 - eye) / v.tell.d } : null);
  const w = $('waMap').clientWidth; if (!w) return; if (q.map?.wide !== w) q.map = drawStretch(q.t, patch, me.STRETCH, w); drawSelf($('waMap'), q.map, patch, me.STRETCH, q.mine, said ? { x: v.x, z: v.z, yaw: q.faced } : null, said ? v.tell : null);
}
function whereTurn(by) { const q = lost; if (!q?.q || q.step !== 'look' && q.step !== 'said') return; q.yaw = turned(q.yaw + by); if (q.mine && q.step === 'look') q.mine.yaw = turned(q.mine.yaw + by); drawWhere(); }
function wherePut(x, z, yaw = lost.mine?.yaw ?? Math.PI) { const q = lost, { patch: o } = q.q, keep = (a, lo) => Math.max(lo + 4, Math.min(lo + me.STRETCH - 4, a)), first = !q.mine; q.mine = { x: keep(x, o.x), z: keep(z, o.z), yaw }; if (first) showWhere(); else drawWhere(); }
function whereMark() {
  const q = lost; if (q?.step !== 'look' || !q.mine) return; const v = me.judge(q.t, q.q, q.mine, q.yaw); q.says.push(v); learn('where', v); q.faced = q.yaw; q.yaw = turned(q.q.v.yaw + q.q.v.tell.bear * Math.PI / 180); q.step = 'said'; audio.blip(v.pts > 1 ? 660 : v.pts ? 500 : 330);
  if (q.says.length === q.set.length) setDone('where', JSON.stringify(me.add(me.parse(store.get('where')), me.endSay(q.says).sum))); showWhere(); $('waGo').focus({ preventScroll: true });
}
function whereOn() { if (bagOn()) return; const q = lost; if (q.step === 'look') whereMark(); else if (q.step === 'end') openWhere(); else if (q.step === 'said' && q.says.length === q.set.length) { q.step = 'end'; showWhere(); $('where').scrollTop = 0; $('waGo').focus({ preventScroll: true }); } else { whereNext(); $('waHead').focus({ preventScroll: true }); } }
function showWhere() {
  const q = lost, { step } = q, end = step === 'end', said = step === 'said', live = said || step === 'look', v = said ? q.says.at(-1) : end ? me.endSay(q.says) : null; $('where').dataset.step = step;
  $('waRound').textContent = end ? 'Five spots, done' : roundSay(`Spot ${Math.min(q.set.length, q.at + (step === 'lost' ? 2 : 1))} of ${q.set.length}`); $('waName').textContent = live ? q.t.meta.name : ''; $('waFt').textContent = live ? `${(Math.round(q.q.v.ft / 10) * 10).toLocaleString('en-US')} ft` : '';
  $('waText').textContent = step === 'lost' ? 'That spot did not load.' : step === 'wait' ? 'Off to the next spot.' : q.mine ? 'Drag from the dot to point the arrow where you\'re looking. It turns when you do.' : 'Look around, then tap the map where you think you are. Your altitude is on the picture.';
  $('waSaid').hidden = !v; if (v) { const good = end ? v.good : v.pts > 1 ? true : v.pts ? null : false; $('waSaid').dataset.good = good; $('waTitle').textContent = v.title; $('waWhy').textContent = v.text; $('waLump').innerHTML = lump(good ? 'happy' : good === false ? 'side' : 'neutral', end ? 96 : 64); }
  const b = $('waGo'); b.parentElement.hidden = step === 'wait'; b.disabled = step === 'look' && !q.mine; b.textContent = end ? 'Five more' : step === 'lost' ? 'Try again' : said ? onward(q.says.length === q.set.length, 'Next spot') : 'I\'m here'; $('waLeave').textContent = end ? 'Done' : 'Leave';
  if (end) { const a = made('a', 'a class'); a.href = 'https://nwac.us/avalanche-awareness-classes/'; a.target = '_blank'; a.rel = 'noopener'; $('waNote').replaceChildren(`${me.tallyText(me.parse(store.get('where')))} Drawn from lidar. Game practice, not navigation or avalanche training. Learn to use a real map in `, a, '.'); } else $('waNote').textContent = said ? 'Yellow is your mark. Red is where you were, and the way you looked.' : 'Up the run is at the top of the map. 40 ft between lines.';
  drawWhere();
}
function whereSetup() {
  $('whereGo').onclick = openWhere; $('waGo').onclick = whereOn; $('waLeave').onclick = title; $('waL').onclick = () => whereTurn(0.35); $('waR').onclick = () => whereTurn(-0.35);
  const view = $('waView'), m = $('waMap'); let drag = null, put = null;
  view.onpointerdown = e => { view.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX }; }; view.onpointermove = e => { if (drag?.id !== e.pointerId) return; const dx = e.clientX - drag.x; drag.x = e.clientX; whereTurn(dx / view.clientWidth * WIDE2 * Math.PI / 180); }; view.onpointerup = view.onpointercancel = () => { drag = null; };
  const at = e => { const b = m.getBoundingClientRect(), k = me.STRETCH / b.width, o = lost.q.patch; return { x: o.x + (e.clientX - b.left) * k, z: o.z + (e.clientY - b.top) * k, k }; };
  // Press on the dot, or anywhere for a new one, and pull away from it to point the arrow
  m.onpointerdown = e => { if (lost?.step !== 'look' || put) return; m.setPointerCapture(e.pointerId); const p = at(e), q = lost.mine, near = q && Math.hypot(p.x - q.x, p.z - q.z) < 26 * p.k; put = { id: e.pointerId, near }; if (!near) wherePut(p.x, p.z); };
  m.onpointermove = e => { if (put?.id !== e.pointerId || lost?.step !== 'look') return; const p = at(e), q = lost.mine; if (Math.hypot(p.x - q.x, p.z - q.z) > (put.on ? 6 : 18) * p.k) { put.on = true; wherePut(q.x, q.z, Math.atan2(p.x - q.x, p.z - q.z)); } }; m.onpointerup = m.onpointercancel = () => { put = null; };
  view.onkeydown = e => { const d = { ArrowLeft: 0.12, ArrowRight: -0.12 }[e.key]; if (d) { e.preventDefault(); whereTurn(d); } };
  m.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || lost?.step !== 'look') return; e.preventDefault(); const q = lost.mine, o = lost.q.patch; if (!q) wherePut(o.x + me.STRETCH / 2, o.z + me.STRETCH / 2); else if (e.shiftKey) wherePut(q.x, q.z, turned(q.yaw - (d[0] + d[1]) * 0.17)); else wherePut(q.x + d[0] * 10, q.z + d[1] * 10); };
}
function loop(now) {
  requestAnimationFrame(loop); if (window.__hold) return;
  const ms = Math.min(100, now - last); last = now; tick(ms / 1000); if (state === 'play' || state === 'hike' || state === 'drill') r.adapt(ms);
}
// Panels that all but hide the mountain. It still moves behind them, at a third of the frames
// Screens with a page of their own: Escape or B goes back to the start
const PAGE = /^(pair|week|winter|views|climbs|sketch|sunup|where|marks|tales|overnight|missed|car|turns|radio|briefing|heads|weak|ripe|mixed)$/;
const STILL = /^(pause|log|settings|week|pair|marks|tales|overnight|missed|car|briefing|heads|turns|report|note|ride)$/; let nap = 0, rest = 0;
function tick(dt, forced) {
  pads(dt); if (duo) { duoTick(dt, forced); return; }
  if (state === 'hike') { hikeTick(dt); audio.update(hiker, state === 'hike'); r.frame(dt, { calm, paused: state !== 'hike' }); return; }
  if (state === 'drill') { drillTick(dt); return; } if (state === 'glass') { glassTick(dt); return; } if (PAGE.test(state)) return;
  const inp = forced || input(); if (live?.race) liveTick();
  if (state === 'play' && !(live?.race && liveClock() < 0)) { acc += dt * (fly && sim.replay ? 4 : 1); while (acc >= DT) { if (rec && !sim.over) rec.see(sim); sim.step(inp); if (ghost && !ghost.over) { ghost.step(); ghost.ev.length = 0; } acc -= DT; } if (sim.nav?.step(sim.p, sim.heading, Math.min(0.1, dt)) && !sim.over) { toast(bearing.turnText(sim.nav.leg), 'info', 2600); audio.blip(620); navigator.vibrate?.(30); } if (sim.nav) sim.sure.step(sim); if (sim.meets) relay(Math.min(0.1, dt)); if (pal && !sim.over) { const d = Math.min(0.1, dt); const lost = pal.lost; pal.step(d); if (pal.lost && !lost) toast(`${mateName()}: "Where did you want me to stop?"`, 'info', 2600); const m = pal.say(d); if (m) toast(`${mateName()}: "${m}"`, 'info', 2200); } events(); hud(); }
  audio.update(sim, state === 'play');
  // The plan map covers the whole screen: get the ground ready behind it and draw nothing
  if (state === 'map') { r.stream(false); return; } if (!forced && STILL.test(state) && ++nap % 3) { rest += dt; return; } dt = Math.min(0.1, dt + rest); rest = 0;
  r.frame(state === 'pause' ? 0 : dt, { ...inp, lens: state === 'play' && lensOn(), fly: fly && !!sim.replay, title: state === 'title', closet: state === 'closet', paused: state !== 'play', calm });
}
// One day for everyone. Picked from the date, so there is no server and nothing to look up
const dailies = () => parseDaily(store.get('daily')), todays = () => pickDaily(iso(), st.list, st.lines.map(l => l.id)), onDaily = () => { const q = st.on && todays(); return !!q && q.line === st.line && q.day === st.day; };
const goDaily = () => takeOn(todays());
async function takeOn(q) {
  if (!q) return; try { await st.fetch(q.line); } catch { $('note').textContent = 'That day did not load. Try again.'; return; } if (state !== 'title') return;
  st.on = true; st.line = q.line; st.day = q.day; st.hour = 0; rival = again = null; tab = 'day'; title(); $('title').scrollTop = 0; $('plan').focus({ preventScroll: true });
}
function showDaily() {
  const all = dailies(), done = all[iso()], hide = !st.on || !!guide || waiting() && daring() || onTrek() || !todays() || !$('coach').hidden; $('daily').hidden = hide; if (hide) return;
  $('dailyText').textContent = dailySay(all, iso()); $('dailyGo').hidden = onDaily() || !!done; $('dailyShare').hidden = !shareSay(all, iso());
}
// Your first season: eight steps, one at a time, ticked off from what is already kept here
let ticked = null;
const pathTicks = () => firstSeason.ticks({ log: log(), guide: store.get('guide'), calls: tallyCalls(calls()).n, wind: tinting.parse(store.get('paint')).length + way.parse(store.get('drill')).length, track: setskin.parse(store.get('setskin')).length, stops: stops.parse(store.get('stops')).length, weeks: weekKept().done.length, beacon: Object.keys(parseBest(store.get('beacon'))).length });
const pathDo = { guide: () => guideGo(), call: () => callMode(true, true), wind: () => $('tintsGo').click(), track: () => $('laysGo').click(), stops: () => $('stopsGo').click(), day: () => openMap(), week: () => $('weekGo').click(), beacon: () => { location.href = 'beacon/index.html'; } };
function showPath() {
  const away = store.get('path') === 'no', can = st.on && !guide && !onTrek() && !daring() && !waiting(); $('pathOn').hidden = !away || !can; $('path').hidden = away || !can || !$('coach').hidden; if ($('path').hidden) return;
  const have = pathTicks(), c = firstSeason.card(have, ticked || have, store.get('guide')); ticked = have; $('path').dataset.step = c.step || 'done'; $('pathCount').textContent = `Your first season: ${c.count}`; $('pathTitle').textContent = c.title; $('pathText').textContent = c.text;
  $('pathClass').hidden = !!c.step; $('pathGo').hidden = !c.step; $('pathGo').textContent = c.go || ''; $('pathGo').onclick = pathDo[c.step];
  $('pathList').replaceChildren(...firstSeason.STEPS.map(s => { const li = made('li'), b = made('button', s.name), on = have.includes(s.id); b.type = 'button'; b.onclick = pathDo[s.id]; li.toggleAttribute('data-done', on); if (on) b.setAttribute('aria-label', `${s.name}, done`); if (s.id === c.step) b.setAttribute('aria-current', 'step'); li.append(b); return li; }));
}
function pathShow(on) { tab = 'day'; store.set('path', on ? '' : 'no'); showPath(); showFresh(); const e = $(on ? 'pathGo' : 'plan'); if (on) $('title').scrollTop = 0; (e.hidden ? $('pathOff') : e).focus({ preventScroll: true }); }
// Somewhere you haven't been: a morning that fills a gap in the log, once the first season is done or put away
let sorts = null;
function showFresh() {
  const away = store.get('fresh') === 'no', days = log(), can = st.on && !guide && !onTrek() && !daring() && $('coach').hidden && days.length >= elsewhere.LEAST && (store.get('path') === 'no' || !firstSeason.next(pathTicks())); $('fresh').hidden = true; $('freshOn').hidden = !away || !can; if (away || !can) return;
  sorts ||= Object.fromEntries(st.list.map(d => { const b = read(st.days, d, 0, st.nws[d], st.obs[d]), w = weather(b); return [d, dropTimes(b, w).corn ? 'corn' : w.kind]; }));
  const q = elsewhere.pick(iso(), days, st.lines.map(l => ({ id: l.id, faces: st.runs[l.id].faces, mountain: st.home(l.id) })), sorts, [...Object.keys(calls()), todays()?.day, ...st.list.filter(d => +store.get('rating.' + d))]); if (!q || q.line === st.line && q.day === st.day) return;
  const c = elsewhere.say(q, st.lines.find(l => l.id === q.line).name, nice(q.day), [st.peaks[q.gap], st.blurbs[q.gap]]); $('fresh').hidden = false; $('fresh').dataset.what = q.what; $('freshTitle').textContent = c.title; $('freshText').textContent = c.text; $('freshWhere').textContent = c.where; $('freshNote').textContent = c.note; $('freshGo').onclick = () => takeOn(q);
}
function freshShow(on) { tab = 'day'; store.set('fresh', on ? '' : 'no'); showTabs(); showFresh(); const e = $('fresh').hidden ? $('plan') : $('freshGo'); e.focus(); }
function judgeDaily(how, v) {
  const all = dailies(), date = iso(), live = onDaily() && !rival && !guide && !onTrek() && !all[date]; $('dayDone').hidden = !live; if (!live) return;
  const now = mark(all, date, { how, good: v.good, title: v.title }); store.set('daily', JSON.stringify(now)); $('dayDoneText').textContent = `That was today's day, and this call counts. ${dailySay(now, date).replace(`${v.title}. `, '')}`; $('dayShare').hidden = !shareSay(now, date);
}
async function shareDaily(btn) {
  const text = shareSay(dailies(), iso()), u = new URL(location.href), was = btn.textContent; if (!text) return; u.search = '?daily=1'; u.hash = '';
  try { if (navigator.share) await navigator.share({ title: 'Sidecountry', text, url: u.href }); else { await navigator.clipboard.writeText(`${text} ${u.href}`); btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = was; }, 2000); } } catch { /* cancelled */ }
}
// The guided first day. Lump's card moves to wherever you are: the brief, the map, then the end of the day
let guide = null;
function guideEnd() { const g = guide; guide = null; if (g?.track) map.track = g.track; if (g?.kept) map.seed = null; coach(); }
async function guideGo() {
  try { await st.fetch(FIRST.line); } catch { $('note').textContent = 'That day did not load. Try again.'; return; } if (state !== 'title') return;
  st.on = true; st.line = FIRST.line; st.day = FIRST.day; st.hour = 0; rival = again = climb = null; map.seed = null; guide = { step: 'wind', track: map.track, said: '', miss: 0, last: null, kept: !!store.get('plan.' + FIRST.line) }; map.track = null; tab = 'day'; title(); $('title').scrollTop = 0; $('coachActs').querySelector('button')?.focus({ preventScroll: true });
}
function guideStop() { store.set('guide', 'no'); const s = state; guideEnd(); if (s === 'title' || s === 'map') title(); }
function coach() {
  const e = $('coach'), offer = !guide && !daring() && state === 'title' && st.on && offered({ seen: store.get('guide'), played: log().length || runs().length, lines: st.lines, list: st.list });
  if (guide && state === 'over') { guide.step = 'call'; store.set('guide', 'done'); } if (guide?.step === 'ski' && state === 'title') guide.step = 'draw';
  const on = offer || !!guide && (state === 'title' || state === 'map' && !map.you || state === 'over' && !!trip); e.hidden = !on; if (on && guide) body.dataset.guide = state === 'title' ? 'wind' : guide.step; else delete body.dataset.guide; body.toggleAttribute('data-ask', on && guide?.step === 'wind' && !guide.said); if (!on) return;
  const say = (title, text, mood, acts, skip = 'Skip the tour') => {
    const key = [title, text, mood, ...acts.map(q => q[0])].join('|'); if (e.dataset.key === key && e.parentNode?.id === home) return; e.dataset.key = key; $('coachTitle').textContent = title; $('coachText').textContent = text; $('coachLump').innerHTML = mood ? lump(mood, 84) : '';
    $('coachActs').replaceChildren(...[...acts, ...(skip ? [[skip, guideStop]] : [])].map(([t, f, main]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = f; b.className = main ? 'main' : f === guideStop ? 'skip' : ''; return b; }));
  }, home = { title: 'title', map: 'mapSide', over: 'over' }[state], at = $(home);
  const head = guide && `${STEPS.indexOf(guide.step) + 1} of 5: ${{ wind: 'The wind', find: 'The loaded side', draw: 'Your line', call: 'The call' }[guide.step]}`, focus = () => $('coachActs').querySelector('button')?.focus({ preventScroll: true }), place = ref => { if (e.parentNode !== at || e.previousElementSibling !== ref) { if (ref) ref.after(e); else at.prepend(e); } };
  if (offer) { say(OFFER.title, OFFER.text, 'happy', [['Show me', guideGo, true]], 'No thanks'); place($('tabs')); return; }
  if (state === 'title') {
    const b = sim.t.dayInfo, { from, loaded } = sides(b), toMap = () => { if (guide.step === 'wind') guide.step = 'find'; openMap(); if (guide.step === 'draw') map.setMode('draw'); };
    if (guide.step !== 'wind') say(head, 'The map is where you left it.', 'neutral', [['Back to the map', toMap, true]]);
    else say(head, windSay(b, guide.said), guide.said ? guide.said === loaded ? 'happy' : 'side' : 'neutral', guide.said ? [['Open the map', toMap, true]] : [loaded, from].sort().map(q => [`${q[0].toUpperCase()}${q.slice(1)}-facing`, () => { guide.said = q; coach(); focus(); }]));
    place($('tabs')); return;
  }
  if (state === 'map') {
    $('mapEnd').textContent = 'Ski this line';
    if (guide.step === 'find') {
      const p = map.pick; if (p && p !== guide.last) { guide.last = p; if (p.suspect) guide.found = p; else if (!guide.found) guide.miss++; }
      const s = guide.found || p, show = () => { const q = example(sim.t); if (!q) return; map.tap(q.x, q.z); $('mapBox').scrollTop = q.z * map.k - $('mapBox').clientHeight * 0.5; };
      say(head, findSay(sim.t.dayInfo, s), guide.found ? 'wow' : s ? 'side' : 'neutral', guide.found ? [['Draw a line', () => { guide.step = 'draw'; map.pick = null; map.setMode('draw'); $('mapBox').scrollTop = 0; }, true]] : guide.miss > 1 ? [['Show me one', show, true]] : []);
    } else { const a = map.plan ? analyse(sim.t, map.plan) : null; body.dataset.guide = a?.complete ? 'drawn' : 'draw'; say(head, drawSay(a), a?.suspect > LITTLE ? 'nope' : a?.complete ? 'happy' : 'neutral', []); }
    place(null); return;
  }
  const c = callSay(trip.how, trip.good); say(head, trip.good === false ? c.text : `${c.text} ${NEXT}`, '', [['Pick my own day', () => { title(); $('title').scrollTop = 0; }]], ''); place($('call'));
}
function pause(on) { if (on && state === 'hike' && hiker.going && $('hikeAsk').hidden) { hiker.going = false; hikeHud(); } if (on && state === 'play') { if (live?.race) live.wire.send('{"k":"away"}'); setState('pause'); $('resume').focus(); } else if (!on && state === 'pause') { if (live?.race) { live.wire.send('{"k":"back"}'); setState('play'); } else if (sim?.over && !duo && !sim.replay && !sim.sled) ended(); else setState('play'); } }
function leaveScreen() {
  if (state === 'map') { if (map.hole) map.closePit(); else if (map.noting) map.closeWord(); else if (map.asking) map.closeFriend(); else if (map.packing) map.closePack(); else if (map.telling) map.closeTell(); else closeMap(false); }
  else if (state === 'pause') pause(false);
  else if (state === 'settings') setState(setFrom);
  else if (state === 'report') { tripJob++; setState(tripFrom); if (glass) glass.moved = true; }
  else if (state === 'glass') { if ($('glEnd').hidden) glassDone(); else glassLeave(); }
  else if (state === 'note') $('fnNo').click();
  else if (state === 'ride') rideOut();
  else if (state === 'guest') { rival = null; title(); }
  else if (state === 'log' || state === 'closet' || state === 'duo' || state === 'live' || state === 'drill' || PAGE.test(state)) title();
}

if (r) {
  addEventListener('keydown', e => {
    if (asking && state === 'settings') { e.preventDefault(); const a = asking, b = e.code === 'Escape' ? set.keys : bind(set.keys, a, e.code); asking = null; $('keySay').textContent = e.code === 'Escape' ? 'No change.' : b === set.keys ? 'That key cannot be used. Try another.' : `${ACTIONS[a][0]} is now ${keyName(b[a])}.`; change({ keys: b }); $('keyList').querySelector(`[data-act=${a}]`).focus(); return; }
    const own = Object.values(set.keys).includes(e.code);
    if (e.metaKey || e.ctrlKey && !(own && /^Control(Left|Right)$/.test(e.code)) || e.altKey && !(own && /^Alt(Left|Right)$/.test(e.code)) || state === 'settings' && e.code !== 'Escape') return;
    if (state !== 'play' && e.code !== 'Escape' && e.target?.matches?.('input,select,textarea')) return;
    const code = translate(set.keys, e.code);
    if (state === 'play' && sim?.replay && fly && !e.ctrlKey && !e.altKey) {
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') { e.preventDefault(); zoomFly(r.flyZoom * 1.25); return; }
      if (e.code === 'Equal' || e.code === 'NumpadAdd') { e.preventDefault(); zoomFly(r.flyZoom / 1.25); return; }
      if (e.code === 'Digit0' || e.code === 'Numpad0') { e.preventDefault(); zoomFly(1); return; }
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab', 'Slash', 'Quote', 'Backspace', 'Period'].includes(e.code) && state === 'play') e.preventDefault();
    if (e.repeat) return; keys.add(code); held.add(e.code); if (duo && e.code !== 'Escape' && code !== 'KeyP') return;
    if (state === 'map' && e.code.startsWith('Arrow')) { $('mapKeys').textContent = MAPKEYS; if (map.canCursor && !e.altKey && /^(BUTTON|BODY|A)$/.test(document.activeElement?.tagName)) { e.preventDefault(); map.top.focus({ preventScroll: true }); if (!map.cur) map.aimCursor(0, 0); return; } }
    if (e.code === 'Escape' && state !== 'hike') { if (state === 'play') pause(true); else leaveScreen(); return; }
    if (code === 'KeyP') pause(state === 'play');
    if (state === 'hike') { if (over2) { const n = /^Digit([1-5])$/.exec(e.code); if (n) $('changeTiles').children[n[1] - 1]?.click(); return; } if (code === 'KeyV') $('hView').click(); if (code === 'KeyE') snowRead(); if (code === 'KeyF') hikeSwap(); if (code === 'KeyM') hikeMap(); if (e.code === 'Escape' && hiker.going && $('hikeAsk').hidden) hikeMain(); else if (e.code === 'Escape' && $('hikeAsk').dataset.kind === 'back') hikeAnswer(true); if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); hikeMain(); } return; }
    if (state === 'glass') { if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); glassAt(); } return; }
    if (state === 'drill') { if (code === 'KeyE') drillRead(); if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); if (drill.step === 'look') drillPoint(); } return; }
    if (code === 'KeyF') askWait(); if (state === 'play' && live?.race && !own && /^Digit[1-3]$/.test(e.code)) liveSign(Object.keys(signals.SIGNALS)[e.code[5] - 1]);
    if (code === 'KeyM' && !map.hole && !map.noting && !map.packing && !map.telling && !map.asking) state === 'map' ? closeMap(mapFrom === 'pause') : openMap();
    if (code === 'KeyR' && !live && !sim?.replay && !sim?.sled && (state === 'play' || state === 'over')) { if (state === 'over' && $('final').hidden) title(); else { climb = null; drop(); } }
  });
  addEventListener('keyup', e => { held.delete(e.code); keys.delete(translate(set.keys, e.code)); keys.delete(e.code); });
  apply(); $('opts').onclick = $('pOpts').onclick = settings; $('setBack').onclick = () => setState(setFrom); $('oAlt').onclick = () => change({ alt: !set.alt }); $('oBig').onclick = () => change({ big: !set.big }); $('oTime').onclick = () => change({ time: !set.time }); $('oReal').onclick = () => change({ real: !set.real }); $('keyStock').onclick = () => { asking = null; $('keySay').textContent = 'Keys are back to normal.'; change({ keys: { ...STOCK_KEYS } }); };
  addEventListener('hashchange', () => { const back = location.hash.match(/^#race=(R.+)$/)?.[1]; if (back && live?.step === 'invite') { history.replaceState(null, '', location.pathname + location.search); $('lvPaste').value = back; livePaste(); return; } if (/^#(watch|call|race)=/.test(location.hash)) location.reload(); });
  const viewEl = $('view'), pinch = new Map(); let pinchGap = 0;
  viewEl.addEventListener('wheel', e => { if (state !== 'play' || !sim?.replay || !fly) return; e.preventDefault(); zoomFly(r.flyZoom * (1 + Math.max(-240, Math.min(240, e.deltaY)) * 0.0015)); }, { passive: false });
  viewEl.addEventListener('pointerdown', e => { if (state !== 'play' || !sim?.replay || !fly) return; try { viewEl.setPointerCapture(e.pointerId); } catch {} pinch.set(e.pointerId, [e.clientX, e.clientY]); pinchGap = 0; });
  viewEl.addEventListener('pointermove', e => { if (!pinch.has(e.pointerId)) return; pinch.set(e.pointerId, [e.clientX, e.clientY]); if (pinch.size === 2) { const [a, b] = [...pinch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinchGap > 0 && d > 0) zoomFly(r.flyZoom * pinchGap / d); pinchGap = d; } });
  const dropPinch = e => { pinch.delete(e.pointerId); if (pinch.size < 2) pinchGap = 0; };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) viewEl.addEventListener(t, dropPinch);
  addEventListener('blur', () => { keys.clear(); held.clear(); pinch.clear(); pinchGap = 0; clearTouch(); if (!live) pause(true); }); addEventListener('pagehide', liveStop); addEventListener('pageshow', e => { if (e.persisted && state === 'live' && !live) title(); });
  document.addEventListener('visibilitychange', () => { audio.suspend(document.hidden); if (!document.hidden) awake.sync(); liveAway(document.hidden); if (document.hidden) { keys.clear(); held.clear(); pinch.clear(); pinchGap = 0; clearTouch(); pause(true); } });
  addEventListener('resize', () => { r.resize(); if (state === 'glass') { glassMask(); glass.scope?.resize(); } if (duo) r2.resize(); if (state === 'views') showViews(); if (state === 'climbs') showClimbs(); if (state === 'sketch') showSketch(); if (state === 'sunup') showSun(); if (state === 'winter') showWinter(); if (state === 'where') showWhere(); });
  const hold = (id, k) => {
    const el = $(id), ids = new Set(); let t = 0;
    const reset = () => { ids.clear(); clearTimeout(t); t = 0; touch[k] = false; el.classList.remove('on'); };
    const on = e => { e.preventDefault(); if (e.pointerId != null) try { el.setPointerCapture?.(e.pointerId); } catch {} clearTimeout(t); t = 0; ids.add(e.pointerId); touch[k] = true; el.classList.add('on'); };
    const off = e => { ids.delete(e.pointerId); if (ids.size) return; el.classList.remove('on'); if (k === 'skid' || k === 'pop') { clearTimeout(t); t = setTimeout(() => { t = 0; if (!ids.size) touch[k] = false; }, 50); } else touch[k] = false; };
    touchOff.push(reset); el.addEventListener('pointerdown', on); for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, off); el.addEventListener('contextmenu', e => e.preventDefault());
  };
  hold('tl', 'l'); hold('tr', 'r'); hold('bPop', 'pop'); hold('bSkid', 'skid'); // The lens stays on until you tap it again, so both thumbs are free to turn. On pointerdown, because a second finger never makes a click
  $('bLens').addEventListener('pointerdown', e => { e.preventDefault(); lensLock = !lensLock; }); $('bLens').addEventListener('click', e => { if (!e.detail) lensLock = !lensLock; }); $('bLens').addEventListener('contextmenu', e => e.preventDefault());
  for (const id of ['plan', 'bMap', 'pMap']) $(id).onclick = openMap; $('bLost').onclick = () => { openMap(); map.startFix(); }; $('fixGo').onclick = () => { if (map.fix) placed(); else map.startFix(); }; $('fixBack').onclick = goBackUp; $('fixNo').onclick = () => { map.fix = null; map.draw(); $('mapEnd').focus({ preventScroll: true }); }; $('trip').onclick = report; $('seasonPic').onclick = reportSeason; $('tripBoth').onclick = $('trekPic').onclick = reportBoth; $('tripBack').onclick = () => { tripJob++; setState(tripFrom); if (glass) glass.moved = true; }; $('tripSave').onclick = tripSave; $('tripSend').onclick = () => navigator.share({ files: [tripFile] }).catch(() => {}); $('oMap').onclick = () => { if (missed) secondLook(missed, 'over'); else openMap(); }; $('mapEnd').onclick = () => closeMap(true); $('mapBack').onclick = () => closeMap(false); $('mapQuick').onclick = () => closeMap('quick'); $('hGo').onclick = hikeMain; $('hSkip').onclick = hikeSkip; $('hSwap').onclick = hikeSwap; $('hOn').onclick = () => hikeAnswer(true); $('hBack').onclick = () => hikeAnswer(false); $('hMap').onclick = hikeMap; $('changeGo').onclick = () => changeDone(false); $('changeSkip').onclick = () => changeDone(true); $('hTurn').onclick = () => { hiker.going = false; hikeAsk(null, 'back'); };
  $('hPace').onclick = () => { hiker.pace = (hiker.pace + 1) % PACES.length; store.set('climbPace', hiker.pace); hikeHud(); }; $('hRead').onclick = () => snowRead(); $('hView').onclick = () => { hiker.first = !hiker.first; store.set('climbView', hiker.first ? 'first' : ''); hikeHud(); };
  // Drag to look round, tap to read the snow. The climb and the wind drill share it
  const lookPad = (el, turn, tap, drag = () => {}) => { let at = null, from = null; el.addEventListener('pointerdown', e => { at = [e.clientX, e.clientY]; from = [...at, performance.now()]; drag(true); try { el.setPointerCapture(e.pointerId); } catch { /* already gone */ } }); el.addEventListener('pointermove', e => { if (!at) return; turn((e.clientX - at[0]) * 0.005, (e.clientY - at[1]) * 0.003); at = [e.clientX, e.clientY]; if (from && Math.hypot(at[0] - from[0], at[1] - from[1]) > 9) from = null; }); el.addEventListener('pointerup', () => { if (from && performance.now() - from[2] < 500) tap(from); from = null; }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => { at = null; drag(false); }); };
  lookPad($('hikeLook'), hikeTurn, snowRead, on => { if (hiker) hiker.drag = on; }); lookPad($('drLook'), drillTurn, drillRead); lookPad($('glLook'), glassTurn, glassAt);
  $('mGlass').onclick = $('glassGo').onclick = openGlass; $('glAsk').onclick = () => glassAt(); $('glZoom').onclick = glassZoom; $('glDone').onclick = glassDone; $('backGo').onclick = openBack; $('glPic').onclick = backPicture; $('glBack').onclick = glassLeave; $('glAgain').onclick = () => { $('glEnd').hidden = true; glassText('Take another look.'); $('glAsk').focus({ preventScroll: true }); };
  $('tintsGo').onclick = openTint; $('tintGo').onclick = tintOn; $('tintLeave').onclick = title;
  $('tabDay').onclick = () => openTab('day'); $('tabDrills').onclick = () => openTab('practice'); $('mixGo').onclick = openBag; $('mxGo').onclick = openBag; $('mxLeave').onclick = title; $('viewsGo').onclick = openViews; $('vwNext').onclick = viewOn; $('vwLeave').onclick = title; $('climbsGo').onclick = openClimbs; $('ctNext').onclick = climbsOn; $('ctLeave').onclick = title; $('ctMap').onclick = climbTap; $('plotGo').onclick = openSketch; $('skGo').onclick = sketchOn; $('skLeave').onclick = title; sketchPad(); $('sunGo').onclick = openSun; $('suGo').onclick = sunOnward; $('suLeave').onclick = title; $('suMap').onclick = sunTap; $('suHour').oninput = () => sunHour(+$('suHour').value); $('winterGo').onclick = openWinter; $('wiLeave').onclick = title; $('wiTake').onclick = winterTake; $('wiPrev').onclick = () => winterStep(-1); $('wiNext').onclick = () => winterStep(1); winterPad(); $('marksGo').onclick = openMarks; $('turnsGo').onclick = openTurns; $('tbNext').onclick = turnsOn; $('tbLeave').onclick = title; $('talesGo').onclick = openTales; $('tlGo').onclick = talesOn; $('tlLeave').onclick = title; $('nightGo').onclick = openEve; $('ovGo').onclick = eveOn; $('ovLeave').onclick = title; $('missGo').onclick = openMiss; $('msGo').onclick = missOn; $('msLeave').onclick = title; $('liftGo').onclick = openLift; $('crGo').onclick = liftOn; $('crLeave').onclick = title; $('radioGo').onclick = openRadio; $('countGo').onclick = openHeads; $('hdNext').onclick = headsOn; $('hdLeave').onclick = title; $('talkGo').onclick = openPep; $('bfGo').onclick = pepOn; $('bfLeave').onclick = title; $('rdNext').onclick = radioOn; $('rdLeave').onclick = title; $('ripeGo').onclick = openRipe; $('rpGo').onclick = () => ripeSay(+$('rpHour').value); $('rpNever').onclick = () => ripeSay(null); $('rpNext').onclick = ripeOn; $('rpLeave').onclick = title; $('rpHour').oninput = () => ripeHour(); $('rpLess').onclick = () => ripeHour(-1); $('rpMore').onclick = () => ripeHour(1); $('weakGo').onclick = openWeak; $('wlGo').onclick = weakOn; $('wlLeave').onclick = title; $('wlNone').onclick = () => weakPick(-1); $('mkGo').onclick = marksOn; $('mkLeave').onclick = title; whereSetup();
  $('stopsGo').onclick = openStops; $('laysGo').onclick = openLays; $('farGo').onclick = openRuns; $('stopGo').onclick = () => (map.stop?.pact ? livePick('go') : trio ? trioOn() : stopOn()); $('lvPact').onclick = () => liveAgree(); $('lvDraw').onclick = () => liveAgree(true); $('lvPick').onclick = () => { liveDraft(); $('lvRun').focus({ preventScroll: true }); $('lvPicker').scrollIntoView({ block: 'nearest' }); }; $('lvRun').onchange = e => liveDraft(e.target.value); $('lvShuffle').onclick = () => liveDraft(); $('lvUse').onclick = liveUse; $('trioGo').onclick = () => openTrio(st.line); $('stopLeave').onclick = () => (map.stop?.pact ? liveHome() : title());
  $('eyeGo').onclick = openEye; $('eyDeg').oninput = () => eyeDeg(); $('eyLess').onclick = () => eyeDeg(-1); $('eyMore').onclick = () => eyeDeg(1); $('eyYes').onclick = () => eyeSay(true); $('eyNo').onclick = () => eyeSay(false);
  $('blowGo').onclick = openDrill; $('drGo').onclick = drillPoint; $('drRead').onclick = () => drillRead(); $('drNext').onclick = drillOn; $('drAgain').onclick = drillBack; $('drLeave').onclick = $('drQuit').onclick = title; $('drRose').replaceChildren(...SIDES.map((n, i) => { const e = made('button', n); e.type = 'button'; e.dataset.at = n; e.setAttribute('aria-label', `${COMPASS[i]}-facing`); e.onclick = () => drillSide(i); return e; }));
  $('dayPrev').onclick = () => newDay(-1); $('dayNext').onclick = () => newDay(1); $('mode').onclick = () => { st.on = !st.on && st.lines.length > 0; title(); if (!st.on) history.replaceState(null, '', link()); };
  $('kind').append(...Object.entries(KINDS).map(([k, v]) => new Option(v.name, k))); $('kind').onchange = e => { kind = e.target.value; store.set('kind', kind); map.seed = null; map.pits = null; title(); history.replaceState(null, '', link()); };
  $('hour').onchange = e => { st.hour = +e.target.value; title(); $('hour').focus({ preventScroll: true }); };
  $('mine').append(...RATINGS.map((n, i) => new Option(n, i + 1))); $('mine').onchange = e => { store.set('rating.' + st.day, e.target.value); title(); };
  $('callOn').onclick = () => callMode(true); $('callOff').onclick = () => callMode(false); $('callGo').onclick = () => makeCall(false); $('callSkip').onclick = () => makeCall(true); $('callSend').onclick = () => sendDare($('callSend')); $('dailyGo').onclick = goDaily; $('pathOff').onclick = () => pathShow(false); $('pathOn').onclick = () => pathShow(true); $('freshOff').onclick = () => freshShow(false); $('freshOn').onclick = () => freshShow(true); $('dailyShare').onclick = () => shareDaily($('dailyShare')); $('dayShare').onclick = () => shareDaily($('dayShare')); $('days2').onclick = $('onward').onclick = setOut; $('trekEnd').onclick = () => { keepTrek(null); title(); }; map.dug = (t, p) => { if (t.real) takeNotes([note(t, 'pit', p.x, p.z, p.broke ? p.n : null)]); if (onTrek()) showTrek(sim.t.dayInfo); };
  $('noteGo').onclick = openNote; $('rideGo').onclick = openRide; $('rhGo').onclick = $('rhLeave').onclick = rideOut; $('lwOk').onclick = () => { shut.add(st.line); $('lastWord').hidden = true; $('mapEnd').focus({ preventScroll: true }); }; $('fnGo').onclick = sendNote; $('fnNo').onclick = () => { setState('over'); $('noteGo').focus({ preventScroll: true }); };
  $('weekGo').onclick = () => openWeek(st.line); $('weekYes').onclick = () => weekMove(true); $('weekNo').onclick = () => weekMove(false); $('weekNext').onclick = () => openWeek('', true); $('weekBack').onclick = title; $('weekSki').onclick = () => openMorning(wk.briefs[wk.went].day, wk.line, 'week', 'weekSum');
  $('pairGo').onclick = () => pairUp(st.line); $('pairNext').onclick = () => pairUp(); $('pairBack').onclick = title; $('pairA').onclick = () => pickMorning(0); $('pairB').onclick = () => pickMorning(1); $('pairNone').onclick = () => pickMorning('none');
  $('home').onclick = () => { if (st.on) endDay('home'); }; $('log').onclick = showLog; $('goalGo').onclick = () => { openLog.add('goals'); showLog(); }; $('logBack').onclick = title;
  $('bWait').onclick = askWait; $('signs').replaceChildren(...Object.entries(signals.SIGNALS).map(([k, [name, pose]], i) => { const b = made('button'); b.type = 'button'; b.dataset.k = k; b.innerHTML = topcheck.figure(pose); const s = made('span', name); s.prepend(made('kbd', i + 1)); b.append(s); b.onclick = () => { liveSign(k); b.blur(); }; return b; })); $('dress').onclick = closet; $('dressed').onclick = title; $('shuffle').onclick = () => wear({ ...surprise(), pack: look.pack, ride: look.ride }); r.makeSkier(look); map.pace = gear(look).up;
  $('go').onclick = () => { climb = null; rival = null; drop(); }; $('new').onclick = () => { rival = null; newZone(); }; $('again').onclick = () => { if ($('final').hidden) title(); else { climb = null; drop(); } }; $('other').onclick = () => { rival = null; newZone(); }; $('resume').onclick = () => pause(false); $('quit').onclick = () => { rival = null; title(); }; $('bPause').onclick = () => pause(true);
  map.save = (t, pts, ups, alt, stops) => { if (guide?.kept || chat?.kept || look2?.kept) return; if (st.on && t.real) store.set('plan.' + t.meta.id, JSON.stringify(keeping.pack({ pts, ups, alt, meets: stops }))); };
  map.recall = t => { if (!t.real || guide) return null; try { return keeping.open(JSON.parse(store.get('plan.' + t.meta.id)), t); } catch { return null; } };
  // The other lines for a run, beside the one in use. The hill the sun moves over is fetched the first time someone asks
  map.saveKept = (t, k) => { if (st.on && t.real && !guide) store.set('spare.' + t.meta.id, k.all.length > 1 ? keeping.write(k) : ''); }; map.recallKept = t => (t.real && !guide ? keeping.parse(store.get('spare.' + t.meta.id), t) : null); map.toHour = (hour, snow) => { st.hour = hour; title(); openMap(); map.openSky(hour, snow); }; map.hillOf = async t => ({ h: await hillGrid(st.home(t.meta.id)), top: st.runs[t.meta.id].path[0] });
  try { map.track = checkTrack(JSON.parse(store.get('gpx'))); } catch { map.track = null; }
  $('topA').onclick = () => choose('a'); $('topB').onclick = () => choose('b'); $('topDown').onclick = () => choose('down'); $('checkGo').onclick = checkDone; $('talkOver').onclick = talkOver; $('talkYes').onclick = () => settle(true); $('talkNo').onclick = () => settle(false);
  $('mGpx').onclick = () => $('gpxFile').click(); $('gpxFile').onchange = e => { if (e.target.files[0]) openGpx(e.target.files[0]); e.target.value = ''; }; $('trkDrop').onclick = () => { store.set('gpx', ''); map.setTrack(null); map.draw(); };
  map.noSkin = () => !!guide; map.run = () => (rival || past() ? null : { ...st.runs[st.line], walk: sim.t.meta?.walk || 0 }); map.snowSay = snowLine; map.partner = () => map.friend?.name || (store.get('partner') !== '0' ? NAME : ''); $('wordTell').onclick = () => { $('wordTell').textContent = TOLD; $('wordTell').disabled = true; audio.blip(660); };
  map.layersOf = t => (t.real ? layersIn(tenDays(st.days, t.dayInfo.day)) : null);
  map.knock = (n, broke) => { audio.start(); audio.thump(broke ? 60 : 150 - n * 2, broke ? 0.5 : 0.09, broke ? 0.9 : 0.25 + n * 0.012); if (broke) navigator.vibrate?.(60); };
  $('rewatch').onclick = () => { if (saved) watch(saved, unpack(pack(saved))); }; $('bump').onclick = bump; $('two').onclick = duoAsk; $('liveGo').hidden = !able(); $('liveGo').onclick = liveAsk; $('lvLeave').onclick = title; $('lvGo').onclick = () => (race2.again(live) ? liveRedo() : live.step === 'ask' || live.step === 'join' ? liveMake() : liveReady()); $('lvSend').onclick = () => liveSend(false); $('lvCopy').onclick = () => liveSend(true); $('lvPaste').oninput = livePaste; $('lvJoin').onclick = livePaste; for (const b of $('lvOpts').querySelectorAll('button')) b.onclick = () => { if (b.dataset.far) live.far = b.dataset.far === '1'; else live.mode = b.dataset.mode; showLive(); }; $('duoGo').onclick = duoStart; $('duoNo').onclick = title; $('flyover').onclick = () => { if (saved) watch(saved, unpack(pack(saved)), true); }; $('watchOut').onclick = () => zoomFly(r.flyZoom * 1.35); $('watchIn').onclick = () => zoomFly(r.flyZoom / 1.35); $('watchCam').onclick = () => fromAbove(!fly); $('lvBack').onclick = liveBack; $('watchStop').onclick = () => (live ? liveBackEnd() : guest(show.q, show.run, true)); $('guestWatch').onclick = () => watch(show.q, show.run, fly); $('guestRace').onclick = () => race(show.q, show.run); $('guestNo').onclick = () => { rival = null; title(); };
  $('who').onchange = e => store.set('who', e.target.value.trim().slice(0, 16)); $('backup').onclick = backup; $('restore').onclick = () => $('file').click(); $('file').onchange = e => { if (e.target.files[0]) restore(e.target.files[0]); e.target.value = ''; };
  $('share').onclick = async () => { if (saved) { shareRun(saved, $('share')); return; } const u = new URL(location.href); u.search = link(); u.hash = ''; const text = st.on ? `${sim.score.toLocaleString()} on ${sim.t.meta.name}, ${nice(st.day)}, in Sidecountry` : `${sim.score.toLocaleString()} on Sidecountry mountain ${seed}`; try { if (navigator.share) await navigator.share({ title: 'Sidecountry', text, url: u.href }); else { await navigator.clipboard.writeText(`${text} ${u.href}`); $('share').textContent = 'Link copied'; } } catch { /* cancelled */ } };
  showMute();
  $('bMute').onclick = () => { audio.mute(!audio.muted); store.set('mute', audio.muted ? '1' : '0'); showMute(); };
  const ready = loadStevens().catch(() => { st.on = false; });
  Promise.all([ready, document.fonts.load('800 82px "Barlow Condensed"').catch(() => {})]).finally(() => { const tour = params.get('guide') === '1'; if (params.get('steps') === '1') store.set('path', ''); if (params.get('call') === '1') store.set('call', '1'); if (params.get('guess') === '1' && !set.time) change({ time: true }); title(); map.changed = () => { if (state === 'map') coach(); }; opened(); if (able()) liveOpened(); if (tour && state === 'title' && st.lines.length) guideGo(); else if (params.get('daily') === '1' && state === 'title' && st.lines.length) goDaily(); window.__game = { watch, title, get bag() { return bag; }, get ride() { return ride; }, get paper() { return paper; }, get weak() { return weak; }, get sunny() { return sunny; }, get onAir() { return onAir; }, get tale() { return tale; }, get eve() { return eve; }, get fault() { return fault; }, get overdue() { return overdue; }, get pep() { return pep; }, get lift() { return lift; }, get moment() { return moment; }, get trio() { return trio; }, get lost() { return lost; }, get rising() { return rising; }, get last() { return look2; }, get chat() { return chat; }, get hiker() { return hiker; }, get drill() { return drill; }, get waits() { return waits; }, get tints() { return tints; }, get sight() { return sight; }, get shape() { return shape; }, get plot() { return plot; }, get live() { return live; }, get cold() { return cold; }, get glass() { return glass; }, runs, runLink, get ghost() { return ghost; }, get pal() { return pal; }, closet, get look() { return look; }, get sim() { return sim; }, get state() { return state; }, get duo() { return duo; }, get r2() { return r2; }, r, tick, drop, bump, map, openMap, setLens: v => { lensLock = v; } }; requestAnimationFrame(t => { last = t; loop(t); }); });
}
