// The connection for live racing (live.js): one WebRTC link between two browsers, set up by two codes the players swap. No game server.
// Same wifi asks nobody for help. Over the internet asks one public STUN server which address the outside sees; the race itself never goes near it.
import { Meter, boil, build, candidates, hear } from './live.js';
export const STUN = ['stun:stun.l.google.com:19302'];   // the only outside server. Swap it here
const WAIT = 5000, NUDGE = 4000;
export const HANG = 3 * 60e3;   // how long to keep trying once two connected browsers lose touch
export const able = () => typeof RTCPeerConnection === 'function';
export class Wire {
  // on: { open(), message(m), lost(), quiet(on) }. quiet: the other side can't be reached right now, or can again. lost is for good
  constructor(far, on) {
    this.on = on; this.far = far; this.up = this.shut = this.hush = false; this.meter = new Meter(); const pc = this.pc = new RTCPeerConnection({ iceServers: far ? [{ urls: STUN }] : [] });
    this.say = pc.createDataChannel('say', { negotiated: true, id: 1 }); this.pos = pc.createDataChannel('pos', { negotiated: true, id: 2, ordered: false, maxRetransmits: 0 });
    const open = () => { if (!this.up && !this.shut && this.say.readyState === 'open' && this.pos.readyState === 'open') { this.up = true; clearInterval(this.nudge); clearTimeout(this.late); on.open(); } };
    for (const c of [this.say, this.pos]) { c.onopen = open; c.onclose = () => this.drop(); c.onmessage = e => { if (this.shut || !this.meter.ok(performance.now() / 1000)) return; const m = hear(e.data); if (m) on.message(m); }; }
    pc.onconnectionstatechange = () => { const s = pc.connectionState; if (!this.up || this.shut) return; if (s === 'closed') this.drop(); else if (s === 'failed') this.hang(); else if (s === 'connected') this.found(); };
  }
  // Every address this browser can be reached at, or as many as turned up in time
  async gather() { const { pc } = this; if (pc.iceGatheringState !== 'complete') await new Promise(done => { const t = setTimeout(done, WAIT); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); done(); } }); }); const w = boil(pc.localDescription?.sdp || ''); if (!w.c.length) throw new Error('no address'); return w; }
  async offer() { await this.pc.setLocalDescription(await this.pc.createOffer()); return this.gather(); }
  async answer(w) { await this.pc.setRemoteDescription({ type: 'offer', sdp: build(w, true) }); await this.pc.setLocalDescription(await this.pc.createAnswer()); const mine = await this.gather(); this.reach(w); return mine; }
  async accept(w, ms = 2 * 60e3) { await this.pc.setRemoteDescription({ type: 'answer', sdp: build(w, false) }); this.reach(w); this.late = setTimeout(() => this.drop(), ms); }
  // It can take a while to send a code by text, and browsers stop trying. Trying again keeps the way in open, also while a friend is still in their messages app
  reach(w) { this.w = w; clearInterval(this.nudge); const go = () => { if (this.up && !this.hush || this.shut) return; for (const c of candidates(w)) this.pc.addIceCandidate(c).catch(() => { /* an address this browser can't use */ }); }; go(); this.nudge = setInterval(go, NUDGE); }
  // A phone that goes to its messages app stops answering, and after a quarter of a minute the browser calls the connection failed. It isn't: knocking on the same addresses again picks it up when the phone comes back
  hang() { if (this.hush) return; this.hush = true; this.reach(this.w); this.late = setTimeout(() => this.drop(), HANG); this.on.quiet?.(true); }
  found() { if (!this.hush) return; this.hush = false; clearInterval(this.nudge); clearTimeout(this.late); this.on.quiet?.(false); }
  send(text) { if (this.up && this.say.readyState === 'open') try { this.say.send(text); } catch { /* closing */ } }
  place(text) { if (this.up && this.pos.readyState === 'open' && this.pos.bufferedAmount < 2000) try { this.pos.send(text); } catch { /* closing */ } }
  drop() { if (this.shut) return; this.close(); this.on.lost(); }
  close() { this.shut = true; clearInterval(this.nudge); clearTimeout(this.late); try { this.pc.close(); } catch { /* already gone */ } }
}
