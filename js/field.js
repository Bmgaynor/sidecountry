// The beacon practice page: draws the field, takes the walking, runs the beeps. The search itself is in beacon.js.
import { NAMES, NEAR, PHASES, SCOOP, Search, clock, feet, hint, parseBest, result } from './beacon.js';
import { Audio } from './audio.js';
import { parse } from './settings.js';
import { rng } from './terrain.js';
import { bugLink } from './version.js';
const $ = id => document.getElementById(id), INK = '#14202e', cv = $('field'), g = cv.getContext('2d'), audio = new Audio();
const store = { get(k) { try { return localStorage.getItem('sidecountry.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('sidecountry.' + k, v); } catch { /* private mode */ } } };
document.body.classList.toggle('big', parse(store.get('settings')).big); for (const a of document.querySelectorAll('[data-bug]')) a.href = bugLink('Beacon practice');
let s = null, zoom = 0, last = 0, raf = 0, point = null, digging = false, scoopIn = 0, beep = 0, marks = [], W = 0, H = 0, ratio = 1, level = 'small'; const held = new Set();
const KEY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

function bests() { const b = parseBest(store.get('beacon')); $('best').textContent = [b.small && `Small field: ${clock(b.small)}`, b.full && `Full field: ${clock(b.full)}`].filter(Boolean).join('. ').replace(/^(.+)$/, 'Your best. $1'); }
bests();
$('steps').append(...PHASES.map(p => Object.assign(document.createElement('li'), { textContent: NAMES[p] })));
const muted = () => { $('sound').setAttribute('aria-pressed', audio.muted); $('sound').textContent = audio.muted ? 'Sound off' : 'Sound on'; }; audio.mute(store.get('mute') === '1'); muted();
$('sound').onclick = () => { audio.mute(!audio.muted); store.set('mute', audio.muted ? '1' : '0'); muted(); };

function size() { ratio = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * ratio; cv.height = H * ratio; } addEventListener('resize', () => s && size());
function begin(l, seed) {
  level = l; const q = +new URLSearchParams(location.search).get('seed'); s = new Search(seed ?? (q > 0 ? q : Math.floor(Math.random() * 2 ** 31)), l); audio.start(); if (audio.c) audio.set(audio.wind, 0.012, 300);
  const r = rng(s.seed + 5), f = s.field; marks = Array.from({ length: Math.round(f.w * f.l / 9) }, () => ({ x: r() * f.w, y: r() * f.l, r: 0.12 + r() * r() * 0.8, a: r() * 6, n: 4 + Math.floor(r() * 3) }));
  zoom = 0; point = null; held.clear(); digging = false; beep = 0; $('intro').hidden = true; $('game').hidden = false; $('end').hidden = true; $('panel').hidden = false; scrollTo(0, 0); size(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); show(); window.__beacon = s;
}
function leave() { cancelAnimationFrame(raf); s = null; if (audio.c) audio.set(audio.wind, 0); $('game').hidden = true; $('intro').hidden = false; bests(); $(level === 'full' ? 'goFull' : 'goSmall').focus(); }
$('goSmall').onclick = () => begin('small'); $('goFull').onclick = () => begin('full'); $('again').onclick = () => begin(level, Math.floor(Math.random() * 2 ** 31)); $('quit').onclick = $('done').onclick = leave;

// The point on screen the camera keeps the player at, clear of the panel
const mid = () => W > H && H < 500 ? [(W - 312) / 2, H / 2] : [W / 2, (H - 130) * 0.5];
const room = () => Math.min(W, H - (W > H && H < 500 ? 60 : 200));
const wide = () => s.phase === 'probe' ? 2.6 : s.read != null && s.read <= NEAR ? 5.2 : s.phase === 'signal' ? 34 : Math.max(9, Math.min(34, (s.read ?? 20) * 2.1));
function walk() {
  if (point) { const [cx, cy] = mid(), dx = point[0] - cx, dy = point[1] - cy; return Math.hypot(dx, dy) > 14 ? [dx, dy] : null; }
  let x = 0, y = 0; for (const k of held) if (KEY[k]) { x += KEY[k][0]; y += KEY[k][1]; } return x || y ? [x, y] : null;
}
const set = (e, t) => { if (e.textContent !== t) e.textContent = t; }; let sayAt = 0;
function show() {
  const live = s.phase === 'dig' || s.phase === 'done', near = s.read != null; set($('num'), near ? s.read < 10 ? s.read.toFixed(1) : `${Math.round(s.read)}` : '--'); set($('time'), clock(s.time));
  // Words hold still for a moment, so they can be read
  const t = hint(s, matchMedia('(pointer: coarse)').matches), now = performance.now(); if (s.shown !== t && t && (now - sayAt > 900 || s.shownIn !== s.phase || live)) { s.shown = t; s.shownIn = s.phase; sayAt = now; set($('say'), t); }
  const k = PHASES.indexOf(s.phase); [...$('steps').children].forEach((e, i) => { e.classList.toggle('past', k < 0 || i < k); if (i === k) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current'); });
  $('probe').hidden = live; $('probe').disabled = !s.canProbe; set($('probe'), s.phase === 'probe' && s.base ? 'Probe again' : 'Probe here'); $('sides').hidden = !(s.phase === 'dig' && !s.side); $('dig').hidden = !(s.phase === 'dig' && s.side);
}
function finish() {
  digging = false; const r = result(s), b = parseBest(store.get('beacon')), best = !b[s.level] || r.total < b[s.level]; if (best) store.set('beacon', JSON.stringify({ ...b, [s.level]: Math.round(r.total * 10) / 10 }));
  $('total').textContent = `${clock(r.total)} on the ${s.field.name.toLowerCase()}, bag ${feet(s.bag.depth)} down. ${best ? b[s.level] ? 'Your best yet.' : 'That is the time to beat.' : `Your best is ${clock(b[s.level])}.`}`;
  $('splits').replaceChildren(...r.splits.map(([p, t]) => { const tr = document.createElement('tr'), a = document.createElement('th'), d = document.createElement('td'); a.scope = 'row'; a.textContent = NAMES[p] + (p === 'probe' ? `, ${r.probes} ${r.probes === 1 ? 'hole' : 'holes'}` : ''); d.textContent = clock(t); tr.append(a, d); return tr; }));
  $('tip').textContent = r.tip; $('panel').hidden = true; $('end').hidden = false; $('endHead').focus();
}
const scoop = () => { if (s?.scoop()) { audio.thump(150, 0.1, 0.18); if (s.phase === 'done') finish(); } };
function step(dt) {
  if (!s || s.phase === 'done') return; const was = s.phase; s.update(dt, walk()); if (s.strike && was === 'probe') audio.thump(210, 0.16, 0.5);
  if (digging && s.side) { scoopIn -= dt; if (scoopIn <= 0) { scoopIn = SCOOP; scoop(); } }
  if (s.phase === 'done') return; if (s.read != null && s.phase !== 'dig' && s.phase !== 'probe') { beep -= dt; if (beep <= 0) { beep = Math.max(0.13, Math.min(1.1, s.read * 0.075)); audio.blip(1500 - s.read * 40); } } show();
}
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); if (!s) return; if (!window.__hold) draw(dt); raf = requestAnimationFrame(frame); }

function draw(dt) {
  g.setTransform(ratio, 0, 0, ratio, 0, 0); g.lineJoin = g.lineCap = 'round'; if (s.strike) return side();
  const target = room() / wide(); zoom = zoom ? zoom + (target - zoom) * Math.min(1, dt * 2.6) : target; const [cx, cy] = mid(), X = x => cx + (x - s.x) * zoom, Y = y => cy + (y - s.y) * zoom, f = s.field;
  g.fillStyle = '#c9d8f0'; g.fillRect(0, 0, W, H); g.fillStyle = '#eef4fd'; g.fillRect(X(0), Y(0), f.w * zoom, f.l * zoom);
  for (const m of marks) { const x = X(m.x), y = Y(m.y), r = m.r * zoom; if (x < -r || y < -r || x > W + r || y > H + r) continue; const blob = (o, c) => { g.beginPath(); for (let i = 0; i < m.n; i++) { const a = m.a + i / m.n * 6.283, q = r * (0.8 + 0.2 * Math.sin(m.a * 7 + i * 2)); g.lineTo(x + Math.cos(a) * q, y + o + Math.sin(a) * q * 0.8); } g.closePath(); g.fillStyle = c; g.fill(); }; blob(r * 0.22, '#c7d6ee'); blob(0, '#fbfdff'); }
  // Rope and posts round the field
  g.strokeStyle = '#b98d0c'; g.lineWidth = 3; g.strokeRect(X(0), Y(0), f.w * zoom, f.l * zoom); for (let i = 0; i <= f.l; i += 4) for (const x of [0, f.w]) post(X(x), Y(i)); for (let i = 0; i <= f.w; i += 4) for (const y of [0, f.l]) post(X(i), Y(y));
  const close = zoom > room() / 9;
  g.globalAlpha = close ? 0 : 1; g.strokeStyle = '#8fa6cb'; g.lineWidth = Math.max(3, zoom * 0.1); g.setLineDash([Math.max(2, zoom * 0.14), Math.max(8, zoom * 0.32)]); g.beginPath(); for (const [x, y] of s.path) g.lineTo(X(x), Y(y)); g.lineTo(cx, cy); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  if (close) {
    // One number for each half metre or so: overlapping ones are left as plain dots
    const put = []; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '700 17px "Barlow Condensed",sans-serif';
    for (const c of s.crumbs) { const x = X(c.x), y = Y(c.y); dot(x, y, 4, '#34507a'); if (!s.base && Math.hypot(x - cx, y - cy) > 40 && put.every(p => Math.hypot(p[0] - x, p[1] - y) > 34)) { put.push([x, y]); label(c.r.toFixed(1), x, y - 9); } }
    if (s.low) { const x = X(s.low.x), y = Y(s.low.y); g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = '#f4c430'; g.strokeStyle = INK; g.lineWidth = 3; g.fill(); g.stroke(); }
  }
  for (const h of s.holes) dot(X(h.x), Y(h.y), Math.max(4, zoom * 0.028), INK); if (s.busy > 0) { const x = X(s.next.x), y = Y(s.next.y); g.beginPath(); g.arc(x, y, 9 + 8 * s.busy, 0, 7); g.strokeStyle = '#d8432a'; g.lineWidth = 4; g.stroke(); dot(x, y, 5, '#d8432a'); }
  person(cx, cy, close);
  if (s.arrow != null) { g.save(); g.translate(cx, cy); g.rotate(s.arrow); g.beginPath(); g.moveTo(84, 0); g.lineTo(54, -22); g.lineTo(54, -9); g.lineTo(34, -9); g.lineTo(34, 9); g.lineTo(54, 9); g.lineTo(54, 22); g.closePath(); g.fillStyle = '#d8432a'; g.strokeStyle = '#fff'; g.lineWidth = 7; g.stroke(); g.fill(); g.restore(); }
  downhill();
}
const dot = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
const post = (x, y) => { if (x < -9 || y < -20 || x > W + 9 || y > H + 9) return; g.fillStyle = '#f4c430'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.rect(x - 3.5, y - 13, 7, 17); g.fill(); g.stroke(); };
const label = (t, x, y) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText(t, x, y); g.fillStyle = INK; g.fillText(t, x, y); };
function downhill() { const x = 34, y = mid()[1]; g.font = '700 18px "Barlow Condensed",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; label('Downhill', 12, y - 24); g.strokeStyle = '#34507a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x, y + 20); g.moveTo(x - 10, y + 10); g.lineTo(x, y + 21); g.lineTo(x + 10, y + 10); g.stroke(); }
// From straight above, beacon held out in front. Up close the body fades so it never hides the numbers.
function person(x, y, close) {
  g.save(); g.translate(x, y); g.rotate(s.face); g.globalAlpha = close ? 0.45 : 1; g.strokeStyle = INK; g.lineWidth = 3; const k = close ? 1.25 : 1; g.scale(k, k); g.translate(-22, 0);
  g.fillStyle = '#1f7f8a'; box(-17, -10, 14, 20, 5); g.fillStyle = '#f07a1c'; g.beginPath(); g.ellipse(0, 0, 9, 17, 0, 0, 7); g.fill(); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(2, -13); g.lineTo(16, -3); g.moveTo(2, 13); g.lineTo(16, 3); g.stroke(); g.strokeStyle = '#f07a1c'; g.lineWidth = 5; g.stroke(); g.strokeStyle = INK; g.lineWidth = 3; g.fillStyle = '#f5f1e6'; g.beginPath(); g.arc(0, 0, 9.5, 0, 7); g.fill(); g.stroke();
  g.globalAlpha = 1; g.fillStyle = '#d8432a'; box(16, -5, 12, 10, 3); g.restore();
}
function box(x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); g.stroke(); }
// After the strike: the same spot cut open from the side, uphill on the left
function side() {
  const [cx, cy] = mid(), u = Math.min(W / 5.2, (H - 330) / 2.9, 190), d = s.bag.depth * u, top = cy - d * 0.45, tilt = 0.2, Y = x => top + (x - cx) * tilt, p = s.need ? s.scoops / s.need : 0;
  g.fillStyle = '#8fb4ee'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(W)); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
  g.strokeStyle = '#d5e1f4'; g.lineWidth = 4; for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(0, Y(0) + i * u * 0.32); g.lineTo(W, Y(W) + i * u * 0.32); g.stroke(); }
  const bx = cx - Math.sin(tilt) * d, by = top + Math.cos(tilt) * d;
  if (s.side && p > 0) {   // the hole grows from where you started toward the bag
    const m = { down: [0.12, 1.45], at: [-0.42, 0.42], up: [-1.45, 0.02] }[s.side], a = cx + m[0] * u, b = cx + m[1] * u, q = (x, y, k) => [x, Y(x) + (y - Y(x)) * k]; g.fillStyle = '#8fb4ee'; g.beginPath(); g.moveTo(a, Y(a) - 3);
    if (s.side === 'at') { g.lineTo(...q(bx - 0.3 * u, by + 0.16 * u, p)); g.lineTo(...q(bx + 0.34 * u, by + 0.16 * u, p)); } else if (s.side === 'down') { g.lineTo(...q(bx - 0.26 * u, by - 0.2 * u, p)); g.lineTo(...q(bx - 0.26 * u, by + 0.16 * u, p)); g.lineTo(...q(bx + 0.5 * u, by + 0.2 * u, p)); } else { g.lineTo(...q(bx - 0.5 * u, by + 0.1 * u, p)); g.lineTo(...q(bx + 0.28 * u, by + 0.16 * u, p)); }
    g.lineTo(b, Y(b) - 3); g.closePath(); g.fill();
    const hx = s.side === 'up' ? a - 0.35 * u : b + 0.35 * u; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(hx, Y(hx), 0.42 * u, 0.26 * u * p, tilt, Math.PI, 0); g.fill();
  }
  g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(bx, by); g.lineTo(cx + Math.sin(tilt) * u * 0.62, top - u * 0.62); g.stroke(); g.strokeStyle = '#f4c430'; g.lineWidth = 3; g.stroke();
  g.strokeStyle = INK; g.lineWidth = 3.5; g.fillStyle = '#d8432a'; box(bx - 0.24 * u, by - 0.02 * u, 0.48 * u, 0.24 * u, 9); g.fillStyle = '#f5f1e6'; box(bx - 0.07 * u, by + 0.05 * u, 0.14 * u, 0.1 * u, 3);
  g.font = '700 20px "Barlow Condensed",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; label('Uphill', 14, Y(14) - 16); g.textAlign = 'right'; label('Downhill', W > H && H < 500 ? cx * 2 - 14 : W - 14, Y(W) - 24);
}

cv.onpointerdown = e => { point = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch { /* the pointer already left */ } }; cv.onpointermove = e => { if (point) point = [e.clientX, e.clientY]; }; cv.onpointerup = cv.onpointercancel = () => { point = null; }; $('game').oncontextmenu = e => e.preventDefault();
$('probe').onclick = () => { if (s.probe()) { audio.thump(90, 0.12, 0.25); show(); } };
$('sides').onclick = e => { const b = e.target.closest('[data-side]'); if (b && s.start(b.dataset.side)) { show(); $('dig').focus(); } };
$('dig').onpointerdown = e => { digging = true; scoopIn = 0; e.preventDefault(); }; for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { digging = false; if (n === 'blur') { held.clear(); point = null; } });
$('dig').onclick = e => { if (e.detail === 0) scoop(); };   // a keyboard, switch or screen reader digs one scoop a press
addEventListener('keydown', e => {
  if (!s || !$('end').hidden) return; if (KEY[e.code]) { held.add(e.code); e.preventDefault(); return; } if (e.code === 'Escape') return leave(); if (e.code !== 'Space' || e.target.closest?.('#top,#sides')) return;
  e.preventDefault(); if (s.phase === 'dig') { if (s.side && !e.repeat) { digging = true; scoopIn = 0; } } else if (!e.repeat) $('probe').click();
});
addEventListener('keyup', e => { held.delete(e.code); if (e.code === 'Space' && s) { digging = false; if (e.target === $('dig') || e.target === $('probe')) e.preventDefault(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { held.clear(); point = null; digging = false; } if (audio.c) document.hidden ? audio.c.suspend() : audio.c.resume(); });
document.body.dataset.ready = 1;
