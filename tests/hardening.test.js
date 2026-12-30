import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Terrain } from '../js/terrain.js';
import { STOCK } from '../js/skier.js';
import { walk } from '../js/plan.js';
import { HZ, Recorder, Replay, keep, lookCode, lookFrom, pack, recText, unpack } from '../js/replay.js';
import { checkTrack, parseGpx, utm } from '../js/gpx.js';

const b64 = u => { let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const b64Json = o => b64(new TextEncoder().encode(JSON.stringify(o)));
const validBytes = (n = 12) => {
  const o = new Uint8Array(4 + n * 3).fill(128);
  new DataView(o.buffer).setInt16(0, 0);
  new DataView(o.buffer).setInt16(2, 220);
  for (let i = 0; i < n; i++) o[4 + i * 3 + 1] = 128 + 30;
  return o;
};
const validRec = (n = 12) => b64(validBytes(n));
const makeLink = (obj, { v = '1', rec = validRec(12) } = {}) => `${v}.${b64Json(obj)}.${rec}`;

test('unpack rejects malformed envelopes, extra segments, non-object JSON, and bad byte framing', () => {
  const ok = makeLink({ s: 100, h: 0, t: 50, n: 'Skier', k: lookCode(STOCK), r: 0, p: [], e: [] });
  assert.ok(unpack(ok));

  // Non-string inputs and bad segment counts
  for (const bad of [null, undefined, 123, {}, [], '', '1', '1.e30', `${ok}.JUNK`, `${ok}.`, `0.${ok.slice(2)}`, `3.${ok.slice(2)}`]) {
    assert.equal(unpack(bad), null, `expected null for ${JSON.stringify(bad)}`);
  }

  // Whitespace or invalid characters inside base64 segments
  const [v, a, b] = ok.split('.');
  assert.equal(unpack(`${v}.${a} .${b}`), null);
  assert.equal(unpack(`${v}.${a}.${b}\n`), null);
  assert.equal(unpack(`${v}..${b}`), null);
  assert.equal(unpack(`${v}.${a}.`), null);

  // Non-object JSON headers (primitives and arrays)
  for (const raw of ['123', 'null', '"hello"', 'true', 'false', '[1,2,3]']) {
    const enc = b64(new TextEncoder().encode(raw));
    assert.equal(unpack(`1.${enc}.${validRec(12)}`), null, `expected null for JSON ${raw}`);
  }

  // Byte length framing: too short, < 4 samples, leftover trailing bytes, and > MAX samples
  assert.equal(unpack(`1.${a}.${b64(new Uint8Array(0))}`), null);
  assert.equal(unpack(`1.${a}.${b64(new Uint8Array(3))}`), null);
  assert.equal(unpack(`1.${a}.${b64(new Uint8Array(4 + 3 * 3).fill(128))}`), null); // n = 3 < 4
  assert.equal(unpack(`1.${a}.${b64(new Uint8Array(4 + 4 * 3 + 1).fill(128))}`), null); // +1 leftover byte
  assert.equal(unpack(`1.${a}.${b64(new Uint8Array(4 + 4 * 3 + 2).fill(128))}`), null); // +2 leftover bytes

  const MAX = 420 * HZ;
  assert.ok(unpack(`1.${a}.${validRec(MAX)}`), 'exact MAX samples must be accepted');
  assert.equal(unpack(`1.${a}.${validRec(MAX + 1)}`), null, 'MAX + 1 samples must be rejected');

  // Version 2 requires finite drop-in hour `o`
  assert.equal(unpack(makeLink({ s: 10 }, { v: '2' })), null);
  assert.equal(unpack(makeLink({ s: 10, o: null }, { v: '2' })), null);
  assert.equal(unpack(makeLink({ s: 10, o: '120' }, { v: '2' })), null);
});

test('unpack bounds planned-line coordinates and rejects odd-length or invalid plans', () => {
  // Huge coordinates that would freeze/OOM walk(pts, 20)
  const huge = unpack(makeLink({ p: [0, 0, 1e9, 0] }));
  assert.ok(huge);
  assert.deepEqual(huge.plan, []);
  assert.equal(walk(huge.plan, 20).length, 0);

  // Just beyond [-10000, 10000]
  assert.deepEqual(unpack(makeLink({ p: [0, 0, -10001, 0] })).plan, []);
  assert.deepEqual(unpack(makeLink({ p: [0, 0, 0, 10001] })).plan, []);

  // Exact boundary [-10000, 10000] is accepted
  assert.deepEqual(unpack(makeLink({ p: [-10000, 10000, 10000, -10000] })).plan, [
    { x: -10000, z: 10000 },
    { x: 10000, z: -10000 },
  ]);

  // Odd-length, oversized (> 120 numbers), non-finite, or non-array plans are dropped
  assert.deepEqual(unpack(makeLink({ p: [0, 22, 10] })).plan, []);
  assert.deepEqual(unpack(makeLink({ p: Array(122).fill(0) })).plan, []);
  assert.deepEqual(unpack(makeLink({ p: [0, 22, null, 100] })).plan, []);
  assert.deepEqual(unpack(makeLink({ p: [0, 22, '5', 100] })).plan, []);
  assert.deepEqual(unpack(makeLink({ p: '0,22' })).plan, []);

  // Valid even-length plan is preserved
  assert.deepEqual(unpack(makeLink({ p: [0, 22, -40, 300, 15, 900] })).plan, [
    { x: 0, z: 22 },
    { x: -40, z: 300 },
    { x: 15, z: 900 },
  ]);
});

test('unpack filters OOB/invalid events, sorts chronologically, and caps release spam', () => {
  // n = 12 -> valid frame indices are integers 0..11
  const mixed = unpack(makeLink({
    e: [
      [-5, 2],           // negative index
      [12, 0],           // OOB index === n
      [999, 2],          // far OOB
      [1.5, 0],          // non-integer frame
      ['2', 0],          // string frame
      [2, 'toString'],   // prototype method name on EVENTS
      [2, '0'],          // string event id
      [2, -1],           // negative event id
      [2, 5],            // OOB event id
      [2, 1.5],          // non-integer event id
      [3],               // wrong tuple length (1)
      [3, 0, 'extra'],   // wrong tuple length (3)
      [9, 0],            // valid crash at 9
      [1, 4],            // valid pop at 1
      [5, 1],            // valid whumpf at 5
      [0, 3],            // valid airbag at 0
    ],
  }, { rec: validRec(12) }));
  assert.deepEqual(mixed.ev, [[0, 3], [1, 4], [5, 1], [9, 0]]);

  // 60 stacked release events + 3 crashes: releases capped at 12, non-release events preserved
  const spamEv = [...Array.from({ length: 60 }, () => [0, 2]), [4, 0], [6, 0], [8, 0]];
  const spam = unpack(makeLink({ e: spamEv }, { rec: validRec(12) }));
  assert.equal(spam.ev.filter(e => e[1] === 2).length, 12);
  assert.equal(spam.ev.filter(e => e[1] === 0).length, 3);
  assert.equal(spam.ev.length, 15);

  // Playing back capped spam replay stays bounded (<= 12 slides, never 60)
  const rep = new Replay(new Terrain(5), spam);
  while (!rep.over) rep.step();
  assert.equal(rep.slides, 12);
  assert.ok(rep.snow.length <= 12 * 110);

  // Total events still capped at 60
  const manyPops = unpack(makeLink({ e: Array.from({ length: 80 }, (_, i) => [i % 12, 4]) }, { rec: validRec(12) }));
  assert.equal(manyPops.ev.length, 60);
  for (let i = 1; i < manyPops.ev.length; i++) assert.ok(manyPops.ev[i][0] >= manyPops.ev[i - 1][0]);
});

test('unpack checks metadata types and prevents prototype/coercion leaks', () => {
  // Non-string name and look code fall back cleanly instead of coercing to "[object Object]"
  for (const badName of [{}, [1, 2], 123, true, null]) {
    assert.equal(unpack(makeLink({ n: badName })).name, '');
  }
  assert.equal(unpack(makeLink({ n: 'A\u0000\u001f\u007f<b>Cdefghijklmnop' })).name, 'AbCdefghijklmnop');

  for (const badLook of [{}, [0, 1], 12345678, true, null]) {
    assert.deepEqual(unpack(makeLink({ k: badLook })).look, STOCK);
  }
  assert.deepEqual(lookFrom(12345678), STOCK);
  assert.deepEqual(lookFrom('        '), STOCK);

  // Prototype keys on ENDS must not return functions
  for (const badHow of ['toString', 'constructor', -1, 2, 0.5, null]) {
    assert.equal(unpack(makeLink({ h: badHow })).how, 'road');
  }
  assert.equal(unpack(makeLink({ h: 1 })).how, 'buried');
});

test('Recorder.bytes clamps out-of-range initial coordinates to Int16 without wraparound', () => {
  const rec = new Recorder();
  rec.pts = [
    { x: 5000, z: -5000, air: 0, head: 0 },
    { x: 5000, z: -4999, air: 0, head: 0 },
    { x: 5000, z: -4998, air: 0, head: 0 },
    { x: 5000, z: -4997, air: 0, head: 0 },
  ];
  const bytes = rec.bytes();
  const view = new DataView(bytes.buffer);
  assert.equal(view.getInt16(0), 32767);
  assert.equal(view.getInt16(2), -32768);

  const run = unpack(pack({ score: 10, how: 'road', time: 2, look: STOCK, plan: [], ev: [], rec: b64(bytes) }));
  assert.ok(run);
  assert.ok(run.pts[0].x > 3200 && run.pts[0].z < -3200);
});

test('keep uses a null-prototype map so Object.prototype keys cannot collide or pollute', () => {
  const protoPlaces = ['__proto__', 'constructor', 'toString', 'valueOf', 'hasOwnProperty'];
  let list = [];
  for (const place of protoPlaces) {
    list = keep(list, { place, how: 'road', score: 500 }, 20);
    list = keep(list, { place, how: 'road', score: 100 }, 20);
  }
  // Trim aggressively below list length while still holding all 5 best runs
  const trimmed = keep(list, { place: 'other', how: 'road', score: 1 }, 6);
  assert.equal(trimmed.length, 6);
  for (const place of protoPlaces) {
    assert.ok(trimmed.some(r => r.place === place && r.score === 500), `lost best run for ${place}`);
  }
  assert.equal(({}).score, undefined, 'Object.prototype must not be polluted');
});

test('backward compatibility: legacy 7-digit v1 links and v2 links unpack and replay', () => {
  const rec = new Recorder();
  rec.pts = Array.from({ length: 10 }, (_, i) => ({ x: i * 1.5, z: 22 + i * 5, air: 0, head: 0.2 }));
  const recStr = recText(rec);

  // Pre-0.20 v1 link had a 7-digit look code (no `ride` digit) and no `o`
  const v1Old = makeLink({ s: 1234, h: 0, t: 452, n: 'Oldie', k: '2915041', r: 2, p: [0, 22, 10, 120], e: [[2, 1], [6, 4]] }, { v: '1', rec: recStr });
  const r1 = unpack(v1Old);
  assert.ok(r1);
  assert.equal(r1.score, 1234);
  assert.equal(r1.how, 'road');
  assert.equal(r1.time, 45.2);
  assert.equal(r1.name, 'Oldie');
  assert.equal(r1.mine, 2);
  assert.equal(r1.hour, undefined);
  assert.equal(r1.look.hat, 'fin');
  assert.equal(r1.look.ride, 'all');
  assert.deepEqual(r1.plan, [{ x: 0, z: 22 }, { x: 10, z: 120 }]);
  assert.deepEqual(r1.ev, [[2, 1], [6, 4]]);

  const rep = new Replay(new Terrain(5), r1);
  while (!rep.over) rep.step();
  assert.equal(rep.over, 'road');

  // v2 link with hour
  const v2 = pack({ score: 888, how: 'buried', time: 18.4, name: 'Spring', look: { ...STOCK, ride: 'fat', pack: 'twin' }, mine: 3, hour: 13.5, plan: [{ x: 0, z: 22 }, { x: -20, z: 200 }], ev: [[3, 2]], rec: recStr });
  assert.ok(v2.startsWith('2.'));
  const r2 = unpack(v2);
  assert.equal(r2.hour, 13.5);
  assert.equal(r2.how, 'buried');
  assert.equal(r2.look.ride, 'fat');
  assert.equal(r2.look.pack, 'twin');
  // Out-of-range finite hour clamps to [5, 22]
  assert.equal(unpack(makeLink({ o: 999 }, { v: '2', rec: recStr })).hour, 22);
  assert.equal(unpack(makeLink({ o: 10 }, { v: '2', rec: recStr })).hour, 5);
});

test('parseGpx handles signed/scientific coords, ignores data-lat/data-lon, and strips XML comments', () => {
  const signed = parseGpx(`<gpx><trk><name>Plus Sign</name><trkseg>
    <trkpt lat="+47.75865" lon="-121.09425"/>
    <trkpt LAT=" +4.77595e1 " LON=" -1.210945E+02 "/>
  </trkseg></trk></gpx>`);
  assert.ok(signed);
  assert.equal(signed.name, 'Plus Sign');
  assert.deepEqual(signed.segs[0], [[47.75865, -121.09425], [47.7595, -121.0945]]);

  // data-lat / data-lon before real lat / lon must not shadow real coordinates
  const dataAttr = parseGpx(`<gpx><trk><trkseg>
    <trkpt data-lat="0" data-lon="0" lat="+47.75865" lon="-121.09425"/>
    <trkpt my-lat="1" lat="47.75965" custom-lon="2" lon="-121.09525"/>
  </trkseg></trk></gpx>`);
  assert.ok(dataAttr);
  assert.deepEqual(dataAttr.segs[0], [[47.75865, -121.09425], [47.75965, -121.09525]]);

  // Only data-lat/data-lon or malformed numbers are rejected
  assert.equal(parseGpx('<gpx><trk><trkseg><trkpt data-lat="47.75" data-lon="-121.09"/><trkpt data-lat="47.76" data-lon="-121.10"/></trkseg></trk></gpx>'), null);
  assert.equal(parseGpx('<gpx><trk><trkseg><trkpt lat="47.75abc" lon="-121.09"/><trkpt lat="47.76" lon="-121.10\'"/></trkseg></trk></gpx>'), null);

  // XML comments: commented-out gpx, points, and fake names are ignored
  assert.equal(parseGpx('<!-- <gpx><trk><trkseg><trkpt lat="47.75" lon="-121.09"/><trkpt lat="47.76" lon="-121.10"/></trkseg></trk></gpx> -->'), null);
  const commented = parseGpx(`<gpx><trk>
    <!-- <name>Commented Name</name><trkseg> -->
    <name>Real Name</name>
    <trkseg>
      <!-- <trkpt lat="0" lon="0"/> -->
      <trkpt lat="47.75865" lon="-121.09425"/>
      <trkpt lat="47.75965" lon="-121.09525"/>
    </trkseg>
  </trk></gpx>`);
  assert.ok(commented);
  assert.equal(commented.name, 'Real Name');
  assert.deepEqual(commented.segs[0], [[47.75865, -121.09425], [47.75965, -121.09525]]);
});

test('parseGpx scopes track/route name before points and decodes decimal/hex numeric entities', () => {
  // Route with no top-level <name> must not steal <rtept><name>
  const unnamedRte = parseGpx(`<gpx><rte>
    <rtept lat="47.75865" lon="-121.09425"><name>Waypoint 1</name></rtept>
    <rtept lat="47.75965" lon="-121.09525"><name>Waypoint 2</name></rtept>
  </rte></gpx>`);
  assert.equal(unnamedRte.name, 'Your track');

  // Route WITH top-level <name> keeps it and ignores <rtept><name>
  const namedRte = parseGpx(`<gpx><rte>
    <name xml:lang="en">North Ridge</name>
    <rtept lat="47.75865" lon="-121.09425"><name>Waypoint 1</name></rtept>
    <rtept lat="47.75965" lon="-121.09525"><name>Waypoint 2</name></rtept>
  </rte></gpx>`);
  assert.equal(namedRte.name, 'North Ridge');

  // Track with no top-level <name> must not steal <trkpt><name> or <metadata><name>
  const unnamedTrk = parseGpx(`<gpx><metadata><name>Exported File</name></metadata><trk><trkseg>
    <trkpt lat="47.75865" lon="-121.09425"><name>Point 1</name></trkpt>
    <trkpt lat="47.75965" lon="-121.09525"><name>Point 2</name></trkpt>
  </trkseg></trk></gpx>`);
  assert.equal(unnamedTrk.name, 'Your track');

  // Bare <trkseg> without <trk> must not steal <metadata><name>
  const bareSeg = parseGpx(`<gpx><metadata><name>Metadata Name</name></metadata><trkseg>
    <trkpt lat="47.75865" lon="-121.09425"/>
    <trkpt lat="47.75965" lon="-121.09525"/>
  </trkseg></gpx>`);
  assert.equal(bareSeg.name, 'Your track');

  // Empty <trk></trk> followed by <wpt><name> must not steal waypoint name
  const emptyFirst = parseGpx(`<gpx><trk></trk><wpt lat="47.75" lon="-121.09"><name>Parking</name></wpt><trkseg>
    <trkpt lat="47.75865" lon="-121.09425"/>
    <trkpt lat="47.75965" lon="-121.09525"/>
  </trkseg></gpx>`);
  assert.equal(emptyFirst.name, 'Your track');

  // Numeric decimal & hex entities, out-of-range/surrogate/control safety, and no double-decoding
  const ent = parseGpx(`<gpx><trk><name>Brad&#8217;s &#x27;Dawn&#X27; &#0;&#xD800;&#9999999;&amp;#8217;</name><trkseg>
    <trkpt lat="47.75865" lon="-121.09425"/>
    <trkpt lat="47.75965" lon="-121.09525"/>
  </trkseg></trk></gpx>`);
  assert.equal(ent.name, "Brad\u2019s 'Dawn' &#8217;");
});

test('checkTrack and parseGpx enforce lat/lon bounds and 6000-point cap', () => {
  // Polar and out-of-range longitudes rejected by checkTrack
  for (const badPt of [[84.001, -121], [-85, -121], [90, 0], [47.75, 180.001], [47.75, -180.1], [NaN, -121], [47.75, Infinity]]) {
    assert.equal(checkTrack({ name: 'x', segs: [[badPt, [47.75, -121.09]]] }), null, `expected null for ${badPt}`);
  }

  // Exact bounds [-84, 84] and [-180, 180] are accepted and stay finite in utm()
  const edge = checkTrack({ name: 'Edge', segs: [[[84, 180], [-84, -180]]] });
  assert.ok(edge);
  assert.ok(utm(84, 180).every(Number.isFinite));
  assert.ok(utm(-84, -180).every(Number.isFinite));

  // 6000 total points accepted; 6001 rejected (both single segment and split across segments)
  const pts = n => Array.from({ length: n }, (_, i) => [47.75 + i * 1e-5, -121.09]);
  assert.ok(checkTrack({ name: 'Max', segs: [pts(6000)] }));
  assert.ok(checkTrack({ name: 'SplitMax', segs: [pts(3000), pts(3000)] }));
  assert.equal(checkTrack({ name: 'Over', segs: [pts(6001)] }), null);
  assert.equal(checkTrack({ name: 'SplitOver', segs: [pts(3001), pts(3000)] }), null);

  // parseGpx with > 6000 points across thousands of tiny 2-point segments still obeys 6000 cap and passes checkTrack
  const manySegs = Array.from({ length: 3500 }, (_, i) => `<trkseg><trkpt lat="${(47 + i * 1e-4).toFixed(5)}" lon="-121.09"/><trkpt lat="${(47 + i * 1e-4 + 0.001).toFixed(5)}" lon="-121.09"/></trkseg>`).join('');
  const parsedMany = parseGpx(`<gpx><trk><name>Many Segs</name>${manySegs}</trk></gpx>`);
  assert.ok(parsedMany);
  const total = parsedMany.segs.reduce((s, a) => s + a.length, 0);
  assert.ok(total > 0 && total <= 6000, `expected <= 6000 points, got ${total}`);
  assert.ok(checkTrack(parsedMany), 'parseGpx output must always pass checkTrack');

  // Single 12000-point segment (skip=2 produces 6001 points before cap) stays <= 6000 and keeps final endpoint
  const dense = Array.from({ length: 12000 }, (_, i) => `<trkpt lat="${(47 + i * 5e-5).toFixed(5)}" lon="-121.09"/>`).join('');
  const parsedDense = parseGpx(`<gpx><trk><name>Dense</name><trkseg>${dense}</trkseg></gpx>`);
  assert.ok(parsedDense);
  assert.equal(parsedDense.segs[0].length, 6000);
  assert.equal(parsedDense.segs[0][5999][0], +(47 + 11999 * 5e-5).toFixed(5));
  assert.ok(checkTrack(parsedDense), 'thinned dense track must pass checkTrack');
});

test('parseGpx handles self-closing <name /> and <extensions>, and avoids ReDoS on malformed XML', () => {
  // Self-closing <name /> must not swallow through a nested <extensions><author><name>
  const selfClosing = parseGpx(`<gpx><trk><name /><extensions><author><name>Wrong</name></author></extensions><trkseg>
    <trkpt lat="47.75865" lon="-121.09425"/>
    <trkpt lat="47.75965" lon="-121.09525"/>
  </trkseg></trk></gpx>`);
  assert.equal(selfClosing.name, 'Your track');

  // <extensions> before <trkseg> must not leak nested <name> into track name
  const extOnly = parseGpx(`<gpx><trk><extensions><author><name>Wrong</name></author></extensions><trkseg>
    <trkpt lat="47.75865" lon="-121.09425"/>
    <trkpt lat="47.75965" lon="-121.09525"/>
  </trkseg></trk></gpx>`);
  assert.equal(extOnly.name, 'Your track');

  // Self-closing <name /> followed by a real <name> still reads the real name
  const afterSelfClose = parseGpx(`<gpx><trk><name /><name>Real Track</name><trkseg>
    <trkpt lat="47.75865" lon="-121.09425"/>
    <trkpt lat="47.75965" lon="-121.09525"/>
  </trkseg></trk></gpx>`);
  assert.equal(afterSelfClose.name, 'Real Track');

  // Pathological inputs that would trigger quadratic backtracking must complete in linear time
  const t0 = performance.now();
  assert.equal(parseGpx(`<gpx><trk><trkseg><trkpt lat="${'0'.repeat(30000)}x" lon="-121"/></trkseg></trk></gpx>`), null);
  assert.equal(parseGpx(`<gpx>${'<!--'.repeat(20000)}`), null);
  assert.equal(parseGpx(`<gpx>${'<![CDATA['.repeat(20000)}`), null);
  assert.equal(parseGpx(`<gpx>${'<trkpt '.repeat(20000)}`), null);
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 500, `parseGpx took ${elapsed.toFixed(1)} ms on pathological inputs`);
});


