// Race after race with the same friend: whose turn it is to pick the next run, and the count so far. Pure, and gone when you leave.
// Nobody gets a point for a race where somebody was buried.
export const BEST = 2;
export class Series {
  // The host picked the first place by sending the invite, so the friend picks the second
  constructor(host) { this.host = host; this.raced = this.me = this.you = this.both = this.lost = 0; }
  get myTurn() { return (this.raced % 2 === 0) === this.host; }
  // v: the verdict both screens work out from the same numbers (live.js)
  add(v) { this.raced++; if (v.grim) this.lost++; else if (v.won === 'me') this.me++; else if (v.won === 'you') this.you++; else if (v.won === 'both') this.both++; this.last = v.won || ''; }
  // Nothing until there is something to count
  say(mode, who) {
    if (this.raced < 2) return ''; if (mode === 'both') return `Down together ${this.both} of ${this.raced} times.`;
    const { me, you, last } = this, first = last === 'me' && me === BEST && you < BEST ? 'Best of three goes to you. ' : last === 'you' && you === BEST && me < BEST ? `Best of three goes to ${who}. ` : ''; return `${first}So far: you ${me}, ${who} ${you}.`;
  }
}
// A morning or a mountain at random, but never the one just raced
export function another(list, not, r = Math.random) { const from = list.filter(d => d !== not); return from.length ? from[Math.floor(r() * from.length)] : not; }
