// The map page: Stevens to Snoqualmie from above, then one mountain in 3D to pick a run from.
import * as THREE from '../vendor/three.min.js';
import { COMPASS, compass, parseForecast, playable, read } from './days.js';
import { bugLink } from './version.js';
import { lump } from './lump.js';
import { dial, facing, RATING, versus, versusText, weighText } from './runs.js';
import { Thaw, dropTimes, nearestTime, sun } from './corn.js';
import { weather } from './weather.js';
import { leeward, lie, sunlit } from './relief.js';
import { BANDS, parse } from './settings.js';
import { clock } from './tour.js';
const $ = id => document.getElementById(id), n = v => Math.round(v).toLocaleString('en-US'), el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
const get = async (u, k = 'json') => { const r = await fetch('../data/' + u); if (!r.ok) throw new Error(u); return r[k](); };
const iso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ask = new URLSearchParams(location.search); let day = /^\d{4}-\d\d-\d\d$/.test(ask.get('day') || '') ? ask.get('day') : '';
let alt = false; try { alt = parse(localStorage.getItem('sidecountry.settings')).alt; } catch { /* private mode */ } document.body.classList.toggle('alt', alt); const BAND = (alt ? BANDS.alt : BANDS.stock).slice(1).map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
const [data, over, lines] = await Promise.all([get('map/runs.json'), get('map/overview.json'), get('lines.json')]); const line = id => lines.find(l => l.id === id);
let today = null, sky = null, times = { list: [] }, hour = 0;
if (day) try {
  const [s, w, o] = await Promise.all([get('snotel-791.json'), get('nws-stevens.json').catch(() => ({ days: {} })), get('obs-stevens.json').catch(() => ({ days: {} }))]);
  if (!playable(s.days, iso()).includes(day)) day = '';
  else {
    let mine = 0; try { mine = +localStorage.getItem('sidecountry.rating.' + day) || 0; } catch { /* private mode */ }
    today = read(s.days, day, mine, w.days[day], o.days[day]); sky = weather(today); times = dropTimes(today, sky); if (times.list.length) hour = nearestTime(times.list, Math.min(24, Math.max(0, +ask.get('at') || (times.corn ? 10 : 0)))); $('day').hidden = false; $('day').textContent = `Planning ${new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(day + 'T00:00:00Z'))}: ${today.danger.name}, wind from the ${compass(today.windFrom)}`;
  }
} catch { day = ''; today = sky = null; times = { list: [] }; }
const wind = today ? today.windFrom : null, at = () => (day ? `day=${day}${hour ? `&at=${+hour.toFixed(1)}` : ''}` : ''), play = id => `../index.html?line=${id}${day ? '&' + at() : ''}`;
const homes = [...document.querySelectorAll('.nav a[href="../index.html"]')], relink = () => { for (const a of homes) a.href = `../index.html${day ? '?' + at() : ''}`; }; relink();

