// Sharpness against speed. Pure. If frames are slow, draw fewer pixels, but only keep it that way if it helped.
// Some phones hold the browser to 30 frames a second to save battery. Fewer pixels cannot fix that, so there the picture goes back to sharp.
export class Pace {
  constructor(dpr) { this.best = this.dpr = dpr; this.sum = this.n = this.from = 0; this.state = 'watch'; }
  // One frame's length in ms. True when the sharpness should change
  see(ms) {
    if (this.state === 'done' || this.best <= 1 || ms >= 100) return false;   // over 100 is a pause, not a slow frame
    this.sum += ms; if (++this.n < 60) return false; const avg = this.sum / this.n; this.sum = this.n = 0;
    if (this.state === 'back') { this.state = 'done'; if (avg <= this.from * 1.2) return false; this.dpr = 1; return true; }   // sharp again was too much after all
    if (avg <= 24) return false;
    if (this.dpr > 1) { this.from ||= avg; this.dpr = Math.max(1, this.dpr - 0.25); return true; }
    if (avg > this.from * 0.9) { this.dpr = this.best; this.state = 'back'; return true; } this.state = 'done'; return false;
  }
}
