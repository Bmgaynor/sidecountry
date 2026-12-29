import test from 'node:test';
import assert from 'node:assert/strict';
import { Audio } from '../js/audio.js';

function makeParam(initial = 0) {
  const calls = [];
  const p = {
    value: initial,
    calls,
    setTargetAtTime(v, t, tc) { calls.push(['target', v, t, tc]); p.value = v; },
    setValueAtTime(v, t) { calls.push(['value', v, t]); p.value = v; },
    exponentialRampToValueAtTime(v, t) {
      if (!(v > 0) || !(p.value > 0)) throw new RangeError('exponentialRamp requires positive values');
      calls.push(['exp', v, t]); p.value = v;
    },
  };
  return p;
}

function makeMockAudioContext({ rejectResume = false, rejectSuspend = false } = {}) {
  const created = [];
  class MockAudioContext {
    constructor() {
      this.sampleRate = 48000;
      this.currentTime = 1.5;
      this.destination = { id: 'dest' };
      this.resumes = 0;
      this.suspends = 0;
      this.oscillators = [];
      this.filters = [];
      this.gains = [];
      created.push(this);
    }
    createBuffer(ch, len) { const data = new Float32Array(len); return { getChannelData: () => data }; }
    createBufferSource() { return { buffer: null, loop: false, connect(n) { return n; }, start() {} }; }
    createGain() { const n = { gain: makeParam(1), connect(t) { return t; } }; this.gains.push(n); return n; }
    createBiquadFilter() { const n = { type: '', frequency: makeParam(0), Q: makeParam(0), connect(t) { return t; } }; this.filters.push(n); return n; }
    createOscillator() {
      const n = { type: 'sine', frequency: makeParam(440), started: [], stopped: [], connect(t) { return t; }, start(t) { this.started.push(t); }, stop(t) { this.stopped.push(t); } };
      this.oscillators.push(n);
      return n;
    }
    resume() { this.resumes++; return rejectResume ? Promise.reject(new Error('NotAllowedError')) : Promise.resolve(); }
    suspend() { this.suspends++; return rejectSuspend ? Promise.reject(new Error('InvalidStateError')) : Promise.resolve(); }
  }
  return { MockAudioContext, created };
}

async function withMockAC(opts, fn) {
  const hadAC = Object.hasOwn(globalThis, 'AudioContext');
  const prevAC = globalThis.AudioContext;
  const mock = makeMockAudioContext(opts);
  globalThis.AudioContext = mock.MockAudioContext;
  try {
    return await fn(mock);
  } finally {
    if (hadAC) globalThis.AudioContext = prevAC;
    else delete globalThis.AudioContext;
  }
}

test('suspend(hidden) is a safe no-op before start and suspends/resumes after start', async () => {
  await withMockAC({}, async ({ created }) => {
    const a = new Audio();
    a.suspend(true);
    a.suspend(false);
    assert.equal(created.length, 0);

    a.start();
    assert.equal(created.length, 1);
    const ctx = created[0];
    assert.equal(ctx.suspends, 0);
    assert.equal(ctx.resumes, 0);

    a.suspend(true);
    assert.equal(ctx.suspends, 1);
    assert.equal(ctx.resumes, 0);

    a.suspend(false);
    assert.equal(ctx.suspends, 1);
    assert.equal(ctx.resumes, 1);
  });
});

test('start() and suspend() swallow rejected AudioContext resume/suspend promises', async () => {
  await withMockAC({ rejectResume: true, rejectSuspend: true }, async ({ created }) => {
    const a = new Audio();
    a.start();
    a.start();
    a.suspend(true);
    a.suspend(false);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(created[0].resumes, 2);
    assert.equal(created[0].suspends, 1);
  });
});

test('update() clamps carve highpass frequency to at least 120 Hz on ice skid', async () => {
  await withMockAC({}, async () => {
    const a = new Audio();
    a.start();

    const baseSim = { speed: 12, grounded: true, steer: 0.5, kick: 0, ice: 0, sled: false, nearest: 999, t: { weather: { fall: 0 } } };
    a.update(baseSim, true);
    assert.equal(a.carve.fl.frequency.calls.at(-1)[1], 2600);

    const before = a.carve.fl.frequency.calls.length;
    a.update({ ...baseSim, kick: 1, ice: 1 }, true);
    assert.equal(a.carve.fl.frequency.calls.length, before + 1, 'carve frequency update must not be skipped at kick=1, ice=1');
    assert.equal(a.carve.fl.frequency.calls.at(-1)[1], 120);

    a.update({ ...baseSim, kick: 2, ice: 2 }, true);
    assert.equal(a.carve.fl.frequency.calls.at(-1)[1], 120);
  });
});

test('thump() skips oscillator when vol <= 0.001, len <= 0, or f <= 0, and plays valid thumps', async () => {
  await withMockAC({}, async ({ created }) => {
    const a = new Audio();
    a.start();
    const ctx = created[0];
    const baseOsc = ctx.oscillators.length; // 2 sled oscillators from start()

    for (const args of [
      [90, 0.18, 0],
      [90, 0.18, 0.001],
      [90, 0.18, -0.2],
      [90, 0.18, Number.NaN],
      [90, 0, 0.5],
      [90, -0.1, 0.5],
      [90, Number.NaN, 0.5],
      [0, 0.18, 0.5],
      [-40, 0.18, 0.5],
    ]) {
      a.thump(...args);
    }
    assert.equal(ctx.oscillators.length, baseOsc, 'invalid thump calls must not allocate oscillators');

    a.thump(90, 0.18, 0.5);
    assert.equal(ctx.oscillators.length, baseOsc + 1);
    const osc = ctx.oscillators.at(-1);
    assert.deepEqual(osc.frequency.calls, [['value', 90, 1.5], ['exp', 36, 1.68]]);
    assert.deepEqual(osc.started, [1.5]);
    assert.deepEqual(osc.stopped, [1.68]);
  });
});

test('blip() guards non-positive frequencies and mute() ramps master gain', async () => {
  await withMockAC({}, async ({ created }) => {
    const a = new Audio();
    a.start();
    const ctx = created[0];
    const baseOsc = ctx.oscillators.length;

    a.blip(0);
    a.blip(-100);
    a.blip(Number.NaN);
    assert.equal(ctx.oscillators.length, baseOsc);

    a.blip(440);
    assert.equal(ctx.oscillators.length, baseOsc + 1);
    assert.equal(ctx.oscillators.at(-1).frequency.value, 440);

    a.mute(true);
    assert.equal(a.muted, true);
    assert.equal(a.out.gain.calls.at(-1)[1], 0);
    a.mute(false);
    assert.equal(a.muted, false);
    assert.equal(a.out.gain.calls.at(-1)[1], 0.8);
  });
});
