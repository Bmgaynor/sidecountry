// All sound is synthesised: no audio files to load or license.
export class Audio {
  constructor() { this.muted = false; }
  start() {
    if (this.c) { this.c.resume?.()?.catch?.(() => {}); return; }
    const g = typeof window !== 'undefined' ? window : globalThis, AC = g.AudioContext || g.webkitAudioContext; if (!AC) return;
    const c = this.c = new AC(), b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = b; this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.8; this.out.connect(c.destination);
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.out); s.start(0, Math.random()); return { fl, g }; };
    this.wind = loop('bandpass', 420, 0.6); this.carve = loop('highpass', 2600, 0.4); this.roar = loop('lowpass', 150, 0.8);
    // The sled: two rough notes through a muffler
    const eg = this.engine = c.createGain(), ef = c.createBiquadFilter(); eg.gain.value = 0; ef.type = 'lowpass'; ef.frequency.value = 520; this.pots = [1, 1.52].map(m => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 60 * m; o.connect(ef); o.start(); return [o, m]; }); ef.connect(eg).connect(this.out);
  }
  mute(m) { this.muted = m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.c.currentTime, 0.05); }
  suspend(hidden) { if (!this.c) return; (hidden ? this.c.suspend?.() : this.c.resume?.())?.catch?.(() => {}); }
  set(n, v, f) { const t = this.c.currentTime; n.g.gain.setTargetAtTime(v, t, 0.08); if (f) n.fl.frequency.setTargetAtTime(f, t, 0.1); }
  update(s, on) {
    if (!this.c) return; const sp = s.speed;
    const storm = s.t.weather?.fall || 0, gust = storm * (0.05 + 0.03 * Math.sin(this.c.currentTime * 0.7) * Math.sin(this.c.currentTime * 0.31));
    this.set(this.wind, on ? Math.min(0.3, sp * sp * 0.0004 + gust) : 0.015 + gust * 0.4, 260 + sp * 22);
    const ice = s.ice || 0;
    this.set(this.carve, on && s.grounded ? (1 + ice * 1.2) * Math.min(0.16 + s.kick * 0.2, sp * 0.002 + (Math.abs(s.steer) + s.kick * 3) * sp * 0.006) : 0, Math.max(120, 2600 - s.kick * 1500 - ice * 1100));
    const e = on && s.sled; this.engine.gain.setTargetAtTime(e ? 0.09 : 0, this.c.currentTime, 0.1); if (e) for (const [o, m] of this.pots) o.frequency.setTargetAtTime((46 + sp * 4.6) * m, this.c.currentTime, 0.09); if (e) this.set(this.carve, 0);
    const n = s.nearest ?? 999; this.set(this.roar, on && n < 130 ? (1 - n / 130) * 1.6 : 0);
  }
  thump(f, len, vol) { if (!this.c || !(f > 0) || !(len > 0) || !(vol > 0.001)) return; const t = this.c.currentTime, o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.4, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(this.out); o.start(t); o.stop(t + len); }
  blip(f) { if (!this.c || !(f > 0)) return; const t = this.c.currentTime, o = this.c.createOscillator(), g = this.c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.17); }
}
