// Race a friend live: the invite, the reply, what the two browsers tell each other, the other skier, and who won. Pure.
// There is no game server. An invite holds only what one browser needs to reach the other, and everything that comes back is from a stranger: open() and hear() refuse anything odd.
import { Sim } from './sim.js';
import { clamp, rng } from './terrain.js';
import { gear } from './gear.js';
import { lookCode, lookFrom } from './replay.js';
export const MODES = { first: ['First to the bottom', 'Quickest one down wins. Get buried and you lose.'], both: ['Down safely together', 'You both have to make it. Ski one at a time and wait in safe spots.'] };
const V = 1, MOST = 6, WAYS = Object.keys(MODES), PLAIN = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g;
export const clean = s => [...String(s ?? '').replace(PLAIN, '').trim()].slice(0, 16).join('');
const sum = a => a.reduce((h, c) => (h * 31 + c) & 0xffff, 7), hex = a => a.map(b => b.toString(16).padStart(2, '0')), unhex = s => s.match(/../g).map(h => parseInt(h, 16));
const b64 = u => btoa(String.fromCharCode(...u)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''), un64 = s => [...atob(s.replaceAll('-', '+').replaceAll('_', '/'))].map(c => c.charCodeAt(0));
const UUID = /^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/i, IP4 = /^\d{1,3}(\.\d{1,3}){3}$/, ICE = /^[A-Za-z0-9+/]+$/;