// From above
function overview() {
  const svg = $('roads'); svg.setAttribute('viewBox', '0 0 1000 1000');
  const big = nm => /^(I-|US Hwy|State Rte)/.test(nm || '');
  svg.innerHTML = ['#fff', '#7a3a2c'].map((c, i) => over.roads.filter(r => big(r[0])).map(([, p]) => `<path d="M${p.map(q => `${q[0] * 1000} ${q[1] * 1000}`).join('L')}" fill="none" stroke="${c}" stroke-width="${i ? 2 : 4.5}" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>`).join('')).join('');
  const at = (e, p) => { e.style.left = p[0] * 100 + '%'; e.style.top = p[1] * 100 + '%'; return e; }, m = $('marks');
  for (const p of over.places) m.append(at(el('span', p.name, 'place' + (/Lake/.test(p.name) ? ' lake' : '')), p.p));
  for (const [nm, s] of [['US Hwy 2', 'US 2'], ['I- 90', 'I-90'], ['US Hwy 97', 'US 97']]) { const r = over.roads.filter(q => q[0] === nm).sort((a, b) => b[1].length - a[1].length)[0]; if (r) m.append(at(el('span', s, 'place road'), r[1][Math.floor(r[1].length * 0.42)])); }
  for (const a of over.areas) {
    const b = at(el('button', null, `mark ${a.mountain ? 'play' : ''} ${a.side || ''}`), a.p); b.type = 'button'; b.append(el('span', a.name)); b.setAttribute('aria-pressed', false);
    b.onclick = () => { if (a.mountain) { location.hash = a.mountain; return; } for (const q of m.querySelectorAll('.mark')) q.setAttribute('aria-pressed', q === b); $('area').hidden = false; $('area').replaceChildren(el('h3', a.name), el('p', about(a))); }; m.append(b);
  }
  const s = over.areas.find(a => a.id === "stevens"), box = $("scroll"); if (s) box.scrollLeft = s.p[0] * $("relief").offsetWidth - box.clientWidth * 0.55;
  $('table').replaceChildren(...data.mountains.flatMap(k => k.lines.map(id => { const r = data.runs[id], a = el('a'); a.href = `#${k.id}/${id}`; a.innerHTML = dial(r.faces, wind, 76); a.append(el('b', line(id).name), el('span', `${r.max}° at its steepest, drops ${n(r.dropFt)} ft. ${RATING[r.rating]}.`)); return a; })));
  $('later').replaceChildren(...over.areas.filter(a => !a.mountain).map(a => { const li = el('li'); li.append(el('b', a.name), about(a)); return li; }));
}
const about = a => `Off ${a.road}. ${a.at && a.at !== a.name ? `Around ${a.at}. ` : ''}Tops out near ${n(a.highFt)} ft, and ${Math.round(a.steep * 100)}% of the ground is 30° or steeper.`;

