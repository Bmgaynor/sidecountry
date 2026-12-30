// The connection for live racing (live.js): one WebRTC link between two browsers, set up by two codes the players swap. No game server.
// Same wifi asks nobody for help. Over the internet asks one public STUN server which address the outside sees; the race itself never goes near it.
import { Meter, boil, build, candidates, hear } from './live.js';
export const STUN = ['stun:stun.l.google.com:19302'];   // the only outside server. Swap it here
const WAIT = 5000, NUDGE = 4000;
export const able = () => typeof RTCPeerConnection === 'function';
export class Wire {
  // on: { open(), message(m), lost() }
  constructor(far, on) {
    this.on = on; this.far = far; this.up = this.shut = false; this.meter = new Meter(); const pc = this.pc = new RTCPeerConnection({ iceServers: far ? [{ urls: STUN }] : [] });
    this.say = pc.createDataChannel('say', { negotiated: true, id: 1 }); this.pos = pc.createDataChannel('pos', { negotiated: true, id: 2, ordered: false, maxRetransmits: 0 });
    const open = () => { if (!this.up && !this.shut && this.say.readyState === 'open' && this.pos.readyState === 'open') { this.up = true; clearInterval(this.nudge); clearTimeout(this.late); on.open(); } };
    for (const c of [this.say, this.pos]) { c.onopen = open; c.onclose = () => this.drop(); c.onmessage = e => { if (this.shut || !this.meter.ok(performance.now() / 1000)) return; const m = hear(e.data); if (m) on.message(m); }; }
    pc.onconnectionstatechange = () => { if (this.up && ['failed', 'closed'].includes(pc.connectionState)) this.drop(); };
  }
  // Every address this browser can be reached at, or as many as turned up in time
  async gather() { const { pc } = this; if (pc.iceGatheringState !== 'complete') await new Promise(done => { const t = setTimeout(done, WAIT); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); done(); } }); }); const w = boil(pc.localDescription?.sdp || ''); if (!w.c.length) throw new Error('no address'); return w; }
  async offer() { await this.pc.setLocalDescription(await this.pc.createOffer()); return this.gather(); }
  async answer(w) { await this.pc.setRemoteDescription({ type: 'offer', sdp: build(w, true) }); await this.pc.setLocalDescription(await this.pc.createAnswer()); const mine = await this.gather(); this.reach(w); return mine; }
  async accept(w, ms = 30000) { await this.pc.setRemoteDescription({ type: 'answer', sdp: build(w, false) }); this.reach(w); this.late = setTimeout(() => this.drop(), ms); }
  // It can take a while to send a code by text, and browsers stop trying. Trying again keeps the way in open
  reach(w) { const go = () => { if (this.up || this.shut) return; for (const c of candidates(w)) this.pc.addIceCandidate(c).catch(() => { /* an address this browser can't use */ }); }; go(); this.nudge = setInterval(go, NUDGE); }
  send(text) { if (this.up && this.say.readyState === 'open') try { this.say.send(text); } catch { /* closing */ } }
  place(text) { if (this.up && this.pos.readyState === 'open' && this.pos.bufferedAmount < 2000) try { this.pos.send(text); } catch { /* closing */ } }
  drop() { if (this.shut) return; this.close(); this.on.lost(); }
  close() { this.shut = true; clearInterval(this.nudge); clearTimeout(this.late); try { this.pc.close(); } catch { /* already gone */ } }
}