test('the page asks for every script the game needs up front, and for nothing it does not', () => {
  const at = f => new URL('../' + f, import.meta.url), seen = new Set(), todo = ['js/main.js'];
  while (todo.length) { const f = todo.shift(); if (seen.has(f)) continue; seen.add(f); for (const m of readFileSync(at(f), 'utf8').matchAll(/(?:^|\n)\s*(?:import|export)\b[^'"\n]*?from\s*['"](\.[^'"]+)['"]/g)) todo.push(new URL(m[1], 'http://x/' + f).pathname.slice(1)); }
  const html = readFileSync(at('index.html'), 'utf8'), asked = [...html.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map(m => m[1]); assert.deepEqual([...asked].sort(), [...seen].sort(), 'add new scripts to the modulepreload list in index.html');
  const data = [...html.matchAll(/rel="preload" as="fetch" crossorigin href="([^"]+)"/g)].map(m => m[1]), main = readFileSync(at('js/main.js'), 'utf8'); assert.equal(data.length, 5); for (const f of data) assert.ok(existsSync(at(f)) && main.includes(`get('${f}')`), f);
});
test('every script parses, so a clash of names never waits for a browser to find it', async () => {
  const { readdirSync } = await import('node:fs'), { spawnSync } = await import('node:child_process'), { fileURLToPath } = await import('node:url'), dir = fileURLToPath(new URL('../js/', import.meta.url));
  for (const f of readdirSync(dir).filter(n => n.endsWith('.js'))) { const p = spawnSync(process.execPath, ['--check', dir + f], { encoding: 'utf8' }); assert.equal(p.status, 0, `${f}: ${p.stderr.slice(0, 400)}`); }
});