// One mountain
let gl, scene, cam, mesh, M, run, turn = { az: 0, el: 26, r: 4300, to: null }, grid, side, tex = null, light, shade = null, heights, slopeOn = false, leeOn = false, runs = {}, want = 0, base = 0, loadId = 0;
const HT = (x, y) => { const f = (x + M.half) / 10, g = (M.half - y) / 10, i = Math.min(side - 2, Math.max(0, Math.floor(f))), j = Math.min(side - 2, Math.max(0, Math.floor(g))), a = Math.min(1, Math.max(0, f - i)), b = Math.min(1, Math.max(0, g - j)), h = (u, v) => grid[v * side + u] / 10; return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
const slopeAt = (x, y, e = 12) => { const gx = (HT(x + e, y) - HT(x - e, y)) / (2 * e), gy = (HT(x, y + e) - HT(x, y - e)) / (2 * e); return { x: gx, z: -gy, slope: Math.atan(Math.hypot(gx, gy)) * 180 / Math.PI, faces: compass(Math.atan2(-gx, -gy) * 180 / Math.PI) }; };
// The mountain's own name is already in the title
const short = i => { const s = line(i).name.replace(new RegExp(`^(${M.name.split(' ').join('|')}) `), ''); return s[0].toUpperCase() + s.slice(1); };
async function mountain(id, pick) {
  wipe(); const mine = ++loadId;
  M = data.mountains.find(m => m.id === id); $('all').hidden = true; $('one').hidden = false; document.title = `${M.name}: Sidecountry`; $('mName').textContent = M.name; $('mBlurb').textContent = M.blurb; $('read').textContent = '';
  $('picks').replaceChildren(...M.lines.map(i => { const b = el('button', short(i), 'btn'); b.type = 'button'; b.dataset.run = i; b.onclick = () => choose(i); return b; }));
  run = null; choose(M.lines.includes(pick) ? pick : M.lines[0], true); if (!('ontouchstart' in window)) $('mName').scrollIntoView({ block: 'nearest' }); else scrollTo(0, 0);
  let g, img;
  try { [g, img] = await Promise.all([get(`map/${id}.u16`, 'arrayBuffer').then(b => new Uint16Array(b)), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `../data/map/${id}.jpg`; })]); } catch { if (mine === loadId) $('read').textContent = 'The mountain did not load. The runs below still work.'; return; }
  if (mine !== loadId || !M) return; grid = g; side = Math.round(Math.sqrt(grid.length));
  try { if (!gl) start(); } catch { $('read').textContent = 'No 3D here. Pick a run below.'; return; }
  scene = new THREE.Scene(); light = { all: new THREE.AmbientLight(), sun: new THREE.DirectionalLight() }; scene.add(light.all, light.sun);
  let lo = 1e9; for (const v of grid) lo = Math.min(lo, v); base = lo / 10;
  const geo = new THREE.PlaneGeometry(M.half * 2, M.half * 2, side - 1, side - 1); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, grid[i] / 10 - base); geo.computeVertexNormals(); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  heights = Float32Array.from(grid, v => v / 10); tex = img; mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: canvasTex(), vertexColors: true, roughness: 0.84, metalness: 0.02 })); scene.add(mesh); shine(); scene.add(skirt());
  for (const i of M.lines) {
    const c = new THREE.CatmullRomCurve3(data.runs[i].path.map(([x, y]) => new THREE.Vector3(x, HT(x, y) - base + 9, -y))), k = c.points.length * 3;
    const a = new THREE.Mesh(new THREE.TubeGeometry(c, k, 15, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })), b = new THREE.Mesh(new THREE.TubeGeometry(c, k, 9, 6), new THREE.MeshBasicMaterial({ color: '#14202e' })); b.position.y = 9; scene.add(a, b);
    const t = el('button', short(i)); t.type = 'button'; t.onclick = () => choose(i); $('tags').append(t); runs[i] = { a, b, c, tag: t };
  }
  choose(run, true); turn.az = turn.to ?? turn.az; size(); $('stage').dataset.ready = id;
}
// Free the last mountain's memory. Phones have little of it
function wipe() {
  loadId++; if (want) { cancelAnimationFrame(want); want = 0; }
  if (scene) scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
  scene = mesh = heights = grid = tex = shade = null; runs = {}; turn.to = null; $('tags').replaceChildren(); delete $('stage').dataset.ready; gl?.clear();
}
// The photo-like snow, with exposed Cascade granite cliffs, slope color, and the loaded side laid over it
function canvasTex() {
  const c = document.createElement('canvas'), S = c.width = c.height = 1280, g = c.getContext('2d'); g.drawImage(tex, 0, 0, S, S);
  const layer = (paint, hatch) => {
    const q = document.createElement('canvas'); q.width = q.height = side; const w = q.getContext('2d'), d = w.createImageData(side, side); for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) { const v = paint(lie(heights, side, 10, i, j), i, j); if (v) d.data.set(v, (j * side + i) * 4); }
    w.putImageData(d, 0, 0); if (!hatch) { g.drawImage(q, 0, 0, S, S); return; }
    const big = document.createElement('canvas'), b = big.getContext('2d'); big.width = big.height = S; for (const [color, wide] of [['#ffffffb0', 9], ['#14202e', 4.5]]) { b.strokeStyle = color; b.lineWidth = wide; b.beginPath(); for (let k = -S; k < S; k += 17) { b.moveTo(k, S); b.lineTo(k + S, 0); } b.stroke(); }
    b.globalCompositeOperation = 'destination-in'; b.drawImage(q, 0, 0, S, S); g.drawImage(big, 0, 0);
  };
  // Exposed dark Cascade granite rock faces on steep cliff bands (>43 deg) so rock walls pop off the white snowpack
  layer(({ slope: s, gx, gz }, i, j) => {
    if (s < 43) return null;
    const h = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1;
    const f = Math.min(1, (s - 43) / 13), shade = Math.max(0, Math.min(1, 0.52 + 0.42 * (-gx * 0.55 + gz * 0.45) / Math.hypot(1, gx, gz)));
    const baseR = 54 + 48 * shade + (h - 0.5) * 26;
    return [baseR, baseR + 5, baseR + 14, Math.round(f * 218)];
  });
  if (slopeOn) layer(({ slope: s }) => (s < 27 ? null : [...BAND[s < 30 ? 0 : s < 35 ? 1 : s < 45 ? 2 : 3], 172])); if (leeOn) layer(q => (leeward(q, wind) ? [0, 0, 0, 255] : null), true);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function repaint() { if (!mesh || !scene) return; mesh.material.map.dispose(); mesh.material.map = canvasTex(); draw(); }