// What matters in a browser's own description of its connection. Everything else is the same for everyone and is written back in by sdp()
export function boil(text) {
  const g = k => text.match(new RegExp(`^a=${k}:(.+)$`, 'm'))?.[1].trim(), print = g('fingerprint')?.match(/^sha-256 ([0-9a-f:]{95})$/i), spots = [];
  for (const m of text.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/gim)) { const c = { at: m[1].toLowerCase(), port: +m[2], out: m[3].toLowerCase() === 'srflx' }; if ((UUID.test(c.at) || IP4.test(c.at)) && c.port && !spots.some(q => q.at === c.at && q.port === c.port)) spots.push(c); }
  spots.sort((a, b) => b.out - a.out); const o = { ufrag: g('ice-ufrag'), pwd: g('ice-pwd'), print: print?.[1].replaceAll(':', '').toLowerCase(), spots: spots.slice(0, MOST) }; return o.ufrag && o.pwd && o.print && spots.length ? o : null;
}
export function sdp(w, answer) {
  return ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...w.spots.map((c, i) => `a=candidate:${i + 1} 1 udp ${(c.out ? 1677729535 : 2113937151) - i} ${c.at} ${c.port} typ ${c.out ? 'srflx raddr 0.0.0.0 rport 0' : 'host'}`),
    `a=ice-ufrag:${w.ufrag}`, `a=ice-pwd:${w.pwd}`, `a=fingerprint:sha-256 ${hex(unhex(w.print)).join(':').toUpperCase()}`, `a=setup:${answer ? 'active' : 'actpass'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
}
// kind 'join' (an invite) or 'reply'. An invite also says where, which way to win, and the game's version. `id` ties a reply to its invite
export function seal(kind, o) {
  const text = s => { const a = [...new TextEncoder().encode(s)]; return [a.length, ...a]; }, w = o.wire, a = [V, kind === 'join' ? 0 : 1, o.id >> 8 & 255, o.id & 255, (o.far ? 1 : 0) | WAYS.indexOf(o.mode || 'first') << 1, ...text(w.ufrag), ...text(w.pwd), ...unhex(w.print), w.spots.length];
  for (const c of w.spots) { const u = c.at.match(UUID); a.push((c.out ? 2 : 0) | (u ? 1 : 0), ...(u ? unhex(u.slice(1).join('')) : c.at.split('.').map(Number)), c.port >> 8, c.port & 255); }
  a.push(...text(clean(o.name))); if (kind === 'join') a.push(...text(o.place), ...text(o.version)); const c = sum(a); return b64([...a, c >> 8, c & 255]);
}
export function open(kind, code) {
  try {
    if (typeof code !== 'string' || code.length > 700 || !/^[\w-]+$/.test(code)) return null; const all = un64(code), c = all.splice(-2); if (sum(all) !== c[0] * 256 + c[1]) return null; let i = 0;
    const take = n => { if (i + n > all.length) throw 0; i += n; return all.slice(i - n, i); }, text = () => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(take(take(1)[0]))); const [v, k, hi, lo, flags] = take(5); if (v !== V || k !== (kind === 'join' ? 0 : 1) || flags > 3) return null;
    const ufrag = text(), pwd = text(), print = hex(take(32)).join(''), n = take(1)[0], spots = []; if (!ICE.test(ufrag) || ufrag.length < 4 || !ICE.test(pwd) || pwd.length < 22 || n < 1 || n > MOST) return null;
    for (let j = 0; j < n; j++) { const f = take(1)[0]; if (f > 3) return null; const h = f & 1 ? hex(take(16)).join('') : null, at = h ? `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}.local` : take(4).join('.'), [p, q] = take(2); if (!(p * 256 + q)) return null; spots.push({ at, port: p * 256 + q, out: f > 1 }); }
    const o = { id: hi * 256 + lo, far: !!(flags & 1), mode: WAYS[flags >> 1], wire: { ufrag, pwd, print, spots }, name: clean(text()) }; if (kind === 'join') { o.place = text(); o.version = text(); } return i === all.length ? o : null;
  } catch { return null; }
}
// Where to race, as text in an invite: a real run, day and hour, or a practice mountain
export const placeText = q => (q.line ? `${q.line}|${q.day}|${Math.round((q.hour || 0) * 10)}` : `*${q.seed}|${q.kind}`);
export function placeFrom(text, lines, list, kinds) {
  const a = String(text).split('|'); if (a[0][0] === '*') { const seed = a[0].slice(1); return a.length === 2 && /^\d{1,9}$/.test(seed) && kinds.includes(a[1]) ? { seed: +seed, kind: a[1] } : null; }
  return a.length === 3 && lines.includes(a[0]) && list.includes(a[1]) && /^\d{1,3}$/.test(a[2]) && +a[2] <= 240 ? { line: a[0], day: a[1], hour: a[2] / 10 } : null;
}

// What goes over the wire: short lists, the first item saying which. hear() gives back a tidy object, or null
const num = (v, lo, hi) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw 0; return clamp(v, lo, hi); }, ENDS = ['road', 'buried'], NEWS = ['crash', 'whumpf', 'airbag'], FAR = 10000;
export const tell = {
  hi: (name, look) => ['hi', clean(name), lookCode(look)], ready: n => ['ready', n], ping: t => ['ping', Math.round(t)], pong: t => ['pong', t], go: (n, wait) => ['go', n, Math.round(wait)], bye: () => ['bye'],
  at: (clock, s) => ['at', Math.round(clock * 1000), Math.round(s.p.x * 100), Math.round(s.p.z * 100), Math.round(Math.max(0, s.grounded ? 0 : s.p.y - s.t.height(s.p.x, s.p.z)) * 100), Math.round((s.heading + (s.grounded ? s.yaw : 0)) * 100), Math.round(s.steer * 100), Math.round(s.score)],
  news: type => ['news', NEWS.indexOf(type)], slide: q => ['slide', Math.round(q.x * 100), Math.round(q.z * 100), q.seed], end: e => ['end', ENDS.indexOf(e.how), Math.round(e.time * 1000), Math.round(e.score), e.slides],
};
export function hear(text) {
  try {
    if (typeof text !== 'string' || text.length > 300) return null; const a = JSON.parse(text); if (!Array.isArray(a)) return null; const [k, p, q, r, s] = a;
    if (k === 'hi') return { k, name: clean(typeof p === 'string' ? p : ''), look: lookFrom(q) };
    if (k === 'ready') return { k, n: num(p, 0, 1e6) }; if (k === 'ping' || k === 'pong') return { k, t: num(p, 0, 1e12) }; if (k === 'go') return { k, n: num(p, 0, 1e6), wait: num(q, 500, 10000) }; if (k === 'bye') return { k };
    if (k === 'at') return { k, t: num(p, -1e4, 36e5) / 1000, x: num(q, -FAR * 100, FAR * 100) / 100, z: num(r, -FAR * 100, FAR * 100) / 100, air: num(s, 0, 9000) / 100, head: num(a[5], -1e6, 1e6) / 100, steer: num(a[6], -100, 100) / 100, score: num(a[7], 0, 9999999) };
    if (k === 'news') return NEWS[p] ? { k, type: NEWS[p] } : null; if (k === 'slide') return { k, x: num(p, -FAR * 100, FAR * 100) / 100, z: num(q, -FAR * 100, FAR * 100) / 100, seed: num(r, 0, 2 ** 32 - 1) >>> 0 };
    if (k === 'end') return ENDS[p] ? { k, how: ENDS[p], time: num(q, 0, 36e5) / 1000, score: num(r, 0, 9999999), slides: num(s, 0, 99) } : null;
  } catch { /* refused */ } return null;
}

// You, in a live race. A slide you set off is made from a number the other browser can use too, so you both see the same one
export class Racer extends Sim {
  constructor(t, look, side) { super(t.seed, t); this.setGear(gear(look)); this.p.x += side; this.p.y = t.height(this.p.x, this.p.z); this.mine = side > 0 ? 1 : 2; }
  release() { const seed = (this.t.seed * 31 + this.mine * 7919 + this.slides * 104729) >>> 0; this.rand = rng(seed); this.sent = { x: Math.round(this.p.x * 100) / 100, z: Math.round(this.p.z * 100) / 100, seed }; super.release(this.sent); }
  // One the other skier set off. It runs down the same hill you are on
  theirs(q) { const t = this.t, x = clamp(q.x, -t.half || -FAR, t.half || FAR), z = clamp(q.z, 0, t.length), under = this.p.z > z - 20 && Math.hypot(this.p.x - x, this.p.z - z) < 500; if (this.over || (this.got = (this.got || 0) + 1) > 12) return; this.loose({ x, z }, rng(q.seed)); this.emit('theirs', { under }); }
}
// The other skier: drawn a moment behind, between the last places we heard about
export const LAG = 0.22;
export class Other extends Sim {
  constructor(t, look, side) { super(t.seed, t); this.setGear(gear(look)); this.heard = []; this.p.x += side; this.p.y = t.height(this.p.x, this.p.z); this.v = { x: 0, y: 0, z: 0 }; this.heard0 = { t: -10, x: this.p.x, z: this.p.z, air: 0, head: 0, steer: 0, score: 0 }; this.last = -10; }
  hear(m) { if (m.t <= this.last) return; this.last = m.t; this.heard.push(m); if (this.heard.length > 40) this.heard.shift(); this.score = m.score; }
  // Where they are on the hill right now, as far as anyone knows
  get latest() { return this.heard[this.heard.length - 1] || this.heard0; }
  at(clock) {
    const h = this.heard, want = clock - LAG; while (h.length > 2 && h[1].t <= want) this.heard0 = h.shift(); const a = h[0] && h[0].t <= want ? h[0] : this.heard0, b = h.find(q => q.t > a.t) || a, u = b === a ? 0 : clamp((want - a.t) / (b.t - a.t), 0, 1.5), mix = k => a[k] + (b[k] - a[k]) * u;
    const x = mix('x'), z = mix('z'), g = this.t.grad(x, z), gap = Math.max(0.05, b.t - a.t), vx = b === a ? 0 : (b.x - a.x) / gap, vz = b === a ? 0 : (b.z - a.z) / gap, air = Math.max(0, mix('air')); this.p = { x, y: this.t.height(x, z) + air, z }; this.v = { x: vx, y: g.x * vx + g.z * vz, z: vz }; this.grounded = air < 0.12;
    this.heading = a.head + Math.atan2(Math.sin(b.head - a.head), Math.cos(b.head - a.head)) * Math.min(1, u); this.steer = mix('steer'); this.time = Math.max(0, clock);
  }
  step() {} finish() {}
}
// The gap in feet down the hill, for the corner of the screen
export function gapText(name, me, them) { if (them.over) return `${name}: ${them.over === 'road' ? 'down' : 'buried'}`; const d = Math.round((me - them.latest.z) * 3.28); return `${name}: ${Math.abs(d)} ft ${d >= 0 ? 'back' : 'ahead'}`; }

// The result, from two ends: { how, time, score, slides }. A null one means contact was lost before they were down
const clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`, one = (e, who) => `${who} ${e.how === 'road' ? `got down in ${clock(e.time)} with ${Math.round(e.score).toLocaleString('en-US')} points` : 'didn\'t make it down'}.`;
export function result(mode, me, them, name, left = false) {
  const who = name || 'Your friend'; if (!them) return { title: me.how === 'buried' ? 'You were buried' : left ? `${who} left` : 'You lost contact', text: `${me.how === 'buried' ? '' : one(me, 'You') + ' '}${left ? `${who} left before the end` : `${who}'s browser stopped answering`}, so there's no result.`, grim: me.how === 'buried', won: null };
  const rows = `${one(me, 'You')} ${one(them, who)}`, lost = [me, them].filter(e => e.how === 'buried').length, slid = me.slides + them.slides, learn = 'Before the next one, look at the slope lens together and agree where to stop.';
  if (lost) return { title: lost === 2 ? 'Neither of you made it down' : me.how === 'buried' ? 'You were buried' : `${who} was buried`, text: `${lost === 2 ? '' : one(me.how === 'road' ? me : them, me.how === 'road' ? 'You' : who) + ' '}The slope let go. ${learn}`, grim: true, won: false };
  if (mode === 'both') return { title: slid ? 'Both down, barely' : 'Both down safely', text: `${rows} ${slid ? `A slide let go on the way. ${learn}` : `The two of you took ${clock(Math.max(me.time, them.time))}.`}`, grim: false, won: !slid };
  const d = them.time - me.time, a = Math.abs(d); return { title: a < 0.05 ? 'A dead heat' : d > 0 ? 'You won' : `${who} won`, text: `${rows}${a < 0.05 ? '' : ` That's ${a.toFixed(1)} s apart.`}${slid ? ` A slide let go on the way. ${learn}` : ''}`, grim: false, won: d > 0 };
}

// The words on the way in
export const WARN = "Racing over the internet needs each other's internet address. A free public server run by Cloudflare tells your browser its own address, and that address goes in the link. So Cloudflare and your friend will both see it. Race people you know.";
export const REAL = "Real terrain on a real past day. Game only. Not for trip planning.";
export const SAME = "You both need to be on the same wifi. Nothing goes through a server.";
export const FAIL = { near: "Your browsers couldn't reach each other. Check that you're both on the same wifi, not a guest network, then make a new invite. Or race over the internet.", far: "Your browsers couldn't reach each other. Some mobile and office networks block direct connections, and there's no server here to go around that. Try from home wifi, or send a run from your season log to race instead." };
export const REFUSED = { join: "That invite didn't come through whole. Ask your friend for a new one.", reply: "That isn't the reply to this invite. Ask your friend to send it again.", old: "You two have different versions of the game. Refresh both pages, then make a new invite." };
