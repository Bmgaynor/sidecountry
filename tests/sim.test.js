import test from 'node:test';
import { BONUS, RADIUS, safeAt, safeSpots } from '../js/safe.js';
import { Partner } from '../js/partner.js';
import { dial, loadedShare, loadedSides, sunOnRun, versus, versusText, weigh } from '../js/runs.js';
import { VERSION } from '../js/version.js';
import { STOCK, parse } from '../js/skier.js';
import { gear, gearText } from '../js/gear.js';
import { Recorder, Replay, keep, pack, recText, unpack } from '../js/replay.js';
import * as word from '../js/word.js';
import assert from 'node:assert/strict';
import { Sim } from '../js/sim.js';
import { KINDS, Terrain, LENGTH } from '../js/terrain.js';
import { readFileSync } from 'node:fs';
import { RealTerrain } from '../js/realterrain.js';
import { compass, playable, sameDayLastYear, read, parseForecast, dawn, dusk, shift } from '../js/days.js';
import { GUESS, QUIET, chart, dayText, daysThatMatter, headline, tenDays } from '../js/tendays.js';
import { Change, picture } from '../js/change.js';
import { Climb, Hiker, MOST as MOST_TURNS } from '../js/climb.js';
import { DARE, duel, hello, mask, open as openDare, seal } from '../js/dare.js';
import { addUp, analyseUp, events, reached, suggest, upStart, verdict } from '../js/tour.js';
import { spot, analyse, addPoint } from '../js/plan.js';
import { Thaw, cornDay, dropTimes, evening, nearestTime, sun, sunOn, surface } from '../js/corn.js';
import { GOALS, award, count, done, earned, merge, parse as parseGoals, tally } from '../js/goals.js';
import { Pace } from '../js/pace.js';
import { leeward, lie, sunlit } from '../js/relief.js';
import { weather, weatherText } from '../js/weather.js';
import { Sled, bumpBonus, bumpHill, TOP } from '../js/sled.js';
import { IDLE, fresh, readPad } from '../js/pad.js';
import { BANDS, STOCK_KEYS, bind, clean as cleanSettings, keyName, parse as parseSettings, translate } from '../js/settings.js';
import { dig, pitSpot, pitText, force } from '../js/pit.js';
import { LEAVE, TURNS, aheadText, bar, clockCard, downHours, planSay, late, leftText, outing, rise, set as sunset } from '../js/daylight.js';
import * as mornings from '../js/morning.js';
import { NONE, brokeText, column, gaveWay, guessText, labels, layersIn } from '../js/layers.js';
import { better, exposure, flat, lookBack, lookText, thin, unflat } from '../js/second.js';
import { reportText, tripText, wrap } from '../js/report.js';
import { carryText, climbNotes, dayNow, jot, judgeBoth, leftover, nextDay, noteText, parse as parseTrip, start as startTrip, warns } from '../js/weekend.js';
import { DAY as FIRST, LITTLE, callSay, drawSay, example, findSay, offered, sides, windSay } from '../js/guide.js';
import { add as addCall, callSaid, merge as mergeCalls, parse as parseCalls, record, side, step, strip, tally as tallyCalls, tallyText, whyText } from '../js/call.js';
import { clean as cleanLog, faced, months, seasonText } from '../js/season.js';
import { planText, signs, topText, weighUp } from '../js/planb.js';
import { GAP, PULLS, WORRY, callText, logText, opinion, route, talkText } from '../js/talk.js';
import { dailySay, mark, parse as parseDaily, pick as pickDaily, shareSay, streak } from '../js/daily.js';
import { FIELDS, GRID, NEAR, PHASES, RANGE, Search, hint, parseBest as parseBeacon, result as beaconResult, signal, spiral } from '../js/beacon.js';
import { bestRun, checkTrack, lengthOf, nearest, parseGpx, place, trackText, utm, wayDown } from '../js/gpx.js';

// A bot that looks ahead for trees, and optionally avoids loaded slopes.
export function bot(sim, careful) {
  const { p, t } = sim, sp = Math.max(8, sim.speed);
  let best = 0, bs = 1e9;
  for (let a = -1.1; a <= 1.11; a += 0.22) {
    let c = Math.abs(a) * 1.2 + Math.abs(a - sim.heading) * 0.8;
    for (let d = 5; d < 45; d += 4) {
      const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
      for (const k of [...t.tile(Math.floor(x / 48), Math.floor(z / 48))]) if (Math.hypot(k.x - x, k.z - z) < 3.4) c += 60 / d;
      if (careful) c += t.load(x, z) * 5;
      if (Math.abs(x) > 230) c += 3;
    }
    if (c < bs) { bs = c; best = a; }
  }
  const e = sim.heading - best;
  return { steer: Math.max(-1, Math.min(1, e * 2.5)), brake: sp > (t.cover && t.cover(p.x, p.z + 15) > 0.3 ? 9 : careful ? 17 : 24) };
}
export function run(seed, careful, max = 400) {
  const s = new Sim(seed); let inp = {};
  for (let i = 0; i < max * 120 && !s.over; i++) { if (i % 12 === 0) inp = bot(s, careful); s.step(inp); }
  return s;
}
test('terrain is deterministic and descends', () => {
  const a = new Terrain(7), b = new Terrain(7);
  assert.equal(a.height(12.3, 456.7), b.height(12.3, 456.7));
  assert.ok(a.height(0, 0) - a.height(0, LENGTH) > 800);
});
test('a careful skier reaches the road on most seeds', () => {
  let ok = 0; const rows = [];
  for (let s = 1; s <= 12; s++) { const r = run(s, true); if (r.over === 'road') ok++; rows.push([s, r.over, r.time | 0, Math.round(r.score), 'slides ' + r.slides, 'crash ' + r.crashes, 'top ' + (r.top * 3.6 | 0), 'air ' + r.airTotal.toFixed(1)].join('  ')); }
  console.log('careful\n' + rows.join('\n'));
  assert.ok(ok >= 10, `only ${ok}/12`);
});
test('ignoring wind loading triggers slides; reading it mostly does not', () => {
  let a = 0, b = 0, rows = [];
  for (let s = 1; s <= 12; s++) { const r = run(s, false); a += r.slides; b += run(s, true).slides; rows.push([s, r.over, r.time | 0, 'slides ' + r.slides, 'bag ' + r.airbag, 'crash ' + r.crashes, 'top ' + (r.top * 3.6 | 0)].join('  ')); }
  console.log('reckless\n' + rows.join('\n'), '\ntotals', a, b);
  assert.ok(a > b);
});
test('wind lips throw you and most can be landed', () => {
  let n = 0, flew = 0, clean = 0, air = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const base = new Sim(seed);
    assert.ok(base.t.kickers.length >= 5, `seed ${seed} has ${base.t.kickers.length} lips`);
    for (const k of base.t.kickers) {
      const s = new Sim(seed), z = k.z - 26; let best = 0;
      s.p = { x: k.x, y: s.t.height(k.x, z), z }; s.v = { x: 0, y: -4, z: 15 };
      for (let i = 0; i < 480 && !s.over; i++) { s.heading = s.grounded ? 0 : s.heading; s.step({}); if (!s.grounded) best = Math.max(best, s.air); }
      n++; air += best; if (best > 0.7) flew++; if (!s.crashes) clean++;
    }
  }
  console.log(`lips ${n}, flew ${flew}, clean ${clean}, mean air ${(air / n).toFixed(2)}`);
  assert.ok(flew / n > 0.8); assert.ok(clean / n > 0.7);
});
test('every zone has a real cliff', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const t = new Terrain(seed); let m = 0;
    for (const c of t.cliffs) for (let x = -200; x <= 200; x += 10) m = Math.max(m, t.cliffAt(c, x).h);
    assert.ok(m > 6, `seed ${seed} biggest ${m}`);
  }
});
test('state never becomes NaN under random input', () => {
  const s = new Sim(99);
  for (let i = 0; i < 120 * 60 && !s.over; i++) s.step({ steer: Math.sin(i / 50) * 1.4, pop: i % 300 < 5, tuck: i % 700 < 300 });
  assert.ok(Number.isFinite(s.p.x + s.p.y + s.p.z + s.score + s.heading));
});

test('planning reads slope and aspect the way the mountain is built', () => {
  const t = new Terrain(5); let hits = 0, right = 0, open = 0, wrong = 0;
  for (let x = -200; x <= 200; x += 10) for (let z = 200; z < 2000; z += 10) {
    const p = spot(t, x, z), l = t.load(x, z);
    if (l > 0.4) { hits++; if (p.suspect) right++; }
    if (p.suspect) { open++; if (l < 0.05) wrong++; }
  }
  assert.ok(right / hits > 0.7, `caught ${right}/${hits}`);           // the plan catches most real slab
  assert.ok(wrong / open > 0.03, 'a plan must not be an oracle');      // but the forecast is only a forecast
  console.log(`plan caught ${(right / hits * 100) | 0}% of slab, ${(wrong / open * 100) | 0}% false alarms`);
});
test('a line only goes down, and holding it pays', () => {
  const s = new Sim(3), pts = [{ x: 0, z: 22 }];
  assert.equal(addPoint(pts, 10, 15, s.t), false);
  for (let z = 300; z <= 2200; z += 300) addPoint(pts, 0, z, s.t); addPoint(pts, 0, 2199, s.t);
  const a = analyse(s.t, pts); assert.ok(a.complete && a.max > 20 && a.steep >= a.suspect);
  s.setPlan(pts); let inp = {};
  for (let i = 0; i < 400 * 120 && !s.over; i++) { if (i % 12 === 0) inp = bot(s, false); s.step(inp); }
  const off = new Sim(3); off.setPlan(pts.map(p => ({ x: p.x + 200, z: p.z })));
  assert.equal(off.held, 0); assert.ok(s.held > 0.1); console.log('held', s.held.toFixed(2), s.over, s.bonus);
});

const data = f => new URL('../data/' + f, import.meta.url), json = f => JSON.parse(readFileSync(data(f)));
const lines = json('lines.json'), days = json('snotel-791.json').days, list = playable(days, '2026-12-26'), nws = json('nws-stevens.json').days, obs = json('obs-stevens.json').days;
const trees = id => { const b = readFileSync(data(`lines/${id}.trees`)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const grid = id => { const b = readFileSync(data(`lines/${id}.u16`)); return new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
test('last winter: the brief never leaks the day, and the default is this date last year', () => {
  assert.equal(sameDayLastYear(list, '2026-12-26'), '2025-12-26'); assert.ok(list.length > 100);
  assert.ok(list.every(d => d <= '2026-11-26'), 'recent days must not be playable');
  // Hourly station data: 33 in. at midnight on Dec 26, 41 in. by the next midnight. The forecast said 4 to 5 by day, 8 to 9 overnight.
  const day = '2025-12-26', b = read(days, day, 0, nws[day]); assert.equal(b.depth, 33); assert.equal(b.new24, 1); assert.equal(b.reveal.fell, 8);
  assert.deepEqual([b.forecast.day, b.forecast.night, b.windFrom, b.windBy], [[4, 5], [8, 9], 270, 'forecast']);
  // Change everything recorded after that midnight: the brief must not move
  const cut = structuredClone(days); for (const d of Object.keys(cut)) if (d > day) cut[d] = { SNWD: 5, WTEQ: 0, PREC: 99, TMAX: 70, TMIN: 60 }; cut[day] = { ...cut[day], TMAX: 70, TMIN: 60, TAVG: 65 };
  const strip = ({ reveal, k, ...rest }) => rest; assert.deepEqual(strip(read(cut, day, 0, nws[day])), strip(b));
  for (const d of list) if (nws[d]) assert.ok(nws[d].issued.startsWith(d) && nws[d].issued.slice(11) < '07:00', d);
  const n = [0, 0, 0, 0, 0], m = { '': 0, more: 0, less: 0, null: 0 }; let wind = 0; for (const d of list) { const q = read(days, d, 0, nws[d]); n[q.danger.level]++; m[q.reveal.missed]++; if (q.windBy === 'forecast') wind++; }
  console.log('days', list.length, 'low..high', n.slice(1), 'forecast', m, 'real wind', wind); assert.ok(n[1] && n[2] && n[3] && n[4]); assert.ok(m.null < list.length * 0.1);
});
test('forecast wording', () => {
  const f = t => parseForecast({ periods: [['TODAY', t]] });
  assert.deepEqual(f('Snow accumulation up to 1 inch. East wind 10 to 20 mph.').day, [0, 1]); assert.equal(f('East wind 10 to 20 mph.').wind.from, 90);
  assert.deepEqual(f('Snow accumulation around 1 inch.').day, [1, 1]); assert.deepEqual(f('No snow accumulation. Rain. Snow level near 7000 feet.').day, [0, 0]); assert.equal(f('Rain. Snow level near 7000 feet.').warm, true);
  assert.equal(f('Sunny. Light wind.').wind.from, null); assert.equal(f('Light wind becoming southwest around 10 mph.').wind.from, 225); assert.equal(f('Total snow accumulation 12 to 14 inches.').day, null);
});
test('real lines match the survey and can be skied', () => {
  for (const l of lines) {
    const tr = trees(l.id), g = grid(l.id); assert.equal(g.length, l.w * l.h); let ok = 0, slides = 0, rows = [], blind = 0;
    for (const d of list.filter((x, i) => i % 41 === 3)) {
      for (const careful of [true, false]) {
        const t = new RealTerrain(l, g, read(days, d, 0, nws[d], obs[d]), tr), s = new Sim(t.seed, t); let inp = {};
        assert.ok(Math.abs(t.height(0, 0) * 3.2808 - l.topFt) < 40, l.id);
        for (let i = 0; i < 300 * 120 && !s.over; i++) { if (i % 12 === 0) inp = bot(s, careful); s.step(inp); }
        if (careful) { if (s.over === 'road') ok++; slides += s.slides; rows.push(`${d} ${t.danger.name} ${s.over} ${s.time | 0}s crash ${s.crashes} top ${(s.top * 2.237) | 0}`); } else blind += s.slides;
      }
    }
    console.log(l.id, 'slides careful', slides, 'blind', blind, '\n ' + rows.join('\n ')); assert.ok(ok >= rows.length * 0.8, `${l.id} finished ${ok}/${rows.length}`);
  }
});

test('every real run starts by going down, even hands off', () => {
  const at = p => new URL('../data/' + p, import.meta.url), lines = JSON.parse(readFileSync(at('lines.json'))), snow = JSON.parse(readFileSync(at('snotel-791.json'))).days; assert.ok(lines.length >= 10);
  for (const l of lines) for (const day of ['2025-12-26', '2025-02-10']) { const raw = p => { const b = readFileSync(at('lines/' + l.id + p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, t = new RealTerrain(l, new Uint16Array(raw('.u16')), read(snow, day), raw('.trees')), s = new Sim(t.seed, t); for (let i = 0; i < 960 && !s.over; i++) s.step({}); assert.ok(s.p.z > 25, `${l.id} ${day} went to ${s.p.z}`); }
});
test('a rating you enter replaces the estimate and changes the mountain', () => {
  const l = lines[2], g = grid(l.id), at = m => { const t = new RealTerrain(l, g, read(days, '2025-12-26', m)); let n = 0; for (let x = -400; x < 400; x += 20) for (let z = 60; z < 1700; z += 20) n += t.load(x, z); return [t.danger.name, n]; };
  const low = at(1), high = at(4); assert.equal(low[0], 'Low'); assert.equal(high[0], 'High'); assert.ok(high[1] > low[1] * 1.5);
  assert.deepEqual(read(days, '2025-12-26', 0), read(days, '2025-12-26')); assert.equal(read(days, '2025-12-26', 9).danger.mine, false);
});

test('a suggested track reaches the top, skins well and is not avalanche advice', () => {
  let exposed = 0;
  for (const l of lines) {
    const t = new RealTerrain(l, grid(l.id), read(days, '2025-12-26', 0, nws['2025-12-26'], obs['2025-12-26']), trees(l.id)), up = suggest(t), a = analyseUp(t, up);
    assert.ok(reached(up) && a.done, l.id); assert.ok(a.gain * 3.2808 > l.dropFt * 0.95 && a.gain * 3.2808 < l.dropFt * 1.5, `${l.id} climbs ${a.gain * 3.2808}`);
    exposed += a.exposed; console.log(l.id, 'up', a.hours.toFixed(1) + 'h', 'gain', (a.gain * 3.28) | 0, 'grade', a.grade | 0, 'too steep', a.tooSteep | 0, 'exposed', a.exposed | 0, events(t, a).map(e => e.sign + (e.slides ? '!' : '')).join(' '));
  }
  assert.ok(exposed > 0);
  const t = new RealTerrain(lines[0], grid('skyline'), read(days, '2025-12-26'), trees('skyline')), p = [upStart(t)]; assert.equal(addUp(t, p, 2, t.length - 3), false); assert.ok(addUp(t, p, 0, t.length - 200)); assert.ok(addUp(t, p, 20, 20)); assert.ok(reached(p));
});
test('a run packs into a link, plays back where it was skied, and bad links are refused', () => {
  const l = lines.find(q => q.id === 'yodelin'), make = () => new RealTerrain(l, grid(l.id), read(days, '2025-12-26', 0, nws['2025-12-26'], obs['2025-12-26']), trees(l.id)), t = make(), s = new Sim(t.seed, t), rec = new Recorder(), seen = []; let inp = {};
  for (let i = 0; i < 300 * 120 && !s.over; i++) { if (i % 12 === 0) inp = bot(s, true); rec.see(s); if (i % 240 === 0) seen.push([s.time, s.p.x, s.p.y, s.p.z, s.heading]); s.step(inp); for (const e of s.ev) rec.mark(e.type); s.ev.length = 0; } rec.see(s, true);
  const link = pack({ score: s.score, how: s.over, time: s.time, name: 'Brad<script>', look: { ...STOCK, hat: 'fin' }, plan: [{ x: 0, z: 22 }, { x: -40, z: 300 }], ev: rec.ev, rec: recText(rec) }), run = unpack(link); console.log('link', link.length, 'characters for', s.time | 0, 's');
  assert.ok(link.length < 2600); assert.match(link, /^[\w.-]+$/); assert.equal(run.score, Math.round(s.score)); assert.equal(run.name, 'Bradscript'); assert.equal(run.look.hat, 'fin'); assert.deepEqual(run.plan[1], { x: -40, z: 300 });
  const p = new Replay(make(), run); let worst = 0; for (const [at, x, , z] of seen) { while (p.time < at && !p.over) p.step(); worst = Math.max(worst, Math.hypot(p.p.x - x, p.p.z - z)); } assert.ok(worst < 1.5, `off by ${worst}`);
  while (!p.over) p.step(); assert.ok(p.ev.some(e => e.type === 'replayed')); assert.equal(p.over, s.over);
  for (const bad of ['', 'x', '1.e30.AAAA', link.slice(0, 90), '2' + link.slice(1), '1.!!.??']) assert.equal(unpack(bad), null);
  const old = keep(Array.from({ length: 5 }, (_, i) => ({ place: 'a', how: 'road', score: i === 4 ? 99 : i })), { place: 'b', how: 'road', score: 1 }, 3); assert.equal(old.length, 3); assert.ok(old.some(q => q.score === 99));
});
test('a skid dumps speed, holds the course, keeps linked turns, and is rough on slab', () => {
  const go = (skid, extra = {}) => { const s = new Sim(3); s.t.tile = () => []; for (let i = 0; i < 4 * 120; i++) s.step({}); s.grounded = true; const q = 14 / s.speed; s.v.x *= q; s.v.y *= q; s.v.z *= q; s.links = 6; s.lastTurn = s.time; const v0 = s.speed, h0 = s.heading; let far = 0; for (let i = 0; i < 1.2 * 120; i++) { s.step({ skid: skid(i), ...extra }); far = Math.max(far, Math.abs(s.yaw)); } return { s, v0, v1: s.speed, turn: Math.abs(s.heading - h0), far }; };
  const none = go(() => false), tap = go(i => i < 6), held = go(() => true), brake = go(() => false, { brake: true }), mash = go(i => i % 4 < 2);
  console.log('mph in 1.2 s: start', (none.v0 * 2.237) | 0, 'coast', (none.v1 * 2.237) | 0, 'tap', (tap.v1 * 2.237) | 0, 'held', (held.v1 * 2.237) | 0, 'brake', (brake.v1 * 2.237) | 0, 'mash', (mash.v1 * 2.237) | 0);
  assert.ok(tap.v1 < none.v1 - 3 && tap.v1 > 5 && held.v1 < tap.v1 - 1.5); assert.ok(tap.far > 1.1 && tap.turn < 0.45); assert.equal(tap.s.links, 6); assert.equal(tap.s.skids, 1); assert.ok(mash.s.skids <= 2 && mash.v1 > held.v1 - 1); assert.ok(Math.abs(tap.s.yaw) < 0.1);
  const side = steer => { const s = new Sim(3); s.t.tile = () => []; for (let i = 0; i < 300; i++) s.step({}); for (let i = 0; i < 20; i++) s.step({ steer }); s.step({ steer, skid: true }); return s.skidDir; }; assert.equal(side(1), 1); assert.equal(side(-1), -1);
  const slab = skid => { const s = new Sim(3); s.t.tile = () => []; for (let i = 0; i < 300; i++) s.step({}); s.t.load = () => 0.5; s.stress = 0; for (let i = 0; i < 60; i++) s.step({ skid }); return s.stress; }; assert.ok(slab(true) > slab(false) * 1.4);
  const air = new Sim(3); air.grounded = false; air.p.y += 40; air.v.z = 12; air.step({ skid: true }); assert.equal(air.kick, 0);
});
test('the version matches the latest update, and a wardrobe survives bad data', () => {
  assert.equal(VERSION, JSON.parse(readFileSync(new URL('../updates.json', import.meta.url))).updates[0].version);
  assert.deepEqual(parse('nonsense'), STOCK); assert.deepEqual(parse('{"hat":"fin","jacket":"<b>"}'), { ...STOCK, hat: 'fin' });
});
test('a run is weighed against the day, and its measurements hold together', () => {
  assert.equal(weigh(1, 'complex'), 'care'); assert.equal(weigh(3, 'complex'), 'no'); assert.equal(weigh(2, 'simple'), 'fits'); assert.equal(weigh(5, 'simple'), 'no');
  assert.deepEqual(loadedSides(270), [1, 2, 3]); assert.deepEqual(loadedSides(200), [7, 0, 1]);
  const { runs, mountains } = json('map/runs.json'), front = runs.yodelin, back = runs['yodelin-back'];
  assert.deepEqual(mountains.flatMap(m => m.lines).sort(), lines.map(l => l.id).sort());
  for (const l of lines) { const r = runs[l.id]; assert.ok(Math.abs(r.topFt - l.topFt) < 40 && Math.abs(r.dropFt - l.dropFt) < 160, l.id); assert.ok(r.max > r.avg && r.max < 60); assert.ok(Math.abs(r.faces.reduce((a, b) => a + b, 0) - 1) < 0.05); }
  // The two sides of Yodelin load on opposite winds: that is the choice
  assert.ok(loadedShare(back.faces, 270) > loadedShare(front.faces, 270) + 0.4); assert.ok(loadedShare(front.faces, 100) > loadedShare(back.faces, 100) + 0.4);
  assert.match(dial(back.faces, 270), /d8432a/); assert.doesNotMatch(dial(back.faces), /f4c430/);
});
test('the log judges decisions, not luck', () => {
  const day = L => ({ reveal: { level: L, name: 'x' } });
  assert.equal(verdict(day(4), 'home').good, true); assert.equal(verdict(day(1), 'turned').good, null); assert.equal(verdict(day(4), 'road', 300).good, false);
  assert.equal(verdict(day(4), 'road', 10).good, true); assert.equal(verdict(day(1), 'road', 900).good, true); assert.equal(verdict(day(2), 'road', 0, 1).good, false); assert.equal(verdict(day(3), 'caught').good, false);
});
test('measurements sharpen the brief, and nothing after dawn leaks into it', () => {
  const brief = ({ reveal, k, ...rest }) => rest; let guess = 0, before = 0, rows = 0;
  for (const d of list) {
    const a = read(days, d, 0, nws[d], obs[d]), o = obs[d] || {};
    const b = read(days, d, 0, nws[d], { am: o.am, pm: { wind: [10, 99, 120], air: [10, 140] } }); assert.deepEqual(brief(a), brief(b), d);
    if (a.windBy === 'guess') guess++; if (read(days, d, 0, nws[d]).windBy === 'guess') before++; if (dawn(a.obs).length >= 2) rows++;
    for (const [n, t] of dawn(a.obs)) assert.ok(n && !/undefined|NaN|null/.test(t), d + t); assert.ok(!/undefined|NaN|null/.test(dusk(a.reveal)), d);
    if (a.windBy === 'balloon') assert.equal(a.windFrom, o.am.air[0]);
  }
  assert.ok(guess < before / 2, `${guess} of ${before} days still guess the wind`); assert.ok(rows > list.length * 0.9);
  // No measurements at all is fine: the brief falls back to what it had
  assert.deepEqual(dawn(read(days, list[0], 0, nws[list[0]]).obs), []); assert.equal(dusk(read(days, list[0]).reveal), '');
  // Strong wind with fresh snow to move is never a quiet day
  for (const d of list) { const a = read(days, d, 0, nws[d], obs[d]); if (a.new72 >= 6 && a.obs.air?.[1] >= 30) assert.ok(a.danger.level >= 3, d); }
});
test('safe spots are gentle, clear above, and stopping in one banks the score', () => {
  const day = '2025-12-26'; for (const l of lines) {
    const t = new RealTerrain(l, grid(l.id), read(days, day, 0, nws[day], obs[day]), trees(l.id)), s = safeSpots(t); assert.ok(s.length >= 1 && s.length <= 3, l.id);
    for (const q of s) { assert.ok(safeAt(t, q.x, q.z), l.id); assert.ok(spot(t, q.x, q.z).slope <= 24); assert.ok(t.load(q.x, q.z) < 0.1, `${l.id} is not loaded`); }
    assert.deepEqual(safeSpots(t), s);
  }
  const t = new Terrain(3), spots = safeSpots(t), at = (stop, ready = true) => { const s = new Sim(3, t); s.setSpots(spots); const q = spots[0]; s.p = { x: q.x, y: t.height(q.x, q.z), z: q.z - 4 }; s.v = { x: 0, y: 0, z: stop ? 1 : 12 }; s.score = 1000; if (!ready) s.setSpots([]); for (let i = 0; i < 180; i++) s.step({ brake: stop }); return s; };
  const a = at(true); assert.ok(a.spots[0].done); assert.ok(a.bank >= 1000 + BONUS); assert.equal(a.ev.filter(e => e.type === 'bank').length, 1);
  assert.equal(at(false).bank, 0, 'skiing through is not stopping'); assert.equal(at(true, false).bank, 0);
  // An airbag only costs what was not banked
  a.score = a.bank + 1000; const held = a.bank; a.bury = 1; a.airbag = true; a.p.y = t.height(a.p.x, a.p.z); a.snow = Array.from({ length: 6 }, () => ({ x: a.p.x, z: a.p.z, vx: 6, vz: 6, r: 2, k: 1, life: 1 })); a.debris(1 / 120); assert.equal(Math.round(a.score), Math.round(held + 600)); assert.ok(RADIUS > 8);
});
test('a partner follows, waits when asked, calls the loaded side and keeps quiet in a slide', () => {
  const l = lines.find(q => q.id === 'licht-ne'), day = '2025-12-26', t = new RealTerrain(l, grid(l.id), read(days, day, 0, nws[day], obs[day]), trees(l.id)), s = new Sim(t.seed, t), p = new Partner(s), said = []; let inp = {}, worst = 0;
  for (let i = 0; i < 40 * 120 && !s.over; i++) { if (i % 12 === 0) inp = bot(s, true); s.step(inp); if (i % 2) { p.step(1 / 60); const m = p.say(1 / 60); if (m) said.push(m); worst = Math.max(worst, p.far); } }
  assert.ok(worst < 75 && p.at > 100, `within reach, ${worst | 0} m at most`); assert.ok(said.length < 6, 'does not nag');
  s.v = { x: 0, y: 0, z: 0 }; for (let i = 0; i < 1200; i++) { s.step({ brake: true }); if (i % 2) p.step(1 / 60); } assert.ok(p.canAsk, `pulls up beside you, ${p.far}`); assert.ok(p.ask()); const at = { ...p.p };
  assert.equal(p.call(), false, 'no credit for not moving'); s.p.z += 90; for (let i = 0; i < 60; i++) p.step(1 / 60); assert.ok(Math.hypot(p.p.x - at.x, p.p.z - at.z) < 0.5, 'stays put'); assert.ok(p.call()); assert.equal(p.solo, 1);
  // Left and right are the skier's own, checked against the map
  const q = new Partner(s); let seen = 0; for (let z = 100; z < l.length - 100; z += 20) for (const x of [-120, -60, 0, 60, 120]) { q.sim = { p: { x, z }, heading: 0, speed: 9, nearest: 999 }; q.quiet = q.look = 0; const m = q.say(0.1); if (!m) continue; seen++; const side = k => [30, 45, 60].filter(d => spot(t, x + Math.sin(k) * d, z + Math.cos(k) * d).suspect).length >= 2; if (/^Loaded left/.test(m)) assert.ok(side(0.6) && !side(-0.6)); if (/^Loaded right/.test(m)) assert.ok(side(-0.6) && !side(0.6)); }
  assert.ok(seen > 3); q.sim = { ...q.sim, nearest: 50 }; q.quiet = q.look = 0; assert.equal(q.say(0.1), '');
});

test('a GPX track lands on the right run, in the right place', () => {
  const lines = JSON.parse(readFileSync(new URL('../data/lines.json', import.meta.url))), l = lines.find(q => q.id === 'yodelin'), [a, b] = [l.built.top, l.built.bottom];
  // Checked against PROJ
  for (const [ll, en] of [[[47.758655, -121.094245], [642820.03, 5291235.03]], [[47.8075, -121.1005], [642217.96, 5296651.93]]]) { const q = utm(...ll); assert.ok(Math.hypot(q[0] - en[0], q[1] - en[1]) < 0.1, q.join()); }
  const mid = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], pt = ([x, y], k = 'trkpt') => `<${k} lon="${y}" lat='${x}'><ele>1</ele></${k}>`;
  // Up, then down: only the way down becomes the plan
  const go = [...Array(41)].map((_, i) => mid(1 - i / 40)).concat([...Array(41)].map((_, i) => mid(i / 40)));
  const o = parseGpx(`<?xml version="1.0"?><gpx creator="x"><metadata><name>Not this</name></metadata><trk><name><![CDATA[Dawn & <b>back</b>]]></name><trkseg>${go.map(p => pt(p)).join('\n')}</trkseg></trk></gpx>`);
  assert.equal(o.name, 'Dawn & back'); assert.equal(bestRun(o, lines, 'skyline').id, 'yodelin');
  const parts = place(o, l); assert.ok(Math.abs(lengthOf(parts) - 2 * l.length) < 30); for (const p of parts[0]) assert.ok(Math.abs(p.x) < 2);
  const t = { real: true, half: 498, length: l.length, azimuth: 0, height: (x, z) => 1500 - z * 0.5, slopeOf: g => Math.atan(Math.hypot(g.x, g.z)) * 180 / Math.PI, lee: () => 0 };
  const w = wayDown(parts, t); assert.equal(w[0].z, 22); assert.ok(w[w.length - 1].z > l.length - 5); for (let i = 1; i < w.length; i++) assert.ok(w[i].z > w[i - 1].z);
  assert.match(trackText(o, parts, t), /27° at its steepest/);
  assert.equal(wayDown(place({ ...o, segs: [o.segs[0].slice(0, 40)] }, l), t), null, 'a climb is not a way down');
  // Routes count too, however far apart the points are
  const rte = parseGpx(`<gpx><rte>${[a, b].map(p => pt(p, 'rtept')).join('')}</rte></gpx>`); assert.equal(rte.name, 'Your track'); assert.ok(Math.abs(lengthOf(place(rte, l)) - l.length) < 20);
  // Somewhere else, or not a track at all
  const far = parseGpx(`<gpx><trk><trkseg>${pt([46.85, -121.76])}${pt([46.86, -121.75])}</trkseg></trk></gpx>`); assert.equal(bestRun(far, lines, 'skyline'), null); assert.ok(nearest(far, lines).metres > 9e4);
  for (const bad of ['', 'hello', '<gpx></gpx>', '<gpx><wpt lat="47" lon="-121"/></gpx>', '<gpx><trkseg><trkpt lat="999" lon="1"/><trkpt lat="x" lon="1"/></trkseg></gpx>', null]) assert.equal(parseGpx(bad), null);
  assert.deepEqual(checkTrack(JSON.parse(JSON.stringify(o))), o); for (const bad of [null, {}, { name: 'x', segs: [[1, 2]] }, { name: 'x', segs: [[[1, 'a'], [1, 2]]] }]) assert.equal(checkTrack(bad), null);
});

test('the practice mountain starts on a groomer, and the gate is the way out', () => {
  const t = new Terrain(7), go = (x, air = 0) => { const s = new Sim(7, t); s.p = { x, y: t.height(x, 160) + air, z: 160 }; s.v = { x: 0, y: air ? 0 : t.grad(x, 160).z * 14, z: 14 }; s.grounded = !air; s.links = 5; for (let i = 0; i < 90; i++) s.step({}); return s; };
  for (let z = 0; z < 190; z += 3) for (let x = -18; x <= 18; x += 3) { if (z < 162) assert.equal(t.load(x, z), 0); for (const q of t.tile(Math.floor(x / 48), Math.floor(z / 48))) assert.ok(Math.abs(q.x) >= 22 || q.z >= 200, 'the lane is clear'); }
  const gate = go(0), rope = go(40), over = go(40, 6); assert.ok(gate.ev.some(e => e.type === 'gate') && gate.speed > 10); assert.ok(rope.ev.some(e => e.type === 'rope') && rope.speed < gate.speed - 3); assert.ok(!over.ev.some(e => e.type === 'rope' || e.type === 'gate'), 'jumping it is allowed');
  const lane = new Sim(7, t); for (let i = 0; i < 360; i++) lane.step({}); assert.equal(lane.freshDist, 0, 'packed snow is not untracked snow'); assert.ok(lane.p.z < 160);
  assert.equal(new Sim(1, new RealTerrain(JSON.parse(readFileSync(new URL('../data/lines.json', import.meta.url)))[0], new Uint16Array(readFileSync(new URL('../data/lines/skyline.u16', import.meta.url)).buffer.slice(0)), { day: '2025-12-26', danger: { level: 2, name: 'Moderate' }, k: 1, windFrom: 270 })).t.rope, 0, 'no resort on the real runs');
});

test('the pit draws the layers the brief guessed at, from before that morning only', () => {
  const days = JSON.parse(readFileSync(new URL('../data/snotel-791.json', import.meta.url))).days, list = playable(days, '2026-12-27'), seen = new Set();
  for (const d of list) {
    const a = layersIn(tenDays(days, d)), later = Object.fromEntries(Object.entries(days).map(([k, v]) => [k, k > d ? { SNWD: 999, PREC: 99, TMAX: 99, TMIN: 0 } : v])); assert.deepEqual(layersIn(tenDays(later, d)), a, 'nothing from after the brief');
    a.forEach((q, i) => { seen.add(q.kind); assert.ok(q.depth >= 0 && q.depth <= 60 && q.name.endsWith('?') && (!i || q.depth >= a[i - 1].depth)); }); for (let n = 1; n <= 30; n++) { const g = gaveWay(a, n); assert.ok(g ? g.depth >= 3 && a.includes(g) : !a.some(q => q.depth >= 3)); }
    for (const pic of [column(a), column(a, true, gaveWay(a, 9)), labels(a)]) assert.ok(!/NaN|undefined/.test(pic)); const ys = [...labels(a).matchAll(/<text x="12" y="([\d.]+)" font-size="18"/g)].map(m => +m[1]); ys.forEach((y, i) => assert.ok(y > 55 && y < 235 && (!i || y - ys[i - 1] >= 37)));
  }
  assert.deepEqual([...seen].sort(), ['cold', 'crust', 'dump', 'new', 'wet']); const one = layersIn(tenDays(days, '2024-12-20')); assert.deepEqual(one.map(q => [q.kind, q.depth]), [['crust', 0], ['new', 4], ['cold', 11]]);
  assert.equal(gaveWay(one, 4).kind, 'new'); assert.equal(gaveWay(one, 28).kind, 'cold'); assert.equal(gaveWay(one, null), null); assert.match(brokeText(one[2]), /Likely in sugary snow from the cold spell, Dec 10 to 13, about 11 in\. down/); assert.match(brokeText(null), /Nothing in the last ten days/); assert.match(guessText(one), /guess/); assert.equal(guessText([]), NONE); assert.match(NONE, /can still be down there/);
});

test('the day goes by on the climb: sunrise, sunset, and skipping ahead never skips a decision', () => {
  // US Naval Observatory times for this spot are within a few minutes of these
  assert.ok(Math.abs(rise('2025-12-21') - 7.8) < 0.15 && Math.abs(sunset('2025-12-21') - 16.25) < 0.15); assert.ok(Math.abs(rise('2026-03-20') - 7.1) < 0.2 && Math.abs(sunset('2026-03-20') - 19.25) < 0.2, 'daylight time in spring');
  const load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, lines = load('lines.json'), days = load('snotel-791.json').days;
  for (const id of ['skyline', 'licht-s']) {
    const t = new RealTerrain(lines.find(l => l.id === id), new Uint16Array(bin(id + '.u16')), read(days, '2025-12-26'), bin(id + '.trees')), c = new Climb(t, analyseUp(t, suggest(t))), h = new Hiker(c), o = outing(c); let stops = 0, signs = 0, turns = 0;
    assert.ok(o.from < o.top && o.top < o.car && !late(o) && late({ ...o, car: 20 })); assert.ok(Math.abs(c.hour - o.from) < 1e-9);
    for (let i = 0; i < 99999 && !c.over; i++) { h.update(1 / 60); if (c.over) break; if (c.ask) { signs++; stops++; assert.ok(!h.rush && !h.skip()); if (c.ask.slides) c.ask.slides = false; c.answer(true); } else if (h.turning) { if (!h.swing) { turns++; stops++; assert.ok(!h.rush && !h.skip()); } h.tap(); } else if (!h.rush) assert.ok(h.skip()); }
    assert.equal(c.over, 'top'); assert.equal(signs, c.ev.length); assert.equal(turns, c.turns.filter(k => k.tap).length); assert.ok(h.time < 90, `${stops} stops in ${h.time.toFixed(0)} s`); assert.ok(Math.abs(c.result.top - o.top) < 0.01 && c.result.ended === 'top');
    for (const now of [o.from, o.top, 23]) assert.ok(!/NaN|undefined/.test(bar(o, now) + leftText(o, now) + aheadText(o))); assert.match(leftText(o, 12.25), /^Sunset 4:\d\d PM, 4 h( \d+ min)? left$/); assert.match(leftText(o, 7), /Sunrise/); assert.match(leftText(o, 18), /has set/);
  }
  assert.ok(downHours(500, 2) > downHours(500, 0) && downHours(600) > downHours(300));
});

test('your own times: the clock speaks up once, and a late start is a risk the map showed', () => {
  const load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days;
  const t = new RealTerrain(load('lines.json').find(l => l.id === 'licht-s'), new Uint16Array(bin('licht-s.u16')), read(days, '2024-12-03'), bin('licht-s.trees')), go = (leave, turn, yes = true) => { const c = new Climb(t, analyseUp(t, suggest(t)), 1, leave), o = outing(c); c.turnBy(turn); let asked = 0; for (let i = 0; i < 9999 && !c.over; i++) { c.walk(0.7, 0, true); if (c.ask) { if (c.ask.clock) { asked++; assert.ok(Math.abs(c.hour - turn) < 0.05); c.answer(yes); } else { c.ask.slides = false; c.answer(true); } } } return { c, o, asked, up: { ...c.result, day: o } }; };
  const usual = go(7.5, 0), early = go(7.5, 13), late1 = go(13.5, 16), back = go(13.5, 16, false), dark = go(13.5, 0);
  assert.equal(usual.asked + early.asked + dark.asked, 0); assert.equal(late1.asked, 1); assert.equal(back.c.over, 'turned'); assert.ok(late1.up.met.every(e => !e.clock), 'your own clock is not a sign from the snow'); assert.deepEqual(late1.up.met.length, dark.up.met.length);
  assert.equal(clockCard(usual.up, 'road'), null, 'nothing to say about an ordinary day'); assert.equal(clockCard(early.up, 'road').title, 'On time'); assert.equal(clockCard(back.up, 'turned').good, true); assert.equal(clockCard(usual.up, 'turned'), null);
  for (const q of [late1, dark]) { assert.equal(clockCard(q.up, 'road').good, false); assert.match(clockCard(q.up, 'road').text, /The map showed it coming/); for (const how of ['caught', 'buried']) assert.equal(clockCard(q.up, how), null, 'nothing about the clock then'); }
  assert.ok(!planSay(usual.o).bad); assert.ok(planSay(dark.o).bad); assert.match(planSay(dark.o, 16).text, /headlamp.*won't make the top by 4:00 PM/); assert.match(planSay(usual.o, 0, true).text, /Leave the car about/);
  { const c = new Climb(t, analyseUp(t, suggest(t)), 1, 13.5); c.turnBy(16); const at = c.ev.find(e => e.clock).at; c.changed('car', 28, 4); const q = c.ev.filter(e => e.clock); assert.ok(q.length === 1 && q[0].at < at, 'fumbling at the car brings your own time closer'); }
  const track = analyseUp(t, suggest(t)); for (const l of LEAVE) for (const k of [0, ...TURNS]) assert.ok(!/NaN|undefined/.test(planSay(outing(new Climb(t, track, 1, l)), k).text));
});

test('which morning: a fair pair, judged before 7 AM and never on how the day went', () => {
  const load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), snow = load('snotel-791.json').days, nws = load('nws-stevens.json').days, obs = load('obs-stevens.json').days, list = playable(snow, '2026-12-27'), day = d => read(snow, d, 0, nws[d], obs[d]);
  let seed = 9; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const [id, run] of Object.entries(load('map/runs.json').runs)) {
    const got = { 0: 0, 1: 0, none: 0 };
    for (let i = 0; i < 60; i++) {
      const q = mornings.deal(list, day, run, r), [a, b] = q.days.map(day); assert.notEqual(q.days[0], q.days[1]); got[q.best]++; const bad = [a, b].map(d => weigh(d.danger.level, run.rating) === 'no'); if (q.best === 'none') assert.ok(bad[0] && bad[1]); else assert.ok(!bad[q.best]);
      const flip = d => ({ ...d, k: 9, reveal: { ...d.reveal, level: 5, worse: true } }); assert.equal(mornings.better(flip(a), flip(b), run), q.best); assert.equal(mornings.better(b, a, run), q.best === 'none' ? 'none' : 1 - q.best);
      for (const p of [0, 1, 'none']) { const v = mornings.say(a, b, run, q.best, p); assert.equal(v.good === true, p === q.best); assert.ok(!/undefined|NaN/.test(v.title + v.text)); } for (const d of [a, b]) assert.ok(!/undefined|NaN/.test(Object.values(mornings.after(d)).join()));
    }
    assert.ok(got[0] > 5 && got[1] > 5 && (run.rating === 'simple' || got.none > 3 && got.none < 30), `${id} ${JSON.stringify(got)}`);
  }
  assert.equal(mornings.deal(list.slice(0, 1), day, { rating: 'complex', faces: [] }, r), null); assert.deepEqual(mornings.parse('[1,0,7,"x"]'), [1, 0]); assert.deepEqual(mornings.parse('{'), []); assert.equal(mornings.tallyText([]), ''); assert.match(mornings.tallyText(mornings.add([1], false)), /1 of 2 rounds/);
});

test('a snowpack test reads the slab under it, repeats itself, and is never a promise', () => {
  let loaded = [], quiet = [], missed = 0, falseAlarm = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const t = new Terrain(seed), q = pitSpot(t); assert.ok(q.z > t.rope && Math.abs(q.x) <= 150); assert.deepEqual(dig(t, q.x, q.z), dig(t, q.x, q.z));
    for (let z = 200; z < 1900; z += 37) for (let x = -200; x <= 200; x += 25) { const l = t.load(x, z), p = dig(t, x, z); if (p.taps != null) assert.ok(p.taps >= 2 && p.taps <= 30); if (l > 0.5) { loaded.push(p.taps ?? 31); if (p.taps == null) missed++; } if (l === 0 && !t.lee(t.grad(x, z))) { quiet.push(p.taps ?? 31); if (p.taps != null) falseAlarm++; assert.ok(p.taps == null || p.taps > 20); } }
  }
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length; assert.ok(loaded.length > 50 && mean(loaded) < 18 && mean(quiet) > 28, `${mean(loaded)} ${mean(quiet)}`); assert.ok(missed > 0 && missed < loaded.length * 0.2, 'sometimes it misses'); assert.ok(falseAlarm > 0);
  assert.match(pitText({ taps: null }), /never makes a slope safe/); assert.match(pitText({ taps: 7, clean: true }), /tap 7, clean/); assert.equal(force(10), 'From the wrist'); assert.equal(force(11), 'From the elbow'); assert.equal(force(30), 'From the shoulder');
});

const wxDay = d => weather(read(days, d, 0, nws[d], obs[d])), slope = (id, d) => new RealTerrain(lines.find(l => l.id === id), grid(id), read(days, d, 0, nws[d], obs[d]), trees(id));
test('the weather on the hill comes from the brief, and never from what the day did', () => {
  const storm = wxDay('2025-12-26'), blue = wxDay('2026-02-15'), warm = wxDay('2026-03-18');
  assert.equal(storm.kind, 'storm'); assert.ok(storm.fall > 0.5 && storm.flat > 0.9); assert.equal(blue.kind, 'clear'); assert.ok(blue.flat === 0 && blue.fall === 0); assert.equal(warm.kind, 'wet');
  const kinds = {}; for (const d of list) { const w = wxDay(d); kinds[w.kind] = (kinds[w.kind] || 0) + 1; for (const k of ['fall', 'cloud', 'fog', 'flat', 'deep']) assert.ok(w[k] >= 0 && w[k] <= 1, `${d} ${k} ${w[k]}`); assert.ok(weatherText(w)[1].length > 20); }
  console.log('weather', kinds); assert.ok(kinds.storm > 30 && kinds.clear > 100);
  const b = read(days, '2025-12-26', 0, nws['2025-12-26']); assert.deepEqual(weather({ ...b, reveal: { fell: 0, name: 'x' }, k: 9 }), weather(b));
  assert.ok(weather({ ...b, forecast: null, new24: 9 }).fall > 0.4, 'a morning with no forecast still gets weather');
});
test('deep snow is slower and pays more, and in flat light the trees pay again', () => {
  const t = slope('yodelin', '2025-12-26'), ski = (deep, flat, cover, secs = 30) => { const s = new Sim(1, Object.create(t, { weather: { value: { deep, flat } }, cover: { value: () => cover }, tile: { value: () => [] } })); for (let i = 0; i < secs * 120; i++) s.step({ steer: Math.sin(i / 90) }); return s; };
  const plain = ski(0, 0, 0.4, 6), deep = ski(1, 0, 0.4, 6), open = ski(0, 1, 0), wood = ski(0, 1, 0.4);
  assert.ok(deep.dist < plain.dist * 0.99, `${deep.dist} ${plain.dist}`); assert.equal(plain.treed, 0); assert.equal(open.treed, 0); assert.ok(wood.treed > 0 && wood.score > open.score);
});

test('the sun goes round, and spring snow thaws in that order', () => {
  const noon = sun('2026-06-21', 13.1), dawnish = sun('2026-04-10', 8), late = evening('2026-01-10');
  assert.ok(Math.abs(noon.bearing - 180) < 2 && Math.abs(noon.high - 65.7) < 1); assert.ok(dawnish.bearing < 110 && dawnish.high > 5); assert.ok(late > 15 && late < 16.6);
  // Downhill is +z: on an east-facing slope the morning sun is in front of you
  assert.ok(sunOn('2026-04-10', 8, 90).z > 0.8 && sunOn('2026-04-10', 18, 90).z < -0.6); assert.ok(sunOn('2026-04-10', 8, 180).x > 0.8, 'facing south, the morning sun is on your left');
  const spring = list.filter(d => cornDay(read(days, d, 0, nws[d], obs[d]), wxDay(d))); assert.ok(spring.length > 15 && spring.every(d => +d.slice(5, 7) >= 3 && +d.slice(5, 7) <= 6)); console.log('corn days', spring.length);
  const b = read(days, '2026-04-25', 0, nws['2026-04-25'], obs['2026-04-25']), at = (az, h) => new Thaw(b, weather(b), az, h).at({ x: 0, z: -0.7 });
  assert.equal(surface(at(90, 8)), 'ice'); assert.equal(surface(at(90, 10)), 'corn'); assert.equal(surface(at(90, 14)), 'mush'); assert.equal(surface(at(270, 10)), 'ice'); assert.equal(surface(at(270, 14)), 'corn'); assert.ok(at(90, 11) > at(180, 11) && at(180, 11) > at(270, 11));
  const same = (o, h) => new Thaw({ ...b, ...o }, weather(b), 90, h).at({ x: 0, z: -0.7 }); assert.equal(same({ reveal: null, k: 9 }, 11), at(90, 11), 'nothing recorded later may leak in');
});
const spring = (id, h) => { const d = '2026-04-25'; return new RealTerrain(lines.find(l => l.id === id), grid(id), read(days, d, 0, nws[d], obs[d]), trees(id), h); };
test('picking the right hour pays, and soaked steep slopes are the ones to stay off', () => {
  const ski = (id, h) => { const s = new Sim(1, spring(id, h)); let inp = {}; for (let i = 0; i < 300 * 120 && !s.over; i++) { if (i % 12 === 0) { inp = bot(s, true); inp.steer = Math.max(-1, Math.min(1, inp.steer + Math.sin(s.time * 2.6) * 0.9)); } s.step(inp); } return s; };
  const early = ski('licht-s', 8), right = ski('licht-s', 12); console.log('8 AM', Math.round(early.score), 'noon', Math.round(right.score), 'corn m', Math.round(right.cornDist)); assert.ok(right.score > early.score * 1.3 && right.cornDist > early.cornDist);
  const share = h => { const t = spring('licht-s', h); let wet = 0, seen = 0, n = 0; for (let z = 60; z < t.length - 60; z += 12) for (let x = -150; x <= 150; x += 12) { const s = spot(t, x, z); n++; if (s.wet) wet++; if (s.wet && s.suspect && t.load(x, z) > 0.2) seen++; } return [wet / n, seen]; };
  assert.equal(share(8)[0], 0); assert.ok(share(16)[0] > 0.02 && share(16)[1] > 0, `${share(16)}`);
  assert.equal(slope('licht-s', '2025-12-26').thaw, null, 'winter days are left alone'); assert.equal(slope('licht-s', '2025-12-26').hour, 0);
});
test('a link remembers the hour, and older links still open', () => {
  const sim = new Sim(5), rec = new Recorder(); for (let i = 0; i < 1200; i++) { rec.see(sim); sim.step({}); }
  const base = { score: 10, how: 'road', time: 10, look: STOCK, plan: [], ev: [], rec: recText(rec) }, a = pack({ ...base, hour: 15.9 }), b = pack(base); assert.ok(a.startsWith('2.') && b.startsWith('1.'));
  assert.equal(unpack(a).hour, 15.9); assert.equal(unpack(b).hour, undefined); assert.equal(unpack('3' + a.slice(1)), null, 'a light needs its own hour'); assert.equal(unpack('4' + a.slice(1)), null);
});
test('gear trades one thing for another, and stock gear changes nothing', () => {
  const stock = gear(STOCK); assert.deepEqual([stock.up, stock.quick, stock.pop, stock.float, stock.edge, stock.tough, stock.bags], [1, 1, 1, 1, 0, 0, 1]);
  const t = slope('yodelin', '2025-12-26'), ski = (look, w) => { const s = new Sim(1, Object.create(t, { weather: { value: { deep: 0, flat: 0, ...w } }, tile: { value: () => [] } })); s.setGear(gear({ ...STOCK, ...look })); for (let i = 0; i < 6 * 120; i++) s.step({ steer: Math.sin(i / 90) }); return s; };
  assert.ok(ski({ ride: 'fat' }, { deep: 1 }).dist > ski({}, { deep: 1 }).dist && ski({}, { deep: 1 }).dist > ski({ ride: 'light' }, { deep: 1 }).dist, 'fat skis float');
  const p = [upStart(t)]; addUp(t, p, 0, t.length - 200); addUp(t, p, 0, 0); const hours = look => analyseUp(t, p, gear(look).up).hours; assert.ok(hours({ ride: 'light' }) < hours({}) && hours({}) < hours({ ride: 'fat', pack: 'twin' }));
  // Two canisters: the second slide is survivable, the third is not
  const s = new Sim(3); s.setGear(gear({ pack: 'twin' })); const slide = () => { s.bury = 1; s.tumble = 0; s.p.y = s.t.height(s.p.x, s.p.z); s.snow = Array.from({ length: 6 }, () => ({ x: s.p.x, z: s.p.z, vx: 6, vz: 6, r: 2, k: 1, life: 1, seed: 0.5 })); s.debris(1 / 120); };
  slide(); assert.ok(!s.over && s.airbag); slide(); assert.ok(!s.over && !s.airbag); slide(); assert.equal(s.over, 'buried'); const d = new Sim(3); d.setGear(gear({ pack: 'day' })); assert.equal(d.airbag, false);
  assert.match(gearText({ ride: 'fat' }), /10% slower/); assert.match(gearText(STOCK), /usual/);
  const base = { score: 10, how: 'road', time: 10, plan: [], ev: [], rec: recText({ bytes: () => new Uint8Array(40).fill(128) }) }, run = unpack(pack({ ...base, look: { ...STOCK, ride: 'light', pack: 'twin' } })); assert.equal(run.look.ride + run.look.pack, 'lighttwin'); assert.equal(unpack(pack({ ...base, look: { ...STOCK, ride: undefined } })).look.ride, 'all');
});
test('pillow lines bounce, and threading two close trees pays only when they are close', () => {
  let lines3 = 0, stacks = 0, total = 0; for (let seed = 1; seed <= 12; seed++) for (const p of new Terrain(seed).pillows) {
    stacks++; const s = new Sim(seed), z = p.z - 20; s.p = { x: p.x, y: s.t.height(p.x, z), z }; s.v = { x: 0, y: -4, z: 9 }; for (let i = 0; i < 1500 && !s.pillowed && s.p.z < p.end + 30; i++) s.step({ brake: s.speed > 10, steer: Math.max(-1, Math.min(1, (s.heading - Math.atan2(p.x - s.p.x, 14)) * 2.5)) }); total += s.pillowed; if (s.pillowed >= 3) lines3++;
  }
  console.log(`pillows: ${stacks} stacks, ${lines3} gave three or more, ${total} bounced`); assert.ok(stacks >= 24 && lines3 / stacks > 0.6); assert.deepEqual(slope('yodelin', '2025-12-26').pillows, []);
  const gap = (w, both = true) => { const s = new Sim(3), z = 600, x = s.p.x, y = -999, tree = q => ({ x: x + q, z, y, h: 1, r: 0.3, rot: 0 }), list = both ? [tree(-w / 2), tree(w / 2)] : [tree(w / 2)]; s.t.tile = (a, b) => (a === 0 && b === Math.floor(z / 48) ? list : []); s.p = { x, y: s.t.height(x, z - 12), z: z - 12 }; s.v = { x: 0, y: -5, z: 12 }; s.heading = 0; const g0 = s.gaps; for (let i = 0; i < 200; i++) { s.heading = 0; s.p.x = x; s.v.x = 0; s.grounded = true; s.step({}); } return s.gaps - g0; };
  assert.equal(gap(5), 1); assert.equal(gap(9), 0); assert.equal(gap(5, false), 0);
});
test('every practice mountain has a couloir: steep, walled in, and worth more clean', () => {
  let paid = 0, slid = 0; for (let seed = 1; seed <= 12; seed++) {
    const t = new Terrain(seed), c = t.chute, mid = f => c.x + c.bend * Math.sin(f * Math.PI), at = f => c.z + c.len * f; let top = 0;
    for (let f = 0.1; f < 0.9; f += 0.05) top = Math.max(top, t.slope(mid(f), at(f))); assert.ok(top > 33, `seed ${seed} ${top}`);
    const x = mid(0.45), z = at(0.45), rise = s => t.height(x + s * 15, z) - t.height(x, z); assert.ok(rise(1) + rise(-1) > 15, `seed ${seed} walls ${rise(1)} ${rise(-1)}`);
    for (let a = Math.floor(c.z / 48); a <= c.end / 48; a++) for (let b = -4; b <= 4; b++) for (const k of t.tile(b, a)) assert.ok(k.z < c.z || k.z > c.end || t.chuteAt(k.x, k.z) > 9, 'nothing stands in the middle');
    const s = new Sim(seed, t); s.p = { x: c.x, y: t.height(c.x, c.z - 25), z: c.z - 25 }; s.v = { x: 0, y: -5, z: 9 };
    for (let i = 0; i < 5000 && !s.over && !s.chuteDone; i++) s.step({ brake: s.speed > 13, steer: Math.max(-1, Math.min(1, (s.heading - Math.atan2(mid(Math.min(1, Math.max(0, (s.p.z + 12 - c.z) / c.len))) - s.p.x, 12)) * 2.5)) }); if (s.chuteDone && s.score > 900) paid++; if (s.slides) slid++;
  }
  console.log(`couloirs: ${paid} of 12 clean, ${slid} slid`); assert.ok(paid >= 5 && slid >= 2, 'worth it on some days and a trap on others'); assert.equal(slope('yodelin', '2025-12-26').chute, null);
});
test('each kind of mountain has its own character, and reading wind pays on all of them', () => {
  const facts = kind => { let trees = 0, tall = 0, top = 0, low = 0, n = 0; for (let seed = 1; seed <= 3; seed++) { const t = new Terrain(seed, kind); for (let a = 6; a < 32; a++) for (let b = -5; b < 5; b++) for (const k of t.tile(b, a)) if (!k.rock) { trees++; tall = Math.max(tall, k.h); } n++; top += (t.height(0, 220) - t.height(0, 620)) / 400; low += (t.height(0, 1500) - t.height(0, 1900)) / 400; } return { trees: trees / n, tall, top: top / n, low: low / n }; };
  const f = Object.fromEntries(Object.keys(KINDS).map(k => [k, facts(k)])); console.log(f); assert.ok(f.volcano.trees < f.classic.trees * 0.4); assert.ok(f.forest.tall > 20 && f.classic.tall < 12); assert.ok(f.bowl.top > f.classic.top + 0.08 && f.bowl.top > f.bowl.low);
  assert.equal(new Terrain(4, 'nonsense').kind, 'classic'); assert.equal(new Terrain(4, 'constructor').kind, 'classic'); assert.equal(new Terrain(4).height(30, 700), new Terrain(4, 'classic').height(30, 700));
  for (const kind of ['volcano', 'forest', 'bowl']) { let blind = 0, wise = 0; for (let seed = 1; seed <= 4; seed++) for (const c of [true, false]) { const s = new Sim(seed, new Terrain(seed, kind)); let inp = {}; for (let i = 0; i < 400 * 120 && !s.over; i++) { if (i % 12 === 0) inp = bot(s, c); s.step(inp); } if (c) wise += s.slides; else blind += s.slides; } assert.ok(blind > wise, `${kind} ${blind} ${wise}`); }
});
test('the snowmobile gets up every kind of mountain, and looking where you go is quicker', () => {
  const ride = (seed, kind, look) => { const s = new Sled(bumpHill(seed, kind)); let inp = {}; for (let i = 0; i < 120 * 90 && !s.over; i++) { if (look && i % 12 === 0) { let best = 0, bs = 1e9; for (let a = -1; a <= 1.01; a += 0.2) { let c = Math.abs(a) * 1.5; for (let d = 4; d < 36; d += 4) if (s.near(s.p.x + Math.sin(Math.PI + a) * d, s.p.z + Math.cos(Math.PI + a) * d, 2.6)) c += 40 / d; if (c < bs) { bs = c; best = a; } } const e = s.heading - Math.PI - best; inp = { steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(e), Math.cos(e)) * 2.5)) }; } s.step(inp); } return s; };
  let up = 0, n = 0, wise = 0, blind = 0; for (const kind of Object.keys(KINDS)) for (let seed = 1; seed <= 4; seed++) { const a = ride(seed, kind, true), b = ride(seed, kind, false); n++; if (a.over === 'top') up++; wise += a.time; blind += b.time; assert.ok(Number.isFinite(a.p.x + a.p.y + a.p.z)); assert.equal(a.slides, 0); }
  console.log(`sled: ${up} of ${n} up, ${(wise / n).toFixed(0)} s looking, ${(blind / n).toFixed(0)} s not`); assert.equal(up, n); assert.ok(blind > wise * 1.1); assert.equal(bumpBonus(10), TOP); assert.equal(bumpBonus(90), 0); assert.ok(bumpBonus(26) > bumpBonus(35));
});
test('a controller steers smoothly, ignores drift, and odd devices are left alone', () => {
  const p = (axes, down = []) => ({ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })) });
  assert.equal(readPad([]), IDLE); assert.equal(readPad(null), IDLE); assert.equal(readPad([null, { axes: [], buttons: [] }]), IDLE);
  assert.equal(readPad([p([0.1, 0])]).steer, 0); assert.equal(readPad([p([1, 0])]).steer, 1); assert.equal(readPad([p([-1, 0])]).steer, -1); const half = readPad([null, p([0.5, 0])]).steer; assert.ok(half > 0.2 && half < 0.6); assert.equal(readPad([p([NaN, 0])]).steer, 0);
  const q = readPad([p([0, 0], [0, 6, 7, 14])]); assert.ok(q.brake && q.tuck && q.pop && q.steer === -1); const hit = fresh(q, readPad([p([0, 0], [6])])); assert.ok(hit('tuck') && !hit('brake'));
});
test('keys can be changed or traded, and settings survive bad data', () => {
  let k = bind(STOCK_KEYS, 'left', 'KeyJ'); assert.equal(translate(k, 'KeyJ'), 'ArrowLeft'); assert.equal(translate(k, 'KeyA'), 'KeyA'); k = bind(k, 'right', 'KeyX'); assert.equal(k.skid, 'ArrowRight'); assert.equal(translate(k, 'KeyX'), 'ArrowRight'); assert.equal(translate(k, 'ArrowRight'), 'KeyX');
  assert.equal(bind(k, 'left', 'Escape'), k); assert.equal(bind(k, 'nope', 'KeyQ'), k); assert.deepEqual(parseSettings('{oops'), cleanSettings()); assert.deepEqual(cleanSettings({ keys: { left: 'KeyX' } }).keys, STOCK_KEYS, 'two actions on one key is not a setup'); assert.equal(cleanSettings({ keys: { left: '<b>' } }).keys.left, 'ArrowLeft'); assert.equal(keyName('ShiftLeft'), 'Left shift'); assert.equal(parseSettings('{"real":true}').real, true); assert.equal(parseSettings('{"real":1}').real, false); assert.equal(cleanSettings().real, false);
  const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0), a = BANDS.alt.slice(1).map(lum); for (let i = 1; i < a.length; i++) assert.ok(a[i] < a[i - 1] - 35, 'each step is clearly darker than the last');
});

test('the big map: ridges throw shade away from the sun, and the loaded side matches the topo map', () => {
  const N = 61, h = new Float32Array(N * N); for (let j = 0; j < N; j++) h[j * N + 30] = 100;   // a wall running north to south, 100 m high
  const at = (s, i) => s[30 * N + i], am = sunlit(h, N, 10, 90, 30), pm = sunlit(h, N, 10, 270, 30);
  assert.ok(at(am, 20) < 0.1 && at(am, 40) === 1, 'morning sun from the east leaves the west side dark'); assert.ok(at(pm, 40) < 0.1 && at(pm, 20) === 1, 'and the evening the other way');
  assert.ok(at(am, 10) === 1, 'the shadow ends about 170 m out'); assert.ok(sunlit(h, N, 10, 90, -3).every(v => !v), 'no sun after sunset');
  const skew = sunlit(h, N, 10, 135, 30); assert.ok(at(skew, 26) < 0.1 && at(skew, 36) === 1, 'and it works off the grid axes');
  // A cone, so every direction is there: wind from the west loads the east side
  const cone = new Float32Array(N * N).map((_, k) => 400 - Math.hypot(k % N - 30, Math.floor(k / N) - 30) * 7.5), side = (i, j) => leeward(lie(cone, N, 10, i, j), 270);
  assert.ok(side(45, 30) && !side(15, 30) && !side(30, 15) && !side(30, 45)); assert.ok(leeward(lie(cone, N, 10, 30, 45), 0), 'a north wind loads the south side');
  // The same day, hour and slope read the same on both maps
  const l = JSON.parse(readFileSync(data('lines.json'))).find(q => q.id === 'licht-s'), t = new RealTerrain(l, grid('licht-s'), read(JSON.parse(readFileSync(data('snotel-791.json'))).days, '2026-02-15')), a = l.azimuth * Math.PI / 180;
  let same = 0, all = 0; for (let z = 40; z < 700; z += 30) for (let x = -200; x <= 200; x += 40) {   // downhill is the azimuth, +x is the skier's left
    const g = t.grad(x, z), east = -g.z * Math.sin(a) + g.x * Math.cos(a), north = -g.z * Math.cos(a) - g.x * Math.sin(a); all++; same += leeward({ x: -east, z: north, slope: 40 }, t.dayInfo.windFrom) === t.lee(g) > 0.4;
  }
  assert.ok(same / all > 0.97, `${same} of ${all}`);
});
test('drop-in times: five on a corn day, two on a clear one, none under cloud', () => {
  const b = { day: '2026-04-25', lo: 25, hi: 50, new72: 0 }, clear = { cloud: 0.2, fall: 0 }; assert.equal(dropTimes(b, clear).list.length, 5); assert.equal(dropTimes({ ...b, day: '2026-01-25' }, clear).list.length, 2); assert.equal(dropTimes(b, { cloud: 1, fall: 0.5 }).list.length, 0);
  const w = dropTimes({ ...b, day: '2026-01-25' }, clear); assert.equal(nearestTime(w.list, 0), 0); assert.equal(nearestTime(w.list, +w.late.toFixed(1)), w.late);
});

test('season goals pay for good calls, never for luck, and survive bad data', () => {
  const day = { how: 'road', good: true, kind: 'storm', wood: 0.8, corn: ['south', 300], held: 0.9, mountain: 'yodelin' }, ids = o => earned(o).map(q => q[0]).join();
  assert.equal(ids(day), 'storm,corn,line,round'); assert.equal(ids({ ...day, good: false }), '', 'a bad call earns nothing'); assert.equal(ids({ ...day, slides: 1 }), '', 'nor does skiing out of a slide');
  for (const how of ['buried', 'caught']) assert.equal(ids({ ...day, how }), ''); assert.equal(ids({ ...day, kind: 'clear', wood: 0.2, corn: ['south', 40], held: 0.5 }), 'round');
  assert.equal(ids({ how: 'turned', good: true, level: 3, first: true }), 'turned'); assert.equal(ids({ how: 'home', good: true, level: 4, first: true }), 'home'); assert.equal(ids({ how: 'home', good: true, level: 4, first: false }), '', 'not once you know how the day went'); assert.equal(ids({ how: 'home', good: null, level: 1, first: true }), '');
  let have = {}; const corn = GOALS.find(g => g.id === 'corn'); for (const [k, moved] of [['south', 1], ['south', 0], ['east', 1], ['west', 1], ['north', 0]]) { const a = award(have, [['corn', k]], 'licht-s', '2026-04-25'); assert.equal(a.moved.length, moved, k); have = a.have; }
  assert.ok(done(have, corn) && count(have, corn) === 3); assert.deepEqual(parseGoals(JSON.stringify(have)), have);
  for (const s of [null, '', '[]', '{"corn":5}', '{"corn":{"south":"<b>"}}', '{"evil":{"a":"b|2026-01-01"}}', '{"corn":{"<i>":"x|2026-01-01"}}']) assert.deepEqual(parseGoals(s), {}); assert.equal(count(merge({ corn: { south: 'a|2026-04-25' } }, have), corn), 3);
});
test('each season goal can be reached: there is corn facing three ways, and timber on a storm day', () => {
  const lines = JSON.parse(readFileSync(data('lines.json'))), days = JSON.parse(readFileSync(data('snotel-791.json'))).days, nws = JSON.parse(readFileSync(data('nws-stevens.json'))).days, ways = new Set();
  const run = (id, day, hour) => { const t = new RealTerrain(lines.find(l => l.id === id), grid(id), read(days, day, 0, nws[day]), trees(id), hour), trail = []; for (let z = 0; z < t.length; z += 6) trail.push({ x: 0, z }); return [t, tally(t, trail)]; };
  for (const id of ['licht-s', 'licht-ne', 'mcc-n', 'mcc-e', 'yodelin']) for (const hour of [10, 12, 14]) { const [, q] = run(id, '2026-04-25', hour); if (q.corn?.[1] >= 150) ways.add(q.corn[0]); } assert.ok(ways.size >= 3, [...ways].join());
  const [t, q] = run('yodelin', '2025-12-26'); assert.equal(t.weather.kind, 'storm'); assert.ok(q.wood > 0.5 && !q.corn, `${q.wood}`);
});

test('slow frames blur the picture only when that makes them faster', () => {
  const run = (cost, secs = 20) => { const p = new Pace(2); for (let t = 0; t < secs * 60; t++) p.see(cost(p.dpr)); return p.dpr; };
  assert.equal(run(() => 16.7), 2, 'a quick phone stays sharp'); assert.equal(run(() => 33.3), 2, 'a phone held to 30 fps goes back to sharp');
  const slow = run(d => Math.max(16.7, d * d * 9)); assert.ok(slow < 2 && slow * slow * 9 <= 24, `a phone short of pixels power settles at ${slow}`); assert.equal(run(d => 20 + d * d * 8), 1, 'and one that is slower still stays low');
  assert.equal(run(() => 250), 2, 'coming back to the tab is not a slow frame');
});

test('a second look marks where the line crossed suspect slopes, from what the brief knew, and a line that keeps off them compares better', () => {
  const lines = JSON.parse(readFileSync(data('lines.json'))), days = JSON.parse(readFileSync(data('snotel-791.json'))).days, nws = JSON.parse(readFileSync(data('nws-stevens.json'))).days; let seen = 0;
  for (const l of lines) {
    const t = new RealTerrain(l, grid(l.id), read(days, '2025-12-26', 0, nws['2025-12-26']), trees(l.id)), way = []; for (let z = 0; z < t.length; z += 6) way.push({ x: Math.sin(z / 90) * 60, z });
    const small = thin(way), back = unflat(flat(way), t); assert.ok(small.length < way.length / 3 && small.length <= 90, `${small.length}`); assert.equal(back.length, small.length);
    const a = exposure(t, way), b = exposure(t, back); assert.ok(Math.abs(a.metres - b.metres) <= Math.max(40, a.metres * 0.25), `${l.id} ${a.metres} ${b.metres}`);
    const o = lookBack(t, { title: 'Too close', how: 'road', way: flat(way), slid: [10, 300] }); assert.equal(o.metres, b.metres); assert.deepEqual(o.slid, { x: 10, z: 300 });
    if (!o.worst) continue; seen++; assert.ok(o.parts.length && o.worst.suspect); assert.match(lookText(o), /striped parts.*steepest was \d+°, facing \w+.*cross is where/);
  }
  assert.ok(seen >= 3, `${seen} runs have something to find`);
  assert.match(better(200, 0), /^Much better.*660 ft.*this time none/); assert.match(better(200, 300), /^Worse/); assert.equal(better(0, 50), ''); assert.equal(better(undefined, 50), '');
});
test('a second look survives an old log and a strange backup', () => {
  const t = new RealTerrain(JSON.parse(readFileSync(data('lines.json')))[0], grid('skyline'), read(JSON.parse(readFileSync(data('snotel-791.json'))).days, '2026-02-15'));
  for (const way of [undefined, null, 'x', [1], [1, 2], [0, 0, NaN, 5], [0, 0, 1e9, 5], Array(5000).fill(1), [0, 0, '5', 9], { length: 4 }]) { const o = lookBack(t, { title: 'Too close', how: 'road', way, up: way, slid: ['a', {}], m: 'lots' }); assert.equal(o.down.length + o.up.length + o.parts.length, 0); assert.equal(o.slid, null); assert.match(lookText(o), /before lines were kept/); }
  assert.deepEqual(thin([{ x: 1, z: 2 }]), [{ x: 1, z: 2 }]); assert.deepEqual(flat([]), []); assert.equal(thin([{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 0 }]).length, 2);
});

test('two runs compare on the same day, and the calmer mark follows angle and wind, never taste', () => {
  const runs = json('map/runs.json').runs, lines = json('lines.json'), R = id => ({ ...runs[id], name: id, walk: lines.find(l => l.id === id).walk }), day = { danger: { level: 3, name: 'Considerable' }, windFrom: 270 }, get = (rows, n) => rows.find(r => r.name === n);
  const rows = versus(R('skyline'), R('licht-s'), { day }); assert.equal(get(rows, 'Steepest').calm, 0); assert.equal(get(rows, 'Steepest').said.join(), '36°,44°'); for (const n of ['Drop', 'Walk in', 'In the trees']) assert.equal(get(rows, n).calm, -1); assert.equal(get(rows, 'For the day').said[1], 'Too much'); assert.equal(get(rows, 'Sun by then'), undefined);
  const flip = versus(R('licht-s'), R('skyline'), { day }); rows.forEach((r, i) => { assert.equal(r.calm < 0 ? -1 : 1 - r.calm, flip[i].calm); assert.deepEqual([...r.said].reverse(), flip[i].said); });
  assert.equal(get(versus(R('yodelin'), R('mcc-e'), { day }), 'On the loaded side').calm, 0, 'a west wind loads the east side'); assert.equal(get(versus(R('yodelin'), R('mcc-e'), { day: { ...day, windFrom: 90 } }), 'On the loaded side').calm, 1);
  assert.match(versusText(R('yodelin'), R('mcc-e'), day), /^A real trade. mcc-e is gentler, but more/); assert.match(versusText(R('licht-s'), R('licht-sw'), day), /Staying home/); assert.match(versusText(R('skyline'), R('licht-s')), /^skyline is gentler\..*weigh the wind/);
  const b = read(json('snotel-791.json').days, '2026-04-25', 0, json('nws-stevens.json').days['2026-04-25']), th = h => new Thaw(b, weather(b), 180, h); assert.ok(sunOnRun(R('licht-ne'), th(10)).hours > sunOnRun(R('yodelin'), th(10)).hours + 1, 'the east side gets the morning sun'); assert.match(versus(R('licht-ne'), R('yodelin'), { day: b, thaw: th(10), corn: true }).find(r => /snow/.test(r.name)).said[1], / h, (ice|corn|mush)$/);
});

test('a trip report always says when it was and that it is a game, and its words fit', () => {
  const l = json('lines.json')[0], t = new RealTerrain(l, grid(l.id), read(json('snotel-791.json').days, '2025-12-26', 0, json('nws-stevens.json').days['2025-12-26']));
  for (const how of ['road', 'home', 'turned', 'caught', 'buried']) { const r = reportText(t, { title: 'Good plan', text: 'x', how, score: 1234, time: 65 }); assert.equal(r.date, 'Friday, December 26, 2025'); assert.match(r.warn, /Game only\. Not for trip planning\./); assert.ok(r.foot.length > 5); for (const v of Object.values(r)) assert.doesNotMatch(String(v), /undefined|NaN|null/); }
  assert.match(reportText(t, { how: 'road', score: 1234, time: 65 }).foot, /1:05 for 1,234/); const w = wrap('one two three four', 9, s => s.length); assert.deepEqual(w, ['one two', 'three', 'four']); assert.deepEqual(wrap('', 9, s => s.length), []);
});

test('two days in a row: the first wind side stays suspect on the second day, weaker, and only on a trip', () => {
  const days = json('snotel-791.json').days, nws = json('nws-stevens.json').days, obs = json('obs-stevens.json').days, D = d => read(days, d, 0, nws[d], obs[d]), a = D('2025-12-22'), b = D('2025-12-23'), old = leftover(a); assert.equal(leftover({ ...a, reveal: { ...a.reveal, level: 1 } }), null); assert.ok(old.k < a.k);
  let more = 0, both = 0; for (const l of json('lines.json')) {
    const g = grid(l.id), T = (d, o) => new RealTerrain(l, g, d, null, 0, o), one = T(a), plain = T(b), trip = T(b, old);
    for (let z = 60; z < l.length - 60; z += 17) for (let x = -180; x <= 180; x += 23) {
      const p = plain.load(x, z), q = trip.load(x, z), s = spot(trip, x, z); assert.ok(q >= p, 'a trip never takes slab away'); if (q > p + 0.1) { more++; assert.ok(q <= one.load(x, z) + 1e-9, 'and it is never stronger than it was'); } if (s.old) { both++; assert.ok(s.suspect && spot(one, x, z).suspect); } assert.equal(spot(plain, x, z).old, false);
    }
  }
  assert.ok(more > 200 && both > 200, `${more} ${both}`);
});
test('two days in a row: notes carry over, both calls are judged, and a grim day is told plainly', () => {
  const list = playable(json('snotel-791.json').days, '2026-12-27'), q = startTrip('2025-12-27'); assert.deepEqual(q.days, ['2025-12-27', '2025-12-28']); assert.equal(dayNow(q), '2025-12-27'); assert.equal(nextDay(list, list.at(-1)), null); assert.equal(nextDay(list, 'junk'), null);
  const n = (kind, aspect = 'north', taps) => ({ kind, line: 'skyline', x: 1, z: 2, aspect, ft: 5000, ...(kind === 'pit' && { taps }) }), call = (how, good, old) => ({ line: 'skyline', how, good, name: 'Moderate', ...(old && { old }) });
  assert.ok(warns(n('pit', 'north', 12)) && !warns(n('pit', 'north', 28)) && !warns(n('pit', 'north', null)) && warns(n('crack'))); assert.match(noteText(n('pit', 'north', null)), /One quiet test/);
  let notes = []; for (let i = 0; i < 20; i++) notes = jot(notes, [n('solid', ['north', 'south', 'east', 'west'][i % 4]), n('pit', 'north', 20 + i), n('crack')]); assert.equal(notes.length, 8); assert.ok(notes.some(k => k.kind === 'crack'), 'warnings are kept');
  const say = (calls, more = []) => judgeBoth({ ...q, notes: more, calls }), seen = new Set();
  for (const A of [['road', true], ['road', false], ['home', true], ['home', null], ['turned', true], ['caught', false], ['buried', false]]) for (const B of [['road', true], ['road', true, 200], ['road', false, 200], ['home', true], ['turned', null], ['caught', false], ['buried', false]]) for (const w of [[], [n('crack'), n('snow', undefined)]]) {
    const first = call(...A), j = say(A[1] === false && A[0] !== 'road' ? [first] : [first, call(...B)], w); seen.add(j.title); assert.ok(j.title && j.text.length > 30); assert.doesNotMatch(j.title + j.text, /undefined|null|NaN/); if (B[1] === false || A[0] === 'caught') assert.equal(j.good, false); if (A[0] === 'buried') assert.equal(j.grim, true);
  }
  assert.ok(seen.size >= 10, [...seen].join()); assert.match(say([call('road', true), call('road', true, 200)], [n('crack')]).title, /had the clue/); assert.match(say([call('road', true), call('road', true)], [n('crack')]).title, /used what you saw/);
  const keep = { ...q, notes, calls: [call('home', null)] }; assert.deepEqual(parseTrip(JSON.stringify(keep), list), keep); for (const bad of ['', 'null', '{}', '[]', '{"days":["x","y"],"notes":[],"calls":[]}', JSON.stringify({ ...keep, days: ['2025-12-27', '2025-12-30'] }), JSON.stringify({ ...keep, calls: [{ how: 'flew' }] })]) assert.equal(parseTrip(bad, list), null);
  const days = json('snotel-791.json').days, nws = json('nws-stevens.json').days, D = d => read(days, d, 0, nws[d]); assert.match(carryText(D('2025-12-22'), D('2025-12-23'), [1, 0, 0, 0, 0, 0, 0, 0]), /wind has moved.*Monday/);
});
test('the two-day report: both days dated, warnings first, and saved lines checked', () => {
  const days = json('snotel-791.json').days, nws = json('nws-stevens.json').days, D = d => read(days, d, 0, nws[d]), line = id => json('lines.json').find(l => l.id === id), a = D('2025-12-22'), b = D('2025-12-23'), list = playable(days, '2027-02-01');
  const ts = [new RealTerrain(line('licht-s'), grid('licht-s'), a), new RealTerrain(line('skyline'), grid('skyline'), b, null, 0, leftover(a))], n = (kind, l) => ({ kind, line: l, x: 1, z: 2, aspect: 'east', ft: 5000 });
  const q = { ...startTrip('2025-12-22'), notes: [n('solid', 'licht-s'), n('hollow', 'skyline'), n('crack', 'licht-s')], calls: [{ line: 'licht-s', how: 'road', good: false, name: 'Considerable', title: 'Too close', hour: 0, way: [0, 22, 30, 300, 0, 900], up: [0, 900, 0, 6] }, { line: 'skyline', how: 'home', good: true, name: 'Considerable' }] };
  assert.deepEqual(parseTrip(JSON.stringify(q), list), q, 'lines survive a reload'); for (const bad of [{ way: [1, 2, 3] }, { way: 'x' }, { up: [1, null] }, { hour: 'late' }, { title: 7 }]) assert.equal(parseTrip(JSON.stringify({ ...q, calls: [{ ...q.calls[0], ...bad }] }), list), null);
  const w = tripText(q, judgeBoth(q), ts, id => line(id).name); assert.equal(w.date, 'Monday, December 22 and Tuesday, December 23, 2025'); assert.match(w.warn, /Game only. Not for trip planning.*not today.*nwac/); assert.equal(w.days[0].trail.length, 3); assert.equal(w.days[1].trail.length, 0); assert.equal(w.days[1].title, 'Stayed home'); assert.equal(w.days[1].how, '');
  assert.ok(w.notes[0].bad && w.notes[1].bad && !w.notes[2].bad, 'warnings come first'); assert.ok(w.notes.some(k => /^Cracks/.test(k.text))); assert.ok(w.notes.some(k => /^Skyline/.test(k.text)), 'notes from another run say so'); assert.doesNotMatch(JSON.stringify(w), /undefined|NaN/);
});
test('signs on the climb become notes that say which way the slope faced', () => {
  const nws = json('nws-stevens.json').days, d = read(json('snotel-791.json').days, '2025-12-26', 0, nws['2025-12-26']); let n = 0;
  for (const l of json('lines.json')) { const t = new RealTerrain(l, grid(l.id), d), a = analyseUp(t, suggest(t)), got = climbNotes(t, events(t, a), a.samples); for (const q of got) if (q.aspect) { n++; assert.match(noteText(q), /-facing snow near [\d,]+ ft/); assert.ok(q.ft > 2500 && q.ft < 7000); } }
  assert.ok(n >= 3, `${n} notes`);
});
test('the guided first day: offered once, teaches from the brief alone, and can be planned clean', () => {
  const days = json('snotel-791.json').days, nws = json('nws-stevens.json').days, obs = json('obs-stevens.json').days, lines = json('lines.json'), list = playable(days, '2027-02-01'), day = read(days, FIRST.day, 0, nws[FIRST.day], obs[FIRST.day]);
  const o = { seen: null, played: 0, lines, list }; assert.ok(offered(o)); for (const q of [{ seen: 'no' }, { seen: 'done' }, { played: 1 }, { list: [] }, { lines: [] }]) assert.ok(!offered({ ...o, ...q }));
  const { from, loaded } = sides(day); assert.equal(day.windBy, 'forecast', 'the wind is really in the brief'); assert.notEqual(from, loaded); assert.match(windSay(day, loaded), /^Yes/); assert.match(windSay(day, from), new RegExp(`^Other side.*${loaded}-facing`)); assert.doesNotMatch(windSay(day), new RegExp(`\\b${loaded}\\b`), 'the question does not give the answer');
  const t = new RealTerrain(lines.find(l => l.id === FIRST.line), grid(FIRST.line), day), q = example(t), s = spot(t, q.x, q.z); assert.ok(s.suspect && Math.abs(q.x) < 300 && q.z < 420, 'there is trouble to find near the top'); assert.match(findSay(day, s), /That's it/); assert.match(findSay(day, { ...s, suspect: false, slope: 12 }), /too gentle/); assert.match(findSay(day, { ...s, suspect: false, slope: 35, cover: 0, aspect: from }), /isn't loading/);
  const line = pts => analyse(t, [{ x: 0, z: 22 }, ...pts.map(([x, z]) => ({ x, z }))]); assert.match(drawSay(null), /Tap below/); assert.match(drawSay(line([[q.x, q.z]])), /suspect. Undo/);
  const clean = line([[-60, 120], [-90, 500], [-90, 900], [-40, t.length]]); assert.ok(clean.complete && clean.suspect <= LITTLE, `${clean.suspect} m suspect`); assert.match(drawSay(clean), /That is a plan/);
  assert.ok(callSay('buried', false).grim && callSay('caught', false).grim && !callSay('road', false).grim); assert.notEqual(callSay('road', true).text, callSay('road', false).text); for (const w of [windSay(day), findSay(day), callSay('road', true).text]) assert.doesNotMatch(w, /undefined|NaN/);
});
test("today's day: same for everyone, steady as days are added, first try counts, and sharing gives nothing away", () => {
  const list = playable(json('snotel-791.json').days, '2027-02-01'), lines = json('lines.json').map(l => l.id), dates = Array.from({ length: 200 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)), all = dates.map(d => pickDaily(d, list, lines));
  assert.deepEqual(all[3], pickDaily(dates[3], [...list].reverse(), [...lines].reverse())); assert.equal(new Set(all.map(q => q.line)).size, lines.length, 'every run comes up'); assert.ok(new Set(all.map(q => q.day)).size > 60); assert.ok(dates.filter((d, i) => pickDaily(d, list.slice(5), lines).day !== all[i].day).length < 25, 'a few more days hardly move it'); assert.equal(pickDaily('2027-01-01', [], lines), null);
  const good = { how: 'home', good: true, title: 'Right call' }, bad = { how: 'road', good: false, title: 'Too close' }, meh = { how: 'home', good: null, title: 'It would have gone' }, grim = { how: 'buried', good: false, title: 'The slope decided' }; let q = {}; for (const [d, e] of [['2027-01-01', bad], ['2027-01-02', good], ['2027-01-03', meh], ['2027-01-04', good]]) q = mark(q, d, e);
  assert.equal(streak(q, '2027-01-04'), 2); assert.equal(streak(q, '2027-01-05'), 2, 'not broken until a day is missed'); assert.equal(streak(q, '2027-01-06'), 0); assert.equal(mark(q, '2027-01-04', bad), q, 'only the first try counts'); assert.equal(streak(mark(q, '2027-01-05', bad), '2027-01-05'), 0);
  assert.match(dailySay({}, '2027-01-04'), /first try counts/); assert.match(dailySay(q, '2027-01-04'), /Right call.*2 good calls in a row.*tomorrow/); const s = shareSay(q, '2027-01-04'); assert.match(s, /Jan 4: good call. 2 good calls in a row/); assert.doesNotMatch(s, /home|ski|danger|high|moderate|low/i); assert.equal(shareSay(mark({}, '2027-01-04', grim), '2027-01-04'), '', 'a grim day is not something to show off');
  assert.deepEqual(parseDaily(JSON.stringify(q)), q); for (const x of [null, '', '[]', '7', '{"x":1}', '{"2027-01-01":{"how":"flew","good":true,"title":"x"}}']) assert.deepEqual(parseDaily(x), {}); for (let i = 0; i < 90; i++) q = mark(q, new Date(Date.UTC(2028, 0, 1 + i)).toISOString().slice(0, 10), good); assert.equal(Object.keys(q).length, 60);
});
test('Robin has an opinion: some days, sometimes right, and only the map tells you which', () => {
  const days = json('snotel-791.json').days, nws = json('nws-stevens.json').days, list = playable(days, '2026-12-27').filter((_, i) => i % 47 === 0), seen = { worse: 0, fine: 0, worry: 0, none: 0 }, pulls = { true: new Set(), false: new Set() }; let sample = null;
  for (const l of json('lines.json')) for (const d of list) {
    const t = new RealTerrain(l, grid(l.id), read(days, d, 0, nws[d])), straight = [{ x: 0, z: 22 }, { x: 0, z: t.length }], clean = route(t, 'clean'), o = opinion(t, clean), all = opinion(t, clean, { always: true });
    assert.deepEqual(opinion(t, clean), o, 'the same answer every time'); if (!o) seen.none++;
    for (const q of [all, opinion(t, straight, { last: true })]) { if (!q) continue;
      const pts = [{ x: 0, z: 22 }]; for (const p of q.line.slice(1)) assert.ok(addPoint(pts, p.x, p.z, t), 'a line you could have drawn yourself'); assert.ok(analyse(t, q.line).complete); assert.equal(q.worse, exposure(t, q.line).metres - q.mine >= GAP);
      if (q.pull === 'worry') { seen.worry++; assert.ok(q.mine >= WORRY && q.mine - q.theirs >= GAP, 'a worry always has something behind it'); } else { seen[q.worse ? 'worse' : 'fine']++; pulls[q.worse].add(q.pull); } sample ||= [t, q];
      assert.match(talkText(t, q), /\d+°, facing \w+.*wind is from the/); assert.doesNotMatch(talkText(t, q), /undefined|NaN|suspect|loaded/, 'talking gives facts, not the answer');
    }
  }
  assert.ok(seen.worse > 8 && seen.fine > 8 && seen.worry > 3 && seen.none > 8, JSON.stringify(seen)); assert.ok([...pulls.true].filter(p => pulls.false.has(p)).length >= 3, 'the same words go with good lines and bad ones');
  const o = (pull, mine, theirs) => ({ pull, mine, theirs, worse: theirs - mine >= GAP }), titles = new Set();
  for (const q of [o('tracks', 0, 200), o('last', 0, 0), o('worry', 200, 0), o('known', 80, 0)]) for (const yes of [true, false]) for (const talked of [true, false]) { for (const how of ['road', 'turned', 'buried']) { const w = callText(q, { yes, talked, how }); titles.add(w.title); assert.doesNotMatch(w.title + w.text, /undefined|NaN|null/); assert.equal(!!w.grim, how === 'buried'); } for (const how of ['home', 'caught']) assert.equal(callText(q, { yes, talked, how }), null); assert.ok(logText({ yes, talked }).length < 90); }
  const g = (q, yes, talked) => callText(q, { yes, talked, how: 'road' }).good; assert.equal(g(o('tracks', 0, 200), true, false), false); assert.equal(g(o('tracks', 0, 200), false, false), true); assert.equal(g(o('worry', 200, 0), true, false), true); assert.equal(g(o('worry', 200, 0), false, true), false); assert.equal(g(o('last', 0, 0), true, true), true); assert.equal(g(o('last', 0, 0), true, false), null);
  assert.ok(titles.size >= 10 && sample && PULLS.worry); assert.match(callText(o('known', 80, 0), { yes: false, talked: false, how: 'road' }).text, /260 ft less/);
});
test('plan B: the last look uses what the climb showed, and judges using it, not luck', () => {
  const crack = { cross: true, sign: 2 }, hollow = { cross: true, sign: 1 }, solid = { cross: true, sign: 0 }, snow = { sign: 1 }, calm = { sign: 0 };
  assert.equal(signs([solid, calm]).length, 0); assert.match(topText([solid]), /not a promise/); assert.match(topText([crack, hollow, snow]), /cracks shot out.*, and it snowed harder/); assert.match(topText([hollow]), /sounded hollow\. Does/); assert.match(topText([snow]), /way up it snowed/);
  const g = (a, b, saw, pick, how = 'road') => planText({ a, b, saw, pick }, how); assert.equal(g(300, 0, true, 'a').good, false); assert.equal(g(300, 0, true, 'b').good, true); assert.equal(g(0, 0, false, 'a').good, true); assert.equal(g(0, 0, true, 'a').good, null); assert.equal(g(0, 300, false, 'b').good, false, 'a wilder backup is no backup'); assert.equal(g(300, 0, true, 'down', 'turned').good, true); assert.equal(g(300, 0, false, 'down', 'turned').good, null);
  for (const a of [0, 300]) for (const b of [0, 300]) for (const saw of [true, false]) for (const pick of ['a', 'b', 'down']) { const w = g(a, b, saw, pick); assert.ok(w.title && w.text.length > 40); assert.doesNotMatch(w.title + w.text, /undefined|NaN|null/); for (const how of ['caught', 'buried']) assert.equal(g(a, b, saw, pick, how), null); }
  const nws = json('nws-stevens.json').days, l = json('lines.json').find(q => q.id === 'licht-s'), t = new RealTerrain(l, grid(l.id), read(json('snotel-791.json').days, '2025-12-26', 0, nws['2025-12-26'])), w = weighUp(t, route(t, 'steep'), route(t, 'clean')); assert.ok(w.a > w.b);
});
// Searches by what the screen shows and nothing else: zigzags, follows the arrow, turns when the number climbs. A careful one also crosses for the lowest number before probing.
function search(seed, level, careful = true, side = 'down') {
  const s = new Search(seed, level), said = new Set(); let leg = 1, cool = 0, ax = null, n = 0, back = false, i = 0;
  while (s.phase !== 'done' && s.time < 1500) {
    let mv = null; said.add(hint(s));
    if (s.phase === 'signal') { if (s.x > s.field.w - 14) leg = -1; if (s.x < 14) leg = 1; mv = level === 'full' ? [leg, 0.55] : [0, 1]; }
    else if (s.phase === 'coarse') { cool -= 1 / 60; let a = s.arrow ?? s.face; if ((s.trend > 0 || s.read == null) && cool <= 0) { a = s.face + Math.PI; cool = 1.6; s.past = []; } mv = [Math.cos(a), Math.sin(a)]; }
    else if (s.phase === 'fine') {
      if (!careful) s.probe(); else { ax ??= s.face; if (!back) { mv = [Math.cos(ax), Math.sin(ax)]; back = s.trend > 0 || s.read == null; } else { mv = [s.low.x - s.x, s.low.y - s.y]; if (Math.hypot(...mv) < 0.03) { back = false; ax += Math.PI / 2; s.trend = 0; s.past = []; if (++n >= 6) s.probe(); } } }
    } else if (s.phase === 'probe') s.probe(); else if (!s.side) s.start(side); else if (i++ % 27 === 0) s.scoop();
    s.update(1 / 60, mv);
  }
  return [s, said];
}
test('beacon practice: the hints lead to the bag, care beats rushing, and it is never a person', () => {
  const start = { phase: 'signal', path: [] }; assert.doesNotMatch(hint(start, true), /arrow keys/, 'a phone has none'); assert.match(hint(start), /arrow keys/);
  const mid = a => [...a].sort((p, q) => p - q)[a.length >> 1], words = new Set();
  for (const level of Object.keys(FIELDS)) {
    const fast = [], rash = [];
    for (let k = 1; k <= 40; k++) {
      const [s, said] = search(k * 977, level), f = s.field; assert.equal(s.phase, 'done', `${level} ${k}: stuck at ${s.phase}`); for (const w of said) words.add(w); fast.push(s.time); assert.ok(s.time < 150 && s.holes.length < 26);
      assert.ok(s.bag.x > 4 && s.bag.x < f.w - 4 && s.bag.y > f.from - 1 && s.bag.y < f.l - 3); assert.ok(signal(s.bag, f.w / 2, 1).read > RANGE, 'silent at the start'); const r = beaconResult(s); assert.deepEqual(r.splits.map(q => q[0]), PHASES); assert.ok(r.splits.every(q => q[1] >= 0) && Math.abs(r.splits.reduce((a, q) => a + q[1], 0) - r.total) < 1e-6); words.add(r.tip);
      if (k < 9) rash.push(search(k * 977, level, false)[0].time);
    }
    assert.ok(mid(rash) > mid(fast) * 2, `${level}: careful ${mid(fast)}, rushed ${mid(rash)}`);
  }
  assert.equal(search(77, 'full')[0].time, search(77, 'full')[0].time, 'the same field twice'); const [d, a, u] = ['down', 'at', 'up'].map(q => search(77, 'full', true, q)[0]); assert.ok(d.need < a.need && a.need < u.need, 'digging in from downhill is quickest'); for (const s of [a, u]) words.add(beaconResult(s).tip); assert.match(beaconResult(u).tip, /uphill/);
  for (const w of words) assert.doesNotMatch(w, /undefined|NaN|victim|body|person|friend|buried/i); assert.ok(words.size > 8);
  const holes = Array.from({ length: 49 }, (_, i) => spiral(i)); assert.deepEqual(holes[0], [0, 0]); assert.equal(new Set(holes.map(String)).size, 49); for (let i = 1; i < 49; i++) assert.ok(Math.abs(Math.hypot(holes[i][0] - holes[i - 1][0], holes[i][1] - holes[i - 1][1]) - GRID) < 1e-9); assert.ok(holes.every(q => Math.max(...q.map(Math.abs)) <= 3 * GRID + 1e-9), 'no gaps in the spiral');
  const s = new Search(5); assert.equal(s.probe(), false, 'nothing to probe before the fine search'); assert.equal(s.scoop(), false); assert.ok(NEAR === 3);
  assert.deepEqual(parseBeacon('{"small":41.2,"full":"9","x":3}'), { small: 41.2 }); for (const x of [null, '', '7', '[]', '{"small":-1}']) assert.deepEqual(parseBeacon(x), {});
  const page = readFileSync(new URL('../beacon/index.html', import.meta.url), 'utf8'); assert.match(page, /not rescue training/); assert.match(page, /nwac\.us\/avalanche-education/); assert.match(page, /Not for trip planning/); assert.doesNotMatch(page, /lump/i, 'no Lump here');
});
test('calling the danger: what moved the estimate is in the brief, quiet days are judged gently, and the first call counts', () => {
  const days = json('snotel-791.json').days, nws = json('nws-stevens.json').days, obs = json('obs-stevens.json').days, seen = new Set(); let quiet = 0;
  for (const d of playable(days, '2026-12-01')) {
    const b = read(days, d, 0, nws[d], obs[d]), g = b.danger; assert.ok(g.span[0] <= g.level && g.level <= g.span[1] && g.span[1] - g.span[0] <= 1 && g.level <= 4); assert.equal(step(g.level, g), 0); if (g.span[0] < g.span[1]) { quiet++; assert.equal(step(g.span[0], g), 0); assert.equal(step(g.span[1], g), 0); }
    if (g.level >= 3) assert.ok(g.why.length, `${d} says why`); g.why.forEach(k => seen.add(k)); const t = whyText(b); assert.ok(t.endsWith('.') && !/undefined|NaN|null/.test(t), t);
    const late = { ...days }; delete late[shift(d, 1)]; assert.deepEqual(read(late, d, 0, nws[d], obs[d]).danger, g, 'nothing from after that morning');
    const s = callSaid(b, record(b, 1, [0])); assert.match(s.text, /The game's estimate/); assert.ok(!/undefined|NaN/.test(s.title + s.text + s.side));
  }
  assert.ok(quiet > 20 && seen.has('water') && seen.has('blown') && seen.has('due'));
  assert.equal(side([1], 225), 'yes'); assert.equal(side([0, 4], 225), 'near'); assert.equal(side([5], 225), 'no');
  const r = { l: 2, g: 3, d: -1, s: 'yes' }; let q = addCall({}, '2026-01-02', r); assert.equal(addCall(q, '2026-01-02', { ...r, l: 3, d: 0 }), q, 'only the first call counts'); q = addCall(q, '2025-01-01', 0); assert.equal(addCall(q, '2025-01-01', r), q, 'an answer you looked at cannot be called');
  assert.deepEqual(parseCalls(JSON.stringify(q)), q); for (const x of [null, '', '[]', '7', '{"x":1}', '{"2026-01-02":{"l":9,"g":3,"d":0,"s":"yes"}}', '{"2026-01-02":{"l":2,"g":3,"d":"<b>","s":"yes"}}']) assert.deepEqual(parseCalls(x), {}); assert.deepEqual(mergeCalls(q, { '2026-01-02': 0, '2024-12-12': r }), { ...q, '2024-12-12': r });
  const all = Object.fromEntries([-1, -1, 0, 0, 1, -1].map((d, i) => [`2026-01-0${i + 1}`, { ...r, d }])), t = tallyCalls(all); assert.deepEqual([t.n, t.same, t.low, t.high, t.side], [6, 2, 3, 1, 6]); assert.match(tallyText(t), /lean low/); assert.doesNotMatch(tallyText(tallyCalls({ a: r })), /lean/); assert.equal(tallyText(tallyCalls({ a: 0 })), ''); assert.equal(strip(t.steps).match(/<circle/g).length, 6);
});
test('the season picture: good calls first, no points, always marked as a game, and a strange log cannot break it', () => {
  const e = (day, line, how, good) => ({ day, line, how, good, title: 'x' }), runs = json('map/runs.json').runs, log = [e('2025-01-04', 'skyline', 'road', true), e('2025-12-26', 'skyline', 'road', false), e('2025-12-27', 'yodelin', 'turned', true), e('2026-04-02', 'yodelin', 'home', null)];
  const q = seasonText([...log, null, { day: 'x' }, e('2025-01-04', 'skyline', 'flew', true), e('2025-99-99', 'skyline', 'road', true)], { runs, nameOf: id => id.toUpperCase(), goals: [2, 6], calls: { n: 1, same: 1, low: 0, high: 0 } });
  assert.deepEqual([q.n, q.good, q.head, q.grim], [4, 2, 'good calls', false]); assert.match(q.of, /out of 4 days. 1 to learn from/); assert.deepEqual(q.tiles.map(t => t[0]), [2, 1, 1]); assert.deepEqual(q.months.map(m => m.name), ['Dec', 'Jan', 'Apr'], 'in the order a winter goes'); assert.deepEqual(q.months[0], { name: 'Dec', good: 1, fine: 0, learn: 1 });
  assert.match(q.under, /Past days, Jan 2025 to Apr 2026/); assert.equal(q.back, 'You turned around or stayed home on 2 days. 1 turned out dangerous.'); assert.deepEqual(q.top, [['SKYLINE', 2]], 'only runs that were skied'); assert.match(q.warn, /Game only. Not for trip planning/); assert.doesNotMatch(JSON.stringify(q), /points|vertical|score/i); assert.equal(q.notes.length, 2);
  const f = faced(log, runs); assert.ok(Math.abs(f.reduce((a, b) => a + b, 0) - 1) < 1e-9); assert.equal(faced([log[3]], runs), null); assert.equal(faced([e('2025-01-04', 'gone', 'road', true)], runs), null);
  const g = seasonText([...log, e('2026-01-02', 'skyline', 'buried', false)], { runs }); assert.ok(g.grim); assert.deepEqual(g.tiles[3], [1, 'Caught or buried']); for (const x of [null, {}, [], [7]]) assert.equal(seasonText(x), null); assert.equal(cleanLog('no').length, 0); assert.deepEqual(months([]), []);
});
test('the ten days before: only what was on record that morning, and the days that matter are there in the numbers', () => {
  const D = JSON.parse(readFileSync(new URL('../data/snotel-791.json', import.meta.url))).days, seen = new Set();
  for (const day of playable(D, '2026-12-27')) {
    const early = Object.fromEntries(Object.entries(D).filter(([d]) => d <= day).map(([d, v]) => [d, d === day ? { SNWD: v.SNWD, PREC: v.PREC } : v])), list = tenDays(D, day), notes = daysThatMatter(list); assert.deepEqual(tenDays(early, day), list, day + ' uses nothing from after midnight');
    assert.equal(list.length, 10); assert.equal(list[9].date, shift(day, -1)); if (read(D, day).rain) assert.ok(list[9].rain > 0, day + ' agrees with the brief about rain');
    const svg = chart(list, notes); assert.doesNotMatch(svg + notes.map(n => n.when + n.head + n.text).join() + headline(notes) + list.map(dayText).join(), /undefined|NaN|null|Infinity|safe/); assert.equal(new Set(notes.map(n => n.kind)).size, notes.length); for (const n of notes) { seen.add(n.kind); assert.ok(n.a <= n.b && n.b < 10); }
  }
  assert.deepEqual([...seen].sort(), ['cold', 'crust', 'dump', 'wet']); assert.match(GUESS, /guess/); assert.match(QUIET, /can still be/);
  const flat = { SNWD: 40, PREC: 10, TMAX: 34, TMIN: 28, TAVG: 31 }, days = f => Object.fromEntries(Array.from({ length: 11 }, (_, i) => [shift('2026-01-01', i), { ...flat, ...f(i) }])), kinds = f => daysThatMatter(tenDays(days(f), '2026-01-11')).map(n => n.kind);
  assert.deepEqual(kinds(() => ({})), []); assert.deepEqual(kinds(i => ({ PREC: i > 3 ? 11 : 10, ...(i === 3 && { TMAX: 40, TMIN: 33, TAVG: 36 }) })), ['crust']); assert.deepEqual(kinds(i => ({ SNWD: 1, PREC: i > 3 ? 11 : 10, ...(i === 3 && { TMAX: 40, TMIN: 33, TAVG: 36 }) })), [], 'no crust on bare ground');
  assert.deepEqual(kinds(i => (i > 2 && i < 8 ? { TMAX: 20, TMIN: 8, TAVG: 14 } : {})), ['cold']); assert.deepEqual(kinds(i => ({ SNWD: i > 5 ? 54 : 40 })), ['dump']); assert.doesNotMatch(chart(tenDays({}, '2026-01-11')), /NaN|Infinity|null/, 'missing readings leave gaps');
});
test('a morning sent to a friend: comes back whole, gives nothing away, and anything odd is refused', () => {
  const D = json('snotel-791.json').days, list = playable(D, '2026-12-27'), lines = JSON.parse(readFileSync(new URL('../data/lines.json', import.meta.url))).map(l => l.id), d = { day: '2025-12-26', line: lines[1], level: 3, p: mask([1, 2]), name: 'Zoë' }, code = seal(d);
  for (const line of lines) for (const day of [list[0], list[list.length - 1]]) { const q = { ...d, line, day }; assert.deepEqual(openDare(seal(q), lines, list), q); } assert.match(code, /^[\w-]+$/); assert.equal(openDare(seal({ ...d, name: undefined }), lines, list).name, ''); assert.equal(openDare(seal({ ...d, name: '<b>\u202eA very long name indeed' }), lines, list).name, 'bA very long name'.slice(0, 16));
  for (let i = 0; i < code.length; i++) { const c = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1), q = openDare(c, lines, list); assert.ok(q === null || i === code.length - 1, 'one changed letter'); assert.equal(openDare(code.slice(0, i), lines, list), null, 'cut short'); }
  for (const x of [null, undefined, 7, '', 'x', '%%', 'A'.repeat(5000), seal({ ...d, level: 5 }), seal({ ...d, level: 0 }), seal({ ...d, p: 0 }), seal({ ...d, p: 255 }), seal({ ...d, line: 'nowhere' }), seal({ ...d, day: '2026-12-20' }), seal({ ...d, day: '2025-07-01' })]) assert.equal(openDare(x, lines, list), null);
  assert.doesNotMatch(DARE, /20\d\d|high|low\b|moderate|considerable|north|south|east|west/i); const h = hello(d); assert.doesNotMatch(h.title + h.text, /considerable|NE/);
  const b = read(D, d.day), mine = l => record(b, l, [0]); for (const l of [1, 2, 3, 4]) for (const t of [1, 2, 3, 4]) { const v = duel(b, mine(l), { ...d, level: t }); assert.equal(v.cols.length, 3); assert.equal(v.title, l === t ? 'You both said the same' : `You called it ${['', 'one step', 'two steps', 'three steps'][Math.abs(l - t)]} ${l > t ? 'higher' : 'lower'} than Zoë`); assert.doesNotMatch(JSON.stringify(v), /undefined|NaN/); }
  const seen = duel(b, null, { ...d, name: '' }); assert.equal(seen.cols.length, 2); assert.match(seen.title, /Your friend's call/);
  const r = record(b, 2, [0, 4]); assert.deepEqual(parseCalls(JSON.stringify({ '2026-01-02': r })), { '2026-01-02': r }); assert.equal(parseCalls(JSON.stringify({ '2026-01-02': { ...r, p: 999 } }))['2026-01-02'].p, undefined);
});
test('the climb: the map and the 3D view walk the same one, kick turns wait, and choices end it the same way', () => {
  const days = json('snotel-791.json').days, nws = json('nws-stevens.json').days, obs = json('obs-stevens.json').days, day = '2025-12-26'; let caught = 0, taps = 0;
  for (const l of json('lines.json')) for (const straight of [false, true]) {
    const t = new RealTerrain(l, grid(l.id), read(days, day, 0, nws[day], obs[day]), trees(l.id)), up = () => analyseUp(t, straight ? [upStart(t), { x: 0, z: 6 }] : suggest(t)), quick = new Climb(t, up()), c = new Climb(t, up()), h = new Hiker(c); assert.deepEqual(c.ev, events(t, up()), 'the same signs');
    for (let i = 0; i < 9999 && !quick.over; i++) { quick.walk(0.7, 0, true); if (quick.ask) quick.answer(true); }
    let n = 0, turns = 0, was = 0; for (; n < 60 * 600 && !c.over; n++) { h.update(1 / 60); if (c.ask) { assert.equal(c.ask.at <= h.i, true); c.answer(true); } if (h.turning && !h.swing) turns++; if (h.turning && (!h.swing || h.swing.a >= 1 && h.swing.taps < 2)) h.tap(); assert.ok(h.i >= was && [h.p.x, h.p.y, h.p.z, h.heading, h.view].every(Number.isFinite) && Math.abs(h.p.x) <= t.half); was = h.i; }
    assert.equal(c.over, quick.over, l.id); assert.deepEqual(c.result.met, quick.result.met); assert.equal(c.result.walked.length, quick.result.walked.length); assert.equal(turns, c.over === 'top' ? c.turns.filter(k => k.tap).length : turns); assert.ok(turns <= MOST_TURNS); taps += turns; if (c.over === 'caught') caught++;
    if (c.ev.some(e => e.cross)) { const q = new Climb(t, up(), 2); for (let i = 0; i < 9999 && !(q.ask?.cross); i++) { q.walk(1, 1, true); if (q.ask && !q.ask.cross) q.answer(true); } assert.ok(q.lead === q.skiers[1] && q.skiers[0].i === 0); q.answer(false); assert.equal(q.over, 'turned'); assert.ok(q.result.walked.length < q.S.length); q.walk(50); assert.equal(q.over, 'turned'); }
  }
  assert.ok(caught && taps > 10);
});
test('changing over: only a real mistake is a fumble, and its minutes move the clock and nothing else', () => {
  const orders = a => (a.length < 2 ? [a] : a.flatMap((x, i) => orders([...a.slice(0, i), ...a.slice(i + 1)]).map(r => [x, ...r]))), clean = (w, l) => orders(l).filter(o => { const c = new Change(w); o.forEach(k => c.press(k)); return !c.slips; }).map(o => o.join());
  assert.deepEqual(clean('car', ['skins', 'walk', 'free']), ['skins,walk,free', 'walk,skins,free']); assert.equal(clean('top', ['off', 'pack', 'ski', 'lock']).length, 5); 
  for (const w of ['car', 'top']) for (let seed = 0; seed < 20; seed++) { const c = new Change(w, seed); assert.equal(new Set(c.tiles.map(q => q.id)).size, c.todo.length + 1); for (let i = 0; i < 99 && !c.finished; i++) for (const q of c.tiles) { const a = c.press(q.id); if (a) assert.doesNotMatch(a.text + c.said + picture(c), /undefined|NaN/); } assert.ok(c.finished && c.slips); const m = c.minutes; assert.equal(c.press(c.tiles[0].id), null); assert.equal(c.minutes, m); }
  const days = json('snotel-791.json').days, nws = json('nws-stevens.json').days, obs = json('obs-stevens.json').days, l = json('lines.json')[0], make = (day, hour) => new RealTerrain(l, grid(l.id), read(days, day, 0, nws[day], obs[day]), trees(l.id), hour), corn = playable(days, '2026-12-27').find(d => make(d, 0).corn);
  for (const [day, hour] of [['2025-12-26', 0], [corn, 10]]) { const t = make(day, hour), up = analyseUp(t, suggest(t)), c = new Climb(t, up), start = c.dropAt, ev = JSON.stringify(c.ev); if (hour) assert.ok(Math.abs(start - 10) < 1e-9, 'the usual time gets you there on the hour you chose'); assert.equal(c.late, 0); c.changed('car', 14, 2); c.changed('top', 8); assert.equal(c.late, 4); assert.ok(Math.abs(c.dropAt - start - 4 / 60) < 1e-9); assert.equal(JSON.stringify(c.ev), ev); assert.equal(c.result.slips, 2); }
});

test('a run keeps the light it was skied in, and links from before still open', () => {
  const base = { score: 10, how: 'road', time: 10, look: STOCK, plan: [], ev: [], rec: recText({ bytes: () => new Uint8Array(40).fill(128) }) }, a = pack({ ...base, lit: 16.734 }), run = unpack(a);
  assert.equal(a[0], '3'); assert.equal(run.lit, 16.73); assert.equal(run.hour, undefined, 'the light never touches the snow'); const old = unpack(pack(base)); assert.equal(pack(base)[0], '1'); assert.equal(old.lit, undefined);
  const both = pack({ ...base, hour: 10, lit: 16 }); assert.equal(both[0], '2'); assert.equal(unpack(both).lit, undefined);
  const odd = l => '3.' + btoa(JSON.stringify({ s: 1, h: 0, t: 1, l })).replace(/=+$/, '') + '.' + a.split('.')[2]; for (const l of [undefined, null, -5, 0, 9999, 'x', [], {}]) assert.equal(unpack(odd(l)), null); assert.equal(unpack(odd(1200)).lit, 12);
});

test('leave word: the note says what the plan says, and the end of the day holds you to it', () => {
  const load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days;
  for (const l of load('lines.json')) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, '2025-12-26'), bin(l.id + '.trees')), c = new Climb(t, analyseUp(t, suggest(t))), o = outing(c), pts = [{ x: 0, z: 22 }, { x: 0, z: t.length }], alt = [{ x: 0, z: 22 }, { x: 300, z: 400 }, { x: 300, z: t.length }], n = word.write(t, o, pts, alt, 1, 'Robin');
    assert.ok(n.leave < n.car && n.by === n.car + 1 && Math.abs(n.leave - 7.5) < 1e-6 && n.car >= o.car - 1e-6 && n.car - o.car < 0.09); const say = word.rows(n, t, 'December 26, 2025').flat().join(' '); assert.ok(!/NaN|undefined/.test(say) && say.includes(l.name) && say.includes('Plan B') && say.includes('Robin and me') && say.includes('7:30 AM')); assert.match(word.worry(n), /call 911/);
    assert.ok(word.fits(n, t, o, pts, alt) && !word.fits(n, t, o, alt, null) && !word.fits(n, t, { ...o, from: o.from + 1 }, pts, alt) && !word.fits(null, t, o, pts, alt)); for (const [h] of word.SLACKS) assert.ok(!/NaN|undefined/.test(word.slackSay(word.write(t, o, pts, null, h)).text));
    c.ev.forEach(e => { e.slides = false; }); while (!c.over) { c.walk(5, 0, true); if (c.ask) c.answer(true); } const up = { ...c.result, day: o, miles: l.walk }, on = pts.slice(0, 1).concat(Array.from({ length: 99 }, (_, i) => ({ x: 20, z: 22 + i * (t.length - 22) / 99 }))), b = on.map(p => ({ ...p, x: Math.min(300, p.z * 0.75) })), far = on.map(p => ({ ...p, x: -400 }));
    const back = word.backAt(up, 'road'); assert.equal(back.stops, up.met.length * word.STOP); assert.ok(word.backAt(up, 'road', 6).hour > back.hour);
    const good = word.wordCard(n, 'road', back, on); assert.ok(good.good && /the line in the note/.test(good.text)); assert.match(word.wordCard(n, 'road', back, b).text, /plan B/); assert.equal(word.wordCard({ ...n, alt: [] }, 'road', back, far).title, 'The note had the wrong line');
    const none = word.write(t, o, pts, null, 0); assert.equal(word.wordCard(none, 'road', { stops: 0, hour: none.car }, on).good, true, 'on time is on time'); assert.equal(word.wordCard(none, 'road', { stops: 10, hour: none.car + 1 / 6 }, on).title, 'Someone is worried');
    const half = new Climb(t, analyseUp(t, suggest(t))); half.ev = []; half.walk(half.last / 2, 0, true); half.back(); const h = word.backAt({ ...half.result, day: o, miles: l.walk }, 'turned'); assert.ok(h.hour < o.car + 0.09 && h.hour > half.hour); assert.ok(word.wordCard(n, 'turned', h).good);
    for (const how of ['caught', 'buried', 'home']) assert.equal(word.wordCard(n, how, back, on), null, 'nothing about the note then'); assert.equal(word.wordCard(null, 'road', back, on), null);
  }
});

test('the suggested track is direct, and a lucky low day is not called a careful plan', () => {
  const load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days;
  // Lengths in metres. With costs rounded to 32 bits these came out at 2078, 3355 and 3098, wandering for no reason
  for (const [id, most] of [['skyline', 1800], ['yodelin-back', 2750], ['licht-s', 2650]]) { const t = new RealTerrain(load('lines.json').find(l => l.id === id), new Uint16Array(bin(id + '.u16')), read(days, '2025-12-26'), bin(id + '.trees')), up = analyseUp(t, suggest(t)); assert.ok(up.done && up.length < most, `${id} ${up.length | 0} m`); }
  const day = (level, name) => ({ reveal: { level, name } }); assert.doesNotMatch(verdict(day(1, 'Low'), 'road', 1463).text, /Only/); assert.match(verdict(day(1, 'Low'), 'road', 1463).text, /^You spent 4,800 ft/); assert.equal(verdict(day(1, 'Low'), 'road', 1463).good, true); assert.match(verdict(day(3, 'Considerable'), 'road', 100).text, /^Only 330 ft/);
});

test('a field note is set beside what the game really gave you, and never on a grim day', async () => {
  const fn = await import('../js/fieldnote.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, obs = load('obs-stevens.json').days;
  const l = load('lines.json').find(q => q.id === 'licht-s'), make = (d, hour = 0) => new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, d, 0, nws[d], obs[d]), bin(l.id + '.trees'), hour), t = make('2025-12-26');
  for (const [how, ok] of [['road', true], ['turned', true], ['home', false], ['caught', false], ['buried', false]]) assert.equal(fn.offered(t, how), ok); assert.equal(fn.offered(new Terrain(5), 'road'), false);
  assert.deepEqual(fn.tick(['crack'], 'none'), ['none']); assert.deepEqual(fn.tick(['none'], 'crack'), ['crack']); assert.deepEqual(fn.tick(['crack'], 'crack'), []);
  const samples = Array.from({ length: 30 }, (_, i) => ({ x: 0, z: 800 - i * 20, overload: i / 30 })), met = [{ at: 2, end: 9, cross: true, sign: 2 }, { at: 12, end: 18, cross: true, sign: 0 }, { at: 20, end: 26, cross: true, sign: 1 }, { at: 5, sign: 0 }], felt = [{ kind: 'whumpf', line: l.id, x: 0, z: 90, aspect: 'south', ft: 5000 }, { kind: 'whumpf', line: l.id, x: 9, z: 90, aspect: 'east', ft: 5000 }];
  const got = fn.truth(t, { met, samples, felt }), side = Math.round(((got.windFrom + 180) % 360) / 45) % 8; assert.deepEqual(got.signs.map(s => s.kind), ['crack', 'hollow', 'whumpf'], 'solid snow and snow as forecast are not signs, and a repeat counts once');
  const full = { signs: ['whumpf', 'crack', 'hollow'], snow: got.snow, side, sure: 'sure' }; assert.ok(fn.ready(full) && !fn.ready({ ...full, side: null }) && !fn.ready({ ...full, signs: [] })); const a = fn.compare(got, full); assert.equal(a.good, true); assert.match(a.log, /^3 of 3 signs caught, right/);
  const b = fn.compare(got, { ...full, signs: ['none'] }); assert.equal(b.good, false); assert.equal(b.rows.filter(r => r.mark === 'missed').length, 3); assert.match(b.text, /gap between sure and right/); assert.equal(fn.compare(got, { ...full, signs: [...full.signs, 'slide'] }).good, null); assert.equal(fn.compare(got, { ...full, side: (side + 4) % 8 }).good, false);
  const calm = { ...got, signs: [] }; assert.equal(fn.compare(calm, { ...full, signs: ['none'] }).good, true);
  for (const g of [got, calm, { ...got, old: (got.windFrom + 180) % 360 }]) for (const signs of [['none'], ['slide'], ['crack', 'snow'], full.signs]) for (const snow of Object.keys(fn.SNOW)) for (let s = 0; s < 8; s++) for (const sure of Object.keys(fn.SURE)) { const v = fn.compare(g, { signs, snow, side: s, sure }); assert.doesNotMatch(JSON.stringify(v), /undefined|NaN|\bsafe\b/); assert.ok(v.log.length < 80 && v.rows.length >= 3); }
  const kinds = new Set(); for (const d of playable(days, '2026-12-27')) kinds.add(fn.snowOf({ dayInfo: read(days, d, 0, nws[d], obs[d]), weather: weather(read(days, d, 0, nws[d], obs[d])) }, [])); assert.ok(kinds.size >= 4, [...kinds].join()); const c = playable(days, '2026-12-27').find(d => make(d).corn); assert.ok(['frozen', 'corn', 'wet'].includes(fn.snowOf(make(c, 12), samples)));
});

test('field notes add up to what you tend to miss, and a strange backup cannot break it', async () => {
  const { habits, keep, clean } = await import('../js/habits.js'), fn = await import('../js/fieldnote.js'), f = (had, wrote, side = 'both', sure = 'mostly', right = false) => ({ day: '2025-12-26', fn: { had, wrote, side, sure, right } });
  assert.equal(habits([]), null); assert.equal(habits([{ day: '2025-12-26', seen: 'old note' }]), null);
  const got = { signs: [{ kind: 'crack', text: '' }, { kind: 'hollow', text: '' }], snow: 'fresh', windFrom: 270, windBy: 'forecast', old: null, inches: 4 }, n = { signs: ['crack'], snow: 'fresh', side: 2, sure: 'sure' }; assert.deepEqual(keep(got, n, fn.compare(got, n)), { had: ['crack', 'hollow'], wrote: ['crack'], side: 'both', sure: 'sure', right: false });
  const one = habits([f(['hollow'], [])]); assert.ok(one.early); assert.match(one.tip, /2 more notes/); const h = habits([f(['hollow', 'crack'], ['crack']), f(['hollow'], []), f(['crack'], ['crack', 'slide'])]); assert.equal(h.signs[0].kind, 'hollow'); assert.deepEqual([h.had, h.got, h.extra], [4, 2, 1]); assert.match(h.tip, /hollow/); assert.match(h.text, /2 of the 4 signs/);
  assert.match(habits([f([], [], 'missed'), f([], [], 'missed'), f([], [])]).tip, /wind/); assert.match(habits([f([], [], 'both', 'sure'), f([], [], 'near', 'sure'), f([], [], 'both', 'sure', true)]).tip, /prove you wrong/); assert.match(habits([1, 2, 3].map(() => f(['crack'], ['crack'], 'both', 'sure', true))).tip, /Nothing stands out/);
  for (const bad of [null, 5, 'x', {}, { had: 'crack', wrote: [], side: 'both', sure: 'sure', right: true }, { had: [], wrote: [], side: 'up', sure: 'sure', right: true }, { had: [], wrote: [], side: 'both', sure: 'constructor', right: true }]) assert.equal(clean([{ fn: bad }, null]).length, 0); assert.deepEqual(clean([f(['crack', 'crack', '<b>'], ['nope'])])[0].had, ['crack']);
});

test('the wind leaves marks that match the brief, and never give the slab away or call a slope safe', async () => {
  const w = await import('../js/windsign.js'), { compass } = await import('../js/days.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, obs = load('obs-stevens.json').days, l = load('lines.json').find(q => q.id === 'licht-s');
  const make = (d, hour = 0, old = null) => new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, d, 0, nws[d], obs[d]), bin(l.id + '.trees'), hour, old), t = make('2025-12-26'), from = compass(t.dayInfo.windFrom), kinds = {};
  for (let x = -200; x <= 200; x += 23) for (let z = 60; z < t.length - 60; z += 31) {
    const q = w.read(t, x, z), f = w.facing(t, x, z); (kinds[q.kind] ||= new Set()).add(q.text); assert.ok(f >= -1 && f <= 1); if (q.kind === 'lee') assert.ok(t.lee(t.grad(x, z)) > 0, 'smooth snow is on the side the wind loads'); if (q.kind === 'scour') assert.equal(t.lee(t.grad(x, z)), 0); assert.doesNotMatch(q.text, /undefined|NaN|\bsafe\b|loaded/);
  }
  assert.deepEqual(Object.keys(kinds).sort(), ['drift', 'lee', 'ripple', 'scour', 'timber']); for (const [k, v] of Object.entries(kinds)) assert.equal(v.size, 1, `${k} says the same wherever the slab is`); for (const k of ['drift', 'lee', 'scour']) assert.ok([...kinds[k]][0].includes(from));
  const k = [...t.stand.tiles.values()].flat().find(q => w.open(t, q.x, q.z) > 0.9 && q.z > 100 && q.z < t.length - 100), to = (d, s = 1) => w.read(t, k.x + t.wind.x * d * s, k.z + t.wind.z * d * s).kind; assert.equal(to(1.5), 'drift', 'downwind of the trunk');
  const slab = t.patch; t.patch = () => 0; const quiet = w.read(t, 40, 900).text; t.patch = () => 1; assert.equal(w.read(t, 40, 900).text, quiet); t.patch = slab;
  const all = playable(days, '2026-12-27'), corn = all.find(d => make(d).corn), rain = all.find(d => read(days, d, 0, nws[d], obs[d]).rain); assert.equal(w.strength(make(corn, 12)), 0); assert.match(w.read(make(corn, 12), 0, 300).text, /Sun and frost/); assert.equal(w.strength(make(rain)), 0);
  assert.match(w.read(make('2025-12-26', 0, { day: '2025-12-25', windFrom: 90, k: 0.5 }), 0, 300).text, /latest wind/); assert.ok(w.strength(new Terrain(5)) > 0);
});

test('one run, one week: judged on what each morning showed, never on how it turned out', async () => {
  const wk = await import('../js/week.js'), { weighText } = await import('../js/runs.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, obs = load('obs-stevens.json').days, runs = load('map/runs.json').runs, all = playable(days, '2026-12-27'), memo = {}, day = d => memo[d] ||= read(days, d, 0, nws[d], obs[d]);
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, titles = new Set(); let dry = 0, n = 0;
  for (const run of Object.values(runs)) for (let k = 0; k < 25; k++) {
    const start = wk.deal(all, day, run, r), list = wk.days(start), b = list.map(day), f = b.map(q => wk.fit(q, run)); assert.ok(list.length === 7 && list.every(d => all.includes(d))); assert.ok(new Set(f).size > 1, 'the mornings differ'); n++; if (!f.includes('good')) dry++;
    for (const at of [null, 0, 1, 2, 3, 4, 5, 6]) {
      const v = wk.judge(b, run, at); titles.add(v.title); assert.doesNotMatch(v.title + v.text, /undefined|NaN|null/); if (at != null) assert.equal(v.good === true, f[at] === 'good' || f[at] === 'care' && !f.includes('good')); if (at != null && f[at] === 'no') assert.equal(v.good, false);
      assert.deepEqual(wk.judge(b.map(q => ({ ...q, reveal: { ...q.reveal, level: 5, name: 'Extreme', worse: true } })), run, at), v, 'how it turned out is never scored');
    }
    b.forEach((q, i) => { if (f[i] === 'good') assert.notEqual(weighText(q.danger, run, q.windFrom).fit, 'no'); });
  }
  assert.ok(dry > n * 0.05 && dry < n * 0.4, `${dry} of ${n} weeks with no good answer`); assert.ok(titles.size >= 8);
  const start = wk.deal(all, day, runs.skyline, r), now = { line: 'skyline', start, at: 3 }, ok = q => wk.parse(JSON.stringify(q), ['skyline'], all); assert.deepEqual(ok({ now, done: [1, 0, 7, 'x'] }), { now, done: [1, 0] }); for (const bad of [{ ...now, at: 7 }, { ...now, at: '1' }, { ...now, line: 'nope' }, { ...now, start: all.at(-1) }, { ...now, start: 5 }, 4, null]) assert.equal(ok({ now: bad }).now, null); assert.deepEqual(wk.parse('junk', [], []), { now: null, done: [] });
  assert.deepEqual(wk.finish({ now, done: [1] }, null), { now: null, done: [1, 0] }); assert.match(wk.tallyText([1, 0]), /1 of 2 weeks/);
});

test('which way did it blow: fair mornings, a spot with something to read, and the clue never names the wind', async () => {
  const w = await import('../js/whichway.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, obs = load('obs-stevens.json').days, lines = load('lines.json');
  const all = playable(days, '2026-12-27'), brief = d => read(days, d, 0, nws[d], obs[d]), day = d => { const b = brief(d), k = weather(b); return w.fair(b, k, !!dropTimes(b, k).corn) ? b : null; }, good = all.filter(day); assert.ok(good.length > 40);
  let n = 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647, from = {}; for (let i = 0; i < 80; i++) { const set = w.deal(all, day, lines.map(l => l.id), r); assert.equal(set.length, w.ROUNDS); assert.equal(new Set(set.map(q => q.day)).size, w.ROUNDS); assert.equal(new Set(set.map(q => q.line)).size, w.ROUNDS); for (const q of set) { const k = w.oct(day(q.day).windFrom); from[k] = (from[k] || 0) + 1; } }
  assert.ok(Object.values(from).every(v => v < 400 * 0.22), 'no direction comes up so often that guessing it pays'); assert.equal(w.deal([], day, ['a']), null);
  const clean = w.deal(all, day, ['a'], r, d => d !== good[0]); assert.equal(clean.length, w.ROUNDS);
  for (const [i, l] of lines.entries()) {
    const b = brief(good[i * 5 % good.length]), t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), b, bin(l.id + '.trees')), at = w.stand(t); assert.ok(at, `${l.id} has somewhere to stand`); assert.deepEqual(w.stand(t), at);
    const s = new w.Stander(t, at), into = Math.atan2(-t.wind.x, -t.wind.z); s.look.yaw = into - s.view; assert.ok(Math.abs((s.facing - b.windFrom + 540) % 360 - 180) < 0.01, 'facing into the wind reads as where it came from');
    s.look.yaw = 0; const f = s.facing; s.turn(0.3, 9); assert.ok(((f - s.facing) + 360) % 360 < 20 && s.look.tilt <= 0.5, 'turning left swings the compass back');
    const kinds = new Set(); for (let a = 0; a < 6.28; a += 0.2) for (let d = 2; d < 20; d += 1) { const c = w.clue(t, at.x + Math.sin(a) * d, at.z + Math.cos(a) * d); kinds.add(c.kind); assert.doesNotMatch(c.text, /north|south|east|west|undefined|\bsafe\b|loaded/i); } assert.ok(kinds.has('drift'), `${l.id}: a drift tail within reach`);
  }
  const b = { ...brief(good[0]), windFrom: 225, windBy: 'forecast', windMph: 20 }; const j = (a, s) => w.judge(b, a, s); assert.equal(j(225, 1).points, 2); assert.equal(j(250, 1).wind, 'yes'); assert.equal(j(280, 1).wind, 'near'); assert.equal(j(45, 5).title, 'Right line, wrong way'); assert.equal(j(45, 5).points, 0); assert.equal(j(225, 2).load, 'near'); assert.match(j(225, 5).text, /away from the wind/); assert.equal(w.judge({ ...b, windFrom: 5 }, 355, 4).points, 2);
  assert.match(w.sourceText(b), /southwest, up to 20 mph/); assert.doesNotMatch(w.rose(b, 200, 1) + w.strip(359) + w.strip(0), /NaN|undefined/);
  assert.equal(w.endSay(Array(5).fill(j(225, 1))).sum, 10); assert.equal(w.endSay(Array(5).fill(j(225, 1))).good, true); assert.match(w.endSay(Array(5).fill(j(45, 5))).text, /^0 points out of 10.*backwards/); assert.match(w.endSay([j(225, 2)]).text, /^1½/);
  assert.deepEqual(w.parse('[3,11,"x",7.5]'), [3, 7.5]); assert.deepEqual(w.parse('nope'), []); assert.match(w.tallyText([3, 7.5]), /Best of 2 sets: 7½/);
});

test('dig in the right place: judged on the map only, no digging under a loaded slope, and a match is never a promise', async () => {
  const S = await import('../js/standin.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, obs = load('obs-stevens.json').days, lines = load('lines.json');
  let asked = 0, found = 0; const grades = {};
  for (const id of ['skyline', 'licht-s', 'heather', 'mcc-n']) {
    const l = lines.find(q => q.id === id), d = '2025-12-26', t = new RealTerrain(l, new Uint16Array(bin(id + '.u16')), read(days, d, 0, nws[d], obs[d]), bin(id + '.trees'));
    for (let z = 200, k = 0; z < t.length - 200 && k < 3; z += 97) for (let x = -200; x <= 200; x += 41) {
      const want = spot(t, x, z); if (!want.suspect || !S.worth(want) || t.slopeOf(t.grad(x, z)) < 28) continue; k++; asked++; const own = S.match(t, want, x, z); for (const r of own.rows.slice(0, 3)) assert.equal(r.ok, 'yes', 'a slope is just like itself');
      const b = S.best(t, want); if (b?.grade === 'good') found++; if (b) { assert.ok(!b.stop); assert.ok(t.slopeOf(t.grad(b.x, b.z)) >= 28, 'steep enough that a quiet test means something'); } const patch = t.patch; t.patch = () => 0; const a = S.match(t, want, x + 60, z); t.patch = () => 1; assert.deepEqual(S.match(t, want, x + 60, z), a, 'the real slab changes nothing'); t.patch = patch;
      for (let i = 0; i < 60; i++) { const m = S.match(t, want, -300 + i * 37 % 600, 60 + i * 71 % (t.length - 120)); grades[m.stop ? 'stop' : m.grade] = 1; assert.equal(m.rows.length, 5); assert.doesNotMatch(m.text + m.rows.map(r => r.text), /undefined|NaN|\bsafe\b/); assert.equal(m.stop, m.rows[4].ok === 'no'); if (m.grade === 'good') assert.ok(!m.rows.slice(0, 4).some(r => r.ok === 'no')); } break;
    }
  }
  assert.ok(asked >= 8); assert.ok(found >= asked * 0.7, `a good spot for ${found} of ${asked}`); assert.deepEqual(Object.keys(grades).sort().filter(g => g !== 'good' && g !== 'fair'), ['poor', 'stop']); for (const grade of ['good', 'fair', 'poor']) assert.doesNotMatch(S.afterText({ grade }), /\bsafe\b|undefined/); assert.match(S.afterText({ grade: 'good' }), /can't speak/);
  const p = new Terrain(5), w = spot(p, 0, 400); assert.equal(S.match(p, w, 0, 400).rows[0].ok, 'yes', 'it works on the practice mountain too');
});

test('what is below you: trees, gullies, cliffs or open ground, read from the hill alone, and open never means safe', async () => {
  const B = await import('../js/below.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, obs = load('obs-stevens.json').days;
  // Made-up hills, one trap each. A 35 degree face that eases off at the bottom, 300 m wide
  const hill = (shape = () => 0, tree = () => false) => { const h = (x, z) => -Math.min(z, 200) * 0.7 - Math.max(0, z - 200) * 0.05 + shape(x, z), e = 1; return { half: 300, length: 600, azimuth: 90, real: true, height: h, grad: (x, z) => ({ x: (h(x + e, z) - h(x - e, z)) / 2 / e, z: (h(x, z + e) - h(x, z - e)) / 2 / e }), slopeOf: g => Math.atan(Math.hypot(g.x, g.z)) * 180 / Math.PI, lee: () => 1, tile: (i, j) => { const out = []; for (let x = i * 48; x < i * 48 + 48; x += 6) for (let z = j * 48; z < j * 48 + 48; z += 6) if (tree(x, z)) out.push({ x, z }); return out; } }; };
  const at = t => B.runout(t, 0, 60), line = [{ x: 0, z: 22 }, { x: 0, z: 590 }], plain = hill(), wood = hill(undefined, (x, z) => z > 120), drop = hill((x, z) => -Math.max(0, Math.min(12, z - 140)) * 2), dip = hill((x, z) => (z > 90 ? Math.min(30, Math.abs(x) * 0.5) : 0));
  assert.equal(at(plain).kind, 'open'); assert.ok(at(plain).z > 200, 'it runs to the bottom of the face'); assert.equal(at(wood).kind, 'trees'); assert.ok(at(wood).z > 120 && at(wood).z < 170); assert.equal(at(drop).kind, 'cliff'); assert.equal(at(dip).kind, 'gully');
  assert.equal(at(hill(undefined, (x, z) => z % 48 === 0 && x % 48 === 0)).kind, 'open', 'a tree here and there is not a forest');
  for (const [t, k] of [[plain, 'open'], [wood, 'trees'], [drop, 'cliff']]) { const a = B.below(t, line); assert.equal(a[0].kind, k); assert.doesNotMatch(B.belowText(a), /undefined|NaN/); const s = B.belowSaid(t, line, 'road'); assert.equal(s.traps > 0, k !== 'open'); for (const how of ['buried', 'caught', 'home', 'turned']) assert.equal(B.belowSaid(t, line, how), null, 'nothing about it when someone was hurt'); }
  assert.match(B.belowText(B.below(plain, line)), /could still catch and bury/); assert.match(B.belowSaid(plain, line, 'road').text, /can still bury/); assert.equal(B.belowText([]), ''); assert.equal(B.belowSaid({ ...plain, lee: () => 0, slopeOf: () => 10 }, line, 'road'), null);
  const f = (...k) => B.belowText(k.map(kind => ({ kind }))); assert.match(f('trees', 'cliff', 'trees', 'open'), /four suspect stretches, if they slid: one would carry you over a cliff, two into trees and one opens out\. Opening out still isn't safe/); assert.doesNotMatch(f('trees', 'trees'), /open/);
  const kinds = {}; for (const l of load('lines.json')) for (const d of ['2025-12-26', '2026-02-15']) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, d, 0, nws[d], obs[d]), bin(l.id + '.trees'));
    for (const x of [-120, 0, 120]) { const pts = [{ x: 0, z: 22 }, { x, z: t.length * 0.4 }, { x: 0, z: t.length }], a = B.below(t, pts); t.patch = () => 1; assert.deepEqual(B.below(t, pts), a, 'the real slab changes nothing'); delete t.patch; for (const q of a) { kinds[q.kind] = 1; assert.ok(q.kind in B.KINDS && q.path.length >= 1 && q.run <= 430 && q.path.every(p => Math.abs(p.x) <= t.half && p.z <= t.length)); } }
  }
  assert.deepEqual(Object.keys(kinds).sort(), ['cliff', 'gully', 'open', 'trees'], 'the real runs have all four'); assert.ok(B.below(new Terrain(1), [{ x: 0, z: 22 }, { x: -150, z: LENGTH * 0.4 }, { x: 0, z: LENGTH }]).length > 0, 'it works on the practice mountain too');
});

test('how steep is it: slopes you can see, measured fairly, and the end says which way you lean', async () => {
  const S = await import('../js/steep.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, lines = load('lines.json'); let n = 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  let asked = 0, got = 0, steep = 0, sets = 0; for (let i = 0; i < 300; i++) { const d = S.deal(lines.map(l => l.id), ['2025-12-26'], r), k = d.filter(q => q.want[0] >= 30).length; assert.equal(d.length, S.ROUNDS); assert.equal(new Set(d.map(q => q.line)).size, S.ROUNDS, 'five different runs'); steep += k; if (k < 5 && k > 0) sets++; } assert.ok(steep > 750 && steep < 1050 && sets > 285, 'some steep, some not'); assert.equal(S.deal([], ['x']), null); for (const [a, b] of S.BANDS) assert.ok(b < 28 || a > 31, 'never a coin toss');
  for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, '2025-12-26'), bin(l.id + '.trees'));
    for (const want of S.BANDS) for (const view of ['up', 'down', 'across']) {
      asked++; const q = S.find(t, want, view, r); if (!q) continue; got++; assert.ok(q.angle >= want[0] && q.angle <= want[1]); assert.ok(Math.abs(spot(t, q.x, q.z).slope - q.angle) <= 4, 'the map says the same'); assert.ok(S.clear(t, q.at, q), 'you can see it'); const dy = t.height(q.x, q.z) - t.height(q.at.x, q.at.z), far = Math.hypot(q.x - q.at.x, q.z - q.at.z); if (view === 'up') assert.ok(dy > 0); if (view === 'down') assert.ok(dy < 0); assert.ok(far > 12 && far < 35); const tip = S.aim(t, q); assert.ok(Math.abs(tip) < 0.75, `${tip}`);
    }
  }
  assert.ok(got > asked * 0.85, `found ${got} of ${asked}`);
  const j = (a, says, yes) => S.judge({ angle: a }, says, yes); assert.deepEqual([j(38, 38, true).points, j(38, 33, true).points, j(38, 25, false).points, j(22, 25, false).points, j(22, 40, true).points], [2, 1.5, 0, 2, 0]); assert.equal(j(38, 38, true).good, true); assert.equal(j(38, 37, false).good, false); assert.match(j(22, 34, true).text, /12° too steep/); assert.match(j(38, 38, true).text, /on the nose/);
  for (const a of [16, 24, 33, 42]) for (const g of [10, 24, 33, 55]) for (const y of [true, false]) { const v = j(a, g, y); assert.doesNotMatch(v.title + v.text, /\bsafe\b|undefined|NaN/); assert.doesNotMatch(S.wedge(a, g, BANDS.stock), /undefined|NaN/); if (a < 30) assert.match(v.text, /above/, 'always look up'); }
  const e = S.endSay([j(38, 44, true), j(22, 28, false), j(33, 39, true), j(16, 22, false), j(42, 48, true)]); assert.equal(e.lean, 6); assert.match(e.text, /6° too steep/); assert.match(S.endSay([j(38, 25, false)]).text, /too gentle.*One slope steep enough to slide got past you/); assert.match(S.leanText(0.4), /don't lean/);
  const kept = S.add(S.parse('[[8,3],[99,1],["x",2],null]'), e); assert.deepEqual(kept, [[8, 3], [e.sum, 6]]); assert.match(S.tallyText(kept), /Best of 2 sets: 8 out of 10\. Lately you lean 5° too steep/); assert.deepEqual(S.parse('{'), []); assert.equal(S.tallyText([]), '');
});

test('where would you stop: judged from the map alone, with a good answer on every slope', async () => {
  const S = await import('../js/stops.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, lines = load('lines.json'); let n = 11; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  const d = S.deal(lines.map(l => l.id), ['a', 'b', 'c', 'd', 'e', 'f'], r); assert.equal(new Set(d.map(q => q.line)).size, S.ROUNDS); assert.equal(new Set(d.map(q => q.day)).size, S.ROUNDS); assert.equal(S.deal([], ['x']), null);
  const got = new Set(), titles = new Set(); let side = 0, line = 0, any = 0, count = 0;
  for (const day of ['2025-12-26', '2025-02-24', '2025-01-21']) for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, day), bin(l.id + '.trees')), q = S.find(t, r); if (!q) continue; got.add(l.id);
    // The slab is not looked at: wipe it out, and every answer stays the same
    const load0 = t.load, at = [q.pts[4], q.good[0], { x: q.pts[0].x + 60, z: q.pts[0].z + 90 }], was = at.map(p => S.check(t, q, p.x, p.z)); t.load = () => 1; assert.deepEqual(at.map(p => S.check(t, q, p.x, p.z)), was); t.load = load0;
    assert.ok(q.pts[0].z < q.pts.at(-1).z && t.height(q.pts[0].x, q.pts[0].z) > t.height(q.pts.at(-1).x, q.pts.at(-1).z)); count++;
    for (const p of q.good.slice(0, 5)) { const v = S.judge(t, q, p.x, p.z); assert.equal(v.points, 2, v.title); assert.equal(v.better, null); side += v.points / Math.min(5, q.good.length); }
    const mid = q.pts[Math.floor(q.pts.length / 2)]; line += S.check(t, q, mid.x, mid.z).points; let sum = 0; for (let i = 0; i < 40; i++) { const v = S.judge(t, q, mid.x + (r() * 2 - 1) * 200, Math.max(5, mid.z + (r() * 2 - 1) * 200)); titles.add(v.title); sum += v.points / 40; assert.doesNotMatch(v.title + v.text + v.rows.map(k => k.text).join(), /\bsafe\b|undefined|NaN/); if (v.points < 2) assert.ok(v.better); if (v.hit || v.over) assert.equal(v.points, 0); } any += sum;
  }
  assert.ok(got.size >= 6 && count >= 14, `${[...got]} ${count}`); assert.ok(titles.size >= 5, [...titles].join()); assert.ok(line / count < 0.3 && any / count < 0.8 && Math.abs(side / count - 2) < 1e-9, `${line / count} ${any / count}`);
  // Starting on any run, on any morning, a slope turns up long before the game gives up. The next runs to try are ones the set hasn't used
  const list = playable(days, '2026-12-28'), ids = lines.map(l => l.id), sheets = Object.fromEntries(lines.map(l => [l.id, [new Uint16Array(bin(l.id + '.u16')), bin(l.id + '.trees')]])); let most = 0;
  for (let k = 0; k < 40; k++) { const set = [{ line: ids[k % ids.length], day: list[Math.floor(r() * list.length)] }]; let q = null, n = 0; for (; n < S.TRIES && !q; n++) { if (n) set[0] = S.swap(set, 0, n, ids, list, r); const { line, day } = set[0]; q = S.find(new RealTerrain(lines.find(l => l.id === line), sheets[line][0], read(days, day), sheets[line][1]), r); } assert.ok(q, `nothing from ${ids[k % ids.length]}`); most = Math.max(most, n); } assert.ok(most <= S.TRIES * 0.6, `${most}`);
  assert.equal(S.swap([{ line: 'b', day: 'x' }, { line: 'a', day: 'x' }], 1, 2, ['a', 'b', 'c'], ['y'], r).line, 'c'); assert.equal(S.swap([{ line: 'a', day: 'x' }], 0, 1, ['a', 'b'], ['y'], r).line, 'a');
  const v = (points, o = {}) => ({ points, bad: !points, hit: !points, over: false, sight: 'yes', close: 'yes', ...o }); assert.match(S.endSay([v(2), v(0), v(2), v(0), v(2)]).text, /^6 points out of 10.*reach you twice/); assert.equal(S.endSay(Array(5).fill(v(2))).good, true); assert.match(S.endSay([v(1.5, { sight: 'near' })]).text, /lost sight of your partner once/);
  assert.deepEqual(S.parse('[4,99,"x",7.5]'), [4, 7.5]); assert.deepEqual(S.parse('{'), []); assert.equal(S.tallyText([4, 7.5]), 'Best of 2 sets: 7½ out of 10.');
});

test('binoculars: every sign is really in view, comes from the morning alone, and nothing seen is never good news', async () => {
  const G = await import('../js/glass.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, obs = load('obs-stevens.json').days, lines = load('lines.json'), kinds = {}; let quiet = 0, hidden = 0;
  for (const l of lines) for (const day of ['2025-01-25', '2025-12-05', '2026-04-15', '2025-02-17', '2025-12-26', '2025-04-04']) {
    const b = read(days, day, 0, nws[day], obs[day]), t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), b, bin(l.id + '.trees')), o = G.look(t, 8.7); assert.equal(o.hidden, t.weather.flat > G.HID); if (o.hidden) { hidden++; assert.equal(o.list.length, 0); assert.match(G.endText(o, []).text, /forecast is all you have/); continue; } if (!o.list.length) quiet++;
    // Neither what the day did nor where the slab is may change what there is to see
    const u = new RealTerrain(l, t.grid, { ...b, reveal: null, danger: { level: 5 } }, bin(l.id + '.trees')); u.load = () => 1; assert.deepEqual(G.look(u, 8.7).list, o.list); assert.ok(o.from.z > t.length * 0.6); assert.equal(new Set(o.list.map(q => q.kind)).size, o.list.length);
    for (const q of o.list) { kinds[q.kind] = (kinds[q.kind] || 0) + 1; assert.ok(G.sees(t, o.from, q.x, q.z, 3), q.kind); assert.ok(q.z < o.from.z - 150); const s = G.signText(t, q); assert.doesNotMatch(s, /undefined|\bsafe\b/); if (q.kind === 'sun') assert.ok(G.lit(t, o.sun, q.x, q.z) > 0.2 && G.sunny(t, o, q.x, q.z)); if (q.kind === 'lip') assert.match(s, new RegExp(`The ${compass(b.windFrom)} wind`)); }
    assert.ok(o.list.length < 6); const e = G.endText(o, o.list); assert.equal(e.left, 0); assert.doesNotMatch(e.text + e.title + G.plain(t, 0, 200), /\bsafe\b|undefined/); if (o.list.length) assert.equal(G.endText(o, []).left, o.list.length); else assert.match(e.text, /not good news/);
  }
  assert.deepEqual(Object.keys(kinds).sort(), ['debris', 'lip', 'plume', 'sun', 'tracks'], JSON.stringify(kinds)); assert.ok(hidden > 0 && quiet < 12, `${quiet}`);
  assert.equal(G.lit(new RealTerrain(lines[0], new Uint16Array(bin(lines[0].id + '.u16')), read(days, '2025-12-26'), bin(lines[0].id + '.trees')), { x: 0, y: -0.1, z: 1, high: -5 }, 0, 100), 0, 'no sun before sunrise');
});
test('plan your stops: checked from the map alone, a better spot when there is one, and a partner who waits', async () => {
  const M = await import('../js/meet.js'), { route } = await import('../js/talk.js'), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, titles = new Set(); let asked = 0, found = 0;
  // Most runs have somewhere good to stop, and a face that is loaded all over rightly has none. Timber hides most of a stretch, so only the suspect ground on it has to be in view
  let some = 0; for (const l of lines) { const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, '2025-12-26', 0, nws['2025-12-26']), bin(l.id + '.trees')), line = [{ x: 0, z: 22 }, { x: 0, z: l.length }]; let good = 0, all = 0; for (let z = 100; z < l.length - 80; z += 40) for (let x = -75; x <= 75; x += 25) if (!M.refuse(line, [], x, z)) { all++; if (M.check(t, line, [{ x, z }], { x, z }, 'Robin').good) good++; } if (good) some++; assert.ok(good < all * 0.8, `${l.id} ${good} of ${all}`); } assert.ok(some >= lines.length * 0.7 && some < lines.length, `${some}`);
  for (const day of ['2025-12-26', '2025-02-24']) for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, day, 0, nws[day]), bin(l.id + '.trees')), line = route(t, 'clean'); if (!line) continue;
    for (const f of [0.3, 0.55, 0.8]) for (const dx of [-40, 40]) {
      const z = 22 + (t.length - 22) * f, i = line.findIndex(p => p.z >= z), a = line[i - 1], b = line[i], q = { x: a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z) + dx, z }; if (M.refuse(line, [], q.x, q.z)) continue;
      const v = M.check(t, line, [q], q, 'Robin'); titles.add(v.title); assert.equal(v.rows.length, 5); assert.equal(M.check(t, line, [q], q).rows.length, 4, 'nobody to watch when you are alone'); assert.doesNotMatch(v.title + v.text + v.rows.map(r => r.text), /\bsafe\b|undefined|NaN/); if (v.bad) assert.equal(v.good, false);
      // The slab is not looked at: wipe it out, and the answer stays the same
      const load0 = t.load; t.load = () => 1; assert.deepEqual(M.check(t, line, [q], q, 'Robin'), v); t.load = load0;
      if (v.good) continue; asked++; const g = M.better(t, line, [q], q, 'Robin'); if (!g) continue; found++; assert.equal(M.refuse(line, [], g.x, g.z), ''); const w = M.check(t, line, [g], g, 'Robin'); assert.ok(!w.bad && (w.good || v.bad), 'better means better');
    }
  }
  assert.ok(titles.size >= 5, [...titles].join()); assert.ok(found > asked * 0.6, `${found} of ${asked}`);
  const line = [{ x: 0, z: 22 }, { x: 0, z: 1000 }], s = (z, x = 30) => ({ x, z }); assert.match(M.refuse(line, [], 200, 500), /Too far/); assert.match(M.refuse(line, [], 0, 50), /top/); assert.match(M.refuse(line, [], 0, 980), /end/); assert.match(M.refuse(line, [s(500)], 0, 520), /Too close/); assert.match(M.refuse(line, [s(200), s(300), s(400), s(500)], 0, 700), /Four/); assert.equal(M.refuse(line, [s(500)], 0, 700), '');
  assert.deepEqual(M.fits(line, [s(700), s(300), s(500, 400)]).map(q => q.z), [300, 700], 'in order, and only the ones beside this line'); assert.deepEqual(M.fits(null, [s(300)]), []); assert.deepEqual(M.parse([{ x: 1, z: 2, e: 3 }, { x: 'a', z: 1 }, null]), [{ x: 1, z: 2 }]); assert.deepEqual(M.parse('x'), []);
  // The relay: held at the top, called down at the first stop, held again beside you, and never left waiting for good
  const go = () => { const sim = { p: { x: 0, z: 22 }, speed: 0, tumble: 0, over: false, nearest: 999, heading: 0, t: { height: () => 0 } }, pal = new Partner(sim), r = new M.Relay([s(300), s(700)]); r.start(pal); return { sim, pal, r, at: (z, speed = 0, x = 30) => { Object.assign(sim.p, { x, z }); sim.speed = speed; return r.step(sim, pal); } }; };
  let q = go(); assert.ok(q.pal.waiting && q.r.holding); assert.equal(q.at(300, 12), '', 'riding through is not stopping'); assert.equal(q.at(150), '', 'nor is stopping somewhere else'); assert.ok(q.pal.waiting); q.sim.nearest = 50; assert.equal(q.at(300), '', 'quiet while snow is moving'); q.sim.nearest = 999; assert.equal(q.at(300), 'call'); assert.ok(!q.pal.waiting); assert.equal(q.pal.solo, 1);
  q.pal.pull = 1; assert.equal(q.at(300), 'hold'); assert.ok(q.pal.waiting); assert.equal(q.at(700), 'call'); assert.ok(!q.r.holding); assert.equal(M.said(q.r, 'road', [{}, {}], 'Robin').good, true); assert.equal(M.said(q.r, 'road', [{ bad: true }, {}], 'Robin').good, null); for (const h of ['buried', 'caught', 'home', 'turned']) assert.equal(M.said(q.r, h, [{}, {}]), null);
  q = go(); assert.equal(q.at(400, 10), 'past'); assert.ok(q.pal.waiting); assert.equal(q.at(800, 10), 'last'); assert.ok(!q.pal.waiting, 'released once the last flag is behind you'); assert.equal(M.said(q.r, 'road', [{}, {}], 'Robin').good, false); const alone = new M.Relay([s(300)]); alone.start(null); assert.equal(alone.step({ ...q.sim, p: { x: 30, z: 300 }, speed: 0 }, null), 'stop'); assert.doesNotMatch(M.said(alone, 'road', [{}]).text, /Robin|undefined/);
});
test('look back up: only after a clean run, the morning’s signs in the afternoon’s light, and no false comfort', async () => {
  const B = await import('../js/lookback.js'), G = await import('../js/glass.js'), { set, rise } = await import('../js/daylight.js'), l = lines.find(q => q.id === 'mcc-e'), day = '2025-01-25', t = new RealTerrain(l, grid(l.id), read(days, day, 0, nws[day], obs[day]), trees(l.id));
  assert.ok(B.offered(t, 'road', 0)); assert.ok(!B.offered(t, 'road', 1)); for (const h of ['buried', 'caught', 'home', 'turned']) assert.ok(!B.offered(t, h, 0)); assert.ok(!B.offered({ ...t, real: true, weather: { flat: 0.9 } }, 'road', 0), 'not into cloud');
  for (const d of ['2025-12-21', '2025-03-30']) for (const drop of [0, 9, 13.5, 18]) { const h = B.hourOf(d, drop); assert.ok(h >= 12 && h < set(d) && h > rise(d), `${d} ${drop} ${h}`); }
  const o = G.look(t, 9), p = B.later(t, o, 15), xy = q => [q.kind, q.x, q.z].join(); assert.ok(o.list.length >= 2); assert.deepEqual(p.list.map(xy), o.list.map(xy), 'nothing moves'); assert.notDeepEqual(p.sun, o.sun); p.list[0].x = 1e6; assert.notEqual(o.list[0].x, 1e6);
  const one = [o.list[0]]; assert.match(B.backText(o, null), /didn't look/); assert.match(B.backText(o, []), /missed/); assert.match(B.backText(o, one), /You noticed one.*pointed out/); assert.match(B.backText(o, o.list), /noticed all/); assert.match(B.label(o.list[1], one), /^Missed: /); assert.doesNotMatch(B.label(o.list[0], one), /Missed/);
  for (const kind of Object.keys(G.NAMES)) assert.doesNotMatch(B.signBack(t, { kind, x: 0, z: 300 }, []), /undefined|\bsafe\b/); const w = B.pictureText(t, o, one); assert.match(w.warn, /Not for trip planning/); assert.match(w.date, /2025/); assert.match(w.made, /don't make it safe/);
  const side = B.beside([{ x: 0, z: 0 }, { x: 0, z: 10 }, { x: 0, z: 20 }]); assert.ok(side.every(q => Math.abs(q.x - B.SIDE) < 1e-9)); assert.deepEqual(B.dots(null), []); assert.ok(B.dots([{ x: 0, z: 0 }, { x: 0, z: 220 }]).length >= 9);
  assert.equal(B.key(null, '').length, 1); assert.equal(B.key([], 'Robin').length, 3);
});
test('turn the wind: agrees with the map on the real one, changes nothing, and never calls a line safe', async () => {
  const W = await import('../js/whatif.js');
  for (const [id, day, hour] of [['mcc-e', '2025-02-24'], ['licht-s', '2024-12-20'], ['licht-ne', '2025-12-26'], ['licht-s', '2026-04-25', 14]]) {
    const l = lines.find(q => q.id === id), t = new RealTerrain(l, grid(id), read(days, day, 0, nws[day], obs[day]), trees(id), hour), line = [{ x: 0, z: 22 }, { x: 60, z: 400 }, { x: -40, z: 800 }, { x: 0, z: t.length }], wind = { ...t.wind }, at = W.today(t);
    assert.ok(Math.abs(((at - t.dayInfo.windFrom + 540) % 360) - 180) < 1e-6, 'the dial starts on the day’s own wind'); const list = W.pieces(t, line), all = W.hill(t); assert.ok(Math.abs(W.along(t, list, at) - analyse(t, line).suspect) < 1e-6, `${id} ${day}`);
    for (const p of W.suspects(t, all, at)) assert.ok(spot(t, p.x, p.z).suspect); const load0 = t.load; t.load = () => 1; const r = W.rose(t, list); t.load = load0; assert.deepEqual(W.rose(t, list), r, 'the slab is not looked at'); assert.deepEqual(t.wind, wind);
    assert.ok(r.worst == null || r.all.find(q => q.from === r.worst).m > r.top - 1.01); if (!hour) assert.notDeepEqual(W.suspects(t, all, 0).length, W.suspects(t, all, 180).length);
    for (const d of [null, ...W.ALL]) for (const q of [r, null]) { const v = W.say(t, q ? list : [], q, at, d); assert.doesNotMatch(v.head + v.text, /undefined|NaN/); if (/None of/.test(v.text)) assert.match(v.text, /doesn't make it safe/); else assert.doesNotMatch(v.text, /safe/); }
    assert.doesNotMatch(W.dial(t, r, at, 40), /NaN|undefined/); for (const d of [0, 95, 270]) assert.ok(Math.abs(W.offMap(t, W.onMap(t, d)) - d) < 1e-9);
  }
  assert.deepEqual(W.pieces({}, null), []); assert.equal(W.nearest(-4), 0); assert.equal(W.nearest(357), 0);
});
test('talk before you drop: skipping costs a little, nobody is left behind, and a grim day says nothing', async () => {
  const { TopCheck, ROWS, SHORT, ROOM, said, picture } = await import('../js/topcheck.js'), M = await import('../js/meet.js'), s = z => ({ x: 0, z });
  const go = (taps, stops) => { const sim = { p: { x: 0, z: 22 }, speed: 0, tumble: 0, over: false, nearest: 999, heading: 0, t: { height: () => 0 } }, pal = new Partner(sim), r = stops.length ? new M.Relay(stops) : null, c = new TopCheck(7, stops.length); for (const k of taps) assert.ok(c.tap(k).length > 10); r?.start(pal); c.start(pal, r); const run = (z, secs, v = 12) => { const ev = []; for (let i = 0; i < secs * 60; i++) { const far = z - sim.p.z; sim.speed = far > 0.1 ? v : 0; sim.p.z += Math.min(far, v / 60); const e = r?.step(sim, pal, 1 / 60); if (e) ev.push(e); pal.step(1 / 60); } return ev; }; return { sim, pal, r, c, run }; };
  const every = ROWS.map(q => q[0]); let q = go(every, [s(300), s(700)]); assert.ok(q.c.done && q.pal.waiting); assert.deepEqual(q.run(300, 50), ['call', 'hold']); assert.ok(!q.pal.lost && !q.r.asked); assert.equal(said(q.c, 'road').good, true);
  q = go([], [s(300), s(700)]); assert.ok(!q.pal.waiting, 'Robin sets off too early'); assert.deepEqual(q.run(300, 50), ['stop', 'hold'], 'but holds from the first stop on'); assert.ok(q.pal.lost, 'after pulling up short'); assert.ok(q.pal.short <= 0); assert.deepEqual(q.run(700, 50), ['unsure', 'call']); assert.ok(!q.pal.waiting && q.pal.far < 6, 'and still ends up beside you');
  const none = said(q.c, 'road', { lost: true, asked: true }); assert.equal(none.good, false); assert.match(none.text, /goes first.*where to stop.*wave.*eacon/s); for (const h of ['buried', 'caught', 'home', 'turned']) assert.equal(said(q.c, h), null); assert.equal(said(null, 'road'), null); assert.equal(said(go(['first', 'beacon'], []).c, 'road').good, null);
  q = go(every, []); assert.equal(q.pal.gap, ROOM); q.run(500, 30, 14); q.run(520, 30); assert.ok(q.pal.far < 6); q = go(['first'], []); assert.equal(q.pal.short, SHORT); q.run(500, 90); assert.ok(q.pal.lost && q.pal.far < 6);
  const some = new Set(Array.from({ length: 40 }, (_, i) => new TopCheck(i * 977).search)); assert.equal(some.size, 2); assert.doesNotMatch(picture(), /undefined/); assert.equal(new TopCheck(1).tap('odd'), '');
});

test('color in the wind side: judged from the map alone, and reading it beats guessing', async () => {
  const P = await import('../js/paint.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, lines = load('lines.json'); let n = 5; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  const sum = {}, words = []; let count = 0;
  for (const day of ['2025-12-26', '2025-02-24']) for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, day), bin(l.id + '.trees')), q = P.find(t, r); if (!q) continue; count++;
    // The stripes are the plan map's own, and the slab is never looked at
    for (const p of P.spots(q.want)) assert.ok(P.inside(q, p.x, p.z) && spot(t, p.x, p.z).suspect); assert.ok(q.left >= -t.half && q.left + P.WIDE <= t.half && q.to <= t.length - 30, "clear of the panel over the foot of the map");
    const cells = []; for (let x = q.left + 5; x < q.left + P.WIDE; x += 10) for (let z = q.from + 5; z < q.to; z += 10) cells.push({ x, z }); const key = p => `${Math.round((p.x - 5) / 10)},${Math.round((p.z - 5) / 10)}`, some = f => new Set(cells.filter(f).map(key)), wide = p => ({ x: (t.height(p.x + 15, p.z) - t.height(p.x - 15, p.z)) / 30, z: (t.height(p.x, p.z + 15) - t.height(p.x, p.z - 15)) / 30 }), steep = p => Math.hypot(wide(p).x, wide(p).z) > 0.53;
    const blob = new Set(), a = { x: q.left + r() * P.WIDE, z: q.from + r() * P.TALL }; P.stroke(q, blob, a, { x: a.x + 120, z: a.z + 60 });
    const who = { reads: some(p => steep(p) && t.lee(wide(p)) > 0.3), steep: some(steep), side: some(p => t.lee(wide(p)) > 0.3), wrong: some(p => steep(p) && t.lee(wide(p)) < 0), all: some(() => true), blob, none: new Set() }, load0 = t.load; t.load = () => 1;
    for (const k in who) { const v = P.judge(t, q, who[k]); sum[k] = (sum[k] || 0) + v.points; words.push(v.title, v.text, ...v.rows.map(o => o.text)); if (k === 'none') assert.equal(v.title, 'Nothing painted'); } t.load = load0;
    assert.equal(P.judge(t, q, q.want).points, 2);
  }
  for (const k in sum) sum[k] /= count; assert.ok(count >= 12, `${count}`); assert.ok(sum.reads > 1.7 && sum.steep < 1.4 && sum.side < 1.5 && sum.wrong < 0.3 && sum.all < 0.6 && sum.blob < 0.5 && sum.none === 0, JSON.stringify(sum)); assert.doesNotMatch(words.join(' '), /\bsafe\b|undefined|NaN/);
  // The brush paints inside the frame only, joins up a quick drag, and rubs out what it painted
  const q = { left: 0, from: 0, to: P.TALL }, c = new Set(); assert.ok(P.stroke(q, c, { x: 5, z: 5 }, { x: 205, z: 5 })); assert.ok(P.spots(c).every(p => P.inside(q, p.x, p.z))); for (let x = 5; x <= 205; x += 10) assert.ok(c.has(`${(x - 5) / 10},0`), `gap at ${x}`); assert.equal(P.stroke(q, c, { x: 5, z: 5 }, { x: 205, z: 5 }), false); P.stroke(q, c, { x: 5, z: 5 }, { x: 205, z: 5 }, true); assert.equal(c.size, 0);
  const v = (points, caught, stray, why) => ({ points, caught, all: 100, stray, why: { gentle: 0, wind: 0, trees: 0, ...why } }); assert.equal(P.endSay(Array(5).fill(v(2, 95, 5))).good, true); assert.match(P.endSay(Array(5).fill(v(0.5, 20, 5))).text, /left a lot of suspect slope blank/); assert.match(P.endSay(Array(5).fill(v(1, 80, 90, { wind: 90 }))).text, /side the wind hits/);
  assert.deepEqual(P.parse('[4,99,"x",7.5]'), [4, 7.5]); assert.deepEqual(P.parse('{'), []); assert.equal(P.tallyText(P.add([4], 7.5)), 'Best of 2 sets: 7½ out of 10.');
});

test('how long will the climb take: the parts add up, and nothing is said after a slide', async () => {
  const H = await import('../js/howlong.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, lines = load('lines.json');
  for (const l of lines) for (const pace of [1, 1.15]) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, '2025-12-26'), bin(l.id + '.trees')), up = analyseUp(t, suggest(t), pace), was = H.total(up), p = H.parts(up, l.walk || 0, pace); assert.equal(p.reduce((s, q) => s + q.min, 0), was); assert.ok(p.every(q => q.min > 0)); assert.ok(was > H.LOW && was < H.HIGH, `${l.id} ${was}`);
    // What is shown before the guess has the distance and the climb in it, and no time at all
    const ask = H.askText(up, l.walk || 0, 'Nothing new.'); assert.match(ask, /miles? of track, climbing [\d,]+ ft\. Nothing new\./); assert.doesNotMatch(ask, /\d (h|min)\b|hour/); assert.equal(H.judge(was, up).good, true); assert.match(H.judge(was, up).text, /to the minute/); assert.equal(H.judge(Math.round(was * 0.5), up).title, 'It takes longer than that'); assert.equal(H.judge(was * 2, up).good, false);
  }
  const climb = (top, o = {}) => ({ ended: 'top', dropAt: top, day: { from: 9, walk: 1.5 }, ...o }), g = { said: 120, was: 180 }; assert.deepEqual([H.endCard(g, 'road', climb(10.7)).real, H.endCard(g, 'road', climb(10.7)).good], [192, null]); assert.match(H.endCard(g, 'road', climb(10.7)).text, /The map said 3 h\. Short guesses/); assert.equal(H.endCard({ said: 190, was: 180 }, 'road', climb(10.5)).good, true);
  for (const how of ['caught', 'buried', 'turned', 'home']) assert.equal(H.endCard(g, how, climb(10.5)), null); assert.equal(H.endCard(null, 'road', climb(10.5)), null); assert.equal(H.endCard(g, 'road', climb(10.5, { ended: 'turned' })), null);
  const log = (...a) => a.map(time => ({ time })); assert.equal(H.tend([]), null); assert.equal(H.tend(log('x', [1], [1, 'a'], [-5, 9])), null); assert.match(H.tend(log([100, 150])).text, /^1 climb guessed, 0 close\. 2 more/); assert.match(H.tend(log([100, 150], [120, 160], [90, 130])).text, /guess short, by about 43 min/); assert.match(H.tend(log([200, 150], [220, 160], [190, 130])).text, /guess long/); assert.match(H.tend(log([150, 150], [160, 155], [130, 130])).text, /3 close.*don't lean/);
  assert.equal(parseSettings('{"time":true}').time, true); assert.equal(parseSettings('{"time":1}').time, false);
});

test('which view is this map: one right answer, told apart by the lie of the land', async () => {
  const W = await import('../js/whichview.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, lines = load('lines.json'); let n = 5; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  const set = W.deal(lines.map(l => l.id), r); assert.equal(new Set(set).size, W.ROUNDS); assert.equal(W.deal([], r), null); let runs = 0, hard = 0, rounds = 0, slab = 0; const kinds = new Set(), spots = [0, 0, 0];
  for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), { ...read(days, '2025-12-26'), k: 0 }, bin(l.id + '.trees')); t.load = () => { slab++; return 0; }; let got = 0;
    for (let k = 0; k < 4; k++) {
      const q = W.find(t, r); if (!q) continue; got++; rounds++; spots[q.right]++; const a = q.views[q.right], { x, z } = q.patch; assert.equal(q.views.length, 3); assert.ok(x >= -t.half - 1e-6 && x + W.SIZE <= t.half + 1e-6 && z >= -1e-6 && z + W.SIZE <= t.length + 1e-6, 'the map stays on the survey');
      for (const p of [a, a.tell]) assert.ok(p.x > x && p.x < x + W.SIZE && p.z > z && p.z < z + W.SIZE, 'the dot and the giveaway are on the map');
      for (const v of q.views) { kinds.add(v.tell.kind); assert.ok(W.shape(t, v.tell.x, v.tell.z).score >= 1); if (v !== a) assert.ok(W.gap(v.lie, a.lie) >= W.APART, 'a different lie of the land'); const said = Math.atan2(v.tell.x - v.x, v.tell.z - v.z) - v.yaw, b = Math.atan2(Math.sin(said), Math.cos(said)) * 180 / Math.PI; assert.ok(Math.abs(b - v.tell.bear) < 0.01); }
      if (q.views.some(v => v !== a && Math.abs(v.pitch - a.pitch) < 12)) hard++;
      for (let i = 0; i < 3; i++) { const v = W.judge(q, i); assert.equal(v.good, i === q.right); assert.doesNotMatch(v.title + v.text, /\bsafe\b|undefined|NaN/); assert.ok(v.text.includes(a.tell.kind)); }
    } if (got) runs++;
  }
  assert.ok(runs >= 6, `${runs} runs to stand on`); assert.equal(hard, rounds, 'up or down alone never settles it'); assert.ok(kinds.has('gully') && kinds.has('ridge')); assert.ok(spots.every(v => v > 2), 'the answer moves around'); assert.equal(slab, 0, 'it never asks where the slab is');
  assert.equal(W.side(24), 'on your left'); assert.equal(W.side(-24), 'on your right'); const j = (good, way) => ({ good, way }); assert.match(W.endSay([j(true), j(true), j(true), j(true), j(true)]).text, /5 out of 5/); assert.match(W.endSay([j(false, true), j(false, true), j(true), j(true), j(true)]).text, /Start with up or down/);
  assert.deepEqual(W.add(W.parse('[3,9,"x",null]'), 4), [3, 4]); assert.deepEqual(W.parse('{'), []); assert.equal(W.tallyText([3, 4]), 'Best of 2 sets: 4 out of 5.'); assert.equal(W.tallyText([]), '');
});

test('where are you on the map: a spot you can work out, marked on place and direction', async () => {
  const W = await import('../js/whereami.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, lines = load('lines.json'); let n = 5, runs = 0, slab = 0; const r = () => (n = n * 16807 % 2147483647) / 2147483647, kinds = new Set(), mids = [];
  for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), { ...read(days, '2025-12-26'), k: 0 }, bin(l.id + '.trees')); t.load = () => { slab++; return 0; }; let got = 0;
    for (let k = 0; k < 4; k++) {
      const q = W.find(t, r); if (!q) continue; got++; const { v, patch: p } = q; kinds.add(v.tell.kind); mids.push((v.x - p.x) / W.STRETCH); assert.ok(p.x >= -t.half - 1e-6 && p.x + W.STRETCH <= t.half + 1e-6 && p.z >= -1e-6 && p.z + W.STRETCH <= t.length + 1e-6, 'the map stays on the survey'); assert.ok(v.x > p.x && v.x < p.x + W.STRETCH && v.z > p.z && v.z < p.z + W.STRETCH, 'you are on it'); assert.ok(q.sure >= W.ALIKE, 'and nowhere else at that height feels the same');
      const hit = W.judge(t, q, { x: v.x + 20, z: v.z, yaw: v.yaw + 0.2 + Math.PI * 2 }, v.yaw), back = W.judge(t, q, { ...v, yaw: v.yaw + Math.PI }, v.yaw), far = W.judge(t, q, { x: p.x + (v.x < p.x + 320 ? 620 : 20), z: v.z, yaw: v.yaw }, v.yaw); assert.equal(hit.pts, 2); assert.equal(back.pts, 1); assert.ok(back.spot && !back.way); assert.ok(!far.spot && far.way && far.pts === 1);
      for (const s of [hit, back, far]) { assert.doesNotMatch(s.title + s.text, /\bsafe\b|undefined|NaN/); assert.ok(s.text.includes(v.tell.kind)); }
    } if (got) runs++;
  }
  assert.ok(runs >= 6, `${runs} runs to stand on`); assert.ok(kinds.size > 1); assert.ok(Math.min(...mids) < 0.35 && Math.max(...mids) > 0.65, 'you are not always in the middle'); assert.equal(slab, 0, 'it never asks where the slab is');
  const j = (spot, way, high) => ({ spot, way, high, pts: +spot + +way }), all = q => Array(5).fill(q); assert.equal(W.endSay(all(j(true, true))).sum, W.TOP); assert.match(W.endSay(all(j(false, true, true))).text, /Start with the altitude/); assert.match(W.endSay(all(j(false, true, false))).text, /You had the height/); assert.match(W.endSay(all(j(true, false))).text, /find uphill/);
  assert.deepEqual(W.add(W.parse('[3,19,"x",null]'), 4), [3, 4]); assert.deepEqual(W.parse('{'), []); assert.equal(W.tallyText([3, 7]), 'Best of 2 sets: 7 out of 10.');
});

test('breaking trail: new snow slows the climb, swapping leads keeps the pace, and nothing but the clock changes', async () => {
  const B = await import('../js/trail.js'), H = await import('../js/howlong.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, lines = load('lines.json');
  assert.equal(B.depth({ new24: 10, new72: 16 }), 13); assert.equal(B.depth({ new24: 10, new72: 16 }, true), 0); assert.equal(B.depth({ new24: 10, new72: 16, rain: true }), 0); assert.equal(B.depth({ new24: -2, new72: -5 }), 0); assert.equal(B.slow(1), 0); assert.ok(B.slow(24) > B.slow(8) && B.slow(200) <= 0.6); assert.equal(B.plan(2, 1500, 2, 2), null);
  for (const id of ['skyline', 'licht-s']) {
    const l = lines.find(q => q.id === id), day = read(days, '2026-01-07'), t = new RealTerrain(l, new Uint16Array(bin(id + '.u16')), day, bin(id + '.trees')), pts = suggest(t), inches = B.depth(day), plain = analyseUp(t, pts), two = () => analyseUp(t, pts, 1, { inches, crew: 2 }), solo = analyseUp(t, pts, 1, { inches, crew: 1 }), up = two(); assert.ok(inches > 10);
    assert.ok(plain.trail == null && up.hours > plain.hours && solo.hours > up.hours, 'deep snow is slower, and slower alone'); assert.equal(H.parts(up, l.walk || 0).reduce((s, p) => s + p.min, 0), H.total(up)); assert.ok(H.parts(up, l.walk || 0).some(p => p.name === 'Breaking trail')); assert.equal(new Climb(t, solo).leads, null);
    const go = (every, auto = false) => { const c = new Climb(t, two()); c.leads.auto = auto; for (let i = 0; i < 9999 && !c.over; i++) { c.walk(0.5, 0, true); if (c.ask) { c.ask.slides = false; c.answer(true); } if (!auto && c.leads.stint >= every && !c.over) c.swap(); } return c; };
    const good = go(B.STINT), never = go(1e9), often = go(60), auto = go(0, true), base = new Climb(t, two()); for (const c of [good, auto]) assert.ok(Math.abs(c.slog * 60) < 4, `on time: ${c.slog * 60}`); assert.ok(never.slog > 0.3 && often.slog > good.slog + 0.2); assert.ok(Math.abs(never.dropAt - base.dropAt - never.slog) < 1e-9);
    for (const c of [good, never, often, new Climb(t, plain)]) assert.deepEqual(c.ev.map(e => [e.at, e.text]), base.ev.map(e => [e.at, e.text]), 'the same signs in the same places');
    assert.equal(B.endCard(good.leads, 'road', 'Robin').good, true); assert.equal(B.endCard(never.leads, 'road', 'Robin').title, 'All that trail, all you'); assert.match(B.endCard(often.leads, 'road', 'Robin').text, /takes a minute/); for (const how of ['caught', 'buried', 'home']) assert.equal(B.endCard(good.leads, how, 'Robin'), null); assert.equal(B.endCard(auto.leads, 'road', 'Robin'), null);
    // Your own time comes up sooner when you slog, and is only ever asked once
    const c = new Climb(t, two()), hour = Math.ceil(c.from + c.total * 0.6); c.turnBy(hour); let asked = 0; for (let i = 0; i < 9999 && !c.over; i++) { c.walk(0.5, 0, true); if (c.ask) { if (c.ask.clock) { asked++; assert.ok(Math.abs(c.hour - hour) < 0.06, `${c.hour} ${hour}`); } c.ask.slides = false; c.answer(true); } } assert.equal(asked, 1);
    // A rush stops when legs get heavy, and carries on once you swap
    const k = new Climb(t, two()); k.ev = []; k.turns = []; const h = new Hiker(k), m = new B.Mate(h); let stops = 0; h.going = true; h.skip(); for (let i = 0; i < 9999 && !k.over; i++) { h.update(1 / 60); m.update(1 / 60); assert.ok(Number.isFinite(m.p.x + m.p.y + m.p.z)); if (h.ev.splice(0).some(e => e.type === 'heavy')) { stops++; assert.ok(!h.going && B.say(k.leads, 'Robin')); assert.ok(h.swap() && h.rush); } } assert.equal(k.over, 'top'); assert.equal(stops, k.leads.swaps); assert.ok(stops >= 3);
  }
});

test('an old skin track: less trail to break, no word on whether it is a good idea, and only the clock changes', async () => {
  const O = await import('../js/oldtrack.js'), B = await import('../js/trail.js'), H = await import('../js/howlong.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, lines = load('lines.json');
  const make = (l, day) => new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, day), bin(l.id + '.trees')); let worse = 0, better = 0, some = 0, n = 0;
  for (const l of lines) {
    assert.equal(O.laid(make(l, '2025-12-26'), true), null, 'none without trail to break'); const t = make(l, '2026-01-07'), real = t.load, inches = B.depth(t.dayInfo); t.load = () => 0; const old = O.laid(t, true), seen = O.laid(t); t.load = real; n++; if (seen) some++; assert.ok(old, l.id); assert.deepEqual(O.laid(make(l, '2026-01-07'), true), old, 'the same track every time, wherever the slab really is'); if (seen) assert.deepEqual(seen, old);
    assert.ok(reached(old) && old[0].z === t.length, 'road to top'); const snow = { inches, crew: 2, old }, a = analyseUp(t, old, 1, snow), plain = analyseUp(t, old, 1, { inches, crew: 2 }), easy = suggest(t), mine = analyseUp(t, easy, 1, snow), alone = analyseUp(t, easy, 1, { inches, crew: 2 });
    assert.equal(O.share(a), 1); assert.equal(a.trail, null); assert.ok(a.hours < plain.hours - 0.05, 'quicker where it is broken'); assert.ok(mine.hours <= alone.hours + 1e-9); assert.equal(H.parts(mine, l.walk || 0).reduce((s, p) => s + p.min, 0), H.total(mine)); assert.deepEqual(new Climb(t, a).ev.map(e => [e.at, e.text]), new Climb(t, plain).ev.map(e => [e.at, e.text]), 'the same signs');
    if (a.exposed > mine.exposed + 60) worse++; if (a.exposed < mine.exposed - 60) better++;
    for (const s of [O.mapText(a, null), O.mapText(a, mine), O.mapText(a, a), O.mapText(a, mine, true), O.NOTE]) assert.doesNotMatch(s, /\bsafe|danger|suspect|avalanche|undefined|NaN/i, 'the map card gives no opinion'); assert.doesNotMatch(O.mapText(a, mine, true), / min| h /, 'no times while you are guessing');
    const end = (up, how = 'road') => O.endCard({ ...up, skin: { pts: old, exposed: a.exposed }, walked: up.samples }, how), e = end(a); assert.equal(e.good, a.exposed > 60 ? false : null); assert.doesNotMatch(e.text, /\bsafe\b/); for (const how of ['caught', 'buried', 'home']) assert.equal(end(a, how), null); assert.equal(O.endCard({ ...a, walked: a.samples }, 'road'), null); assert.ok(end({ ...mine, packed: mine.packed.map(() => false) }).title.includes('your own way'));
    // Partly on it: legs rest there, and good swapping still comes out on time
    const c = new Climb(t, mine); if (c.leads) { c.leads.auto = true; for (let i = 0; i < 9999 && !c.over; i++) { c.walk(0.7, 0, true); if (c.ask) { c.ask.slides = false; c.answer(true); } } assert.equal(c.over, 'top'); assert.ok(Math.abs(c.slog * 60) < 5, `${l.id} on time: ${c.slog * 60}`); assert.ok(Math.abs(c.leads.by.you + c.leads.by.pal - mine.trail.far) < 40, 'only fresh snow counts as breaking trail'); }
  }
  assert.ok(some >= 2 && some < n, `${some} of ${n} runs have one that morning`); assert.ok(worse && better, `sometimes the worse way, sometimes the better: ${worse}, ${better}`);
  const t = make(lines.find(l => l.id === 'heather'), '2026-01-07'), old = O.laid(t, true), mid = O.between(old, old[2], old[8]); assert.ok(mid.length >= 4 && mid.every(p => old.includes(p))); assert.deepEqual(O.between(old, old[8], old[2]), []); assert.deepEqual(O.between(null, old[8], old[2]), []);
});
test('white out: legs you can follow by compass and altimeter, and holding the bearing beats following the slope', async () => {
  const B = await import('../js/bearing.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, lines = load('lines.json');
  const make = l => new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, '2026-03-19', 0, nws['2026-03-19']), bin(l.id + '.trees')); let wins = 0, n = 0;
  const all = playable(days, '2026-06-01'), white = all.filter(d => B.socked(weather(read(days, d, 0, nws[d])))); assert.ok(white.length > all.length * 0.15 && white.length < all.length * 0.5, `${white.length} of ${all.length} mornings`); assert.equal(B.socked({ fog: 0, fall: 0.2 }), false);
  assert.equal(B.degrees(358), '000°'); assert.equal(B.degrees(-90), '270°'); assert.equal(B.apart(10, 350), 20); assert.equal(B.point(225), 'SW');
  for (const l of lines) {
    const t = make(l); t.load = () => 0; n++; const w = Math.min(75, t.half * 0.28), line = [{ x: 0, z: 22 }]; for (let i = 1; i <= 5; i++) line.push({ x: i === 5 ? 0 : (i % 2 ? w : -w), z: 22 + (t.length - 22) * i / 5 });
    const L = B.legs(t, line); assert.ok(L.length >= 2 && L.length <= B.MOST, `${l.id}: ${L.length} legs`); assert.deepEqual(L[0].from, line[0]); assert.ok(L[L.length - 1].to.z >= t.length - 1);
    // The bearing agrees with the way the map says a slope faces, and each altitude comes up once, in order
    for (const [i, q] of L.entries()) { if (i) { assert.deepEqual(q.from, L[i - 1].to); assert.ok(q.ft < L[i - 1].ft); } const a = Math.atan2(q.to.x - q.from.x, q.to.z - q.from.z); assert.ok(Math.abs(B.apart(q.deg, B.facing(t, a))) < 1e-6); assert.match(B.legText(q, false), /^\d{3}° [NESW]{1,2} for [\d,]+ ft, until [\d,]+ ft$/); assert.doesNotMatch(B.legWarn(q), /safe/); }
    const g = t.grad(30, 200); assert.equal(compass(B.facing(t, Math.atan2(-g.x, -g.z))), compass(t.azimuth + Math.atan2(g.x, -g.z) * 180 / Math.PI));
    // Walking the legs exactly: every leg starts where it should
    const nav = new B.Nav(t, L), trail = []; for (const [i, q] of L.entries()) for (let d = 0; d <= q.len; d += 6) { const p = { x: q.from.x + (q.to.x - q.from.x) * d / q.len, z: q.from.z + (q.to.z - q.from.z) * d / q.len }; nav.step(p, 0, 0.1); trail.push(p); if (d > 30 && d < q.len - 30) assert.ok(nav.at >= i, `${l.id} leg ${i + 1}`); }
    assert.equal(nav.at, L.length - 1); const best = B.judge(t, L, trail, 'road'); assert.ok(best.rows.filter(r => r.good).length >= best.rows.length - 1, `${l.id}: ${best.text}`); for (const how of ['buried', 'caught', 'home', 'turned']) assert.equal(B.judge(t, L, trail, how), null); assert.match(best.text, /reason to turn around/); assert.doesNotMatch(best.title + best.text, /\bsafe|undefined|NaN/);
    // Skiing it: one holds the needle, one goes where the slope goes
    const ski = hold => { const s = new Sim(t.seed, t), v = new B.Nav(t, L); for (let i = 0; i < 120 * 200 && !s.over; i++) { v.step(s.p, s.heading, 1 / 120); const g = t.grad(s.p.x, s.p.z), to = hold ? (t.azimuth - v.leg.deg) * Math.PI / 180 : Math.atan2(-g.x, -g.z), e = s.heading - to + Math.sin(s.time * 2.6) * 0.35; s.step({ steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(e), Math.cos(e)) * 2.5)), brake: s.speed > 11 }); } let d = 0, k = 0; const c = new B.Nav(t, L); for (const p of s.trail) { c.step(p, 0, 0); d += B.offLeg(c.leg, p).d; k++; } return d / k; };
    if (ski(true) < ski(false) * 0.8) wins++;
  }
  assert.ok(wins >= n * 0.8, `holding the bearing won on ${wins} of ${n} runs`); assert.deepEqual(B.legs(make(lines[0]), [{ x: 0, z: 22 }]), []);
});
test('set a good skin track: judged from the map alone, a better way on every slope, and going straight up never wins', async () => {
  const S = await import('../js/setskin.js'), { route } = await import('../js/tour.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, lines = load('lines.json'); let n = 11; const r = () => (n = n * 16807 % 2147483647) / 2147483647, got = new Set(), titles = new Set(); let count = 0, blind = 0, up = 0, hand = 0;
  for (const day of ['2025-12-26', '2025-02-24', '2024-12-20']) for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, day), bin(l.id + '.trees')), q = S.find(t, r); if (!q) continue; got.add(l.id); count++;
    assert.ok(q.b.z < q.a.z && t.height(q.b.x, q.b.z) > t.height(q.a.x, q.a.z) + 50); assert.ok(S.clean(q.good)); assert.ok(q.left >= -t.half && q.left + S.WIDE <= t.half + 1e-6 || t.half * 2 < S.WIDE);
    const full = S.judge(t, q, q.good.pts), straight = S.judge(t, q, [q.a, q.b]), easy = S.judge(t, q, q.easy.pts); assert.equal(full.points, 2, `${l.id}: ${full.title}`); assert.equal(full.better, null); up += straight.points; blind += easy.points;
    const thin = q.good.pts.filter((p, i, a) => i % 2 === 0 || i === a.length - 1); hand += S.judge(t, q, thin).points;
    // The slab is not looked at
    const real = t.load; t.load = () => 1; assert.equal(S.judge(t, q, [q.a, q.b]).text, straight.text); t.load = real;
    // Off to the edge of the map and back again keeps clear of nothing for free: the clock counts
    const far = { x: q.a.x > 0 ? -t.half + 20 : t.half - 20, z: t.length - 10 }, round = S.judge(t, q, [q.a, far, ...q.good.pts]); assert.ok(round.points < 2, `${l.id}: the long way round`);
    for (const v of [full, straight, easy, round]) { titles.add(v.title); assert.equal(v.rows.length, 4); assert.doesNotMatch(v.title + v.text + v.rows.map(k => k.text).join(), /\bsafe\b|undefined|NaN/); if (v.points < 2) assert.ok(v.better); }
    const pts = [{ ...q.a }]; assert.equal(S.add(q, pts, q.a.x + 2, q.a.z), false); assert.equal(S.add(q, pts, q.b.x + 5, q.b.z + 5), true); assert.ok(S.there(q, pts)); assert.equal(S.add(q, pts, 0, 0), false);
  }
  assert.ok(got.size >= 6 && count >= 12, `${[...got]} ${count}`); assert.ok(up / count < 0.6 && blind / count < 1 && hand / count > 1.2, `straight ${up / count}, easy ${blind / count}, by hand ${hand / count}`); assert.ok(titles.size >= 3, [...titles].join());
  // Without the extra cost the old route is unchanged, and with it the track goes round
  const t = new RealTerrain(lines[0], new Uint16Array(bin(lines[0].id + '.u16')), read(days, '2025-12-26'), bin(lines[0].id + '.trees')), plain = suggest(t); assert.deepEqual(route(t, plain[0], plain.at(-1), () => 0), plain);
  // On any run and morning, a slope turns up before the game gives up
  const list = playable(days, '2026-12-28'), ids = lines.map(l => l.id), sheets = Object.fromEntries(lines.map(l => [l.id, [new Uint16Array(bin(l.id + '.u16')), bin(l.id + '.trees')]]));
  for (let k = 0; k < ids.length * 2; k++) { const set = [{ line: ids[k % ids.length], day: list[Math.floor(r() * list.length)] }]; let q = null, m = 0; for (; m < S.TRIES && !q; m++) { if (m) set[0] = S.swap(set, 0, m, ids, list, r); const { line, day } = set[0]; q = S.find(new RealTerrain(lines.find(l => l.id === line), sheets[line][0], read(days, day), sheets[line][1]), r); } assert.ok(q && m <= S.TRIES * 0.6, `${ids[k % ids.length]}: ${m}`); }
  const v = (points, k) => ({ points, flags: { under: false, steep: false, late: false, many: false, ...(k && { [k]: true }) } }); assert.equal(S.endSay(Array(5).fill(v(2))).good, true); assert.match(S.endSay([v(0, 'under'), v(1, 'steep'), v(0, 'under'), v(2), v(2)]).text, /^5 points out of 10.*wind side/); assert.deepEqual(S.parse('[4,99,"x",7.5]'), [4, 7.5]); assert.deepEqual(S.parse('{'), []); assert.equal(S.tallyText(S.keep([4], 7.5)), 'Best of 2 sets: 7½ out of 10.');
});
test('what the drills say: the reasons behind the answers, and one drill to do next', async () => {
  const M = await import('../js/misses.js'); let all = {}; assert.equal(M.tally(M.parse(null)), null); assert.equal(M.tally(M.parse('{"steep":"x","drill":[1,null],"toString":[[]]}')), null);
  const deg = (right, off = 2) => ({ right, off }); all = M.add(all, 'steep', deg(true)); let h = M.tally(all); assert.ok(h.early); assert.match(h.tip, /4 more questions/); assert.equal(h.next, 'steep');
  for (let i = 0; i < 6; i++) all = M.add(all, 'steep', deg(i > 3)); h = M.tally(all); assert.equal(h.worst, 'angle'); assert.equal(h.next, 'steep'); assert.deepEqual([h.skills[0].got, h.skills[0].n], [3, 7]);
  // Every reason the drills give lands somewhere, with a drill that works on it
  assert.deepEqual(M.reasons('stops', { hit: true, sight: 'no', close: 'yes' }), ['reach', 'sight']); assert.deepEqual(M.reasons('setskin', { flags: { under: false, steep: true } }), ['track']); assert.deepEqual(M.reasons('paint', { part: 0.9, all: 100, why: { gentle: 40, wind: 3 } }), ['angle']); assert.deepEqual(M.reasons('drill', { wind: 'near', load: 'no' }), ['wind']);
  assert.deepEqual(M.reasons('views', { good: false, way: true }), ['way']); assert.deepEqual(M.reasons('where', { spot: false, high: false, way: true }), ['shape']); assert.deepEqual(M.reasons('where', { spot: true, high: true, way: true }), []);
  for (const [k, s] of Object.entries(M.SKILLS)) assert.ok(M.DRILLS[s.drill].of.includes(k), k);
  // Good answers push old misses out, a tidy record points at something new, and a backup can't add skills a drill doesn't teach
  for (let i = 0; i < 60; i++) all = M.add(all, 'steep', deg(true)); assert.equal(all.steep.length, M.KEEP); h = M.tally(all); assert.equal(h.worst, ''); assert.notEqual(h.next, 'steep'); assert.deepEqual(M.parse(JSON.stringify(all)), all); assert.deepEqual(M.parse('{"steep":[["angle","wind","zzz"]]}'), { steep: [['angle']] });
  for (const s of Object.values(M.SKILLS)) assert.doesNotMatch(s.tip, /\bsafe/);
});
test('mark up the forecast: the text to the letter, a fair spread of days, and reading beats marking everything', async () => {
  const M = await import('../js/markup.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, list = playable(days, '2026-12-29').filter(d => nws[d]), of = d => M.sheet(read(days, d, 0, nws[d]));
  const sets = [], sum = {}, how = { reads: l => l.say === 'yes', all: () => true, none: () => false, numbers: l => /\d/.test(l.text), wind: l => /wind|gust/i.test(l.text), snow: l => /accumulation|heavy|amounts/i.test(l.text) };
  for (const d of list) {
    const q = of(d); q.parts.forEach((p, i) => { assert.equal(p.name, nws[d].periods[i][0]); assert.equal(p.all.map(l => l.text).join(''), nws[d].periods[i][1]); });
    for (const l of q.all) { assert.ok(l.why && ['yes', 'maybe', 'no'].includes(l.say)); assert.equal(!!l.kind, l.say === 'yes'); assert.doesNotMatch(l.why, /\bsafe|could go either way|Infinity|NaN/, l.text); } if (M.fair(q)) sets.push(q);
  }
  assert.ok(sets.length > 100); for (const q of sets) for (const k in how) sum[k] = (sum[k] || 0) + M.judge(q, new Set(q.all.map((l, i) => (how[k](l) ? i : -1)).filter(i => i >= 0))).points / sets.length;
  assert.ok(sum.reads > 1.999 && sum.all < 0.2 && sum.none === 0 && sum.numbers < 1.1 && sum.wind < 0.6 && sum.snow < 1, JSON.stringify(sum));
  const say = (s, all = s, loose = true) => M.weigh(s, all, loose).say, kind = (s, all = s) => M.weigh(s, all, true).kind;
  assert.equal(kind('Snow accumulation of 3 to 8 inches.'), 'load'); assert.equal(say('Snow accumulation up to 1 inch.'), 'no'); assert.equal(say('No snow accumulation.'), 'no'); assert.equal(kind('Rainfall amounts one to three inches possible.'), 'load');
  assert.equal(kind('West wind in the passes 20 to 30 mph with gusts to 50 mph.'), 'wind'); assert.equal(say('West wind 20 to 30 mph.', '', false), 'maybe'); assert.equal(say('Light wind in the passes.'), 'no'); assert.equal(say('West wind in the passes around 10 mph.'), 'maybe');
  assert.equal(kind('Freezing level near 3000 feet increasing to 9000 feet in the afternoon.'), 'warm'); assert.equal(kind('Snow level near 6000 feet.', 'Rain and snow. Snow level near 6000 feet.'), 'warm'); assert.equal(say('Snow level near 6000 feet.', 'A slight chance of rain. Snow level near 6000 feet.'), 'maybe'); assert.equal(say('Snow level near 2000 feet.', 'Snow. Snow level near 2000 feet.'), 'no');
  assert.equal(say('Patchy dense fog in the morning.'), 'no'); assert.equal(say('A chance of rain, snow and freezing rain.'), 'maybe'); assert.equal(kind('Rain, snow and freezing rain.'), 'warm');
  // A set has weight, wind and warmth in it, five different days, and no day you have seen while there are others
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, kept = {}, sheet = d => kept[d] ||= of(d), seen = new Set(list.slice(0, 200));
  for (let i = 0; i < 40; i++) { const g = M.deal(list, sheet, r, d => seen.has(d)); assert.equal(new Set(g.map(q => q.day)).size, M.ROUNDS); assert.ok(g.every(q => !seen.has(q.day) && M.fair(q))); for (const k of ['load', 'wind', 'warm']) assert.ok(g.some(q => q.kinds.includes(k)), k); }
  assert.equal(M.deal(list.slice(0, 3), sheet, r), null);
  const q = sets[0], j = M.judge(q, new Set()); assert.equal(j.title, 'Nothing marked'); assert.ok(M.notes(q, new Set()).every(n => n.how === 'missed')); assert.equal(M.endSay(Array(5).fill(M.judge(q, new Set(q.all.map((l, i) => (l.say === 'yes' ? i : -1)))))).sum, 10); assert.match(M.endSay(Array(5).fill(j)).text, /look for/);
  assert.deepEqual(M.parse('[3,11,"x",10]'), [3, 10]); assert.deepEqual(M.parse('{'), []); assert.match(M.tallyText([3, 9]), /Best of 2 sets: 9 out of 10/);
});
test('a stranger\'s trip report: what was seen lately on your side counts, opinions and other sides do not, and it all fits the snow record', async () => {
  const S = await import('../js/stranger.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, o = load('obs-stevens.json'), obs = o.days || o, runs = load('map/runs.json').runs, list = playable(days, '2026-12-29'), kept = {}, brief = d => (list.includes(d) ? kept[d] ||= read(days, d, 0, nws[d], obs[d]) : null); let n = 5; const r = () => (n = n * 16807 % 2147483647) / 2147483647, kinds = {}, where = [0, 0, 0]; let fair = 0, nugget = 0;
  const shift = (d, k) => new Date(Date.parse(d + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10), make = (id, d) => S.round({ id, ...runs[id] }, brief(d), k => brief(shift(d, -k)), r);
  for (const id in runs) {
    let here = 0; for (const d of list) {
      const at = n, q = make(id, d); if (!q) continue; here++; fair++; const { k, reveal, ...b } = brief(d); n = at; assert.deepEqual(S.round({ id, ...runs[id] }, b, i => { const e = brief(shift(d, -i)); return e && { ...e, k: 0, reveal: null }; }, r).all, q.all, 'how the day turned out makes no difference');
      assert.equal(q.reports.length, 3); assert.equal(new Set(q.reports.map(p => p.who)).size, 3); assert.equal(new Set(q.all.map(l => l.text)).size, q.all.length, 'no line twice'); where[q.reports.findIndex(p => p.what === 'good')]++; const off = q.reports.find(p => !['good', 'talk'].includes(p.what)); kinds[off.what] = (kinds[off.what] || 0) + 1; nugget += q.reports.find(p => p.what === 'talk').lines.some(l => l.say === 'yes');
      assert.ok(q.all.filter(l => l.say === 'yes').length >= 2 && q.all.filter(l => l.say === 'no').length >= 4); assert.equal(S.judge(q, new Set(q.all.map(l => l.at))).points, 0, 'marking everything never pays'); assert.equal(S.judge(q, new Set()).points, 0); assert.equal(S.judge(q, new Set(q.all.filter(l => l.say === 'yes').map(l => l.at))).points, 2);
      for (const p of q.reports) { const c = S.checks(p, runs[id]); assert.doesNotMatch(S.header(p), /undefined|NaN/); if (p.what === 'good') assert.ok(c.every(v => v.ok)); if (p === off) assert.equal(c.filter(v => !v.ok).length, 1, 'one thing is wrong with it'); if (p.what === 'old') assert.ok(p.since >= S.BURIED && p.n > 2); for (const l of p.lines) { assert.doesNotMatch(l.text + l.why, /\bsafe|undefined|NaN|null/); if (l.say === 'yes') assert.ok(c[1].ok && c[2].ok && p.n, 'dated, and on your side'); } }
      assert.doesNotMatch(S.facts(runs[id], brief(d)).join(' '), /undefined|NaN|null/);
    } assert.ok(here >= 20, `${id}: ${here}`);
  }
  assert.ok(where.every(v => v > fair / 5) && nugget > fair / 5 && nugget < fair * 0.7); for (const k of ['far', 'low', 'old']) assert.ok(kinds[k] > 60, `${k} ${kinds[k]}`);
  const set = S.deal(Object.keys(runs), list, make, r); assert.equal(set.length, S.ROUNDS); assert.equal(new Set(set.map(q => q.run.id)).size, S.ROUNDS); const v = (hit, talk, match) => ({ points: 1, of: 3, hit, talk, match, over: talk + match });
  assert.match(S.endSay(Array(4).fill(v(1, 0, 0))).text, /somebody saw/); assert.match(S.endSay(Array(4).fill(v(3, 2, 0))).text, /opinion/); assert.match(S.endSay(Array(4).fill(v(3, 0, 2))).text, /how old/); assert.match(S.endSay([v(3, 0, 0)]).text, /^1 point out/);
  assert.deepEqual(S.add(S.parse('[3,9,"x",8]'), 4), [3, 8, 4]); assert.deepEqual(S.parse('{'), []); assert.match(S.tallyText([3, 7]), /Best of 2 sets: 7 out of 8/);
});
test('what changed overnight: yesterday fit, every change of plan has a reason in sight, and how the day turned out makes no difference', async () => {
  const O = await import('../js/overnight.js'), { fit } = await import('../js/week.js'), { loadedShare } = await import('../js/runs.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, o = load('obs-stevens.json'), obs = o.days || o, all = load('map/runs.json').runs, lines = load('lines.json'), walk = Object.fromEntries((lines.lines || lines).map(l => [l.id, l.walk || 0])), list = playable(days, '2026-12-29'), kept = {}, brief = d => (list.includes(d) ? kept[d] ||= read(days, d, 0, nws[d], obs[d]) : null), before = d => new Date(Date.parse(d + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10), runs = Object.keys(all).map(id => ({ ...all[id], id, walk: walk[id] })), got = {}, yes = {};
  for (const run of runs) for (const kind of ['', 'late', 'slow']) for (const d of list) {
    const a = brief(before(d)), b = brief(d), q = O.round(run, a, b, kind); if (!q) continue; const strip = v => ({ ...v, k: 0, reveal: null }); assert.deepEqual(O.round(run, strip(a), strip(b), kind).rows, q.rows); assert.equal(fit(a, run), 'good'); assert.equal(q.rows.length, 5);
    const sure = q.rows.filter(v => v.say === 'yes'), right = new Set(sure.map(v => v.key)), wind = q.rows.find(v => v.key === 'wind'), start = q.rows.find(v => v.key === 'start'); got[q.best] = (got[q.best] || 0) + 1; for (const v of sure) yes[v.key] = (yes[v.key] || 0) + 1;
    assert.equal(q.best === 'stands', !sure.length); if (fit(b, run) === 'no') assert.equal(q.best, 'drawer'); if (wind.say === 'yes') assert.ok(loadedShare(run.faces, b.windFrom) >= 0.5); assert.equal(start.say === 'yes', kind === 'late'); assert.ok(q.plan.was + q.plan.up <= q.plan.turn, 'the old plan added up');
    assert.equal(O.judge(q, right, q.best).points, 2); assert.equal(O.judge(q, new Set(q.rows.map(v => v.key)), 'drawer').points <= 1 || q.rows.every(v => v.say !== 'no'), true, 'marking everything never pays in full'); if (q.best !== 'stands') { const v = O.judge(q, right, 'stands'); assert.equal(v.points, 0); assert.ok(v.change); } if (q.best !== 'drawer') assert.equal(O.judge(q, right, 'drawer').points, 1, 'waiting always earns a point');
    assert.doesNotMatch([...q.rows.flatMap(v => [v.was, v.now, v.why]), O.facts(q), O.levels(q), O.judge(q, new Set(), 'change').text, O.judge(q, right, q.best).text].join(' '), /\bsafe|undefined|NaN|null| 1 hours/);
  }
  for (const k of Object.keys(O.PLANS)) assert.ok(got[k] > 20, `${k} ${got[k]}`); for (const k of ['snow', 'due', 'wind', 'temp', 'start']) assert.ok(yes[k] >= 5, `${k} ${yes[k]}`);
  let n = 5, late = 0; const r = () => (n = n * 16807 % 2147483647) / 2147483647, seen = new Set(); for (let i = 0; i < 40; i++) { const s = O.deal(runs, list, before, brief, r); assert.equal(s.length, O.ROUNDS); assert.equal(new Set(s.map(q => q.day)).size, O.ROUNDS); assert.equal(new Set(s.map(q => q.run.id)).size, O.ROUNDS); assert.ok(new Set(s.map(q => q.best)).size >= 2); for (const q of s) seen.add(q.day); late += s.filter(q => q.rows.at(-1).say === 'yes').length; } assert.ok(seen.size > 60, `${seen.size} mornings`); assert.ok(late <= 40);
  const v = e => ({ points: 1, over: 0, ...e }); assert.match(O.endSay(Array(5).fill(v({ less: true }))).text, /one morning/); assert.match(O.endSay(Array(5).fill(v({ wind: true }))).text, /your side/); assert.match(O.endSay([v({})]).text, /^1 point out of 10/); assert.deepEqual(O.parse('[3,11,"x",10]'), [3, 10]); assert.deepEqual(O.parse('{'), []); assert.match(O.tallyText([3, 9]), /Best of 2 sets: 9 out of 10/);
});
test('talk in the car: one open question to the right person finds the worry, a loaded one never does, and the worry is true of the morning', async () => {
  const C = await import('../js/carpark.js'), { loadedShare } = await import('../js/runs.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, o = load('obs-stevens.json'), obs = o.days || o, all = load('map/runs.json').runs, runs = Object.keys(all).map(id => ({ ...all[id], id, walk: 2 })), list = playable(days, '2026-12-29'), kept = {}, brief = d => kept[d] ||= read(days, d, 0, nws[d], obs[d]), kinds = {}, who = {}; let n = 5; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 80; i++) {
    const set = C.deal(runs, list, brief, r); assert.equal(set.length, C.ROUNDS); assert.equal(new Set(set.map(q => q.kind)).size, C.ROUNDS); assert.equal(new Set(set.map(q => q.day)).size, C.ROUNDS);
    for (const q of set) {
      kinds[q.kind] = (kinds[q.kind] || 0) + 1; assert.equal(new Set(q.people.map(p => p.who)).size, 4); const at = q.people.findIndex(p => p.on), b = q.b; assert.equal(at < 0, q.kind === 'none'); if (at >= 0) who[q.people[at].kind] = (who[q.people[at].kind] || 0) + 1;
      if (q.kind === 'wind') assert.ok(b.new72 >= 3 && loadedShare(q.run.faces, b.windFrom) >= 0.5 && b.windBy !== 'guess'); if (q.kind === 'snow') assert.ok(b.new24 >= 5 || b.forecast.day[1] >= 5); assert.equal(q.kind === 'time', q.car > q.need, 'the clock can be checked against the plan');
      const open = [{ at: Math.max(0, at), how: 'open' }]; for (const plan of Object.keys(C.PLANS)) { const v = C.judge(q, open, plan), said = C.goRound(q, plan); assert.equal(v.points, 1 + said.every(p => p.ok)); assert.equal(said.filter(p => !p.ok).length <= 1, true); assert.doesNotMatch([v.title, v.text, v.tell, ...said.map(p => p.say)].join(' '), /\bsafe|undefined|NaN|null/); }
      if (at >= 0) { for (const how of ['push', 'scale']) assert.equal(C.heard(q, [{ at, how }]), false); assert.equal(C.judge(q, [], 'go').points, 0); assert.equal(C.judge(q, [], 'home').points, 1); assert.equal(C.goRound(q, 'go')[at].ok, false); }
      assert.doesNotMatch([...C.facts(q), ...q.people.flatMap(p => [p.line, p.open, p.shut])].join(' '), /\bsafe|undefined|NaN|null| 1 hours/);
    }
  }
  for (const k of Object.keys(C.WORRIES)) assert.ok(kinds[k] >= 10, `${k} ${kinds[k]}`); assert.ok(who.quiet >= Math.max(who.saw, who.clock, who.keen), JSON.stringify(who));
  const v = e => ({ points: 1, ok: true, found: true, shut: 0, ...e }); assert.match(C.endSay(Array(4).fill(v({ ok: false }))).text, /that is the answer/); assert.match(C.endSay(Array(4).fill(v({ found: false, ask: true, shut: 1 }))).text, /one answer/); assert.match(C.endSay(Array(4).fill(v({ found: false, ask: true }))).text, /small stuff/); assert.deepEqual(C.parse('[3,9,"x",8]'), [3, 8]); assert.match(C.tallyText([3]), /Best of 1 set: 3 out of 8/);
});
test('give the morning talk: three lines that matter, every reason checks out, and how the day turned out makes no difference', async () => {
  const B = await import('../js/briefing.js'), { fit } = await import('../js/week.js'), { loadedShare } = await import('../js/runs.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, o = load('obs-stevens.json'), obs = o.days || o, all = load('map/runs.json').runs, lines = load('lines.json'), walk = Object.fromEntries((lines.lines || lines).map(l => [l.id, l.walk || 0])), runs = Object.keys(all).map(id => ({ ...all[id], id, walk: walk[id] })), list = playable(days, '2026-12-29'), kept = {}, brief = d => kept[d] ||= read(days, d, 0, nws[d], obs[d]), lead = {}; let n = 5; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (const run of runs) for (const leave of B.STARTS) for (const d of list) {
    const b = brief(d), q = B.round(run, b, leave, r); if (!q) continue; lead[q.lead] = (lead[q.lead] || 0) + 1; const of = k => q.lines.find(v => v.key === k), no = q.lines.filter(v => v.say === 'no').map(v => v.key), maybe = q.lines.find(v => v.say === 'maybe')?.key, words = JSON.stringify(B.lines(run, b, leave)); assert.equal(JSON.stringify(B.lines(run, { ...b, k: 0, reveal: null, danger: { ...b.danger } }, leave)), words); assert.notEqual(fit(b, run), 'no');
    assert.equal(q.lines.length, B.LINES); assert.equal(new Set(q.lines.map(v => v.key)).size, B.LINES); assert.equal(q.lines.filter(v => v.say === 'yes').length, B.SAY); assert.ok(no.length >= 3); if (of('wind')?.say === 'yes') assert.ok(loadedShare(run.faces, b.windFrom) >= 0.5); if (of('wind')?.say === 'no') assert.ok((b.windMph ?? 0) < 12 || loadedShare(run.faces, b.windFrom) < 0.25 || b.windBy !== 'forecast');
    assert.equal(B.judge(q, q.want).points, 2); assert.equal(B.judge(q, no.slice(0, 3)).points, 0); assert.equal(B.judge(q, [q.lead, ...no.slice(0, 2)]).points, 1); if (maybe) assert.equal(B.judge(q, [q.lead, q.want[1], maybe]).points, 2, 'one that could go either way never costs a point'); const back = B.judge(q, [...q.want].reverse()); assert.equal(back.points, q.opens.includes(q.want[2]) ? 2 : 1); assert.ok(q.opens.includes(q.lead));
    assert.doesNotMatch([words, B.judge(q, no.slice(0, 3)).text, B.judge(q, [q.lead, ...no.slice(0, 2)]).text, B.judge(q, q.want).text, back.text, back.ask].join(' '), /\bsafe|undefined|NaN|null| 1 hours|\b1 inches/);
  }
  for (const k of ['rain', 'snow', 'due', 'wind', 'temp', 'clock']) assert.ok(lead[k] >= 10, `${k} opens ${lead[k]}`); const seen = new Set();
  for (let i = 0; i < 40; i++) { const s = B.deal(runs, list, brief, r); assert.equal(s.length, B.ROUNDS); assert.equal(new Set(s.map(q => q.day)).size, B.ROUNDS); assert.ok(new Set(s.map(q => q.lead)).size >= 3); assert.ok(new Set(s.map(q => q.run.id)).size >= 3); for (const q of s) seen.add(q.day); } assert.ok(seen.size > 40, `${seen.size} mornings`);
  const v = e => ({ points: 1, over: 0, lead: false, wind: false, ...e }); assert.match(B.endSay(Array(5).fill(v({ lead: true }))).text, /could change the plan/); assert.match(B.endSay(Array(5).fill(v({ over: 1 }))).text, /do differently/); assert.match(B.endSay(Array(5).fill(v({ wind: true }))).text, /your side/); assert.deepEqual(B.parse('[3,11,"x",10]'), [3, 10]); assert.deepEqual(B.parse('{'), []); assert.match(B.tallyText([3, 9]), /Best of 2 sets: 9 out of 10/);
});
test('every drill has its button on the start screen, under a heading', async () => {
  const M = await import('../js/misses.js'), html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8'), box = html.slice(html.indexOf('<div id="drills"'), html.indexOf('beacon/index.html"><b>')), keys = [...main.match(/drillKeys = \[(.+)\];/)[1].matchAll(/\['(\w+)', '(\w+)'/g)];
  assert.deepEqual(keys.map(k => k[2]).sort(), Object.keys(M.DRILLS).sort()); assert.deepEqual(keys.map(k => k[1]).sort(), [...box.matchAll(/button id="(\w+)"/g)].map(m => m[1]).sort()); assert.ok(box.indexOf('<h4>') < box.indexOf('<button'));
  const file = new RegExp(main.match(/const FILE = \/(.+)\/;/)[1]); for (const k of keys) assert.ok(file.test(k[2]), `${k[2]} comes back from a backup`);
});
test('the end of the day: one card to read, the rest folded, and nothing folded when it went badly', async () => {
  const E = await import('../js/endcards.js'), c = (id, good = true) => ({ id, good }), all = Object.keys(E.CARDS).map(id => c(id)), html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.deepEqual(E.pick([c('last'), c('packEnd')], 'road'), { first: '', fold: [] }); for (const how of ['caught', 'buried']) assert.deepEqual(E.pick(all, how).fold, []);
  assert.equal(E.pick([c('cloudEnd'), c('trailEnd', false), c('meetEnd', null)], 'road').first, 'trailEnd', 'what went wrong comes first'); assert.equal(E.pick([c('cloudEnd'), c('meetEnd', null), c('longEnd', null)], 'road').first, 'meetEnd'); const p = E.pick(all, 'turned'); assert.equal(p.first, 'cloudEnd'); assert.deepEqual([p.first, ...p.fold].sort(), Object.keys(E.CARDS).sort(), 'nothing is lost');
  const over = html.slice(html.indexOf('<div id="over"'), html.indexOf('<section id="season"')), at = ['moreGo', ...Object.keys(E.CARDS), 'backUp'].map(id => over.indexOf(`id="${id}"`)); assert.deepEqual(at, [...at].sort((a, b) => a - b), 'in the order they are on the page'); assert.ok(at[0] > 0);
});
test('the drive home: only things that happened, an honest partner, and a log that can be trusted', async () => {
  const D = await import('../js/drivehome.js'), quiet = { how: 'road' }, full = { how: 'road', signs: ['crack', 'hollow', 'snow', 'slide', 'whumpf'], down: 200, up: 90, skipped: 2, falls: 3, late: true, worse: true, long: 43, kept: true, ontime: true, talked: true, line: true, note: true };
  for (const how of ['caught', 'buried', 'home']) assert.equal(D.moments({ ...full, how }), null, how);
  let d = D.moments(quiet); assert.deepEqual([d.close, d.shock, d.top], [[{ k: 'none', n: 0 }], [{ k: 'none', n: 0 }], null]); assert.deepEqual(d.again.map(m => m.k), ['clear', 'none']); assert.match(D.reply(d, 'close', d.close[0]), /good luck/);
  d = D.moments(full); assert.equal(d.close.length, 5); assert.equal(d.top.k, 'slide'); assert.deepEqual(d.close.map(m => m.k), ['crack', 'down', 'slide', 'whumpf', 'none'], 'the closest calls stay, in an order that says nothing'); assert.ok(!d.again.some(m => m.k === 'clear'));
  assert.match(D.reply(d, 'close', { k: 'slide', n: 0 }), /^Same\./); assert.match(D.reply(d, 'close', { k: 'crack', n: 0 }), /^Fair\. .*when the snow let go/); assert.match(D.reply(d, 'close', { k: 'none', n: 0 }), /keep thinking/);
  assert.equal(D.textOf('close', D.moments({ how: 'road', down: 122 }).top), 'Skiing 400 ft on or under suspect slopes'); assert.equal(D.moments({ how: 'road', down: 20 }).top, null); assert.ok(!D.moments({ how: 'road', down: 20 }).again.some(m => m.k === 'clear'), 'a little suspect ground is not none'); assert.equal(D.moments({ ...quiet, how: 'turned' }).again[0].k, 'turned');
  // Every answer to every question reads well, survives the log, and never calls anything safe or thanks luck
  const said = {}; for (const q of D.ORDER) for (const k of [...Object.keys({ close: D.CLOSE, shock: D.SHOCK, again: D.AGAIN }[q]), 'none']) { const m = { k, n: k === 'long' ? 45 : 2 }, s = D.textOf(q, m) + ' ' + D.reply(q === 'close' && k !== 'none' ? { ...d, top: m } : d, q, m); assert.doesNotMatch(s, /\bsafe|undefined|NaN|=>/, s); assert.doesNotMatch(D.textOf(q, m), /\b(I|you|your)\b/i); said[q] = m; const h = { close: { k: 'none', n: 0 }, shock: { k: 'none', n: 0 }, again: { k: 'none', n: 0 }, [q]: m }; assert.deepEqual(D.clean(JSON.parse(JSON.stringify(D.keep(h)))), h); assert.doesNotMatch(Object.values(D.card(h)).join(), /undefined/); }
  for (const x of [d, D.moments(quiet)]) for (const m of x.close) { const e = D.endSay(x, { close: m }); assert.match(e.text, /doesn't say the plan was good/); assert.equal(e.good, x.top && m.k === x.top.k ? true : null); }
  const ok = { close: ['fall', 1], shock: ['none', 0], again: ['turned', 0] }; for (const bad of [null, 'x', [], {}, { ...ok, close: ['toString', 0] }, { ...ok, close: ['fall', '<b>'] }, { ...ok, shock: ['fall', -1] }, { ...ok, again: ['fall', 0] }, { ...ok, close: ['down', 1e9] }]) assert.equal(D.clean(bad), null, JSON.stringify(bad));
  // The newest answers about this run, and nothing from a day that ended badly
  const log = [{ line: 'a', day: '1', how: 'road', home: ok }, { line: 'a', day: '2', how: 'turned', home: { ...ok, close: ['dark', 0] } }, { line: 'b', day: '3', how: 'road', home: ok }, { line: 'a', day: '4', how: 'buried', home: ok }, { line: 'a', day: '5', how: 'road' }, null]; assert.deepEqual([D.last(log, 'a').day, D.last(log, 'a').close.k, D.last(log, 'c'), D.last(null, 'a')], ['2', 'dark', null, null]);
});
test('a mixed bag: five different drills, more of what you miss, and a fair score', async () => {
  const B = await import('../js/mixed.js'), M = await import('../js/misses.js'), keys = Object.keys(M.DRILLS); let n = 5; const r = () => (n = n * 16807 % 2147483647) / 2147483647, count = (all, times = 3000) => { const c = {}; for (let i = 0; i < times; i++) for (const k of B.deal(all, r)) c[k] = (c[k] || 0) + 1 / times; return c; };
  assert.deepEqual(Object.values(B.HEADS).flat().sort(), [...keys].sort(), 'every drill is under one heading');
  // The headings here are the ones on the start screen
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8'), id = Object.fromEntries([...main.match(/drillKeys = \[(.+)\];/)[1].matchAll(/\['(\w+)', '(\w+)'/g)].map(m => [m[1], m[2]])), box = html.slice(html.indexOf('<div id="drills"'), html.indexOf('beacon/index.html"><b>')).split('<h4>').slice(1).map(b => [...b.matchAll(/button id="(\w+)"/g)].map(m => id[m[1]]).sort());
  assert.deepEqual(box, Object.values(B.HEADS).map(h => [...h].sort())); const opens = main.match(/bagOpen = \{(.+)\};/)[1]; for (const k of keys) assert.ok(opens.includes(`${k}: () =>`), k); assert.match(main, /const FILE = [^;]*\bmixed\b/);
  for (let i = 0; i < 300; i++) { const d = B.deal({}, r); assert.equal(d.length, 5); assert.equal(new Set(d).size, 5); for (const h of Object.values(B.HEADS)) assert.ok(d.some(k => h.includes(k))); assert.ok(!d.includes(B.swap(d, {}, r))); }
  const even = count({}); for (const k of keys) assert.ok(even[k] > 0.85 * B.SIZE / keys.length, `${k} ${even[k]}`); const lean = count({ ...Object.fromEntries(keys.map(k => [k, [[], [], []]])), steep: [['angle'], ['angle'], ['angle']] }); assert.ok(lean.steep > 0.65 && keys.every(k => k === 'steep' || lean[k] > 0.15 && lean.steep > lean[k] * 2), JSON.stringify(lean));   // every new drill takes a little from each share, so the lean is measured against the others
  // Old misses fade out of the odds
  assert.equal(B.weight({ steep: [...Array(20).fill(['angle']), ...Array(10).fill([])] }, 'steep'), 1);
  // Every drill's own marking adds up to the same two points, and a miss says why
  const good = B.mark('views', { good: true, title: 'x' }), poor = B.mark('steep', { points: 0.5, right: false, off: 9, title: 'Steeper' }), spot = B.mark('where', { pts: 1, spot: 1, way: false, title: 'y' }); assert.deepEqual([good.points, good.why, spot.points], [2, '', 1]); assert.equal(poor.got, '½ of 2'); assert.match(poor.why, /how steep/); assert.match(spot.why, /up from down/);
  const e = B.endSay([good, poor, spot, good, good]); assert.equal(e.sum, 7.5); assert.equal(e.next, 'steep'); assert.match(e.text, /^7½ points out of 10\. What got past you/); const all = B.endSay(Array(5).fill(good)); assert.deepEqual([all.next, all.good], ['', true]); assert.doesNotMatch(all.text + all.title, /\bsafe/);
  assert.deepEqual(B.parse('[3,11,"x",7.5]'), [3, 7.5]); assert.deepEqual(B.parse('{'), []); assert.equal(B.tallyText(B.add([3], 7.5)), 'Best of 2 bags: 7½ out of 10.');
});
test('turn around here: moments the map really shows, turning around always counts, and pushing on into trouble never does', async () => {
  const K = await import('../js/turnback.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, lines = load('lines.json'), got = {}; let n = 5; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (const d of ['2025-12-26', '2024-11-20']) for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), { ...read(days, d, 0, nws[d]), k: 0 }, bin(l.id + '.trees'));
    for (const kind of Object.keys(K.KINDS)) {
      const at = n, q = K.find(t, kind, r); if (!q) continue; (got[kind] ||= new Set()).add(l.id); if (got[kind].size === 1) { const real = t.load; t.load = () => 1; const end = n; n = at; assert.deepEqual(K.find(t, kind, r), q, 'where the slab is makes no difference'); t.load = real; n = end; }
      for (const p of [q.here, ...q.ahead.pts, ...q.gentle.pts]) assert.ok(p.x >= q.patch.x && p.x <= q.patch.x + q.size && p.z >= q.patch.z && p.z <= q.patch.z + q.size, 'all of it is on the map'); assert.deepEqual(q.ahead.pts[0], q.here); assert.ok(q.now < q.turn && q.gentle.exposed <= q.ahead.exposed);
      const first = Math.min(q.ahead.top, q.gentle.top), last = Math.max(q.ahead.top, q.gentle.top); if (kind === 'clock') assert.ok(first > q.turn + 0.25); else assert.ok(last < q.turn - 0.3); if (kind === 'way' || kind === 'stuck') assert.ok(q.ahead.exposed >= 80); else assert.ok(q.ahead.exposed <= 24 && !q.sign); assert.equal(q.gentle.exposed >= 80, kind === 'stuck');
      for (const [, s] of K.facts(t, q)) assert.doesNotMatch(s, /undefined|NaN|null|suspect|\bsafe/); assert.equal(K.judge(q, q.best, q.why[0]).points, 2);
      for (const go of Object.keys(K.CHOICES)) for (const [why] of q.reasons) { const v = K.judge(q, go, why); assert.doesNotMatch(v.title + v.text, /undefined|NaN|null|\bsafe/); if (go === 'down') assert.ok(v.points >= 1 && v.text.length > 30); if (go === 'on' && kind !== 'fine') assert.equal(v.points, 0); if (v.bait) assert.ok(v.points < 2); }
    }
  }
  for (const k of Object.keys(K.KINDS)) assert.ok(got[k]?.size >= 2, `${k}: ${got[k]?.size}`); for (let i = 0; i < 20; i++) { const d = K.deal(r); assert.equal(d.length, K.ROUNDS); assert.equal(new Set(d).size, 4); }
  const v = o => ({ points: 0, push: false, kind: 'fine', go: 'down', bait: false, reason: false, ...o }); assert.match(K.endSay(Array(5).fill(v({ push: true, kind: 'clock', go: 'on' }))).text, /if you keep it/); assert.match(K.endSay(Array(5).fill(v({ push: true, kind: 'way', go: 'on' }))).text, /hangs over/); assert.equal(K.endSay(Array(5).fill(v({ points: 2, reason: true }))).good, true);
  assert.deepEqual(K.add(K.parse('[3,11,"x",10]'), 4), [3, 10, 4]); assert.deepEqual(K.parse('{'), []); assert.match(K.tallyText([3, 9]), /Best of 2 sets: 9 out of 10/);
});
test('count heads: a wait the map really shows, one next step that fits it, and nobody comes to harm', async () => {
  const H = await import('../js/heads.js'), { sees } = await import('../js/stops.js'), P = await import('../js/plan.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, lines = load('lines.json'), got = {}; let n = 5; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (const d of ['2025-12-26', '2024-11-20']) for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), { ...read(days, d, 0, nws[d]), k: 0 }, bin(l.id + '.trees'));
    for (const kind of Object.keys(H.KINDS)) {
      const at = n, q = H.find(t, kind, r); if (!q) continue; (got[kind] ||= new Set()).add(l.id); if (got[kind].size === 1) { const real = t.load; t.load = () => 1; const end = n; n = at; assert.deepEqual(H.find(t, kind, r), q, 'where the slab is makes no difference'); t.load = real; n = end; }
      for (const p of [...q.pts, q.look]) assert.ok(p.x >= q.patch.x && p.x <= q.patch.x + q.size && p.z >= q.patch.z && p.z <= q.patch.z + q.size, 'all of it is on the map'); assert.ok(t.height(q.pts[0].x, q.pts[0].z) > t.height(q.me.x, q.me.z) + 45, 'down to you'); assert.equal(q.gone < q.need, kind === 'wait'); assert.ok(q.lost >= 1 && q.lost <= q.gone); assert.ok(q.seen[q.at], 'last seen where you could see');
      for (const p of P.walk([q.me, q.look], 14)) assert.ok(!P.spot(t, p.x, p.z).suspect); const blank = q.dots.filter((_, i) => !q.seen[i]); if (kind === 'back') assert.ok(q.hid <= 0.12); else assert.ok(blank.length >= 4 && !q.seen[q.at + 1], 'gone where the ground hides them'); if (kind === 'move') assert.ok(blank.filter(p => sees(t, q.look, p)).length >= blank.length * 0.75, 'the blue spot really shows more');
      assert.equal(H.judge(q, q.best, q.why).points, 2); for (const go of Object.keys(H.CHOICES)) for (const [why] of q.reasons) { const v = H.judge(q, go, why); assert.equal(v.points === 2, go === q.best && why === q.why); if (kind !== 'wait' && go === 'wait') assert.equal(v.points, 0, 'late, and still waiting'); assert.doesNotMatch(v.title + v.text, /undefined|NaN|null|\bsafe|\b1 minutes/); }
      assert.doesNotMatch([...H.facts(q).flat(), H.after(q)].join(' '), /undefined|NaN|null|suspect|\bsafe|hurt|buried|slide|\b1 minutes/);
    }
  }
  for (const k of Object.keys(H.KINDS)) assert.ok(got[k]?.size >= 6, `${k}: ${got[k]?.size}`); for (let i = 0; i < 20; i++) { const d = H.deal(r); assert.equal(d.length, H.ROUNDS); assert.equal(new Set(d).size, 4); } assert.equal(H.minute(12 + 5 / 60), '12:05 PM');
  const v = e => ({ points: 0, sit: false, rush: false, call: false, reason: false, ...e }); assert.match(H.endSay(Array(5).fill(v({ sit: true }))).text, /tells you nothing/); assert.match(H.endSay(Array(5).fill(v({ rush: true }))).text, /quick/); assert.equal(H.endSay(Array(5).fill(v({ points: 2, call: true, reason: true }))).good, true); assert.deepEqual(H.add(H.parse('[3,11,"x",10]'), 4), [3, 10, 4]); assert.deepEqual(H.parse('{'), []); assert.match(H.tallyText([3, 9]), /Best of 2 sets: 9 out of 10/);
});
test('say it over the radio: seen from your stop and not from above, sides from Robin, and words that are marked fairly', async () => {
  const R = await import('../js/radio.js'), P = await import('../js/plan.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, lines = load('lines.json'); let n = 5, runs = 0, asked = 0; const r = () => (n = n * 16807 % 2147483647) / 2147483647, kinds = {}, spots = [0, 0, 0, 0], sum = {}, sides = {};
  for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, '2025-12-26', 0, nws['2025-12-26']), bin(l.id + '.trees')), had = [], at = n, once = v => { t.load = () => v; n = at; return JSON.stringify(R.find(t, r)); }; assert.equal(once(0), once(1), 'where the slab is makes no difference'); if (!R.find(t, r)) continue; runs++;
    for (let i = 0; i < 6; i++) {
      const q = R.find(t, r, had); if (!q) continue; const { me, pal, tell, patch } = q; asked++; had.push(tell.kind); kinds[tell.kind] = (kinds[tell.kind] || 0) + 1; sides[q.side] = (sides[q.side] || 0) + 1; assert.ok(R.sees(t, me, tell, 2) && !R.sees(t, pal, tell, 1) && !R.trees(t, me, tell), 'you can see it, and Robin cannot');
      for (const p of [me, pal, tell]) assert.ok(p.x > patch.x && p.x < patch.x + R.SIZE && p.z > patch.z && p.z < patch.z + R.SIZE, 'all of it is on the map'); assert.ok(!P.spot(t, me.x, me.z).suspect && q.way.every(p => !P.spot(t, p.x, p.z).suspect)); assert.ok(q.ft >= 50 && q.ft < 900);
      assert.equal(q.says.length, 4); assert.equal(new Set(q.says.map(m => m.text)).size, 4); assert.equal(q.says.filter(m => m.points === 2).length, 1); spots[q.says.findIndex(m => m.points === 2)]++; const good = q.says.find(m => m.how === 'good'), swap = q.says.find(m => m.how === 'mirror'); assert.ok(good.text.includes(`your ${q.side}`) && !swap.text.includes(`your ${q.side}`)); assert.equal(good.text.replace(/left|right/g, ''), swap.text.replace(/left|right/g, ''), 'only the side gives it away');
      q.says.forEach((m, k) => { const v = R.judge(q, k), a = R.answer(q, m.how); assert.equal(v.points, m.points); for (const s of [m.text, v.title, v.text, a]) { assert.ok(s); assert.doesNotMatch(s, /\bsafe|undefined|NaN/); } for (const w of R.path(q, m.how)) assert.ok(w.pts.length > 1 && w.pts.every(p => Number.isFinite(p.x + p.z))); sum[m.how] = m.points; });
      const long = q.says.reduce((a, b) => (b.text.length > a.text.length ? b : a)); sum.longest = (sum.longest || 0) + long.points;
    }
  }
  assert.ok(runs >= 7, `${runs} runs`); for (const k of R.KINDS) assert.ok(kinds[k] >= 2, `${k} ${kinds[k]}`); assert.ok(spots.every(v => v > 2) && sides.left > 5 && sides.right > 5, 'the answer moves around'); assert.ok(sum.longest < asked * 1.6, `${sum.longest} for ${asked}`);
  // Facing down the map, your left is the map's right
  assert.equal(R.side({ x: 0, z: 0 }, { x: 0, z: 100 }, { x: 20, z: 50 }), 'left'); assert.equal(R.side({ x: 0, z: 0 }, { x: 0, z: 100 }, { x: -20, z: 50 }), 'right');
  const q = k => ({ tell: { kind: k }, side: 'left', ft: 200 }); for (const k of ['cliff', 'people']) { assert.equal(R.worth(q(k), 'good'), 2); for (const h of ['noact', 'nowhere', 'nowhat', 'long']) assert.equal(R.worth(q(k), h), 1, `${k} ${h}`); for (const h of ['vague', 'clear']) assert.equal(R.worth(q(k), h), 0); } assert.equal(R.worth(q('cliff'), 'mirror'), 0); assert.equal(R.worth(q('people'), 'mirror'), 1);
  const v = (how, points) => ({ how, points, mirror: how === 'mirror' }); assert.match(R.endSay([v('mirror', 0), v('mirror', 0), v('good', 2), v('good', 2), v('good', 2)]).text, /^6 points out of 10.*swapped/); assert.equal(R.endSay(Array(5).fill(v('good', 2))).good, true); assert.match(R.endSay(Array(5).fill(v('vague', 0))).text, /worried voice/);
  assert.deepEqual(R.add(R.parse('[3,11,"x",10]'), 4), [3, 10, 4]); assert.deepEqual(R.parse('{'), []); assert.match(R.tallyText([3, 9]), /Best of 2 sets: 9 out of 10/);
});
test('pack for the day: the morning says what matters, and it moves the clock and nothing else', async () => {
  const K = await import('../js/packing.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, lines = load('lines.json'), list = playable(days, '2026-12-29'), had = new Set(), l = lines.find(q => q.id === 'licht-s'), g = new Uint16Array(bin('licht-s.u16')), wood = bin('licht-s.trees');
  const plan = (day, leave) => { const t = new RealTerrain(l, g, read(days, day, 0, nws[day]), wood), c = new Climb(t, analyseUp(t, suggest(t)), 1, leave); return { t, c, o: outing(c) }; };
  for (let i = 0; i < list.length; i += 9) {
    const { t, c, o } = plan(list[i]), need = K.needs(t, o), all = Object.keys(need); all.forEach(k => had.add(k)); assert.ok(all.length < K.ORDER.length - 2 && !need.soup && !need.chair); for (const s of [...K.facts(t, o), ...Object.values(need)]) assert.doesNotMatch(s, /NaN|undefined|null|\bsafe/, list[i]);
    const right = K.cost(all, t, o, c.total), empty = K.cost([], t, o, c.total), full = K.cost(K.ORDER, t, o, c.total); assert.equal(right.up + right.down, 0); assert.equal(empty.missed.length, all.length); assert.ok(right.weight < full.weight && (!all.length || right.weight < empty.up + empty.down), 'reading the morning beats all or nothing'); assert.equal(K.packCard(right, 'road').rows.every(r => r.ok), true);
    for (const v of [right, empty, full]) { const e = K.packCard(v, 'road'); assert.doesNotMatch(e.title + e.text + e.rows.map(r => r.text), /NaN|undefined|\bsafe/); for (const h of ['caught', 'buried', 'turned', 'home']) assert.equal(K.packCard(v, h), null); }
  }
  for (const k of K.ORDER) assert.ok(had.has(k) || ['soup', 'chair', 'lamp', 'teeth'].includes(k), `${k} matters some mornings`); assert.equal(K.packCard(null, 'road'), null);
  const late = plan('2025-12-26', 13.5), dark = K.cost(['food'], late.t, late.o, late.c.total); assert.ok(dark.missed.includes('lamp') && dark.down === K.THINGS.lamp.min && !dark.stops.includes('lamp')); assert.match(K.needs(plan('2025-12-26', 5).t, plan('2025-12-26', 5).o).lamp, /before sunrise/);
  // The clock moves by just that much. The signs, and your own turnaround time, stay where they belong
  const a = plan('2025-12-26').c, b = plan('2025-12-26').c; b.carry(30, 20); assert.ok(Math.abs(b.hourAt(b.S.length) - a.hourAt(a.S.length) - 0.5) < 1e-9); assert.ok(Math.abs(outing(b).car - outing(a).car - 20 / 60 - 0.5) < 0.02); assert.deepEqual(b.ev.map(e => [e.at, e.text]), a.ev.map(e => [e.at, e.text])); a.turnBy(10); b.turnBy(10); const at = c => c.ev.find(e => e.clock).at; assert.ok(at(b) < at(a) && Math.abs(b.hourAt(at(b)) - 10) < 0.05);
  assert.equal(K.heavy(['food', 'lamp', 'map', 'kit', 'goggles'], 4), 0); assert.ok(K.heavy(K.ORDER, 4) > 20);
});
test('one run, three kinds of day: real days of each kind, and a line that moves with the snow beats one that does not', async () => {
  const T = await import('../js/threedays.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, o = load('obs-stevens.json'), obs = o.days || o, lines = load('lines.json'), rd = d => read(days, d, 0, nws[d], obs[d]);
  const list = playable(days, '2026-12-29'), kind = d => T.kindOf(rd(d)), by = Object.fromEntries(T.KINDS.map(k => [k, list.filter(d => kind(d) === k)])); for (const k of T.KINDS) { assert.ok(by[k].length >= 8, `${k} ${by[k].length}`); for (const d of by[k]) assert.doesNotMatch(T.ask(k, rd(d)), /NaN|undefined|null|suspect|slab|\bsafe/, d); }
  let seed = 11, asked = 0, tried = 0, moved = 0, stuck = 0; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, seen = new Set(by.storm.slice(1)); assert.equal(T.deal(list, kind, r, d => seen.has(d))[0], by.storm[0]); assert.equal(T.deal(by.wind, kind, r), null);
  const raw = p => { const b = readFileSync(new URL('../data/lines/' + p, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  for (const l of lines) for (let n = 0; n < 2; n++) {
    const ds = T.deal(list, kind, r), ts = ds.map((d, i) => new RealTerrain(l, new Uint16Array(raw(l.id + '.u16')), rd(d), raw(l.id + '.trees'), i === 2 ? T.HOUR : 0)), ways = ts.map((t, i) => T.best(t, T.survey(t, T.KINDS[i]))); tried++; assert.ok(ts[2].corn);
    ways.forEach((w, i) => { assert.ok(T.done(ts[i], w)); assert.ok(w.every((p, k) => !k || p.z >= w[k - 1].z) && w.every(p => Math.abs(p.x) <= ts[i].half)); }); if (!T.fair(ts, ways)) continue; asked++;
    const judge = p => p.map((q, i) => T.judge(ts[i], T.KINDS[i], q, ways[i])), good = judge(ways), down = [{ x: 0, z: 22 }, { x: 0, z: ts[0].length }], one = judge([down, down, down]), e = T.endSay(ts, ways, good), s = T.endSay(ts, [down, down, down], one);
    assert.ok(good.every(v => v.grade === 'good')); assert.equal(e.sum, 3); assert.ok(s.same); assert.match(s.text, /same line three times/); assert.ok(s.sum < 3); moved += e.sum; stuck += s.sum; for (const t of [e, s, ...good, ...one]) assert.doesNotMatch(t.text, /\bsafe|NaN|undefined/);
  }
  assert.ok(asked >= tried / 3 && stuck < moved * 0.6, `${asked} of ${tried}, ${stuck} against ${moved}`); console.log('three days', asked, 'of', tried, 'moving', moved, 'straight', stuck);
  assert.deepEqual(T.parse('[3,4,"x",1]'), [3, 1]); assert.deepEqual(T.parse('{'), []); assert.match(T.tallyText([3, 1]), /1 of 2 rounds/); assert.equal(T.apart({ length: 500 }, [{ x: 0, z: 22 }, { x: 0, z: 500 }], [{ x: 0, z: 22 }, { x: 0, z: 500 }]), 0);
});
test('where am I: a few places that fit, new bearings from the one you pick, and the way back up', async () => {
  const B = await import('../js/bearing.js'), R = await import('../js/refix.js'), { Recorder, recText, pack, unpack } = await import('../js/replay.js'), { STOCK } = await import('../js/skier.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, lines = load('lines.json'); let many = 0, n = 0;
  for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(days, '2026-03-19', 0, nws['2026-03-19']), bin(l.id + '.trees')); t.load = () => 0; const line = [{ x: 0, z: 22 }, { x: 60, z: t.length * 0.4 }, { x: 0, z: t.length }], s = new Sim(t.seed, t), rec = new Recorder(); s.setSpots([]); s.nav = new B.Nav(t, B.legs(t, line)); s.sure = new R.Sure(t, s.p); assert.equal(R.canAsk(s), false);
    while (s.p.z < t.length * 0.45 && s.time < 200 && !s.over) { rec.see(s); s.nav.step(s.p, s.heading, 1 / 120); s.sure.step(s); s.step({ steer: Math.sin(s.time * 2.6) * 0.8, brake: s.speed > 9 }); } s.tumble = 0; s.grounded = true; if (s.over || !R.canAsk(s)) continue; n++;
    const from = s.sure.at, all = R.places(t, s.p, from), me = all.filter(q => q.me); assert.ok(from.top); assert.equal(me.length, 1); assert.ok(Math.hypot(me[0].x - s.p.x, me[0].z - s.p.z) < 1e-9); assert.ok(all.length <= R.MOST); if (all.length > 1) many++;
    const h = t.height(s.p.x, s.p.z); for (const [i, q] of all.entries()) {
      assert.ok(Math.abs(t.height(q.x, q.z) - h) < 4, `${l.id} ${q.name} is at your altitude`); if (i) assert.ok(q.x >= all[i - 1].x); for (const o of all) assert.ok(o === q || Math.hypot(o.x - q.x, o.z - q.z) >= R.WIDE);
      const L = R.again(t, line, q); assert.ok(L.length >= 1 && L.length <= B.MOST); assert.deepEqual(L[0].from, { x: q.x, z: q.z }); assert.ok(L[0].ft < B.altitude(t, q) - 20, `${l.id} ${q.name} goes down`); assert.ok(L.at(-1).to.z >= t.length - 1); assert.doesNotMatch(R.tellText(q.tell, from) + R.legSay(L[0], q.name), /\bsafe|undefined|NaN/);
    }
    // Back up the tracks: at the top again, no richer for it, and the recording still plays
    const was = s.trail.length, end = { ...s.p }, legs = s.nav.legs; assert.ok(R.minutes(t, s.p, from) >= 15); assert.match(R.backText(t, s.p, from), /to the top: [\d,]+ ft up, about \d+ min/); R.goBack(s, rec, from); assert.ok(Math.hypot(s.p.x - from.x, s.p.z - from.z) < 1e-9 && s.speed === 0 && s.score <= from.score); assert.ok(Math.abs(rec.pts.length - s.time * 3) < 3);
    const next = s.trail.length; for (let i = 0; i < 1200; i++) { rec.see(s); s.step({ steer: Math.sin(s.time * 2.6) * 0.8, brake: s.speed > 9 }); } const run = unpack(pack({ score: 1, how: 'road', time: s.time, name: '', look: STOCK, mine: 0, plan: line, ev: [], rec: recText(rec) })); assert.ok(run); const last = run.pts.at(-1); assert.ok(Math.hypot(last.x - s.p.x, last.z - s.p.z) < 12, l.id);
    const j = B.judge(t, legs, s.trail, 'road', [{ legs, from: 0, to: was, next }]); assert.ok(j.rows.length >= 2); assert.equal(B.judge(t, legs, s.trail, 'buried', []), null); assert.ok(end.z > from.z);
  }
  assert.ok(n >= lines.length * 0.7 && many >= n * 0.7, `${many} of ${n} had more than one place`);
  assert.equal(R.said([], 'road'), null); assert.equal(R.said([{ back: true, mins: 20 }], 'buried'), null); const bad = R.said([{ right: true, off: 0 }, { right: false, off: 120 }], 'road'); assert.equal(bad.good, false); assert.match(bad.text, /right once\. The worst miss was 390 ft/); assert.match(R.said([{ right: true, off: 0 }], 'road').text, /had it right/); assert.match(R.said([{ back: true, mins: 25 }], 'road').text, /25 minutes/);
});
test('a cursor on the map stays on it, reads the lines, and never says what is suspect', async () => {
  const C = await import('../js/cursor.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, l = load('lines.json')[0], t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), read(load('snotel-791.json').days, '2026-02-15'), bin(l.id + '.trees'));
  const a = C.begin(t, { x: 0, z: 22 }, 1, null); assert.deepEqual(a, { x: 0, z: 52 }); assert.equal(C.begin(t, { x: 0, z: t.length }, -1, null).z, t.length - 30); let p = a; for (let i = 0; i < 400; i++) p = C.move(t, p, C.LEAP, C.LEAP); assert.ok(p.x < t.half && p.z === t.length);
  let n = 0; for (let x = -t.half + 20; x < t.half; x += 40) for (let z = 20; z < t.length; z += 40) { const s = C.read(t, { x, z }, { last: { x: 0, z: 22 } }); assert.match(s, /^[\d,]+ ft\. \d+°, facing (north|south)?(east|west)?/); assert.doesNotMatch(s, /suspect|safe|loaded|NaN|undefined/); n++; } assert.ok(n > 50);
  const spare = C.read(t, a, { spare: true, goal: { x: 0, z: 22 }, name: 'B' }); assert.match(spare, /^B\. .*to the top flag\.$/); assert.doesNotMatch(spare, /°/);
});

test('your first season: ticks come from what is kept, in order, and nothing is locked', async () => {
  const F = await import('../js/firstseason.js'), ids = F.STEPS.map(s => s.id), none = { log: [], guide: null, calls: 0, wind: 0, track: 0, stops: 0, weeks: 0, beacon: 0 }; assert.equal(ids.length, 8); assert.equal(new Set(ids).size, 8);
  assert.deepEqual(F.ticks(none), []); assert.equal(F.next([]).id, 'guide'); assert.equal(F.next([], 'no').id, 'call'); assert.equal(F.next(ids.filter(k => k !== 'guide'), 'no').id, 'guide'); assert.equal(F.next(ids), null);
  // The guided day is a first day, not a real one of your own. A day that ended badly ticks nothing, and turning around counts
  assert.deepEqual(F.ticks({ ...none, log: [{ ...FIRST, how: 'road' }] }), ['guide']); for (const how of ['buried', 'caught', 'home']) assert.deepEqual(F.ticks({ ...none, log: [null, 'x', { day: '2026-02-15', line: 'licht-s', how }] }), []);
  assert.deepEqual(F.ticks({ ...none, log: [{ day: '2026-02-15', line: 'licht-s', how: 'turned' }] }), ['guide', 'day']); assert.deepEqual(F.ticks({ ...none, log: 'x', stops: 1, beacon: 1 }), ['stops', 'beacon']);
  const c = F.card(['guide', 'call'], ['guide']); assert.equal(c.step, 'wind'); assert.match(c.text, /^Ticked off: read a morning\./); assert.equal(c.count, '2 of 8'); assert.doesNotMatch(F.card(['guide']).text, /Ticked/);
  const end = F.card(ids); assert.equal(end.step, null); assert.match(end.text, /practice, not training/);
});

test('names on the map keep off each other and off the dots', async () => {
  const { names } = await import('../js/plan.js'), hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  for (const dots of [[[356, 96], [350, 74], [346, 78]], [[200, 100], [212, 96], [206, 118]], [[8, 10], [14, 30], [40, 12]], [[380, 200], [382, 226], [300, 210]]]) { const out = names(dots.map(([x, y], i) => ({ s: ['You', 'Better', 'Start'][i], x, y })), 390); for (const [i, a] of out.entries()) { assert.ok(a.box[0] >= 0 && a.box[2] <= 390 && a.box[1] >= 0); for (const b of out.slice(i + 1)) assert.ok(!hit(a.box, b.box), JSON.stringify([dots, a, b])); } }
  assert.deepEqual(names([{ s: 'You', x: 100, y: 100 }], 390).map(n => [n.x, n.y, n.a]), [[116, 105, 'left']]);
});

test('planning for a friend: every run asks for a better plan than the lazy one, there is always one that fits, and the day is judged on the person', async () => {
  const F = await import('../js/friend.js'), M = await import('../js/meet.js'), { route: way } = await import('../js/tour.js'), words = []; let missed = 0;
  for (const l of lines) for (const day of ['2025-12-26', '2025-02-10', '2026-01-05']) {
    const t = new RealTerrain(l, grid(l.id), read(days, day, 0, nws[day], obs[day]), trees(l.id)), snow = { inches: t.dayInfo.new24, crew: 1, old: null }; assert.ok(F.kinds(t).includes(F.first(t)));
    for (const kind of F.kinds(t)) {
      const f = F.make(t, kind, 1, snow), line = [{ x: 0, z: 22 }, { x: 0, z: t.length }], day2 = (pts, leave, turn, stops) => { const up = analyseUp(t, pts, f.pace, snow), c = new Climb(t, up, 1, leave); c.turnBy(turn); for (let i = 0; i < 9999 && !c.over; i++) { c.walk(1, 0, true); if (c.ask) { c.ask.slides = false; c.answer(true); } } assert.equal(c.over, 'top'); const o = outing(c); return { up: c.result, day: o, turn, passed: c.passed, line, stops, miles: l.walk || 0, how: 'road' }; };
      assert.deepEqual(f, F.make(t, kind, 1, snow), 'the same friend every time'); assert.ok(f.wants.length === 2 && new Set(f.wants).size === 2, l.id);
      const lazy = day2(suggest(t), 7.5, 0, []), last = f.by && Math.max(...TURNS.filter(h => h <= f.by - 0.1 - downHours(lazy.up.gain, l.walk || 0) - 0.1)), good = day2(f.track ? way(t, upStart(t), { x: 0, z: 6 }, null, 0.16) : suggest(t), t.hour ? 7.5 : 5, f.wants.includes('turn') ? last : 0, [1, 2, 3, 4].map(i => ({ x: 0, z: 22 + (t.length - 22) * i / 5 })));
      const a = F.endCard(f, lazy, true), b = F.endCard(f, good, true); assert.ok(a.rows.some(r => !r.ok), `${l.id} ${day} ${kind}: the lazy plan misses something`); assert.ok(b.good === true && b.rows.every(r => r.ok), `${l.id} ${day} ${kind}: ${b.text} ${b.rows.map(r => r.text)}`); missed += a.rows.filter(r => !r.ok).length;
      // A plan can fit the person and be wrong for the slope. Then it is never praised
      assert.equal(F.endCard(f, good, false).good, null); assert.match(F.endCard(f, good, false).text, /slope/); assert.ok(a.good === null, 'red is for danger, not for a poor guess at a friend'); for (const how of ['caught', 'buried', 'home']) assert.equal(F.endCard(f, { ...good, how }, false), null); assert.equal(F.endCard(null, good, true), null);
      const back = F.endCard(f, { ...good, how: 'turned', up: { ...good.up, top: 7 } }, true); assert.ok(!back.rows.some(r => r.k === 'gap')); if (f.wants.includes('turn')) { assert.equal(F.rows(f, { ...good, passed: true }).find(r => r.k === 'turn').ok, false); assert.equal(F.rows(f, { ...good, turn: 0 }).find(r => r.k === 'turn').ok, false); }
      words.push(f.about, ...f.wants.flatMap(w => [F.need(f, w), F.reading(f, w, { ...good }), F.reading(f, w, { line: null, stops: [] }), F.reading(f, w, { covered: true, stops: [] })]), ...[a, b, back].flatMap(c => [c.title, c.text, ...c.rows.map(r => r.text)]));
    }
  }
  for (const s of words) assert.doesNotMatch(s, /NaN|undefined|null|Infinity|\bsafe|\blazy|too slow/i, s); assert.ok(missed > 40);
  // Pace moves the clock and nothing else
  const t = slope('licht-s', '2025-12-26'), p = suggest(t), a = new Climb(t, analyseUp(t, p)), b = new Climb(t, analyseUp(t, p, 1.4)); assert.ok(b.total > a.total * 1.3); assert.deepEqual(a.ev, b.ev); assert.equal(a.up.exposed, b.up.exposed);
  assert.equal(M.longest([{ x: 0, z: 0 }, { x: 0, z: 1000 }], []), 1000); assert.ok(Math.abs(M.longest([{ x: 0, z: 0 }, { x: 0, z: 1000 }], [{ x: 10, z: 400 }]) - 600) < 8);
  const lone = slope('licht-s', '2026-04-25'); assert.ok(lone.hour && F.kinds(lone).join() === 'skins', 'on a corn day the hour is set, so nobody asks for an earlier start');
});
test('a morning talk of your own: true lines about the day and the plan, one that comes back on the climb, and what nobody mentioned', async () => {
  const T = await import('../js/tell.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), raw = p => { const b = readFileSync(new URL('../data/lines/' + p, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, o = load('obs-stevens.json'), obs = o.days || o, runs = load('map/runs.json').runs, lines = load('lines.json'), list = playable(days, '2026-12-29'), came = {}, heard = {};
  for (const [n, l] of lines.entries()) for (let i = n; i < list.length; i += 23) {
    const day = list[i], b = read(days, day, 0, nws[day], obs[day]), make = q => new RealTerrain(l, new Uint16Array(raw(l.id + '.u16')), q, raw(l.id + '.trees')), t = make(b), c = new Climb(t, analyseUp(t, suggest(t))), pts = [{ x: 0, z: 22 }, { x: 0, z: t.length }], run = { ...runs[l.id], walk: l.walk || 0 }, p = { up: c.up, down: analyse(t, pts), day: outing(c), turn: 0 }, all = T.talk(t, run, p), key = v => v.key, yes = all.filter(v => v.say === 'yes'), no = all.filter(v => v.say === 'no');
    assert.ok(all.length >= 5 && all.length <= T.SHOWN); assert.equal(new Set(all.map(key)).size, all.length); assert.ok(no.length >= 1, `${day} ${l.id}`); assert.ok(all.every(v => T.NAMES[v.key])); assert.deepEqual(T.talk(t, run, p), all);
    // How the day turned out and where the slab is change nothing
    const u = make({ ...b, k: 9, reveal: { ...b.reveal, level: 4, missed: 'more', fell: 40 } }); assert.deepEqual(T.talk(u, run, p), all); assert.equal(all.some(v => v.key === 'up'), c.up.exposed >= T.MET); assert.equal(all.some(v => v.key === 'wind') && b.windBy === 'guess', false);
    const trail = Array.from({ length: Math.floor((t.length - 22) / 6) }, (_, k) => ({ x: 0, z: 22 + k * 6 })), d = { walked: c.S, trail, met: c.ev, day: p.day, passed: null }, got = T.met(t, d), words = [T.reply(all, all.slice(0, 3).map(key))];
    for (const said of [yes.map(key).slice(0, 3), no.map(key).slice(0, 2), all.map(key).slice(0, 3)]) { if (!said.length) continue;
      const at = c.ev.map(e => [e.at, e.text]), h = c.hourAt(9), v = T.bring(all, said, c); if (v) { assert.ok(said.includes(v.key) && v.at > 0 && v.at < c.last); came[v.key] = 1; words.push(v.text(c)); } assert.deepEqual(c.ev.map(e => [e.at, e.text]), at); assert.equal(c.hourAt(9), h);
      for (const good of [true, false, null]) { const e = T.card(t, { lines: all, said }, d, 'road', good); words.push(e.title, e.text, ...e.rows.map(r => r.head + r.text)); assert.equal(e.rows.filter(r => r.mark !== 'missed').length, said.length); assert.notEqual(e.good, false); if (good === false) assert.notEqual(e.good, true); heard[e.title] = 1; }
      const miss = T.card(t, { lines: all, said }, d, 'road').rows.filter(r => r.mark === 'missed').map(key); assert.ok(miss.length <= 2 && miss.every(k => !said.includes(k) && yes.some(v => v.key === k)));
      for (const how of ['caught', 'buried', 'home']) assert.equal(T.card(t, { lines: all, said }, d, how), null);
    }
    assert.doesNotMatch([...all.map(v => v.text), ...words].join(' '), /\bsafe|NaN|undefined|null|slab/); if (no.length) assert.equal(T.bring(all, no.map(key), c), null); assert.doesNotMatch(words.slice(1).join(' '), /\b(north|south|east|west)/, 'the field note asks which side the wind loaded'); assert.equal(typeof got, 'object');
  }
  for (const k of ['up', 'clock', 'down']) assert.ok(came[k], `${k} comes back up`); assert.ok(Object.keys(heard).length >= 4, Object.keys(heard).join()); assert.deepEqual(T.tick(T.tick(['a', 'b', 'c'], 'd'), 'a'), ['b', 'c']); assert.equal(T.card(null, null, null, 'road'), null);
});

test('what you leave out of the talk: only what you really met counts, and it takes three talks to say anything', async () => {
  const L = await import('../js/leftout.js'), M = await import('../js/misses.js'), T = await import('../js/tell.js'), day = (said, met) => ({ talk: { said, met } });
  for (const k of Object.values(L.KINDS)) assert.ok(M.DRILLS[k.drill], k.drill);
  const lines = [['wind', 'yes'], ['up', 'yes'], ['down', 'yes'], ['clock', 'maybe'], ['depth', 'no'], ['temp', 'no']].map(([key, say]) => ({ key, say }));
  assert.deepEqual(L.keep(lines, ['depth', 'up'], ['wind', 'up', 'clock']), { said: ['small', 'line'], met: ['wind', 'line'] }, 'a maybe nobody said is no miss'); assert.deepEqual(L.keep(lines, ['clock', 'temp'], ['clock']), { said: ['clock', 'small'], met: ['clock'] });
  assert.equal(L.leftOut([]), null); assert.equal(L.leftOut([{ day: '2025-01-01' }, { talk: 'x' }, { talk: { said: ['wind'] } }, { talk: { said: ['toString'], met: [] } }]), null);
  const two = L.leftOut([day(['wind'], ['line']), day(['wind'], ['line'])]); assert.ok(two.early && !two.drill); assert.match(two.tip, /1 more talk /);
  const h = L.leftOut([day(['wind', 'snow'], ['line', 'wind']), day(['wind'], ['line']), day(['wind', 'line'], ['line', 'clock'])]); assert.equal(h.worst, 'line'); assert.equal(h.drill, 'setskin'); assert.equal(h.kinds[0].met, 3); assert.equal(h.kinds[0].got, 1); assert.match(h.text, /^3 talks so far\. You mostly bring up the wind, 3 times\./);
  const s = L.leftOut([day(['small', 'wind'], ['wind']), day(['small', 'line'], ['line']), day(['clock'], [])]); assert.equal(s.drill, 'briefing'); assert.match(s.text, /change nothing twice/); const ok = L.leftOut([day(['wind'], ['wind']), day(['line'], ['line']), day(['clock'], [])]); assert.equal(ok.drill, ''); assert.match(ok.tip, /everything that came up/);
  for (const v of [two, h, s, ok]) assert.doesNotMatch(v.text + v.tip, /\bsafe|undefined|NaN/);
  // The end card hands it over, and a day that ended badly has no card
  const t = { corn: null, dayInfo: {}, load: () => 0 }; assert.equal(T.card(t, { lines, said: ['up'] }, {}, 'buried'), null);
});

test('which track is this profile: three ways up on one map, one that climbs like that, and what gives it away', async () => {
  const W = await import('../js/whichtrack.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, lines = load('lines.json'); let n = 5, runs = 0, slab = 0; const r = () => (n = n * 16807 % 2147483647) / 2147483647, seen = {}, spots = [0, 0, 0];
  for (let i = 0; i < 20; i++) { const k = W.kinds(r); assert.equal(k.length, W.ROUNDS); assert.equal(new Set(k).size, 3); }
  for (const l of lines) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), { ...read(days, '2025-12-26'), k: 0 }, bin(l.id + '.trees')); t.load = () => { slab++; return 0; }; let got = 0;
    for (const want of ['bench', 'traverse', 'step']) {
      const q = W.find(t, want, r); if (!q) continue; got++; const a = q.tracks[q.right], { x, z } = q.patch; seen[a.tell.kind] = (seen[a.tell.kind] || 0) + 1; spots[q.right]++; assert.equal(q.tracks.length, 3);
      assert.ok(x >= -t.half - 1e-6 && x + W.SIZE <= t.half + 1e-6 && z >= -1e-6 && z + W.SIZE <= t.length + 1e-6, 'the map stays on the survey'); assert.ok(q.tracks.some(b => b !== a && Math.abs(b.len / a.len - 1) < 0.25 && Math.abs(b.gain / a.gain - 1) < 0.25), 'the numbers alone never settle it');
      for (const b of q.tracks) { assert.ok(b.S.every(p => p.x > x && p.x < x + W.SIZE && p.z > z && p.z < z + W.SIZE), 'every track is on the map'); assert.ok(b.gain >= 50 && b.dip <= 3); if (b !== a) assert.ok(W.gap(a, b) >= W.APART, 'and climbs differently'); for (let i = 1; i < b.S.length; i++) assert.ok(b.S[i].d > b.S[i - 1].d); }
      const cut = a.S.slice(a.tell.from, a.tell.to + 1), grade = (cut.at(-1).h - cut[0].h) / (cut.at(-1).d - cut[0].d); assert.ok(a.tell.kind === 'step' ? grade > a.gain / a.len * 1.3 : grade < 0.09 && grade < a.gain / a.len * 0.7);
      for (let i = 0; i < 3; i++) { const v = W.judge(q, i); assert.equal(v.good, i === q.right); assert.doesNotMatch(v.title + v.text, /\bsafe|undefined|NaN/); assert.ok(v.text.length < 260, v.text); }
    } if (got) runs++;
  }
  assert.ok(runs >= 8, `${runs} runs`); assert.ok(['bench', 'traverse', 'step'].every(k => seen[k] >= 3), JSON.stringify(seen)); assert.ok(spots.every(v => v > 2)); assert.equal(slab, 0, 'it never asks where the slab is');
  const flat = { height: () => 0 }, line = W.trace(flat, [{ x: 0, z: 0 }, { x: 0, z: -100 }, { x: 50, z: -100 }]); assert.ok(Math.abs(line.at(-1).d - 150) < 1e-6); assert.ok(line.slice(1, -1).every((p, i) => Math.abs(p.d - (i + 1) * W.STEP) < 1e-6));
  const j = (good, near) => ({ good, near }); assert.match(W.endSay([j(true), j(true), j(true), j(true), j(true)]).text, /5 out of 5/); assert.match(W.endSay([j(false, true), j(false, true), j(true), j(true), j(true)]).text, /where along the track/); assert.equal(W.tallyText(W.add(W.parse('[3,9]'), 4)), 'Best of 2 sets: 4 out of 5.');
});
test('sketch the profile: a track with a shape to it, and reading the lines beats leaving the line alone', async () => {
  const S = await import('../js/sketch.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days; let n = 5, slab = 0, rounds = 0; const r = () => (n = n * 16807 % 2147483647) / 2147483647, seen = {}, got = { alone: 0, lines: 0, random: 0 };
  for (const l of load('lines.json')) {
    const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), { ...read(days, '2025-12-26'), k: 0 }, bin(l.id + '.trees')); t.load = () => { slab++; return 0; };
    for (const want of ['bench', 'traverse', 'step']) {
      const q = S.find(t, want, r); if (!q) continue; rounds++; seen[q.tell.kind] = (seen[q.tell.kind] || 0) + 1; const { x, z } = q.patch, end = i => i === 0 || i === S.PARTS;
      assert.ok(x >= -t.half - 1e-6 && x + S.SIZE <= t.half + 1e-6 && z >= -1e-6 && z + S.SIZE <= t.length + 1e-6, 'the map stays on the survey'); assert.ok(q.S.every(p => p.x > x && p.x < x + S.SIZE && p.z > z && p.z < z + S.SIZE)); assert.equal(q.dots.length, S.PARTS - 1);
      assert.ok(Math.abs(q.real[0]) < 1e-6 && Math.abs(q.real[S.PARTS] - q.gain) < 1e-6); q.dots.forEach((p, i) => assert.ok(Math.abs(t.height(p.x, p.z) - t.height(q.S[0].x, q.S[0].z) - q.real[i + 1]) < 3, 'a dot is where the chart says it is'));
      const alone = S.judge(q, S.straight(q.gain)), exact = S.judge(q, q.real), lines = S.judge(q, q.real.map((v, i) => (end(i) ? v : Math.max(0, Math.min(q.gain, v + (r() * 2 - 1) * S.LINE / 2))))), random = S.judge(q, [0, ...Array.from({ length: S.PARTS - 1 }, () => r() * q.gain).sort((a, b) => a - b), q.gain]);
      assert.equal(alone.points, 0, 'leaving it alone earns nothing'); assert.equal(exact.points, 2); got.lines += lines.points; got.random += random.points;
      for (const v of [alone, exact, lines, random]) { assert.doesNotMatch(v.title + v.text, /\bsafe|undefined|NaN/); assert.ok(v.text.length < 200, v.text); } assert.ok(alone.steep ? q.real[alone.worst + 1] - q.real[alone.worst] > q.gain / S.PARTS : q.real[alone.worst + 1] - q.real[alone.worst] < q.gain / S.PARTS, 'and it says which way it was off');
    }
  }
  assert.ok(rounds >= 20, `${rounds} rounds`); assert.ok(['bench', 'traverse', 'step'].every(k => seen[k] >= 3), JSON.stringify(seen)); assert.ok(got.lines >= rounds * 1.8, `counting the lines: ${got.lines} of ${rounds * 2}`); assert.ok(got.random < rounds * 0.5, `guessing: ${got.random}`); assert.equal(slab, 0, 'it never asks where the slab is');
  const a = S.pull(S.straight(80), 4, 70); assert.deepEqual(a, [0, 10, 20, 30, 70, 70, 70, 70, 80]); assert.deepEqual(S.pull(a, 2, -9), [0, 0, 0, 30, 70, 70, 70, 70, 80]); assert.deepEqual(S.pull(a, 7, 999).slice(-2), [80, 80]);
  const v = (points, steep) => ({ points, steep }); assert.match(S.endSay(Array(5).fill(v(2, true))).text, /^10 points out of 10/); assert.match(S.endSay(Array(5).fill(v(0, true))).text, /too gentle/); assert.match(S.endSay(Array(5).fill(v(1, false))).text, /too steep/); assert.match(S.endSay([v(0, false), ...Array(4).fill(v(2, true))]).text, /^8 points out of 10\. The one that got away was flatter/); assert.equal(S.tallyText(S.add(S.parse('[3,19]'), 8)), 'Best of 2 sets: 8 out of 10.');
});
test('one winter on one page: only what was on record each morning, and never how a day went', async () => {
  const W = await import('../js/winter.js'), days = JSON.parse(readFileSync(new URL('../data/snotel-791.json', import.meta.url))).days, list = playable(days, '2026-12-29'), ids = W.winters(list); assert.ok(ids.length >= 2 && ids.every(Number.isInteger)); assert.equal(W.winterOf('2025-07-31'), 2024); assert.equal(W.winterOf('2025-10-01'), 2025);
  const all = ids.flatMap(id => W.winter(days, list, id)); assert.deepEqual(all.filter(d => d.ski).map(d => d.day), list, 'every playable day is there once');
  for (const day of list.filter((_, i) => i % 37 === 0)) {   // cut the record off at that midnight, and its line and marks stay the same
    const early = Object.fromEntries(Object.entries(days).filter(([d]) => d <= day).map(([d, v]) => [d, d === day ? { SNWD: v.SNWD, PREC: v.PREC, WTEQ: v.WTEQ } : v])), id = W.winterOf(day), then = W.winter(early, list.filter(d => d <= day), id).at(-1), now = W.winter(days, list, id).find(d => d.day === day); assert.deepEqual(then, now, day);
  }
  const mine = new Set([list[20]]), w = W.winter(days, list, ids[0], d => d.endsWith('-15'), mine), first = w.findIndex(d => d.ski), last = w.length - 1; assert.equal(w[last].day, list.filter(d => W.winterOf(d) === ids[0]).at(-1), 'it stops at the last day you can play'); assert.equal(W.count(w, 'mine'), 1);
  for (const d of w.filter(d => d.ski)) assert.doesNotMatch(W.say(d), /undefined|NaN|null|turned out|\bsafe/);
  for (const k of Object.keys(W.KINDS)) { const i = W.next(w, first, k); assert.ok(w[i].ski); if (W.count(w, k)) assert.ok(k === 'snow' ? w[i].snow >= W.BIG : w[i][k], k); } assert.equal(w[W.next(w, 0, 'mine')].day, list[20]); assert.equal(W.next(W.winter(days, list, ids[0]), 9, 'mine'), 9, 'nothing to jump to, so stay put');
  assert.equal(W.step(w, first, -1), first); assert.equal(W.step(w, last, 1), last); assert.equal(W.step(w, last, -999), first); assert.equal(W.step(w, first, 1), first + 1); const gap = W.winter(days, list, ids[1]), g = gap.findIndex((d, i) => d.ski && gap[i + 1] && !gap[i + 1].ski); if (g >= 0) { const to = W.step(gap, g, 1); assert.ok(gap[to].ski && to > g + 1); assert.equal(W.step(gap, to, -1), g); }
  for (const width of [320, 900]) { for (const i of [first, 60, last]) assert.equal(W.atX(w, W.xOf(w, i, width), width), i, 'a finger finds the morning under it'); assert.ok(w[W.atX(w, -50, width)].ski && w[W.atX(w, 5000, width)].ski); assert.doesNotMatch(W.chart(w, width), /NaN|undefined|null/); }
  // Another winter laid over it: the same dates, and nothing past its last playable day
  const [a, b] = ids, short = list.filter(d => d < `${b + 1}-01-10`), over = W.beside(days, short, W.winter(days, short, a), a, b), at = over.findIndex(d => d.day === `${b}-12-26`); assert.equal(W.other(list, a), b); assert.equal(W.other(list, b), a); assert.equal(W.other(list.filter(d => W.winterOf(d) === a), a), null); assert.equal(over.length, w.length); assert.equal(over[at].deep, days[`${b}-12-26`].SNWD); assert.ok(over.every((d, i) => d.day.slice(5) === w[i].day.slice(5) || w[i].day.endsWith('02-29'))); assert.ok(over.filter(d => d.day > short.at(-1)).every(d => d.deep === null), 'no peeking');
  assert.match(W.chart(w, 340, over), /class="over"/); assert.doesNotMatch(W.chart(w, 340, over), /NaN|undefined|null/); w.forEach((d, i) => assert.doesNotMatch(W.besideSay(d, over[i]), /NaN|undefined|null|\bsafe/)); assert.match(W.besideSay({ deep: 40 }, { day: '2026-01-02', deep: 50 }), /2026: 50 in. deep, 10 more/);
  assert.deepEqual(W.winter(days, list, 1999), []); const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8'); assert.doesNotMatch(main.slice(main.indexOf('let cold = null'), main.indexOf('// Turn around here?')), /reveal/, 'the page never touches how a day went');
});

test('realistic look setting keeps surveyed heights, trees, cover, and physics untouched', () => {
  const load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer;
  const l = load('lines.json').find(q => q.id === 'licht-ne'), day = read(load('snotel-791.json').days, '2026-02-15');
  const t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), day, bin(l.id + '.trees'));
  let timber = 0, alpine = 0, krummholz = 0;
  for (let cx = -3; cx <= 3; cx++) for (let cz = 0; cz <= 8; cz++) for (const q of t.tile(cx, cz)) {
    assert.ok(!q.rock && q.h >= 2.5, 'only surveyed trees >= 2.5 m, no invented rocks');
    if (q.h >= 12) timber++; else if (q.h < 3.6) krummholz++; else alpine++;
  }
  assert.ok(timber > 0 && alpine > 0 && krummholz > 0, `all 3 conifer height tiers represented (${timber}/${alpine}/${krummholz})`);
  const run = () => { const s = new Sim(t.seed, t); for (let i = 0; i < 600 && !s.over; i++) s.step({ steer: Math.sin(i * 0.04) * 0.65 }); return { x: s.p.x, y: s.p.y, z: s.p.z, speed: s.speed, score: s.score, over: s.over }; };
  assert.deepEqual(run(), run(), 'scripted descent is deterministic');
});
test('live racing: codes that carry only what they should, and nothing odd gets in', async () => {
  const L = await import('../js/live.js'), hex = Array.from({ length: 32 }, (_, i) => (i * 7 % 256).toString(16).padStart(2, '0')), sdp = ['v=0', 'm=application 41306 UDP/DTLS/SCTP webrtc-datachannel', 'a=candidate:1 1 udp 2113937151 485487d6-20b6-4a61-964c-8c26d3255f07.local 38440 typ host generation 0', 'a=candidate:2 1 udp 1677729535 203.0.113.9 5001 typ srflx raddr 0.0.0.0 rport 0', 'a=candidate:3 1 tcp 15 192.0.2.2 9 typ host tcptype active', 'a=candidate:4 1 udp 99 2001:db8::1 777 typ host', 'a=ice-ufrag:5kwQ', 'a=ice-pwd:k6gnFlmE8Qx4K0qBLYZE/1IS', `a=fingerprint:sha-256 ${hex.join(':').toUpperCase()}`, 'a=mid:0', ''].join('\r\n');
  const wire = L.boil(sdp); assert.equal(wire.c.length, 3); assert.equal(wire.c[0][1], '203.0.113.9'); assert.equal(wire.f, hex.join('')); assert.deepEqual(L.boil(L.build(wire, true) + L.candidates(wire).map(c => `a=${c.candidate}\r\n`).join('')), wire, 'built back up the same');
  const place = { line: 'licht-s', day: '2026-02-15', mine: 0, hour: 0 }, invite = L.seal({ place, mode: 'both', far: true, name: ' Zoë<b> ', wire }), got = L.open(`https://x.test/#race=${invite}`); assert.deepEqual(got, { place, mode: 'both', far: true, name: 'Zoëb', wire }); assert.ok(invite.length < 700);
  const reply = L.seal({ reply: wire.u, name: 'Sam', wire }); assert.deepEqual(L.open(`Sam says:\nSidecountry reply: ${reply}\nready?`), { reply: '5kwQ', name: 'Sam', wire }); assert.deepEqual(L.open(L.seal({ place: { seed: 7, kind: 'bowl' }, mode: 'first', name: '', wire })).place, { seed: 7, kind: 'bowl' });
  assert.deepEqual(L.open(invite.replace(`I${L.V}`, `I${L.V - 1}`)), { old: true }); for (const s of [null, 5, '', 'I1.', invite.slice(0, -9), reply.slice(3), 'x'.repeat(9999)]) assert.equal(L.open(s), null);
  const bad = (w, p = {}) => L.open(L.seal({ place: { ...place, ...p }, mode: 'first', name: '', wire: { ...wire, ...w } })); assert.ok(bad({}));
  for (const w of [{ u: 'ab\r\na=x' }, { u: 'a b c d' }, { p: 'short' }, { f: 'zz' }, { i: '0\r\n' }, { c: [] }, { c: [[0, 'evil.example.com', 5, 1]] }, { c: [[0, '1.2.3.999', 5, 1]] }, { c: [[0, '1.2.3.4 typ host\r\na=x', 5, 1]] }, { c: [[0, '1.2.3.4', 99999, 1]] }, { c: [[9, '1.2.3.4', 5, 1]] }, { c: Array(99).fill([0, '1.2.3.4', 5, 1]) }]) assert.equal(bad(w), null, JSON.stringify(w));
  for (const p of [{ line: '../x' }, { day: 'today' }, { mine: 9 }, { hour: 99 }]) assert.equal(bad({}, p), null, JSON.stringify(p)); assert.equal(L.open(L.seal({ place, mode: 'constructor', name: '', wire })), null);
  // Messages
  assert.equal(L.hear('[1500,1.5,40,0,0.2,-0.4,0]').t, 1.5); assert.equal(L.hear('{"k":"go","in":3.4}').in, 3.4); assert.equal(L.hear(L.hello('Sam', { jacket: 'pink' })).look.jacket, 'pink');
  for (const s of ['', '{', 'null', '7', '[1,2]', '[1,null,3,0,0,0,0]', '[1,1e9,3,0,0,0,0]', '{"k":"go","in":99}', '{"k":"end","how":"won","t":1,"score":1,"m":[]}', '{"k":"slide","s":[[1,2,3]]}', `{"k":"slide","s":${JSON.stringify(Array(200).fill([0, 0, 0, 0, 1, 1]))}}`, '{"k":"__proto__"}', 'x'.repeat(9999)]) assert.equal(L.hear(s), null, s.slice(0, 60));
  const m = new L.Meter(60); let n = 0; for (let i = 0; i < 500; i++) if (m.ok(1)) n++; assert.ok(n <= 60); assert.ok(m.ok(2)); for (const s of Object.values(L.PRIVATE)) assert.match(s, /address/); const wireJs = readFileSync(new URL('../js/wire.js', import.meta.url), 'utf8'); assert.equal((wireJs.match(/stuns?:|turns?:/g) || []).length, 1, 'one outside server, in one place');
});
test('live racing: the other skier glides along, a slide reaches you, and both screens agree who won', async () => {
  const L = await import('../js/live.js'), t = new Terrain(11), a = new Sim(11, t), rival = new L.Rival(t, { jacket: 'pink' }, 1); a.p.x -= 0; let far = 0, jump = 0, last = null, next = 0; const wait = [];
  for (let i = 0; i < 120 * 14 && !a.over; i++) { a.step({ steer: Math.sin(a.time * 1.4) * 0.5 }); const now = a.time; if (now >= next) { next = now + 1 / L.RATE; if (i % 7) wait.push([now + 0.06, L.posOf(a, now)]); } while (wait[0]?.[0] <= now) rival.tell(L.hear(wait.shift()[1])); rival.step(); a.ev.length = 0; if (now > 2) { const q = rival.p; far = Math.max(far, Math.hypot(q.x - a.p.x, q.z - a.p.z)); if (last) jump = Math.max(jump, Math.hypot(q.x - last.x, q.z - last.z)); last = { ...q }; } }
  assert.ok(a.time > 5); assert.ok(far < 9, `never far from the truth: ${far}`); assert.ok(jump < 1.2, `and no jumps: ${jump}`); assert.equal(rival.over, null);
  const clock = rival.pts.at(-1); rival.tell({ t: clock.t - 1, x: 0, z: 0, air: 0, head: 0, steer: 0 }); rival.tell({ t: rival.clock + 60, x: 0, z: 0, air: 0, head: 0, steer: 0 }); assert.equal(rival.pts.at(-1), clock, 'late and far-ahead places are dropped'); for (let i = 0; i < 600; i++) rival.step(); assert.ok(Math.hypot(rival.p.x - clock.x, rival.p.z - clock.z) < 6, 'gone quiet: it stops instead of sliding off');
  a.over = null; a.release(); const snow = L.hear(L.slideOf(a)); assert.equal(snow.k, 'slide'); assert.ok(snow.snow.length > 20); const b = new Sim(11, t); b.p = { ...a.p }; b.snow.push(...snow.snow); b.step({}); assert.ok(b.nearest < 60 && b.slides === 0, 'their slide is on your hill, and not on your record');
  const e = (how, s, slides = 0) => ({ how, t: s, score: 1200, slides }), both = (mode, x, y) => [L.verdict(mode, x, y, 'Sam'), L.verdict(mode, y, x, 'Bea')];
  let [p, q] = both('first', e('road', 71.2), e('road', 75)); assert.equal(p.title, 'You got there first'); assert.equal(q.title, 'Bea got there first'); [p, q] = both('first', e('road', 71.2), e('road', 71.21)); assert.equal(p.title, 'A dead heat'); assert.equal(q.title, p.title);
  [p] = both('both', e('road', 60), e('road', 95.04)); assert.equal(p.title, 'Down together'); assert.match(p.text, /1:35\.0/); [p] = both('both', e('road', 60, 1), e('road', 95)); assert.equal(p.good, null); for (const mode of ['first', 'both']) { [p, q] = both(mode, e('road', 40), e('buried', 20)); assert.equal(p.title, q.title); assert.ok(p.grim && q.grim); assert.doesNotMatch(p.text + p.title, /got there first|\bwins?\b/i, 'nobody wins when somebody is buried'); }
});
test('agree before you race: both screens always hold the same stops, whoever taps first', async () => {
  const P = await import('../js/pact.js'), L = await import('../js/live.js'), r = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(5), names = { place: 0, ask: 0, yes: 0, no: 0, over: 0, point: 0, done: 0, away: 0, back: 0 }, flat = new Terrain(11);
  // Two players tapping at random, with news that takes a while. Once it has all arrived, the two agree
  for (let game = 0; game < 300; game++) {
    const chooser = game % 2, places = [{ seed: 1, kind: 'bowl' }, { seed: 2, kind: 'bowl' }, { line: 'licht-s', day: '2026-02-15', mine: 0, hour: 0 }], two = [new P.Pact(true, places[0]), new P.Pact(false, places[0])], mail = [[], []], act = i => { const p = two[i], k = Math.floor(r() * 8), low = p.line.at(-1)?.z || 22, ok = k === 5 || k === 6 ? p.add(flat, r() * 300 - 150, low + 20 + r() * 2600) : k === 7 ? r() < 0.4 && p.back() : k === 4 ? i === chooser && p.move(places[1 + Math.floor(r() * 2)]) : k === 0 ? p.offer(r() * 400 - 200, 100 + r() * 800) : k === 1 ? p.yes() : k === 2 ? p.no() : p.over(); if (ok) mail[1 - i].push(p.text); }, post = i => { const m = L.hear(mail[i].shift()); assert.equal(m.k, 'plan'); if (i === chooser && two[i].other(m)) assert.ok(m.n < two[i].n || two[i].undone(m), 'only a crossed message may name the old place'); const w = two[i].take(m); if (w in names) names[w]++; };
    for (let n = 0; n < 40; n++) { const i = r() < 0.5 ? 0 : 1; if (mail[i].length && r() < 0.5) post(i); else act(i); } while (mail[0].length || mail[1].length) for (const i of [0, 1]) if (mail[i].length) post(i);
    const [a, b] = two; assert.equal(a.n, b.n); assert.deepEqual(a.list, b.list); assert.deepEqual(a.place, b.place); assert.deepEqual([a.line, a.done], [b.line, b.done]); if (a.line.length) { assert.equal(a.first, b.first); a.line.forEach((q, i) => assert.notEqual(a.own(i), b.own(i), 'every point belongs to one of you')); } assert.equal(!!a.ask, !!b.ask); if (a.ask) { assert.equal(a.ask.x, b.ask.x); assert.notEqual(a.mine, b.mine, 'one asks, the other answers'); } assert.ok(a.list.length <= P.MOST && a.list.every((q, i) => !i || q.z >= a.list[i - 1].z), 'from the top down');
  } assert.ok(Object.values(names).every(v => v > 20), JSON.stringify(names));
  for (const j of [{ n: 0, s: [], a: null }, { n: 1.5, s: [], a: null }, { n: 1, s: [[1, 2], [1, 3], [1, 4]], a: null }, { n: 1, s: [[1, 2], [1, 3]], a: [1, 4] }, { n: 1, s: [[1, null]], a: null }, { n: 1, s: [], a: [1e9, 5] }, { n: 1, s: 'no', a: null }, { n: 1, s: [] }]) assert.equal(L.hear(JSON.stringify({ k: 'plan', q: { seed: 7, kind: 'bowl' }, l: [], f: 1, e: 0, ...j })), null, JSON.stringify(j)); for (const q of [undefined, null, { seed: -1, kind: 'bowl' }, { line: '../x', day: '2026-02-15', mine: 0, hour: 0 }]) assert.equal(L.hear(JSON.stringify({ k: 'plan', q, n: 1, s: [], a: null, l: [], f: 1, e: 0 })), null); const plain = { k: 'plan', q: { seed: 7, kind: 'bowl' }, n: 1, s: [], a: null, l: [], f: 1, e: 0 }; assert.ok(L.hear(JSON.stringify(plain)));
  assert.equal(L.hear('{"k":"ready"}'), null); assert.equal(L.hear('{"k":"ready","n":3}').n, 3); assert.equal(L.hear('{"k":"end","how":"road","t":9,"score":1,"m":[2],"l":null}'), null); assert.deepEqual(L.hear('{"k":"end","how":"road","t":9,"score":1,"m":[1,0],"l":null}').made, [1, 0]);
  // On a hill: some places are good and some are not, and nothing ever says safe
  const t = new Terrain(11), words = []; let good = 0, bad = 0; assert.ok(P.refuse(t, [], 0, 30) && P.refuse(t, [], t.half, 900) && P.refuse(t, [{ x: 0, z: 900 }], 10, 905)); for (let i = -4; i <= 4; i++) for (let z = 200; z < t.length - 100; z += 150) { const x = i * 50; if (P.refuse(t, [], x, z)) continue; const v = P.check(t, [], { x, z }, 'Sam'); words.push(v.title, v.text, ...v.rows.map(q => q.text)); if (v.good) good++; if (v.bad) bad++; } assert.ok(good > 0 && bad > good, `${good} good, ${bad} bad`);
  const l = [{ x: 0, z: 300 }, { x: 0, z: 700 }], ok = ['road', 'road']; for (const a of [[1, 1], [1, 0], [0, 0]]) for (const b of [[1, 1], [0, 1], [0, 0]]) for (const n of [0, 1, 2]) words.push(P.said(l, a, b, ok, 'Sam', n)); assert.match(P.said(l, [1, 1], [1, 1], ok, 'Sam'), /^You both pulled up at both stops/); assert.match(P.said(l.slice(1), [1], [0], ok, 'Sam'), /^You pulled up at the stop\. Sam didn't\./); assert.match(P.said(l.slice(1), [0], [1], ok, 'Sam'), /^Sam pulled up at the stop\. You didn't\./); assert.equal(P.said(l, [1, 1], [1, 1], ['road', 'buried'], 'Sam'), ''); assert.equal(P.said([], [], [], ok, 'Sam'), '');
  for (const p of [{ list: [] }, { list: l.slice(1) }, { list: l }, { list: [], mine: true }, { list: [], yours: true }]) words.push(...Object.values(P.card(p, null, 'Sam')), ...Object.values(P.card(p, l[0], 'Sam'))); for (const w of ['ask', 'yes', 'no', 'over', 'same']) words.push(P.told(w, 'Sam')); for (const w of words) assert.doesNotMatch(w, /\bsafe|undefined|NaN/i, w);
});
test('draw the line together: a point each in turn, only ever down, and what the map says never calls it safe', async () => {
  const P = await import('../js/pact.js'), L = await import('../js/live.js'), { fits } = await import('../js/meet.js'), t = new Terrain(11), at = { seed: 11, kind: 'classic' }, a = new P.Pact(true, at), b = new P.Pact(false, at), tell = (x, y) => y.take(L.hear(x.text)), words = [];
  assert.ok(!a.back() && a.myPoint && b.myPoint, 'either of you can start'); assert.ok(b.add(t, 20, 300)); assert.equal(tell(b, a), 'point'); assert.ok(!b.add(t, 20, 500), 'not twice in a row'); assert.ok(!a.add(t, 20, 305), 'only down'); assert.ok(a.add(t, -60, 700)); tell(a, b);
  assert.ok(a.lastMine && !b.lastMine && b.back()); assert.equal(tell(b, a), 'away'); assert.ok(a.myPoint && !b.myPoint, 'whoever put it down picks again'); assert.ok(a.add(t, 60, 800) && a.back()); tell(a, b); assert.ok(a.add(t, 60, 800)); tell(a, b); a.back(); assert.equal(tell(a, b), 'back'); a.add(t, 60, 800); tell(a, b);
  assert.ok(b.offer(60, 800)); tell(b, a); assert.ok(!a.myPoint && !a.add(t, 0, 1200) && !a.back(), 'a stop comes first'); a.yes(); tell(a, b); b.offer(-200, 1500); tell(b, a); a.yes(); tell(a, b); assert.equal(a.list.length, 2);
  assert.ok(b.add(t, 0, t.length - 30)); assert.equal(tell(b, a), 'done'); const line = P.route(t, a); assert.ok(a.done && !a.myPoint && line[0].z === 22 && line.at(-1).z === t.length); assert.deepEqual(a.list, [{ x: 60, z: 800 }], 'a stop the line misses comes off'); assert.deepEqual(b.list, a.list); assert.deepEqual(fits(line, a.list), a.list); assert.match(P.refuse(t, a.list, -200, 1500, line), /Too far/); assert.deepEqual(P.way(t, a.list, line), line); assert.ok(a.move({ seed: 5, kind: 'classic' }) && !a.line.length && !a.done);
  const c = new P.Pact(true, at), d = new P.Pact(false, at); for (let i = 0; i < P.LEGS - 1; i++) { const [x, y] = i % 2 ? [d, c] : [c, d]; assert.ok(x.add(t, 0, 100 + i * 30)); tell(x, y); } assert.match(P.refusePoint(t, d, 0, 900), /plenty/); assert.ok(d.add(t, 0, t.length)); tell(d, c); assert.ok(c.done);
  const ok = { k: 'plan', q: at, n: 1, s: [], a: null, l: [[0, 100], [5, 200]], f: 0, e: 0 }; assert.ok(L.hear(JSON.stringify(ok))); for (const j of [{ l: 'x' }, { l: undefined }, { l: [[0, 200], [0, 100]] }, { l: [[0, 10]] }, { l: [[0, null]] }, { l: [[1e6, 100]] }, { l: [], e: 1 }, { f: 2 }, { e: true }, { l: Array.from({ length: 13 }, (_, i) => [0, 100 + i * 20]) }]) assert.equal(L.hear(JSON.stringify({ ...ok, ...j })), null, JSON.stringify(j)); for (const l of [undefined, -1, 101, 5.5, '9']) assert.equal(L.hear(JSON.stringify({ k: 'end', how: 'road', t: 9, score: 1, m: [], l })), null); assert.equal(L.hear('{"k":"end","how":"road","t":9,"score":1,"m":[],"l":88}').held, 88);
  let good = 0, bad = 0; for (let x = -200; x <= 200; x += 40) for (let z = 120; z < 1900; z += 90) for (const leg of [true, false]) { const v = P.weigh(t, [{ x, z }, { x: x * 0.8, z: z + 80 }], leg); words.push(v.title, v.text, ...v.rows.map(q => q.text)); if (v.good) good++; if (v.bad) bad++; } assert.ok(good > 20 && bad > 20, `${good} good, ${bad} bad`);
  for (const p of [{ line: [] }, { line: [1], lastMine: true }, { line: [1], lastMine: false }, { line: [1], done: true, lastMine: true }, { line: [1], done: true }]) for (const [spot, end] of [[null], [{ x: 0, z: 9 }], [{ x: 0, z: 9 }, true]]) words.push(...Object.values(P.lineCard(p, spot, 'Sam', end))); for (const w of P.WAY) { assert.ok(P.told(w, 'Sam')); words.push(P.told(w, 'Sam')); }
  const road = ['road', 'road']; for (const [x, y] of [[95, 90], [90, 40], [20, 10]]) for (const w of [true, false]) words.push(P.kept(x, y, road, 'Sam', w)); assert.match(P.kept(95, 90, road, 'Sam', true), /95%.*Sam for 90%.*warning/); assert.equal(P.kept(95, 90, ['road', 'buried'], 'Sam'), ''); assert.equal(P.kept(null, null, road, 'Sam'), ''); assert.equal(P.kept(90, null, road, 'Sam'), ''); for (const w of words) assert.doesNotMatch(w, /\bsafe|undefined|NaN/i, w);
});
test("somewhere you haven't been: fills a real gap, never sorts by danger, and is the same all day", async () => {
  const F = await import('../js/fresh.js'), { readFileSync } = await import('node:fs'), { read, playable } = await import('../js/days.js'), J = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), map = J('map/runs.json'), days = J('snotel-791.json').days, list = playable(days, '2026-12-30'), all = Object.entries(map.runs).map(([id, v]) => ({ id, faces: v.faces, mountain: map.mountains.find(m => m.lines.includes(id)).id }));
  const names = Object.keys(F.DAYS), kinds = Object.fromEntries(list.map((d, i) => [d, names[(i * 7) % 5]])), e = (day, line, how = 'road') => ({ day, line, how }), three = [0, 5, 10].map(i => e(list[i], 'skyline')), levels = new Set(), kindOf = new Set();
  assert.equal(F.pick('2027-01-01', three.slice(1), all, kinds), null, 'too short a log'); assert.equal(F.pick('2027-01-01', three.map(q => ({ ...q, how: 'home' })), all, kinds), null, 'staying home is not going'); assert.equal(F.pick('2027-01-01', 'junk', all, kinds), null); assert.equal(F.pick('2027-01-01', [null, 5, ...three, e('2020-01-01', 'gone')], all, kinds) === null, false);
  for (let i = 0; i < 400; i++) {
    const date = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), q = F.pick(date, three, all, kinds, list.slice(0, 40)); assert.deepEqual(F.pick(date, three, all, kinds, list.slice(0, 40)), q); assert.ok(list.indexOf(q.day) >= 40, 'not a morning you know'); levels.add(read(days, q.day).danger.level); kindOf.add(q.what);
    const run = all.find(r => r.id === q.line); if (q.what === 'kind') { assert.equal(kinds[q.day], q.gap); assert.equal(q.line, 'skyline', 'a run you know'); } else assert.notEqual(q.line, 'skyline'); if (q.what === 'hill') assert.equal(run.mountain, q.gap);
    const s = F.say(q, 'Run', 'Mon', ['Hill', 'A hill.']); assert.ok(s.title && s.text); assert.match(s.note, /not for how dangerous/); assert.doesNotMatch(Object.values(s).join(' '), /\bsafe|undefined|good day/i);
  } assert.equal(kindOf.size, 3); const every = new Set(list.map(d => read(days, d).danger.level)); assert.ok([...every].filter(l => list.filter(d => read(days, d).danger.level === l).length > 25).every(l => levels.has(l)), 'every common danger level turns up, so the card gives nothing away');
  const log = [...three]; let n = 0; for (; n < 40; n++) { const q = F.pick('2027-02-02', log, all, kinds); if (!q) break; log.push(e(q.day, q.line)); } assert.ok(n > 4 && n < 20, `the gaps run out: ${n}`);
});
test('race after race: turns to pick, and a count both screens agree on', async () => {
  const { Series, another } = await import('../js/series.js'), L = await import('../js/live.js'), r = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(9), e = (how, t) => ({ how, t, score: 1, slides: 0 });
  for (const mode of ['first', 'both']) for (let g = 0; g < 60; g++) { const a = new Series(true), b = new Series(false); let picks = 0; for (let n = 0; n < 6; n++) { const x = e(r() < 0.15 ? 'buried' : 'road', 60 + r() * 9), y = e(r() < 0.15 ? 'buried' : 'road', 60 + r() * 9), was = JSON.stringify([a.me, a.you, a.both]); a.add(L.verdict(mode, x, y, 'Sam')); b.add(L.verdict(mode, y, x, 'Bea')); if (x.how !== 'road' || y.how !== 'road') assert.equal(JSON.stringify([a.me, a.you, a.both]), was, 'no points when somebody was buried'); assert.notEqual(a.myTurn, b.myTurn); assert.equal(b.myTurn, n % 2 === 0, 'the friend picks second'); if (a.myTurn) picks++; assert.doesNotMatch(a.say(mode, 'Sam'), /undefined|NaN/); } assert.equal(picks, 3); assert.deepEqual([a.me, a.you, a.both], [b.you, b.me, b.both]); }
  const s = new Series(true), win = { won: 'me' }, loss = { won: 'you' }; s.add(win); assert.equal(s.say('first', 'Sam'), ''); s.add(loss); assert.equal(s.say('first', 'Sam'), 'So far: you 1, Sam 1.'); s.add(win); assert.equal(s.say('first', 'Sam'), 'Best of three goes to you. So far: you 2, Sam 1.'); s.add(loss); assert.equal(s.say('first', 'Sam'), 'So far: you 2, Sam 2.', 'once only'); assert.equal(another(['a', 'b'], 'a'), 'b'); assert.equal(another(['a'], 'a'), 'a');
});
test('arm signals in a live race: only when you have stopped, only the three, and one at a time counted fairly', async () => {
  const S = await import('../js/signals.js'), L = await import('../js/live.js'), { picture, figure } = await import('../js/topcheck.js'), step = (h, s, secs) => { for (let i = 0; i < secs * 60; i++) h.step(s, 1 / 60); };
  for (const k of Object.keys(S.SIGNALS)) assert.deepEqual(L.hear(JSON.stringify({ k: 'sign', s: k })), { k: 'sign', s: k }); for (const s of ['', 'jump', 'constructor', '__proto__', 5, null, ['wait']]) assert.equal(L.hear(JSON.stringify({ k: 'sign', s })), null);
  const s = { over: null, grounded: true, tumble: 0, time: 10, nearest: 999, speed: 12 }, h = new S.Hands(); step(h, s, 1); assert.ok(!h.ready && !h.give('come', 1), 'not while skiing'); s.speed = 0.5; step(h, s, 0.1); assert.ok(h.give('come', 1)); assert.equal(h.arms.pose, 'up'); assert.ok(!h.give('wait', 1.5), 'not twice in a second'); assert.ok(!h.give('nope', 9)); step(h, s, 1); assert.ok(h.arms.k > 0.9); step(h, s, 4); assert.equal(h.arms.k, 0, 'and the arms come down');
  s.speed = 3; step(h, s, 0.5); assert.ok(h.ready, 'a moment to reach the button'); step(h, s, 2); assert.ok(!h.ready); s.speed = 0; for (const bad of [{ over: 'road' }, { nearest: 40 }, { tumble: 1 }, { time: 1 }]) { step(h, s, 0.1); assert.ok(h.ready); step(h, { ...s, ...bad }, 0.1); assert.ok(!h.ready, JSON.stringify(bad)); }
  const e = new S.Ears(); let n = 0; for (let t = 0; t < 10; t += 0.05) if (e.ok(t)) n++; assert.ok(n >= 9 && n <= 13, 'a flood of signals is thinned out');
  const hill = a => ({ grad: () => ({ x: 0, z: -Math.tan(a * Math.PI / 180) }) }), run = (a, list) => { const t = new S.Turns(hill(a)); for (const [x, y, secs] of list) t.step(secs, { p: { x: 0, z: 0 }, moving: x }, { p: { x: 0, z: 0 }, moving: y }); return t; };
  assert.equal(run(20, [[true, true, 60]]).say(), '', 'gentle ground never counts'); assert.equal(run(35, [[true, false, 2]]).say(), ''); assert.equal(run(35, [[false, false, 90], [true, false, 30], [false, true, 30], [true, true, 20]]).share, 80); assert.match(run(35, [[true, true, 30]]).say(), /for none of it.*Next time/); assert.match(run(35, [[true, false, 30]]).say(), /for all of it.*free to help/); for (const l of [[[true, true, 9]], [[true, false, 9]]]) assert.doesNotMatch(run(35, l).say(), /\bsafe/);
  const pic = picture(Object.values(S.SIGNALS).map(([a, b]) => [b, a])); assert.match(pic, /aria-label="Both arms up: come down\. One arm out: wait\. Both arms out: stop here"/); assert.doesNotMatch(pic + figure('wide') + picture(), /undefined/);
});
test('a live race watched back: both on one clock, slides where they were, and every moment told once', async () => {
  const B = await import('../js/raceback.js'), t = new Terrain(11), half = { half: 400, length: 2000 };
  // You ski straight down; Sam is slower off the top, waits, then goes by while you stand still
  const mine = new B.Track(), theirs = new B.Track(), put = (tr, end, z) => { for (let s = 0; s <= end; s += 0.05) tr.see(s, 5, z(s), 0, 0); }; put(mine, 50, s => (s < 20 ? s * 10 : s < 30 ? 200 : 200 + (s - 30) * 10)); put(theirs, 45, s => (s < 25 ? s * 6 : 150 + (s - 25) * 12)); assert.ok(mine.pts.length < 50 * 8);
  const snow = [{ x: 5, z: 120, vx: 0, vz: 5, r: 1, k: 1, life: 1, seed: 0 }]; theirs.slide(18, snow); mine.slide(99, []); assert.equal(mine.slides.length, 0);
  const me = { t: 50, how: 'road', score: 10, look: {} }, you = { t: 45, how: 'road', score: 20, look: {} }; assert.ok(B.offered(mine, theirs, me, you)); for (const bad of [[null, theirs, me, you], [mine, new B.Track(), me, you], [mine, theirs, null, you], [mine, theirs, me, { ...you, t: 7000 }]]) assert.ok(!B.offered(...bad));
  const w = new B.Rewind(t, me, you, mine, theirs, 'Sam'), said = w.moments.map(m => m.text); assert.deepEqual(said, ['Sam set off a slide', 'You stopped for 10 s', 'Sam passed you', 'Sam is down', "You're down"]); assert.equal(w.run.pts.length, w.twin.run.pts.length, 'one clock');
  const told = []; let fell = 0, ended = 0; for (let i = 0; i < 120 * 60 && !w.over; i++) { w.step(); w.twin.step(); if (w.snow.length && !fell) fell = w.time; for (const e of w.ev) { if (e.type === 'moment') told.push(e.text); if (e.type === 'replayed') ended++; } w.ev.length = 0; if (i % 240 === 0 && w.time > 1 && w.time < 45) { assert.ok(Math.abs(w.p.z - B.even(mine, t, 50, 50)[Math.round(w.time * 3)].z) < 3); } }
  assert.deepEqual(told, said); assert.equal(ended, 1); assert.ok(Math.abs(fell - 18) < 0.05); assert.equal(snow[0].z, 120, 'the blocks kept for next time are untouched'); assert.equal(w.slides, 0); assert.ok(w.twin.over && w.over);
  const grim = new B.Rewind(t, me, { ...you, how: 'buried', t: 30 }, mine, theirs, 'Sam').moments.at(-2); assert.equal(grim.text, 'Sam was buried here'); assert.equal(B.moments({ pts: B.even(mine, half, 50, 50), end: 50, how: 'road', slides: [] }, { pts: B.even(mine, half, 50, 50), end: 50, how: 'road', slides: [] }, 'Sam').filter(m => m.kind === 'pass').length, 0, 'side by side is nobody passing');
  const odd = new B.Track(); odd.see(NaN, 0, 0, 0, 0); odd.see(-1, 0, 0, 0, 0); odd.see(9999, 0, 0, 0, 0); assert.equal(odd.pts.length, 0); for (let i = 0; i < 30; i++) odd.see(i, 9000, 90000, 0, 0); const far = B.even(odd, half, 29, 29); assert.ok(far.every(p => p.x <= 400 && p.z <= 2040), 'never off the map');
});
test('the screen stays on while you wait or watch, and never for nothing', async () => {
  const { Awake, wanted, MOST } = await import('../js/awake.js'), held = new Set(); let fail = false, asked = 0; const nav = { wakeLock: { request: async () => { asked++; if (fail) throw new Error('low battery'); const on = [], l = { addEventListener: (_, f) => on.push(f), release: async () => { held.delete(l); on.forEach(f => f()); } }; held.add(l); return l; } } }, settle = () => new Promise(r => setTimeout(r, 5));
  for (const s of ['invite', 'reply', 'link', 'linked', 'race']) assert.ok(wanted({ step: s }, 'live')); for (const s of ['ask', 'join', 'bad', 'hand', 'end']) assert.ok(!wanted({ step: s }, 'live'), s); assert.ok(wanted({ step: 'end', iGo: true }, 'live')); assert.ok(wanted(null, 'play', true)); assert.ok(!wanted(null, 'play', false)); assert.ok(!wanted(null, 'pause', true)); assert.ok(!wanted(null, 'title'));
  const a = new Awake(nav); a.set('live invite'); await settle(); assert.equal(held.size, 1); a.set('live link'); await settle(); assert.equal(asked, 1, 'one is enough'); await [...held][0].release(); assert.equal(a.lock, null, 'the page was hidden'); await a.sync(); assert.equal(held.size, 1, 'and came back'); a.set(''); await settle(); assert.equal(held.size, 0); await a.sync(); assert.equal(held.size, 0);
  a.set('live invite'); a.set(''); await settle(); assert.equal(held.size, 0, 'changed its mind before the browser answered'); fail = true; a.set('x'); await settle(); assert.equal(held.size, 0); a.set(''); new Awake({}).set('x'); assert.ok(MOST <= 20 * 60e3);
});
test('which day left the weak layer: fair mornings, no trick that beats reading, and never a word that says safe', async () => {
  const W = await import('../js/weakday.js'), days = JSON.parse(readFileSync(new URL('../data/snotel-791.json', import.meta.url))).days, list = playable(days, '2026-12-29'), kept = {}, sheet = d => (d in kept ? kept[d] : kept[d] = W.sheet(days, d)); let n = 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  const kinds = {}; for (const d of list) { const s = sheet(d); if (!s) continue; kinds[s.kind] = (kinds[s.kind] || 0) + 1; const early = Object.fromEntries(Object.entries(days).filter(([k]) => k <= d).map(([k, v]) => [k, k === d ? { SNWD: v.SNWD, PREC: v.PREC, WTEQ: v.WTEQ } : v])); assert.deepEqual(W.sheet(early, d), s, 'nothing after that midnight'); } for (const k of Object.keys(W.NAME)) assert.ok(kinds[k] >= 15, `${k}: ${kinds[k]}`);
  const got = {}, sets = 200; for (let i = 0; i < sets; i++) {
    const set = W.deal(list, sheet, r); assert.equal(set.length, W.ROUNDS); assert.equal(new Set(set.map(s => s.day)).size, W.ROUNDS); const quiet = set.filter(s => s.kind === 'quiet').length; assert.ok(quiet === 1 || quiet === 2);
    for (const s of set) s.list.forEach((d, k) => { if (d.rain >= 0.3) assert.ok(W.judge(s, k).points > 0, `${s.day}: tapping real rain is never worth nothing`); });
    for (const s of set) { const most = f => s.list.reduce((b, d, k) => (f(d) > f(s.list[b]) ? k : b), 0), tries = { read: s.notes.length ? s.notes[0].b : -1, never: -1, any: Math.floor(r() * 10), snow: most(d => d.snow), cold: most(d => -d.lo), rain: most(d => d.rain) }; for (const [k, p] of Object.entries(tries)) got[k] = (got[k] || 0) + W.judge(s, p).points / sets; for (let p = -1; p < 10; p++) { const v = W.judge(s, p); assert.doesNotMatch(v.title + v.text, /\bsafe|undefined|NaN/); assert.ok(v.text.length < 130, v.text); } for (const q of W.notesOf(s)) assert.doesNotMatch(q.text, /\bsafe/); }
  }
  assert.equal(Math.round(got.read), 10); for (const k of ['never', 'any', 'snow', 'cold', 'rain']) assert.ok(got[k] < 5, `${k} earns ${got[k]}`);
  const seen = new Set(list.filter((_, i) => i % 2)); assert.ok(W.deal(list, sheet, r, d => seen.has(d)).filter(s => seen.has(s.day)).length <= 1, 'fresh mornings first'); assert.equal(W.deal(list, () => null, r), null);
  const v = (points, kind) => ({ points, kind }); assert.match(W.endSay(Array(5).fill(v(2, 'cold'))).text, /^10 points out of 10\. Rain, cold/); assert.match(W.endSay([v(0, 'crust'), ...Array(4).fill(v(2, 'cold'))]).text, /Rain and then a freeze got past you/); assert.equal(W.tallyText(W.add(W.parse('[4,"x",99]'), 8)), 'Best of 2 sets: 8 out of 10.');
});
// Reads a QR code back the way a camera app would: format, mask, blocks, check bytes, text
test('QR codes: read back to the same text at every size, with check bytes that add up', async () => {
  const Q = await import('../js/qr.js'), EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 0x11d : 0); }
  const blocks = { 1: [7, 1], 2: [10, 1], 4: [20, 1], 13: [26, 4], 18: [30, 6], 22: [28, 9], 32: [30, 17] };   // from the standard's table for level L
  for (const [v, len] of [[1, 17], [2, 30], [4, 78], [13, 400], [18, 700], [22, 980], [32, 1900]]) {
    const text = ('https://x.test/#race=I1.' + Array.from({ length: 2000 }, (_, i) => 'abcXYZ019_-'[(i * 7 + i * i) % 11]).join('')).slice(0, len), m = Q.code(text), n = m.length; assert.equal(n, v * 4 + 17, `version ${v}`);
    let f = 0; for (const [x, y] of [[0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [7, 8], [8, 8], [8, 7], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0]]) f = f << 1 | m[y][x]; f ^= 0x5412; assert.equal(f >> 13, 1, 'lowest correction'); const mask = f >> 10 & 7;
    const flip = [(i, j) => (i + j) % 2 === 0, i => i % 2 === 0, (i, j) => j % 3 === 0, (i, j) => (i + j) % 3 === 0, (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0, (i, j) => i * j % 2 + i * j % 3 === 0, (i, j) => (i * j % 2 + i * j % 3) % 2 === 0, (i, j) => ((i + j) % 2 + i * j % 3) % 2 === 0][mask];
    const count = v === 1 ? 0 : Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (count * 2 - 2)) * 2, at = count ? [6, ...Array.from({ length: count - 1 }, (_, i) => n - 7 - (count - 2 - i) * step)] : [];
    const own = (x, y) => x === 6 || y === 6 || x < 9 && y < 9 || x < 9 && y > n - 9 || x > n - 9 && y < 9 || v > 6 && (x < 6 && y > n - 12 || y < 6 && x > n - 12) || at.some((a, i) => at.some((b, j) => !(i === 0 && j === 0 || i === 0 && j === count - 1 || i === count - 1 && j === 0) && Math.abs(x - a) < 3 && Math.abs(y - b) < 3));
    const bits = []; let up = true; for (let x = n - 1; x > 0; x -= 2) { if (x === 6) x--; for (let k = 0; k < n; k++) for (const c of [x, x - 1]) { const y = up ? n - 1 - k : k; if (!own(c, y)) bits.push(m[y][c] ^ flip(y, c)); } up = !up; }
    const all = []; for (let i = 0; i + 8 <= bits.length; i += 8) all.push(parseInt(bits.slice(i, i + 8).join(''), 2)); const [ec, B] = blocks[v], short = Math.floor(all.length / B), first = B - all.length % B, sets = Array.from({ length: B }, () => []); let k = 0;
    for (let i = 0; i <= short - ec; i++) for (let b = 0; b < B; b++) if (i < short - ec || b >= first) sets[b].push(all[k++]); const said = sets.map(s => [...s]); for (let i = 0; i < ec; i++) for (let b = 0; b < B; b++) sets[b].push(all[k++]);
    for (const s of sets) for (let r = 0; r < ec; r++) { let sum = 0; for (const c of s) sum = (sum ? EXP[(LOG[sum] + r) % 255] : 0) ^ c; assert.equal(sum, 0, `version ${v}, check ${r}`); }
    const flat = said.flat().map(b => b.toString(2).padStart(8, '0')).join(''), head = v < 10 ? 12 : 20; assert.equal(flat.slice(0, 4), '0100'); assert.equal(parseInt(flat.slice(4, head), 2), len); assert.equal(Array.from({ length: len }, (_, i) => String.fromCharCode(parseInt(flat.slice(head + i * 8, head + i * 8 + 8), 2))).join(''), text);
  }
  assert.ok(Q.code('x'.repeat(Q.MOST))); assert.equal(Q.code('x'.repeat(Q.MOST + 1)), null); assert.match(Q.picture('hi', 'A code'), /^<svg viewBox="0 0 29 29" role="img" aria-label="A code"/);
});
test('a reply left for the waiting page: only the right one, and only for a few minutes', async () => {
  const L = await import('../js/live.js'), wire = { u: '5kwQ', p: 'a'.repeat(24), f: 'ab'.repeat(32), i: '0', c: [[0, '192.168.1.4', 5000, 99]] }, code = L.seal({ reply: 'mine', name: 'Sam', wire }), left = L.leave(code, 1000);
  assert.equal(L.pickUp(left, 'mine', 2000), code); assert.equal(L.pickUp(left, 'other', 2000), null); assert.equal(L.pickUp(left, 'mine', 1000 + L.HELD), null); assert.equal(L.stale(left, 2000), false); assert.equal(L.stale(left, 1000 + L.HELD), true); for (const t of [null, '', '{', '[]', '5', '{"code":5,"at":1}', L.leave(L.seal({ place: { seed: 7, kind: 'bowl' }, mode: 'first', name: '', wire }), 1000)]) assert.equal(L.pickUp(t, 'mine', 2000), null); assert.equal(L.stale('null', 1), true);
});
test('live racing: a phone that goes quiet is waited for, and picked up again when it comes back', async t => {
  const L = await import('../js/live.js'), made = []; const wire = { u: '5kwQ', p: 'a'.repeat(24), f: 'ab'.repeat(32), i: '0', c: [[0, '192.168.1.4', 5000, 99]] };
  globalThis.RTCPeerConnection = class { constructor() { this.connectionState = 'new'; this.tries = 0; made.push(this); } createDataChannel() { const c = { readyState: 'open', bufferedAmount: 0, sent: [], send(m) { this.sent.push(m); } }; (this.chans ||= []).push(c); return c; } async setRemoteDescription() {} async addIceCandidate() { this.tries++; } close() { this.shut = true; } go(s) { this.connectionState = s; this.onconnectionstatechange(); } };
  const { Wire, HANG } = await import('../js/wire.js'); t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  try {
    const make = async () => { const said = [], w = new Wire(false, { open: () => said.push('open'), message() {}, lost: () => said.push('lost'), quiet: on => said.push(on ? 'quiet' : 'back') }), pc = made.at(-1); await w.accept(wire); return { said, w, pc }; };
    const a = await make(); a.pc.go('failed'); assert.deepEqual(a.said, [], 'before the first hello, failing is just slow'); t.mock.timers.tick(60e3); assert.ok(!a.w.shut && a.pc.tries > 5, 'a friend still in their messages app has time'); a.pc.chans[0].onopen(); assert.deepEqual(a.said, ['open']);
    const n = a.pc.tries; t.mock.timers.tick(3 * 60e3); assert.equal(a.pc.tries, n, 'no knocking while all is well'); a.pc.go('disconnected'); assert.equal(a.said.length, 1, 'a hiccup is not worth a word'); a.pc.go('failed'); a.pc.go('failed'); assert.deepEqual(a.said, ['open', 'quiet']); t.mock.timers.tick(HANG - 1000); assert.ok(a.pc.tries > n + 20); a.w.send('x'); assert.deepEqual(a.pc.chans[0].sent, ['x'], 'kept for when they are back');
    a.pc.go('connected'); const m = a.pc.tries; assert.deepEqual(a.said, ['open', 'quiet', 'back']); t.mock.timers.tick(2 * HANG); assert.ok(a.pc.tries === m && !a.w.shut); a.pc.go('failed'); t.mock.timers.tick(HANG + 1); assert.deepEqual(a.said, ['open', 'quiet', 'back', 'quiet', 'lost'], 'and gives up in the end, once'); assert.ok(a.pc.shut);
    const b = await make(); t.mock.timers.tick(2 * 60e3 + 1); assert.deepEqual(b.said, ['lost'], 'never connected: says so');
  } finally { delete globalThis.RTCPeerConnection; }
  assert.equal(L.absent({}, 'Sam'), ''); assert.match(L.absent({ off: true }, 'Sam'), /won't start without/); assert.match(L.absent({ off: true, quiet: true }, 'Sam'), /Can't reach Sam/);
  assert.equal(L.slept(1000, 1100), 0, 'the clock on the wall is never exact'); assert.equal(L.slept(1000, 31000), 30000); assert.equal(L.slept(31000, 1000), 0); assert.equal(L.slept(0, 9e9), 0, 'someone changed the date');
});
test('live race: silence is told apart from a stop, and a broken link can start over', async () => {
  const L = await import('../js/live.js'), at = { line: 'licht-s', day: '2025-12-26', mine: 0, hour: 0 };
  assert.equal(L.word({ heard: 10 }, 12), ''); assert.equal(L.word({ heard: 10 }, 15), 'quiet'); assert.equal(L.word({ heard: 10, away: true }, 40), 'away'); assert.equal(L.word({ heard: 13.5 }, 10), '', 'nothing is late during the count');
  const q = { step: 'bad', place: { ...at, junk: 1 }, mode: 'both', far: false, up: true }, n = L.again(q); assert.deepEqual(n, { step: 'ask', far: false, mode: 'both', place: at, host: true }); assert.ok(L.okPlace(n.place));
  assert.equal(L.again({ ...q, left: true }), null, 'nobody is chased after leaving'); assert.equal(L.again({ step: 'bad' }), null); assert.equal(L.again({ ...q, step: 'end' }), null); assert.ok(L.again({ ...q, step: 'end', gone: true })); assert.equal(L.again({ ...q, step: 'race' }), null); assert.equal(L.again(null), null); assert.equal(L.again({ ...q, mode: 'x' }).mode, 'first');
});
test('when does it turn to corn: known before 7 AM, read off the map, and no one trick wins', async () => {
  const R = await import('../js/ripe.js'), { weather } = await import('../js/weather.js'), load = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), bin = f => new Uint8Array(readFileSync(new URL('../data/lines/' + f, import.meta.url))).buffer, days = load('snotel-791.json').days, nws = load('nws-stevens.json').days, o = load('obs-stevens.json'), obs = o.days || o, lines = load('lines.json');
  const rd = d => read(days, d, 0, nws[d], obs[d]), list = playable(days, '2026-12-29').filter(d => R.cornWorthy(rd(d), weather(rd(d)))), kept = {}, offer = d => kept[d] ??= R.offers(rd(d), weather(rd(d))); let n = 11; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  assert.ok(list.length >= 20, `${list.length} corn days`); for (const k of R.KINDS) assert.ok(list.filter(d => offer(d).has(k)).length >= 8, k); const ids = lines.map(l => l.id);
  for (let i = 0; i < 60; i++) { const set = R.deal(ids, list, offer, r); assert.equal(set.length, R.ROUNDS); assert.equal(new Set(set.map(s => s.day)).size, R.ROUNDS); assert.equal(new Set(set.map(s => s.line)).size, R.ROUNDS); for (const k of R.KINDS) assert.ok(set.some(s => s.kind === k)); for (const s of set) assert.ok(offer(s.day).has(s.kind)); }
  assert.equal(R.deal(ids, [], offer, r), null); assert.equal(R.deal([], list, offer, r), null);
  // Real slopes, found on every run that has them
  const got = {}, words = []; for (const l of lines) { let any = 0; for (const kind of R.KINDS) { const d = list.filter(q => offer(q).has(kind))[Math.floor(r() * 8)], b = rd(d), w = weather(b), t = new RealTerrain(l, new Uint16Array(bin(l.id + '.u16')), { ...b, k: 0 }, bin(l.id + '.trees')), q = R.find(t, b, w, kind, r); if (!q) continue; any++; (got[kind] ??= []).push(q);
    assert.equal(R.kindOf({ a: q.a, b: q.b, top: q.a === null ? -1 : 1 }), kind); assert.ok(q.slope >= 24 && q.slope <= 40 && q.x > q.patch.x && q.x < q.patch.x + R.SIZE && q.z > q.patch.z && q.z < q.patch.z + R.SIZE); assert.ok(Math.abs(Math.hypot(q.north.x, q.north.z) - 1) < 1e-9);
    if (kind === 'early') assert.match(q.side, /east/); if (kind === 'late') assert.match(q.side, /west|south/); if (kind === 'cold') assert.match(q.side, /north|west/); const east = q.down.x * -Math.cos(t.azimuth * Math.PI / 180) + q.down.z * Math.sin(t.azimuth * Math.PI / 180); if (/east/.test(q.side)) assert.ok(east > 0, 'the arrow agrees with the words'); if (/west/.test(q.side)) assert.ok(east < 0); const up = q.down.x * q.north.x + q.down.z * q.north.z; if (/north/.test(q.side)) assert.ok(up > 0); if (/south/.test(q.side)) assert.ok(up < 0);
    for (const h of [null, 8, 9.5, 11, 12.5, 14, 17]) { const v = R.judge(q, h), s = R.strip(q, h); words.push(v.title + ' ' + v.text, s); assert.equal(v.points === 2, v.miss === ''); assert.ok(v.text.length < 130, v.text); } words.push(R.morning(b, w), R.place(q)); assert.doesNotMatch(R.morning(b, w) + R.place(q), /north|south|east|west/, 'the side has to come off the map'); } assert.ok(any >= 1, `${l.id}: ${any}`); }
  for (const k of R.KINDS) assert.ok(got[k]?.length >= 4, `${k}: ${got[k]?.length}`); for (const s of words) assert.doesNotMatch(s, /undefined|NaN|\bsafe/);
  // Reading it earns everything. One hour for every slope, or always saying ice, earns less than half
  const score = f => [...R.KINDS, 'early', ...R.KINDS, 'late'].reduce((s, k) => s + got[k].reduce((a, q) => a + R.judge(q, f(q)).points, 0) / got[k].length, 0) / 2; assert.equal(score(q => (q.a === null ? null : Math.ceil(q.a * 2) / 2)), 10); assert.ok(score(() => null) <= 2.01); for (let h = R.FROM; h <= R.TO; h += R.STEP) assert.ok(score(() => h) < 5, `always ${h}: ${score(() => h)}`);
  // Nothing recorded after that morning moves it
  const d = list[3], cut = f => Object.fromEntries(Object.entries(f).filter(([k]) => k <= d)), early = read(cut(days), d, 0, nws[d], obs[d] && { ...obs[d], pm: undefined }), h = b => R.hours(R.clocks(b, weather(b), 180), { x: 0, z: -0.6 }, 0); assert.deepEqual(h(early), h(rd(d)));
  const v = (points, miss) => ({ points, miss }); assert.match(R.endSay(Array(5).fill(v(2, ''))).text, /^10 points out of 10\. East, south/); assert.match(R.endSay([v(0, 'wet'), ...Array(4).fill(v(2, ''))]).text, /too late/); assert.match(R.endSay([v(0, 'side'), v(1, 'wet'), ...Array(3).fill(v(2, ''))]).text, /which way the slope faces/); assert.equal(R.tallyText(R.add(R.parse('[4,"x",99]'), 8)), 'Best of 2 sets: 8 out of 10.');
});
test('when does the sun get there: a ridge on the map can beat the side a slope faces, and the shade agrees with the clock', async () => {
  const S = await import('../js/sunup.js'), grid = m => { const b = readFileSync(new URL(`../data/map/${m}.u16`, import.meta.url)); return S.read(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }; let n = 9, traps = 0, rounds = 0; const r = () => (n = n * 16807 % 2147483647) / 2147483647, got = { side: 0, random: 0 }, sides = q => [0, 1, 2, 3].sort((a, b) => q.spots[a].bare - q.spots[b].bare);
  for (const m of ['stevens', 'yodelin', 'lichtenberg', 'mccausland']) {
    const h = grid(m); assert.equal(h.length, S.SIDE ** 2);
    for (const [day, ridge] of [['2025-03-20', true], ['2026-04-25', true], ['2025-05-08', false]]) {
      const q = S.find(h, day, ridge, r); assert.ok(q, `${m} ${day}`); rounds++; if (q.trap) traps++; assert.equal(q.spots.length, S.SPOTS); const t = q.real.map(i => q.spots[i].at); for (let i = 1; i < t.length; i++) assert.ok(t[i] - t[i - 1] >= S.GAP - 1e-6, 'far enough apart to tell'); assert.ok(t[0] >= q.rise && t.at(-1) <= S.LAST);
      for (const p of q.spots) {
        const at = hour => S.shade(h, q, hour)[(p.j - q.y) * S.VIEW + p.i - q.x]; assert.ok(at(p.at + 0.25) < 0.5, 'lit once the sun is there'); if (p.at - 0.25 > q.rise) assert.ok(at(p.at - 0.25) > 0.5, 'and in shade before'); assert.ok(p.at >= p.bare);
        assert.ok(p.i > q.x && p.i < q.x + S.VIEW && p.j > q.y && p.j < q.y + S.VIEW); if (p.by) assert.ok(p.by.i > q.x && p.by.i < q.x + S.VIEW && p.by.j > q.y && p.by.j < q.y + S.VIEW, 'the ridge that decides it is on the map'); assert.doesNotMatch(S.why(p, q), /undefined|NaN|\bsafe/);
      }
      const right = S.judge(q, q.real), back = S.judge(q, [...q.real].reverse()), swap = S.judge(q, [q.real[1], q.real[0], q.real[2], q.real[3]]); assert.deepEqual([right.points, swap.points, back.points], [2, 1, 0]); got.side += S.judge(q, sides(q)).points; got.random += S.judge(q, [0, 1, 2, 3].sort(() => r() - 0.5)).points; for (const v of [right, back, swap]) { assert.doesNotMatch(v.title + v.text, /undefined|NaN|\bsafe/); assert.ok(v.text.length < 170, v.text); }
    }
  }
  assert.ok(traps >= rounds * 0.5, `${traps} of ${rounds} with a ridge in the way`); assert.ok(got.side <= rounds * 1.7, `going by the side alone: ${got.side} of ${rounds * 2}`); assert.ok(got.random < rounds * 0.8, `guessing: ${got.random}`);
  assert.equal(S.wrong([3, 2, 1, 0], [0, 1, 2, 3]), 6); const d = S.deal(['a', 'b', 'c', 'd'], ['1', '2', '3', '4', '5', '6'], r); assert.equal(d.length, 5); assert.equal(new Set(d.map(q => q.day)).size, 5); assert.equal(new Set(d.slice(0, 4).map(q => q.hill)).size, 4); assert.equal(S.deal([], ['1']), null);
  const v = (points, ridge) => ({ points, ridge }); assert.match(S.endSay(Array(5).fill(v(2))).text, /^10 points out of 10/); assert.match(S.endSay(Array(5).fill(v(0, true))).text, /higher ground/); assert.match(S.endSay(Array(5).fill(v(1, false))).text, /east first/);
});
test('the forecast missed: every change has a reason you could see at dawn, no one habit pays, and how the day went makes no difference', async () => {
  const M = await import('../js/missed.js'), { fit } = await import('../js/week.js'), all = json('map/runs.json').runs, runs = lines.map(l => ({ ...all[l.id], id: l.id, name: l.name })), kept = {}, day = d => kept[d] ||= read(days, d, 0, nws[d], obs[d]); let n = 4; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  const f = (day, night) => ({ issued: '2025-01-01T03:00', periods: [['TODAY', day], ['TONIGHT', night]] }); assert.deepEqual(M.expected(f('Snow. Snow accumulation 2 to 4 inches. West wind in the passes 10 to 20 mph.', 'Snow accumulation around 1 inch. Lows in the mid 20s.')), { snow: [3, 5], wind: { from: 270, mph: 20 }, cold: [24, 26], level: null });
  assert.equal(M.expected(f('Snow, heavy at times.', 'Lows around 20.')), null, 'snow with no number on it is no question'); assert.equal(M.expected(f('Sunny.', 'Clear.')), null, 'nor is a night with no cold on it'); assert.equal(M.expected({ periods: [['REST OF TONIGHT', ''], ['SATURDAY', '']] }), null);
  const cut = structuredClone(days), seen = {}; let rounds = 0;
  for (const d of list) for (const run of runs) {
    const q = M.round(run, day(d), nws[shift(d, -1)]); if (!q) continue; rounds++; seen[q.best] = (seen[q.best] || 0) + 1; const sure = q.rows.filter(v => v.say === 'yes'); assert.ok(q.issued < d, 'the forecast is from the day before'); assert.equal(q.best === 'same', !sure.length, 'a change always has a reason, and a reason always means a change');
    if (q.best === 'same') assert.equal(fit(q.b, run), 'good'); if (q.best === 'home') assert.equal(fit(q.b, run), 'no'); for (const v of q.rows) assert.doesNotMatch(v.was + v.now + v.why, /undefined|NaN|null|\bsafe/); const reveal = { ...q.b, reveal: null, k: 9 }; assert.deepEqual(M.round(run, reveal, nws[shift(d, -1)]).rows, q.rows, 'how the day went is never read');
  }
  assert.ok(rounds > 200 && ['same', 'line', 'early', 'home'].every(k => seen[k] >= 20), JSON.stringify(seen));
  const sum = { same: 0, line: 0, early: 0, home: 0, right: 0 }, sets = 40; for (let i = 0; i < sets; i++) {
    const s = M.deal(runs, list, day, nws, r); assert.equal(s.length, 5); assert.equal(new Set(s.map(q => q.day)).size, 5); assert.equal(s.filter(q => q.best === 'same').length, 2); assert.equal(s.filter(q => q.best === 'same' && q.off).length, 1, 'one that missed and one that matched');
    for (const q of s) { const why = q.rows.find(v => v.say === 'yes')?.key || ''; for (const k of ['same', 'line', 'early', 'home']) sum[k] += M.judge(q, k, k === 'same' ? '' : 'wind').points; const v = M.judge(q, q.best, why); sum.right += v.points; assert.equal(v.points, 2); for (const p of ['same', 'line', 'early', 'home']) { const w = M.judge(q, p, why || 'snow'); assert.doesNotMatch(w.title + w.text, /undefined|NaN|\bsafe/); if (p === 'home') assert.ok(w.points >= 1, 'home always earns a point'); if (p === 'same' && why) assert.equal(w.points, 0); } }
  }
  assert.equal(sum.right, sets * 10); for (const k of ['same', 'line', 'early', 'home']) assert.ok(sum[k] <= sets * 7, `always ${k}: ${sum[k] / sets} of 10`);
  const v = o => ({ points: 0, ...o }); assert.match(M.endSay(Array(5).fill(v({ less: true }))).text, /out of date/); assert.match(M.endSay(Array(5).fill(v({ more: true }))).text, /Not every miss/); assert.match(M.endSay(Array(5).fill(v({ points: 2 }))).text, /^10 points out of 10/);
});
test('three lines for a run: swapping loses nothing, old plans still open, and the words never call one safe', async () => {
  const K = await import('../js/keep.js'), l = lines.find(q => q.id === 'mcc-e'), day = '2025-02-24', t = new RealTerrain(l, grid(l.id), read(days, day, 0, nws[day], obs[day]), trees(l.id)), top = { x: 0, z: 22 }, plan = (x, more = {}) => ({ pts: [top, { x, z: 400 }, { x, z: 800 }, { x: 0, z: t.length }], ups: [{ x: 0, z: t.length }, { x: 0, z: 6 }], alt: [top], meets: [], ...more });
  // Written the way plans always were: two parts, and more only when there is more
  assert.equal(K.pack(plan(40)).length, 2); assert.equal(K.pack(plan(40, { meets: [{ x: 60, z: 500 }] })).length, 4); assert.deepEqual(K.open([[[0, 22], [40, 400]], [[0, 1240]]], t).pts[1], { x: 40, z: 400 }); for (const bad of [null, 'x', [], [[[0, 22]]], [[[9e9, 1]], [[0, 0]]], [[['a', 1]], [[0, 0]]]]) assert.equal(K.open(bad, t), null);
  const a = plan(40), b = plan(-120, { meets: [{ x: -100, z: 600 }] }), c = plan(200); let k = K.fresh(), o = K.more(k, a, top); assert.deepEqual(o.keep.at, 1); assert.equal(o.plan.pts.length, 1); assert.deepEqual(o.plan.ups, a.ups, 'the way up comes along'); assert.equal(K.more(o.keep, o.plan, top), null, 'not two empty ones');
  k = K.more(o.keep, b, top).keep; assert.equal(k.all.length, 3); assert.ok(!K.room(k, c)); o = K.turn(k, c, 1); assert.deepEqual(o.plan, b); assert.deepEqual(o.keep.all, [a, null, c]); assert.equal(K.turn(o.keep, b, 1), null);
  const kept = K.parse(K.write(o.keep), t); assert.equal(kept.at, 1); assert.deepEqual(kept.all.map(p => p && p.pts), [a.pts, null, c.pts]); assert.deepEqual(K.turn(k, { ...c, pts: [top] }, 0).keep, { at: 0, all: [null, b] }, 'an empty line is not kept');
  const gone = K.out(o.keep); assert.deepEqual(gone.plan, a); assert.deepEqual(gone.keep, { at: 0, all: [null, c] }); assert.equal(K.out(K.fresh()), null); for (const s of [null, '', '{', '[]', '[5,[null]]', '[0,"x"]', '[-1,[null]]']) assert.deepEqual(K.parse(s, t), K.fresh()); assert.deepEqual(K.parse('[1,[[[["x"]],3],null,[]]]', t), { at: 0, all: [null] });
  const load0 = t.load, f = [a, b, c].map(p => K.facts(t, p)); f.forEach((q, i) => assert.equal(q.suspect, analyse(t, [a, b, c][i].pts).suspect)); t.load = () => 0; assert.deepEqual([a, b, c].map(p => { const { up, ...q } = K.facts(t, p); return q; }), f.map(({ up, ...q }) => q), 'the slab is not looked at'); t.load = load0;
  const q = (suspect, steep, whole = true, up = null) => ({ suspect, steep, max: 35, spots: 1, whole, up }); assert.match(K.say([q(0, 50), q(200, 60)]), /Line 1 is the calmer.*none.*Calmer isn't safe/); assert.match(K.say([q(200, 10), q(60, 300)]), /Line 2 is the calmer.*Line 1 is gentler/); assert.match(K.say([q(0, 50, false), q(200, 60)]), /Line 1 stops short/); assert.match(K.say([q(90, 90), q(95, 95)]), /Not much between/); assert.match(K.say([q(1, 1)]), /Draw another/);
  for (const all of [f, f.slice(0, 1), [q(0, 1, false), q(3, 4)]]) { assert.doesNotMatch(K.say(all), /undefined|NaN/); for (const r of K.rows(all)) { assert.doesNotMatch(r.said.join(), /undefined|NaN/); assert.equal(r.said.length, all.length); } } assert.equal(K.rows([q(0, 9, false), q(200, 9)])[0].calm, -1, 'a line that stops short is never the calm one'); assert.match(K.rows(f, true)[3].said[0], /guess/);
});
test('slide the sun over the plan map: every run sits right on its mountain, and the shade is the drill\u2019s own', async () => {
  const M = await import('../js/sunmap.js'), S = await import('../js/sunup.js'), over = json('map/runs.json');
  for (const m of over.mountains) { const b = readFileSync(new URL(`../data/map/${m.id}.u16`, import.meta.url)), h = S.read(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); for (const id of m.lines) {
    const l = lines.find(q => q.id === id), day = '2026-04-25', t = new RealTerrain(l, grid(id), read(days, day, 0, nws[day], obs[day]), trees(id), 8), s = new M.SunMap(h, t, over.runs[id].path[0]); assert.ok(M.sunny(t)); let off = 0, n = 0;
    for (let x = -t.half + 20; x < t.half; x += 80) for (let z = 20; z < t.length; z += 80) { const p = s.at(x, z); assert.ok(p.i > 0 && p.i < S.SIDE - 1 && p.j > 0 && p.j < S.SIDE - 1, id); off += Math.abs(h[Math.round(p.j) * S.SIDE + Math.round(p.i)] - t.height(x, z)); n++; } assert.ok(off / n < 7, `${id}: ${(off / n).toFixed(1)} m out`);
    const { from, to } = M.hours(day), line = s.line([{ x: 0, z: 22 }, { x: 0, z: t.length - 20 }]); assert.ok(from > 5 && to > 19 && to < 21); assert.equal(s.shade(12).length, s.nx * s.nz); assert.ok(s.part(line, 13) >= s.part(line, from));
    for (const p of [line[5], line[40], line.at(-5)]) { const at = s.first(p), f = S.first(h, day, Math.round(p.i), Math.round(p.j)); if (f) { assert.equal(at, f.at); const q = { ...p, i: Math.round(p.i), j: Math.round(p.j) }; assert.ok(s.dark(q, at + 0.25) < 0.75, 'lit once the sun is there'); } }
    for (const h1 of [from, 9, 13, to]) assert.doesNotMatch(M.say(day, h1, s.part(line, h1), null) + s.times(line).map(M.timeSay).join(), /undefined|NaN|\bsafe/);
  } }
  const l = lines[0], storm = new RealTerrain(l, grid(l.id), read(days, '2025-12-26', 0, nws['2025-12-26'], obs['2025-12-26']), trees(l.id)); assert.ok(!M.sunny(storm)); assert.ok(!M.sunny(null)); assert.match(M.say('2026-04-25', 9, null, null), /Draw a line/); assert.match(M.timeSay(null), /Not by 2/); assert.equal(M.timeSay(0), 'On and off'); assert.match(M.NOTE, /Trees and far-off ridges/);
});
test('how far would it run: dropping twice and a bit reads it right, no fixed trick does, and nothing is called safe', async () => {
  const R = await import('../js/runout.js'); let n = 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647, sum = {}, words = []; let c = 0;
  for (const l of lines) {
    const make = day => new RealTerrain(l, grid(l.id), read(days, day, 0, nws[day], obs[day]), trees(l.id)), t = make('2025-12-26'), t2 = make('2025-02-24'); t.load = () => { throw new Error('the slab is never asked'); };
    const seed = () => { let k = 99; return () => (k = k * 16807 % 2147483647) / 2147483647; }; assert.deepEqual(R.find(t, seed()), R.find(t2, seed()), 'the same whatever the wind');
    for (let i = 0; i < 12; i++) {
      const q = R.find(t, r); if (!q) continue; c++; const P = q.pts, add = (k, p) => { const v = R.judge(q, p); sum[k] = (sum[k] || 0) + v.points; words.push(v.title, v.text, ...v.rows.map(w => w.text)); }; assert.ok(q.near.deg >= R.NEARLY && q.far.deg >= R.FAR && q.far.far > q.near.far); assert.ok(P.at(-1).far > q.far.far || P.at(-1).deg < R.FAR, 'room to go too far'); assert.ok(q.left >= -t.half && q.left + 540 <= t.half + 540);
      add('rule', P.findLast(p => p.far <= p.drop * 2.3)); add('rough', P.findLast(p => p.far <= p.drop * 2.3 * (0.85 + r() * 0.3))); add('edge', q.far); for (const f of [0.4, 0.5, 0.6, 0.7, 1]) add('share' + f, P[Math.round((P.length - 1) * f)]); for (const d of [100, 150, 200, 250, 300]) add('out' + d, P.find(p => p.far >= d) || P.at(-1)); add('flat', P.find((p, i) => i > 5 && t.slopeOf(t.grad(p.x, p.z)) < 20) || P.at(-1));
      if (!i) { const f = R.fan(t, q.a); assert.ok(f.length > 20 && f.every(p => p.deg >= R.FAR)); assert.equal(R.flag(q, q.a.x, q.a.z), null); assert.equal(R.flag(q, q.far.x, q.far.z), q.far); }
    }
  }
  assert.ok(c >= 50, `${c} slopes`); const of10 = k => sum[k] / c * 5; for (const k of ['rule', 'rough', 'edge']) assert.ok(of10(k) >= 9.4, `${k} ${of10(k)}`); for (const k of Object.keys(sum)) if (!/rule|rough|edge/.test(k)) assert.ok(of10(k) <= 8.4, `${k} ${of10(k)}`); for (const w of [...words, R.RULE, R.NOTE]) assert.doesNotMatch(w, /undefined|NaN|\bsafe/);
  assert.match(R.NOTE, /own estimate/); const v = (points, short, long) => ({ points, short, long }); assert.match(R.endSay(Array(5).fill(v(2))).text, /^10 points out of 10/); assert.match(R.endSay(Array(5).fill(v(0, true))).text, /too soon/); assert.match(R.endSay(Array(5).fill(v(1, false, true))).text, /long way/); assert.equal(R.tallyText(R.add(R.parse('[4,"x",99]'), 8)), 'Best of 2 sets: 8 out of 10.');
});
test('what is above your line: only what is really above and in reach, whatever the wind, and nothing is called safe', async () => {
  const A = await import('../js/above.js'), R = await import('../js/runout.js'), words = [A.NOTE]; let hit = 0, clear = 0;
  for (const l of lines) {
    const make = day => new RealTerrain(l, grid(l.id), read(days, day, 0, nws[day], obs[day]), trees(l.id)), t = make('2025-12-26'); t.load = () => { throw new Error('the slab is never asked'); };
    const h = new A.Above(t).all(), up = h.line(suggest(t)), down = h.line([{ x: 0, z: 22 }, { x: 30, z: t.length / 2 }, { x: 0, z: t.length }]); assert.ok(h.starts.length > 50, l.id);
    if (l.id === 'mcc-e') { const o = new A.Above(make('2025-02-24')).all(); assert.deepEqual(o.starts.map(s => [s.x, s.z]), h.starts.map(s => [s.x, s.z]), 'the same whatever the wind'); }
    for (const [way, list] of [['up', up], ['down', down]]) {
      words.push(A.sum(list, way)); const w = list[A.worst(list)]; for (const v of list) {
        const s = A.say(t, v); words.push(s.title, s.text); assert.equal(s.level, A.likely(v) ? 2 : A.reached(v) ? 1 : 0); if (A.likely(v)) { hit++; assert.ok(A.likely(w) && w.up >= v.up); } else if (!v.hits.length) clear++;
        for (const { q, deg, end } of v.hits) { const y = t.height(v.x, v.z), p = q.pts[end]; assert.ok(q.slope >= 30 && q.slope <= 50 && q.y - y >= A.UP && deg >= R.FAR && Math.hypot(p.x - v.x, p.z - v.z) < A.WIDE); }
      }
    }
  }
  assert.ok(hit > 200 && clear > 200, `${hit} under something, ${clear} not`); for (const s of new Set(words)) { assert.doesNotMatch(s, /\bsafe\b|undefined|NaN|\bfine\b/i, s); assert.ok(s.length < 260, s); }
  console.log('above:', hit, 'spots under something,', clear, 'not');
});
test('the snow under the clock: the same thaw the game skis on, ice to corn to slush, and no hour is called safe', async () => {
  const C = await import('../js/cornmap.js'), day = '2026-04-25', make = (id, hour) => new RealTerrain(lines.find(q => q.id === id), grid(id), read(days, day, 0, nws[day], obs[day]), trees(id), hour), order = { ice: 0, corn: 1, slush: 2 };
  for (const id of ['licht-ne', 'yodelin']) for (const hour of [8, 10.5, 14]) {
    const t = make(id, hour), m = new C.CornMap(make(id, 10)), list = m.line([{ x: 0, z: 22 }, { x: 20, z: t.length }]); assert.equal(t.hour, hour); for (const p of list) assert.equal(m.at(p, hour), { ice: 'ice', corn: 'corn', mush: 'slush' }[surface(t.soft(p.x, p.z, p.g))]);
    for (const p of list) assert.ok(order[m.at(p, hour)] <= order[m.at(p, hour + 1)], 'it only gets softer'); const n = m.share(list, hour); assert.ok(Math.abs(n.ice + n.corn + n.slush - 1) < 1e-9); assert.equal(m.picture(hour).length, m.nx * m.nz); assert.match(C.strip(m, list, hour), /<rect/);
    for (let h = 7; h < 18; h += 0.5) assert.doesNotMatch(C.say(m.share(list, h)), /safe|undefined|NaN|good/i);
  }
  const t = make('licht-ne', 10); assert.match(C.NOTE, /own estimate.*ridges.*No hour makes a slope safe/); assert.equal(C.nearest(t, 5), 6); assert.equal(C.nearest(t, 10.3), 10.5); assert.ok(C.nearest(t, 23) <= t.late); assert.equal(C.label(t, 10.1), 'You drop in at 10:00 AM'); assert.equal(C.label(t, 10.4), 'Drop in at 10:30 AM'); assert.equal(C.label(make('licht-ne', t.late), 23).slice(0, 11), 'You drop in');
});
