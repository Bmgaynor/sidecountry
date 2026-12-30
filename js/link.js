// The direct connection between two browsers for a live race (WebRTC). What is in an invite, and what the messages mean, is in live.js.
import { boil, hear, sdp } from './live.js';
// The one outside server, used only when someone picks "Over the internet". It tells a browser its own public address and nothing else goes through it. Swap it here
export const STUN = 'stun:stun.cloudflare.com:3478';
export const can = () => typeof RTCPeerConnection === 'function';
export class Link {
  // on: { open(), hear(message), lost(why) }
  constructor(far, on) {
    this.on = on; this.pc = new RTCPeerConnection({ iceServers: far ? [{ urls: window.__stun || STUN }] : [] }); this.far = far; this.open = this.done = false;
    this.pc.addEventListener('connectionstatechange', () => { if (this.open && ['failed', 'closed'].includes(this.pc.connectionState)) this.drop(); }); this.pc.addEventListener('datachannel', e => { if (!this.ch) this.hook(e.channel); });
  }
  hook(ch) {
    this.ch = ch; const up = () => { if (this.open || this.done) return; this.open = true; clearTimeout(this.wait); this.on.open(); }; ch.addEventListener('open', up); ch.addEventListener('close', () => this.drop());
    ch.addEventListener('message', e => { if (this.done) return; up(); const m = hear(e.data); if (m) this.on.hear(m); }); if (ch.readyState === 'open') up();
  }
  // Some browsers never say they have finished looking for ways in, so stop shortly after the last one turns up
  async ways() {
    const pc = this.pc; await new Promise(ok => { let t = setTimeout(ok, 6000); const seen = () => { clearTimeout(t); t = setTimeout(ok, this.far && !/typ srflx/.test(pc.localDescription?.sdp) ? 3500 : 700); }; if (/a=candidate/.test(pc.localDescription?.sdp)) seen(); pc.addEventListener('icecandidate', e => { if (e.candidate) seen(); }); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } });
    const w = !this.done && boil(pc.localDescription?.sdp || ''); if (!w) throw new Error('no way in'); return w;
  }
  async invite() { this.hook(this.pc.createDataChannel('race')); await this.pc.setLocalDescription(await this.pc.createOffer()); return this.ways(); }
  async answer(wire) { await this.pc.setRemoteDescription({ type: 'offer', sdp: sdp(wire, false) }); await this.pc.setLocalDescription(await this.pc.createAnswer()); return this.ways(); }
  // The reply is in. From here it either connects within half a minute or it never will
  async meet(wire) { this.wait = setTimeout(() => { if (!this.open) this.drop('never'); }, 30000); await this.pc.setRemoteDescription({ type: 'answer', sdp: sdp(wire, true) }); }
  say(m) { if (this.ch?.readyState === 'open') try { this.ch.send(JSON.stringify(m)); } catch { /* closing */ } }
  drop(why = 'gone') { if (this.done) return; this.close(); this.on.lost(why); }
  close() { this.done = true; clearTimeout(this.wait); const { ch, pc } = this; setTimeout(() => { try { ch?.close(); pc.close(); } catch { /* already closed */ } }, 120); }   // a moment, so a last word gets out
}
