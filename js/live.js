// Live racing: two browsers on the same run and day, talking straight to each other. Pure: the codes you swap, the messages, the other skier, and who won. wire.js holds the connection.
// Codes and messages come from strangers. Anything odd is refused, never guessed at. Only what is needed travels: where a skier is, what they wear, a first name and the result.
import { Sim, DT } from './sim.js';
import { gear } from './gear.js';
import { lookCode, lookFrom } from './replay.js';
import { known } from './signals.js';
import { read as plan, readHeld, readMade } from './pact.js';
export const V = 5, RATE = 12, LAG = 0.2, HOLD = 3.5, SIDE = 1.7, MODES = { first: 'First one down', both: 'Down together' }, MOST = 10, SNOW = 110;
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''), un64 = s => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)));
export const cleanName = s => (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, '').trim().slice(0, 16);
// Addresses a browser may offer: its own on the wifi (often hidden behind a made-up .local name) and the one the internet sees
const TYPES = ['host', 'srflx', 'prflx'], IP4 = /^(\d{1,3}\.){3}\d{1,3}$/, IP6 = /^[0-9a-f:]{2,39}$/i, LOCAL = /^[0-9a-z-]{1,60}\.local$/i, TOKEN = /^[A-Za-z0-9+/]+$/;
const place = s => typeof s === 'string' && (IP4.test(s) && s.split('.').every(n => +n < 256) || IP6.test(s) && s.includes(':') || LOCAL.test(s));
// What matters in a browser's own description of itself, and nothing else
export function boil(sdp) {
  const get = k => sdp.match(new RegExp(`^a=${k}:(.+?)\\s*$`, 'm'))?.[1] || '', c = [...sdp.matchAll(/^a=candidate:\S+ 1 udp (\d+) (\S+) (\d+) typ (\w+)/gmi)].map(m => [TYPES.indexOf(m[4]), m[2], +m[3], +m[1]]).filter(q => q[0] >= 0 && place(q[1]) && q[2] > 0);
  const f = get('fingerprint').match(/^sha-256 ([0-9A-F:]{95})$/i)?.[1].replaceAll(':', '').toLowerCase() || ''; return { u: get('ice-ufrag'), p: get('ice-pwd'), f, i: get('mid') || '0', c: c.sort((a, b) => b[0] - a[0]).slice(0, MOST) };
}
const okWire = w => !!w && typeof w === 'object' && typeof w.u === 'string' && TOKEN.test(w.u) && w.u.length >= 4 && w.u.length <= 256 && typeof w.p === 'string' && TOKEN.test(w.p) && w.p.length >= 22 && w.p.length <= 256 && /^[0-9a-f]{64}$/.test(w.f) && typeof w.i === 'string' && /^\w{1,8}$/.test(w.i)
  && Array.isArray(w.c) && w.c.length > 0 && w.c.length <= MOST && w.c.every(q => Array.isArray(q) && q.length === 4 && [0, 1, 2].includes(q[0]) && place(q[1]) && Number.isInteger(q[2]) && q[2] > 0 && q[2] < 65536 && Number.isInteger(q[3]) && q[3] >= 0 && q[3] < 2 ** 32);
