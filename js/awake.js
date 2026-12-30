// Keeps the screen on while there is nothing to touch: waiting for a friend's reply, and watching a run. A phone that dozes off drops the connection. Pure, given a navigator.
export const MOST = 15 * 60e3;   // then the phone may sleep, in case someone walked off
export const wanted = (live, state, replay) => state === 'play' && !!replay || !!live && (['wait', 'invite', 'reply', 'link', 'load', 'linked', 'race'].includes(live.step) || live.step === 'end' && !!live.iGo);
export class Awake {
  constructor(nav = globalThis.navigator) { this.nav = nav; this.why = ''; this.lock = null; this.busy = false; }
  // why: any words for what is going on, or nothing. The fifteen minutes start again when it changes
  set(why) { if (why === this.why) return; this.why = why; clearTimeout(this.timer); if (why) { this.timer = setTimeout(() => { this.why = ''; this.sync(); }, MOST); this.timer.unref?.(); } this.sync(); }
  // Browsers let go whenever the page is hidden, so call this again when it comes back
  async sync() {
    if (this.busy || !this.nav?.wakeLock) return; this.busy = true; const had = !!this.why;
    try { if (this.why && !this.lock) { const l = this.lock = await this.nav.wakeLock.request('screen'); l.addEventListener('release', () => { if (this.lock === l) this.lock = null; }); } if (!this.why && this.lock) { const l = this.lock; this.lock = null; await l.release(); } } catch { /* low battery, or not allowed. The game works without it */ }
    this.busy = false; if (!!this.why !== had) await this.sync();   // it changed while the browser was thinking
  }
}