// Light the mountain for the day and hour. An ordinary morning is drawn at 10. Without a day it gets a plain bright light, and clouds take the shadows away
function shine() {
  const s = today && sun(day, hour || 10), c = mesh.geometry.attributes.color; let low = 0, clear = 0;
  if (!s) { light.all.color.set('#b9d0f2'); light.all.intensity = 1.45; light.sun.color.set('#fff4df'); light.sun.intensity = 2.75; light.sun.position.set(-3, 2.6, 1.6); }
  else {
    low = Math.min(1, Math.max(0, (16 - s.high) / 11)) * (hour > 14 ? 1 : 0.25); clear = Math.min(1, Math.max(0, (0.95 - sky.cloud) / 0.6)); const a = s.bearing * Math.PI / 180, up = Math.max(s.high, 12) * Math.PI / 180;
    light.all.color.set('#b9d0f2'); light.all.intensity = 1.55 + (1 - clear) * 1.1; light.sun.color.set('#fff4df').lerp(new THREE.Color('#ff9a64'), low); light.sun.intensity = 1.05 + clear * 3.1; light.sun.position.set(Math.sin(a) * Math.cos(up), Math.sin(up), -Math.cos(a) * Math.cos(up));
  }
  shade = clear ? sunlit(heights, side, 10, s.bearing, s.high) : null; for (let i = 0; i < c.count; i++) { const k = shade ? 1 - (1 - shade[i]) * clear : 1; c.setXYZ(i, 0.48 + 0.52 * k, 0.56 + 0.44 * k, 0.78 + 0.22 * k); } c.needsUpdate = true;
  $('stage').dataset.sky = !s ? '' : hour > 14 ? 'dusk' : sky.cloud > 0.7 ? 'grey' : ''; $('sunSay').textContent = !s ? 'Open this map from a day in the game to see its sun and wind.' : clear < 0.3 ? 'Cloud in the forecast, so no sun or shadows to read.' : `Sun from the ${compass(s.bearing)}, ${Math.round(s.high)}° up at ${clock(Math.round((hour || 10) * 4) / 4)}.`; draw();
}
const shadeAt = (x, z) => { if (!shade) return 1; const i = Math.min(side - 1, Math.max(0, Math.round((x + M.half) / 10))), j = Math.min(side - 1, Math.max(0, Math.round((z + M.half) / 10))); return shade[j * side + i] ?? 1; };
// Cut the mountain out like a block of cake
function skirt() {
  const v = [], ix = [], H = M.half, ring = []; for (let i = 0; i < side; i++) ring.push([i, 0]); for (let j = 1; j < side; j++) ring.push([side - 1, j]); for (let i = side - 2; i >= 0; i--) ring.push([i, side - 1]); for (let j = side - 2; j >= 0; j--) ring.push([0, j]);
  ring.forEach(([i, j], k) => { const x = i * 10 - H, z = j * 10 - H; v.push(x, grid[j * side + i] / 10 - base, z, x, -90, z); if (k) { const a = (k - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#6f87ad', side: THREE.DoubleSide }));
}
function start() {
  gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true }); gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02; cam = new THREE.PerspectiveCamera(38, 1, 50, 20000);
  const c = $('gl'), P = new Map(); let moved = 0, gap = 0;
  c.addEventListener('pointerdown', e => { try { c.setPointerCapture(e.pointerId); } catch {} P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) moved = 0; turn.to = null; gap = 0; });
  c.addEventListener('pointermove', e => {
    const a = P.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; P.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.hypot(dx, dy);
    if (P.size === 2) { const [u, v] = [...P.values()], d = Math.hypot(u[0] - v[0], u[1] - v[1]); if (gap > 0 && d > 0) turn.r = Math.min(7000, Math.max(1500, turn.r * gap / d)); gap = d; } else { turn.az = turn.az - dx * 0.35; turn.el = Math.min(80, Math.max(10, turn.el + dy * 0.25)); } draw();
  });
  const up = e => { if (P.delete(e.pointerId) && e.type === 'pointerup' && moved < 8 && !P.size) tap(e); if (P.size < 2) gap = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('lostpointercapture', up);
  c.addEventListener('wheel', e => { e.preventDefault(); turn.r = Math.min(7000, Math.max(1500, turn.r * (1 + e.deltaY * 0.001))); draw(); }, { passive: false });
  c.addEventListener('keydown', e => {
    if (!scene || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === 'ArrowLeft') turn.az += 12; else if (k === 'ArrowRight') turn.az -= 12;
    else if (k === 'ArrowUp') turn.el = Math.min(80, turn.el + 8); else if (k === 'ArrowDown') turn.el = Math.max(10, turn.el - 8);
    else if (k === '+' || k === '=') turn.r = Math.max(1500, turn.r * 0.85); else if (k === '-' || k === '_') turn.r = Math.min(7000, turn.r / 0.85);
    else return;
    turn.to = null; e.preventDefault(); draw();
  });
  new ResizeObserver(size).observe($('stage'));
}
const project = v => { const q = v.clone().project(cam), b = $('stage'); return [(q.x + 1) / 2 * b.clientWidth, (1 - q.y) / 2 * b.clientHeight]; };
function tap(e) {
  if (!scene || !mesh || !M) return;
  const b = $('stage').getBoundingClientRect(); if (!b.width || !b.height) return;
  const x = e.clientX - b.left, y = e.clientY - b.top; let best = 26, hit = null;
  for (const i of M.lines) { const u = runs[i]; if (!u || u.tag.classList.contains('behind')) continue; for (const p of u.c.getPoints(40)) { const q = project(p), d = Math.hypot(q[0] - x, q[1] - y); if (d < best) { best = d; hit = i; } } }
  if (hit) { choose(hit); return; }
  const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / b.width * 2 - 1, 1 - y / b.height * 2), cam); const q = r.intersectObject(mesh)[0]; if (!q) return;
  const g = slopeAt(q.point.x, -q.point.z), thaw = times.corn && new Thaw(today, sky, 180, hour), sunny = thaw ? thaw.sunHours(g) : 0, dark = shade && shadeAt(q.point.x, q.point.z) < 0.5;
  $('read').textContent = `${Math.round(g.slope)}°, facing ${g.faces}, ${n((q.point.y + base) * 3.2808)} ft${today && leeward(g, wind) ? ', loaded side' : ''}${thaw ? `, ${sunny.toFixed(1).replace('.0', '')} h of sun so far` : ''}${dark ? ', in shade' : ''}`;
}
function size() { const b = $('stage'); if (!gl || !scene || !b.clientWidth || !b.clientHeight) return; gl.setSize(b.clientWidth, b.clientHeight, false); cam.aspect = b.clientWidth / b.clientHeight; cam.fov = cam.aspect < 1 ? 46 : 34; cam.updateProjectionMatrix(); draw(); }
function draw() { if (!want && scene && gl) want = requestAnimationFrame(frame); }
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame() {
  want = 0; if (!scene || !M) return;
  if (turn.to != null) { const d = ((turn.to - turn.az + 540) % 360) - 180; if (Math.abs(d) < 0.4 || still) { turn.az = turn.to; turn.to = null; } else { turn.az += d * 0.14; draw(); } }
  const a = turn.az * Math.PI / 180, e = turn.el * Math.PI / 180, y = 420; cam.position.set(Math.sin(a) * Math.cos(e) * turn.r, y + Math.sin(e) * turn.r, -Math.cos(a) * Math.cos(e) * turn.r);
  cam.position.y = Math.max(cam.position.y, 250); cam.lookAt(0, y, 0); cam.updateMatrixWorld(); gl.render(scene, cam);
  const W = $('stage').clientWidth, used = [];
  for (const i of M.lines) { const r = runs[i]; if (!r) continue; const t = r.tag, l = line(i), off = Math.abs(((l.azimuth - turn.az + 540) % 360) - 180), p = project(r.c.points[0]); t.classList.toggle('behind', off > 105 && turn.el < 55); if (t.classList.contains('behind')) continue; const w = t.offsetWidth, x = Math.max(6, Math.min(W - w - 6, p[0] - w / 2)); let y = Math.max(6, p[1] - 52); for (const u of used) if (Math.abs(u[1] - y) < 44 && x < u[0] + u[2] + 4 && u[0] < x + w + 4) y = u[1] - 44 > 4 ? u[1] - 44 : u[1] + 44; used.push([x, y, w]); t.style.transform = `translate(${x}px,${y}px)`; }
}
// Compact pitch & elevation profile for the selected run, sampled directly from the loaded DEM
function runProfile(id) {
  if (!grid || !M || !data.runs[id]?.path?.length) return null;
  const pts = data.runs[id].path, c = el('canvas', null, 'runProf'), w = 320, h = 58, d = Math.min(devicePixelRatio || 1, 2);
  c.width = w * d; c.height = h * d; c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d'); g.scale(d, d);
  const S = []; for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i], ht = HT(x, y), sl = slopeAt(x, y).slope; S.push({ ht, sl }); }
  const hi = Math.max(...S.map(s => s.ht)), lo = Math.min(...S.map(s => s.ht)), bw = w / S.length, py = v => 8 + (hi - v) / Math.max(1, hi - lo) * (h - 14);
  const cols = alt ? BANDS.alt : BANDS.stock;
  S.forEach((s, i) => {
    const b = s.sl < 27 ? 0 : s.sl < 30 ? 1 : s.sl < 35 ? 2 : s.sl < 45 ? 3 : 4;
    g.fillStyle = cols[b] || '#b9cae6';
    g.fillRect(i * bw, py(s.ht), bw + 0.8, h - py(s.ht));
  });
  g.beginPath(); S.forEach((s, i) => g[i ? 'lineTo' : 'moveTo']((i + 0.5) * bw, py(s.ht))); g.strokeStyle = '#14202e'; g.lineWidth = 1.8; g.stroke();
  return c;
}
function choose(id, quiet) {
  run = id; const r = data.runs[id], l = line(id); for (const b of $('picks').children) b.setAttribute('aria-pressed', b.dataset.run === id);
  for (const i in runs) { const on = i === id; runs[i].b.material.color.set(on ? '#f4c430' : i === other && other !== id ? '#d8432a' : '#14202e'); runs[i].a.material.color.set(on ? '#14202e' : '#ffffff'); runs[i].tag.setAttribute('aria-pressed', on); }
  turn.to = l.azimuth; $('read').textContent = ''; draw(); if (!quiet) history.replaceState(null, '', `#${M.id}/${id}`);
  const box = $('run'), top = el('div', null, 'top'), words = el('div'), dl = el('dl'); top.innerHTML = dial(r.faces, wind, 108); words.append(el('h3', l.name), el('p', l.note)); top.append(words);
  for (const [a, b] of [['Steepest', `${r.max}°`], ['Average', `${r.avg}°`], ['Drop', `${n(r.dropFt)} ft`], ['Top', `${n(r.topFt)} ft`], ['Terrain', RATING[r.rating]], ['Open snow', `${Math.round(r.open * 100)}%`]]) { const d = el('div'); d.append(el('dt', a), el('dd', b)); dl.append(d); }
  const go = el('a', 'Plan this run', 'btn main'); go.href = play(id); const prof = runProfile(id); const parts = [top, ...(prof ? [prof] : []), dl]; if (today) { const w = weighText(today.danger, r, wind), p = el('div', null, 'fit'); p.innerHTML = lump(w.mood, 92); p.append(el('p', w.text)); p.dataset.fit = w.fit; parts.push(p); }
  parts.push(el('p', `Faces ${facing(r.faces)}. Starts from ${l.car}.${today ? ' On the dial, the yellow rim is the loaded side and red is where this run crosses it.' : ''}`), go); parts[parts.length - 2].style.marginBottom = '16px'; box.replaceChildren(...parts); compare();
}
// Two runs next to each other, from any mountains, on the same day and hour
let other = '';
function compare() {
  if (other === run) other = ''; const s = $('other'); s.replaceChildren(new Option('Choose a run', ''), ...data.mountains.map(m => { const g = el('optgroup'); g.label = m.name; g.append(...m.lines.filter(i => i !== run).map(i => new Option(line(i).name, i))); return g; })); s.value = other; $('versusName').textContent = line(run).name;
  const box = $('versusBox'); if (!other) { box.replaceChildren(); return; }
  const pair = [run, other].map(i => ({ ...data.runs[i], name: line(i).name, walk: line(i).walk })), clear = today && sky.cloud <= 0.5 && !sky.fall, thaw = clear ? new Thaw(today, sky, 180, hour || 10) : null, t = el('table'), head = el('tr'), foot = el('tr'), body = el('tbody'); head.append(el('td')); foot.append(el('td'));
  pair.forEach((p, k) => { const h = el('th'), d = el('div'), go = el('a', 'Plan it', 'btn'); h.scope = 'col'; h.className = k ? 'two' : 'one'; d.innerHTML = dial(p.faces, wind, 84); h.append(d, p.name); head.append(h); go.href = play([run, other][k]); go.setAttribute('aria-label', `Plan ${p.name}`); const c = el('td'); c.append(go); foot.append(c); });
  for (const r of versus(...pair, { day: today, thaw, corn: times.corn })) { const tr = el('tr'), h = el('th', r.name); h.scope = 'row'; tr.append(h, ...r.said.map((v, k) => { const d = el('td', v); if (r.calm === k) { d.className = 'calm'; d.append(el('span', ' (calmer)', 'sr')); } return d; })); body.append(tr); }
  const h = el('thead'), f = el('tfoot'); h.append(head); f.append(foot); t.append(h, body, f); box.replaceChildren(el('p', versusText(...pair, today), 'sum'), t, el('p', `Green is the calmer side of a row, not a green light.${thaw ? ` Sun is counted to ${clock(Math.round((hour || 10) * 4) / 4)}, ridges not included.` : ''}`, 'fine'));
}
$('slope').onclick = () => { slopeOn = !slopeOn; $('slope').setAttribute('aria-pressed', slopeOn); $('key').hidden = !slopeOn; repaint(); };
$('lee').hidden = !today; $('lee').onclick = () => { leeOn = !leeOn; $('lee').setAttribute('aria-pressed', leeOn); $('leeKey').hidden = !leeOn; repaint(); }; if (today) $('leeKey').textContent = `30° to 50°, facing away from the ${compass(wind)} wind. Trees are not counted.`;
$('other').onchange = e => { other = e.target.value; if (run) choose(run, true); };
$('when').hidden = !times.list.length; $('hour').replaceChildren(...times.list.map(([v, t]) => new Option(t, v))); $('hour').value = hour;
$('hour').onchange = e => { hour = +e.target.value; history.replaceState(null, '', `?${at()}${location.hash}`); relink(); if (run) choose(run, true); $('read').textContent = ''; if (scene) shine(); };
function route() { document.querySelector('[data-bug]').href = bugLink(`Map page ${location.hash}`); const [m, r] = location.hash.slice(1).split('/'); if (data.mountains.some(q => q.id === m)) mountain(m, r); else { M = null; run = null; wipe(); $('one').hidden = true; $('all').hidden = false; document.title = 'Pick a run: Sidecountry'; } }
overview(); addEventListener('hashchange', route); route(); document.body.dataset.ready = 1;