const tidy = w => ({ u: w.u, p: w.p, f: w.f, i: w.i, c: w.c });
// The same description built back up from a fixed form, so a code can never slip in a line of its own
export const candidates = w => w.c.map((q, n) => ({ candidate: `candidate:${n + 1} 1 udp ${q[3]} ${q[1]} ${q[2]} typ ${TYPES[q[0]]}${q[0] ? ' raddr 0.0.0.0 rport 0' : ''}`, sdpMid: w.i, sdpMLineIndex: 0 }));
export const build = (w, offer) => ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', `a=group:BUNDLE ${w.i}`, 'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', `a=ice-ufrag:${w.u}`, `a=ice-pwd:${w.p}`, 'a=ice-options:trickle', `a=fingerprint:sha-256 ${w.f.toUpperCase().match(/../g).join(':')}`, `a=setup:${offer ? 'actpass' : 'active'}`, `a=mid:${w.i}`, 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
// Where to race: a real run and day, or a practice mountain. `mine` is the host's own rating for the day, because it moves the odds for both
export const okPlace = q => !!q && typeof q === 'object' && (typeof q.line === 'string' && /^[a-z-]{3,24}$/.test(q.line) && /^\d{4}-\d\d-\d\d$/.test(q.day) && [0, 1, 2, 3, 4, 5].includes(q.mine) && (q.hour === 0 || q.hour >= 5 && q.hour <= 22) || Number.isInteger(q.seed) && q.seed >= 0 && q.seed < 1e9 && typeof q.kind === 'string' && /^[a-z]{1,16}$/.test(q.kind));
export const placeOf = q => (q.line ? { line: q.line, day: q.day, mine: q.mine, hour: q.hour } : { seed: q.seed, kind: q.kind });
// far: 1 when a public server helped, 0 for the same wifi only
export const seal = v => `${v.reply ? 'R' : 'I'}${V}.${b64(JSON.stringify(v.reply ? { r: v.reply, n: cleanName(v.name), w: v.wire } : { q: v.place, m: v.mode, x: v.far ? 1 : 0, n: cleanName(v.name), w: v.wire }))}`;
export function open(text) {
  try {
    const m = typeof text === 'string' && text.length < 9000 && text.match(/(?:^|[^A-Za-z0-9_-])([IR])(\d+)\.([A-Za-z0-9_-]{40,6000})(?![A-Za-z0-9_-])/); if (!m) return null; if (+m[2] !== V) return { old: true };
    const j = JSON.parse(un64(m[3])); if (!j || typeof j !== 'object' || !okWire(j.w)) return null; const wire = tidy(j.w), name = cleanName(j.n);
    if (m[1] === 'R') return typeof j.r === 'string' && TOKEN.test(j.r) && j.r.length <= 256 ? { reply: j.r, name, wire } : null;
    return okPlace(j.q) && Object.hasOwn(MODES, j.m) && [0, 1].includes(j.x) ? { place: placeOf(j.q), mode: j.m, far: !!j.x, name, wire } : null;
  } catch { return null; }
}
// Messages once connected. Positions are short lists; everything else is a small object
const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi, r1 = v => Math.round(v * 10) / 10;
export const posOf = (sim, t) => JSON.stringify([Math.round(t * 1000), r1(sim.p.x), r1(sim.p.z), r1(sim.grounded ? 0 : Math.max(0, sim.p.y - sim.t.height(sim.p.x, sim.p.z))), Math.round((sim.heading + (sim.grounded ? sim.yaw : 0)) * 100) / 100, r1(sim.steer), sim.tumble > 0 ? 1 : 0]);
export const slideOf = sim => JSON.stringify({ k: 'slide', s: sim.snow.slice(-SNOW).map(q => [r1(q.x), r1(q.z), r1(q.vx), r1(q.vz), r1(q.r), Math.round(q.k * 100) / 100]) });
export function hear(text) {
  if (typeof text !== 'string' || text.length > 9000) return null; let j; try { j = JSON.parse(text); } catch { return null; }
  if (Array.isArray(j)) return j.length === 7 && num(j[0], 0, 36e5) && num(j[1], -9999, 9999) && num(j[2], -999, 99999) && num(j[3], 0, 200) && num(j[4], -999, 999) && num(j[5], -1, 1) ? { k: 'pos', t: j[0] / 1000, x: j[1], z: j[2], air: j[3], head: j[4], steer: j[5], down: j[6] === 1 } : null;
  if (!j || typeof j !== 'object') return null;
  switch (j.k) {
    case 'hi': return { k: 'hi', name: cleanName(j.n), look: lookFrom(j.l) };
    case 'ready': return Number.isInteger(j.n) && num(j.n, 0, 9999) ? { k: 'ready', n: j.n } : null;
    case 'plan': { const p = plan(j); return p && okPlace(j.q) ? { ...p, place: placeOf(j.q) } : null; }
    case 'away': case 'back': case 'bye': return { k: j.k };
    case 'ping': case 'pong': return num(j.t, 0, 1e12) ? { k: j.k, t: j.t } : null;
    case 'sign': return known(j.s) ? { k: 'sign', s: j.s } : null;
    case 'go': return num(j.in, 0, 10) ? { k: 'go', in: j.in } : null;
    case 'slide': return Array.isArray(j.s) && j.s.length <= SNOW && j.s.every(q => Array.isArray(q) && q.length === 6 && num(q[0], -9999, 9999) && num(q[1], -999, 99999) && num(q[2], -80, 80) && num(q[3], -80, 80) && num(q[4], 0.3, 4) && num(q[5], 0.5, 2)) ? { k: 'slide', snow: j.s.map(([x, z, vx, vz, r, k], i) => ({ x, z, vx, vz, r, k, life: 1, seed: (i * 0.618) % 1 })) } : null;
    case 'end': return ['road', 'buried'].includes(j.how) && num(j.t, 0, 7200) && num(j.score, 0, 9999999) && readMade(j.m) && readHeld(j.l) ? { k: 'end', how: j.how, t: j.t, score: Math.round(j.score), made: j.m, held: j.l } : null;
    default: return null;
  }
}
// A reply opened as a link lands on a page of its own, in the same browser as the one waiting for it. It is left here for that page to pick up, for a few minutes at most
export const HELD = 10 * 60e3;
export const leave = (code, now) => JSON.stringify({ code, at: now });
export function pickUp(text, mine, now) { let j; try { j = JSON.parse(text); } catch { return null; } if (!j || typeof j !== 'object' || !(now - j.at >= 0 && now - j.at < HELD)) return null; const v = open(j.code); return v?.reply && v.reply === mine ? j.code : null; }
export const stale = (text, now) => { try { const j = JSON.parse(text); return !(now - j.at >= 0 && now - j.at < HELD); } catch { return true; } };
export const hello = (name, look) => JSON.stringify({ k: 'hi', n: cleanName(name), l: lookCode(look) });
// A cap on how much the other side may send, so a broken or unkind page can't swamp this one
export class Meter { constructor(most = 60) { this.most = most; this.left = most; this.at = 0; } ok(now) { this.left = Math.min(this.most, this.left + (now - this.at) * this.most); this.at = now; if (this.left < 1) return false; this.left--; return true; } }
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// The other skier. Looks like a Sim to everything that draws, and glides between the places we were told, a moment behind
export class Rival extends Sim {
  constructor(terrain, look, side = 1) { super(terrain.seed, terrain); this.setGear(gear(look)); this.replay = true; this.pts = []; this.clock = 0; this.p.x += side * SIDE; this.p.y = terrain.height(this.p.x, this.p.z); this.off = { x: 0, z: 0 }; this.start = { t: 0, x: this.p.x, z: this.p.z, air: 0, head: 0, steer: 0 }; this.pts.push(this.start); }
  tell(m) { const l = this.pts.at(-1); if (m.t <= l.t || m.t > this.clock + 5) return; const H = this.t; this.pts.push({ ...m, x: Math.max(-H.half, Math.min(H.half, m.x)), z: Math.max(0, Math.min(H.length + 40, m.z)) }); if (this.pts.length > 40) this.pts.shift(); this.fresh = true; }
  finish() {}
  step() {
    this.clock += DT; const f = this.clock - LAG, P = this.pts; while (P.length > 2 && P[1].t <= f) P.shift(); const a = P[0], b = P[1] || a, gap = b.t - a.t, u = gap > 0 ? Math.max(0, Math.min(1.25, (f - a.t) / gap)) : 0;
    // A late message can move where they should be. Glide there instead of jumping
    const X = a.x + (b.x - a.x) * u, Z = a.z + (b.z - a.z) * u, o = this.off; if (this.fresh) { this.fresh = false; o.x = this.p.x + this.v.x * DT - X; o.z = this.p.z + this.v.z * DT - Z; } const k = Math.exp(-DT * 7), x = X + (o.x *= k), z = Z + (o.z *= k), air = Math.max(0, a.air + (b.air - a.air) * u); this.p = { x, y: this.t.height(x, z) + air, z }; this.grounded = air < 0.12; this.v = gap > 0 && u < 1.25 ? { x: (b.x - a.x) / gap, y: 0, z: (b.z - a.z) / gap } : { x: 0, y: 0, z: 0 }; this.heading = a.head + wrap(b.head - a.head) * Math.min(1, u); this.steer = a.steer + (b.steer - a.steer) * Math.min(1, u);
    const l = this.trail.at(-1); if (!l || Math.hypot(x - l.x, z - l.z) > 6) this.trail.push({ x, z });
  }
}
// No word for a few seconds: their phone may be asleep or out of signal. The link itself can take half a minute to give up
export const HUSH = 4, word = (q, now) => (q.away ? 'away' : now - q.heard > HUSH ? 'quiet' : '');
// A race that broke off without anyone leaving: a fresh invite with the same place and rules. Null when a friend left on purpose, or the invite never named a place
export const again = q => (q?.place && !q.left && (q.step === 'bad' || q.step === 'end' && q.gone) ? { step: 'ask', far: !!q.far, mode: Object.hasOwn(MODES, q.mode) ? q.mode : 'first', place: placeOf(q.place), host: true } : null);
export const secs = s => { const n = Math.round(s * 10) / 10, m = Math.floor(n / 60); return m ? `${m}:${(n - m * 60).toFixed(1).padStart(4, '0')}` : `${n.toFixed(1)} s`; };
// A phone that opens its messages app stops answering, and comes back. off: they told us they left the page. quiet: nothing gets through right now
export const PATIENT = 45, SLOW = 20;   // seconds to wait at the road for someone who can't be reached, and before saying that connecting is taking long
export const absent = (q, who) => (q.quiet ? `Can't reach ${who} right now. Still trying.` : q.off ? `${who} went to another app or tab. The race won't start without them.` : '');
// Some phones stop a page's clock while they sleep. How far it fell behind the clock on the wall, in milliseconds. Small steps are the phone setting its time
export const slept = (before, now) => (now - before > 400 && now - before < 36e5 ? now - before : 0);
const TIE = 0.1;
// How it went, from the two results. Both screens work it out from the same numbers, so they always agree
export function verdict(mode, me, you, name) {
  const who = name || 'Your friend', slid = me.slides || you.slides, lost = [me, you].filter(e => e.how === 'buried').length, tell = (n, e) => (e.how === 'road' ? `${n}: ${secs(e.t)}, ${e.score.toLocaleString('en-US')} points.` : `${n}: buried.`), lines = [tell('You', me), tell(who, you)], gap = Math.abs(me.t - you.t);
  if (lost) return { good: false, grim: true, title: lost === 2 ? 'Neither of you made it down' : 'Only one of you made it down', text: 'The slope let go. Before the next one, look at the wind side together, and leave room between you on anything steep.', lines };
  const room = slid ? ' A slide came down on the way. More room between you gives it less to hit.' : '';
  if (mode === 'both') return { won: 'both', good: slid ? null : true, title: slid ? 'You both got away with it' : 'Down together', text: `Both at the road, ${secs(Math.max(me.t, you.t))} for the pair.${room}`, lines };
  return { won: gap < TIE ? '' : me.t < you.t ? 'me' : 'you', good: slid ? null : true, title: gap < TIE ? 'A dead heat' : me.t < you.t ? 'You got there first' : `${who} got there first`, text: `${gap < TIE ? 'Nothing in it.' : `${secs(gap)} between you.`}${room}`, lines };
}
export const PRIVATE = {
  wifi: "No outside server is involved. Your friend's device may see your address on this wifi.",
  far: "A free public server run by Google helps your two browsers find each other. It sees your IP address, and so does your friend's browser. An IP address can hint at your city. Race people you know.",
};
