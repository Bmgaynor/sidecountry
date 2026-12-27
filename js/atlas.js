// The map page: Stevens to Snoqualmie from above, then one mountain in 3D to pick a run from.
import * as THREE from '../vendor/three.min.js';
import { COMPASS, compass, parseForecast, read } from './days.js';
import { bugLink } from './version.js';
import { lump } from './lump.js';
import { dial, facing, RATING, weighText } from './runs.js';
const $ = id => document.getElementById(id), n = v => Math.round(v).toLocaleString('en-US'), el = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
const get = async (u, k = 'json') => { const r = await fetch('../data/' + u); if (!r.ok) throw new Error(u); return r[k](); };
const day = /^\d{4}-\d\d-\d\d$/.test(new URLSearchParams(location.search).get('day') || '') ? new URLSearchParams(location.search).get('day') : '';
const [data, over, lines] = await Promise.all([get('map/runs.json'), get('map/overview.json'), get('lines.json')]); const line = id => lines.find(l => l.id === id);
let today = null;
if (day) try {
  const [s, w, o] = await Promise.all([get('snotel-791.json'), get('nws-stevens.json').catch(() => ({ days: {} })), get('obs-stevens.json').catch(() => ({ days: {} }))]); let mine = 0; try { mine = +localStorage.getItem('sidecountry.rating.' + day) || 0; } catch { /* private mode */ }
  today = read(s.days, day, mine, w.days[day], o.days[day]); $('day').hidden = false; $('day').textContent = `Planning ${new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(day + 'T00:00:00Z'))}: ${today.danger.name}, wind from the ${compass(today.windFrom)}`;
} catch { today = null; }
const wind = today ? today.windFrom : null, play = id => `../index.html?line=${id}${day ? `&day=${day}` : ''}`; for (const a of document.querySelectorAll('.nav a[href="../index.html"]')) a.href = `../index.html${day ? `?day=${day}` : ''}`;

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
  $('table').replaceChildren(...data.mountains.flatMap(k => k.lines.map(id => { const r = data.runs[id], a = el('a'); a.href = `#${k.id}/${id}`; a.innerHTML = dial(r.faces, wind, 66); a.append(el('b', line(id).name), el('span', `${r.max}° at its steepest, drops ${n(r.dropFt)} ft. ${RATING[r.rating]}.`)); return a; })));
  $('later').replaceChildren(...over.areas.filter(a => !a.mountain).map(a => { const li = el('li'); li.append(el('b', a.name), about(a)); return li; }));
}
const about = a => `Off ${a.road}. ${a.at && a.at !== a.name ? `Around ${a.at}. ` : ''}Tops out near ${n(a.highFt)} ft, and ${Math.round(a.steep * 100)}% of the ground is 30° or steeper.`;

// One mountain
let gl, scene, cam, mesh, M, run, turn = { az: 0, el: 26, r: 4300, to: null }, grid, side, tex = {}, slopeOn = false, runs = {}, want = 0, base = 0;
const HT = (x, y) => { const f = (x + M.half) / 10, g = (M.half - y) / 10, i = Math.min(side - 2, Math.max(0, Math.floor(f))), j = Math.min(side - 2, Math.max(0, Math.floor(g))), a = Math.min(1, Math.max(0, f - i)), b = Math.min(1, Math.max(0, g - j)), h = (u, v) => grid[v * side + u] / 10; return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
const slopeAt = (x, y, e = 12) => { const gx = (HT(x + e, y) - HT(x - e, y)) / (2 * e), gy = (HT(x, y + e) - HT(x, y - e)) / (2 * e); return [Math.atan(Math.hypot(gx, gy)) * 180 / Math.PI, compass(Math.atan2(-gx, -gy) * 180 / Math.PI)]; };
async function mountain(id, pick) {
  M = data.mountains.find(m => m.id === id); $('all').hidden = true; $('one').hidden = false; document.title = `${M.name}: Sidecountry`; $('mName').textContent = M.name; $('mBlurb').textContent = M.blurb; $('read').textContent = '';
  $('picks').replaceChildren(...M.lines.map(i => { const b = el('button', line(i).name, 'btn'); b.type = 'button'; b.dataset.run = i; b.onclick = () => choose(i); return b; })); $('tags').replaceChildren();
  runs = {}; run = null; choose(M.lines.includes(pick) ? pick : M.lines[0], true); if (!('ontouchstart' in window)) $('mName').scrollIntoView({ block: 'nearest' }); else scrollTo(0, 0);
  const mine = M; let img;
  try { [grid, img] = await Promise.all([get(`map/${id}.u16`, 'arrayBuffer').then(b => new Uint16Array(b)), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `../data/map/${id}.jpg`; })]); } catch { $('read').textContent = 'The mountain did not load. The runs below still work.'; return; }
  if (M !== mine) return; side = Math.round(Math.sqrt(grid.length));
  try { if (!gl) start(); } catch { $('read').textContent = 'No 3D here. Pick a run below.'; return; }
  scene = new THREE.Scene(); scene.add(new THREE.AmbientLight('#c4d4f0', 1.5)); const sun = new THREE.DirectionalLight('#fff3dd', 2.6); sun.position.set(-3, 2.6, 1.6); scene.add(sun);
  let lo = 1e9; for (const v of grid) lo = Math.min(lo, v); base = lo / 10;
  const geo = new THREE.PlaneGeometry(M.half * 2, M.half * 2, side - 1, side - 1); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, grid[i] / 10 - base); geo.computeVertexNormals();
  tex = { snow: canvasTex(img, false), slope: null, img }; mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: slopeOn ? tex.slope = canvasTex(img, true) : tex.snow })); scene.add(mesh); scene.add(skirt());
  for (const i of M.lines) {
    const c = new THREE.CatmullRomCurve3(data.runs[i].path.map(([x, y]) => new THREE.Vector3(x, HT(x, y) - base + 9, -y))), k = c.points.length * 3;
    const a = new THREE.Mesh(new THREE.TubeGeometry(c, k, 15, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })), b = new THREE.Mesh(new THREE.TubeGeometry(c, k, 9, 6), new THREE.MeshBasicMaterial({ color: '#14202e' })); b.position.y = 9; scene.add(a, b);
    const t = el('button', line(i).name.replace(new RegExp(`^(${M.name.split(' ').join('|')}) `), '')); t.textContent = t.textContent[0].toUpperCase() + t.textContent.slice(1); t.type = 'button'; t.onclick = () => choose(i); $('tags').append(t); runs[i] = { a, b, c, tag: t };
  }
  choose(run, true); turn.az = turn.to ?? turn.az; size(); $('stage').dataset.ready = id;
}
function canvasTex(img, slope) {
  const c = document.createElement('canvas'), S = c.width = c.height = 1280, g = c.getContext('2d'); g.drawImage(img, 0, 0, S, S);
  if (slope) {
    const q = document.createElement('canvas'); q.width = q.height = side; const w = q.getContext('2d'), d = w.createImageData(side, side), h = (i, j) => grid[Math.min(side - 1, Math.max(0, j)) * side + Math.min(side - 1, Math.max(0, i))] / 10, C = [[250, 219, 64], [245, 140, 33], [219, 41, 36], [92, 41, 107]];
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) { const s = Math.atan(Math.hypot(h(i + 1, j) - h(i - 1, j), h(i, j + 1) - h(i, j - 1)) / 20) * 180 / Math.PI, k = s < 27 ? -1 : s < 30 ? 0 : s < 35 ? 1 : s < 45 ? 2 : 3; if (k >= 0) d.data.set([...C[k], 165], (j * side + i) * 4); }
    w.putImageData(d, 0, 0); g.drawImage(q, 0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Cut the mountain out like a block of cake
function skirt() {
  const v = [], ix = [], H = M.half, ring = []; for (let i = 0; i < side; i++) ring.push([i, 0]); for (let j = 1; j < side; j++) ring.push([side - 1, j]); for (let i = side - 2; i >= 0; i--) ring.push([i, side - 1]); for (let j = side - 2; j >= 0; j--) ring.push([0, j]);
  ring.forEach(([i, j], k) => { const x = i * 10 - H, z = j * 10 - H; v.push(x, grid[j * side + i] / 10 - base, z, x, -90, z); if (k) { const a = (k - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#6f87ad', side: THREE.DoubleSide }));
}
function start() {
  gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true }); gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); cam = new THREE.PerspectiveCamera(38, 1, 50, 20000);
  const c = $('gl'), P = new Map(); let moved = 0, gap = 0;
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) moved = 0; turn.to = null; gap = 0; });
  c.addEventListener('pointermove', e => {
    const a = P.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; P.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.hypot(dx, dy);
    if (P.size === 2) { const [u, v] = [...P.values()], d = Math.hypot(u[0] - v[0], u[1] - v[1]); if (gap) turn.r = Math.min(7000, Math.max(1500, turn.r * gap / d)); gap = d; } else { turn.az = turn.az - dx * 0.35; turn.el = Math.min(80, Math.max(10, turn.el + dy * 0.25)); } draw();
  });
  const up = e => { if (P.delete(e.pointerId) && e.type === 'pointerup' && moved < 8 && !P.size) tap(e); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); turn.r = Math.min(7000, Math.max(1500, turn.r * (1 + e.deltaY * 0.001))); draw(); }, { passive: false }); new ResizeObserver(size).observe($('stage'));
}
const project = v => { const q = v.clone().project(cam), b = $('stage'); return [(q.x + 1) / 2 * b.clientWidth, (1 - q.y) / 2 * b.clientHeight]; };
function tap(e) {
  const b = $('stage').getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = 26, hit = null;
  for (const i of M.lines) if (!runs[i].tag.classList.contains('behind')) for (const p of runs[i].c.getPoints(40)) { const q = project(p), d = Math.hypot(q[0] - x, q[1] - y); if (d < best) { best = d; hit = i; } }
  if (hit) { choose(hit); return; }
  const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / b.width * 2 - 1, 1 - y / b.height * 2), cam); const q = r.intersectObject(mesh)[0]; if (!q) return;
  const [s, f] = slopeAt(q.point.x, -q.point.z); $('read').textContent = `${Math.round(s)}°, facing ${f}, ${n((q.point.y + base) * 3.2808)} ft`;
}
function size() { const b = $('stage'); if (!gl || !scene || !b.clientWidth) return; gl.setSize(b.clientWidth, b.clientHeight, false); cam.aspect = b.clientWidth / b.clientHeight; cam.fov = cam.aspect < 1 ? 46 : 34; cam.updateProjectionMatrix(); draw(); }
function draw() { if (!want && scene && gl) want = requestAnimationFrame(frame); }
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame() {
  want = 0; if (turn.to != null) { const d = ((turn.to - turn.az + 540) % 360) - 180; if (Math.abs(d) < 0.4 || still) { turn.az = turn.to; turn.to = null; } else { turn.az += d * 0.14; draw(); } }
  const a = turn.az * Math.PI / 180, e = turn.el * Math.PI / 180, y = 420; cam.position.set(Math.sin(a) * Math.cos(e) * turn.r, y + Math.sin(e) * turn.r, -Math.cos(a) * Math.cos(e) * turn.r);
  cam.position.y = Math.max(cam.position.y, 250); cam.lookAt(0, y, 0); cam.updateMatrixWorld(); gl.render(scene, cam);
  const W = $('stage').clientWidth, used = [];
  for (const i of M.lines) { const r = runs[i], t = r.tag, l = line(i), off = Math.abs(((l.azimuth - turn.az + 540) % 360) - 180), p = project(r.c.points[0]); t.classList.toggle('behind', off > 105 && turn.el < 55); if (t.classList.contains('behind')) continue; const w = t.offsetWidth, x = Math.max(6, Math.min(W - w - 6, p[0] - w / 2)); let y = Math.max(6, p[1] - 52); for (const u of used) if (Math.abs(u[1] - y) < 44 && x < u[0] + u[2] + 4 && u[0] < x + w + 4) y = u[1] - 44 > 4 ? u[1] - 44 : u[1] + 44; used.push([x, y, w]); t.style.transform = `translate(${x}px,${y}px)`; }
}
function choose(id, quiet) {
  run = id; const r = data.runs[id], l = line(id); for (const b of $('picks').children) b.setAttribute('aria-pressed', b.dataset.run === id);
  for (const i in runs) { const on = i === id; runs[i].b.material.color.set(on ? '#f4c430' : '#14202e'); runs[i].a.material.color.set(on ? '#14202e' : '#ffffff'); runs[i].tag.setAttribute('aria-pressed', on); }
  turn.to = l.azimuth; $('read').textContent = ''; draw(); if (!quiet) history.replaceState(null, '', `#${M.id}/${id}`);
  const box = $('run'), top = el('div', null, 'top'), words = el('div'), dl = el('dl'); top.innerHTML = dial(r.faces, wind, 108); words.append(el('h3', l.name), el('p', l.note)); top.append(words);
  for (const [a, b] of [['Steepest', `${r.max}°`], ['Average', `${r.avg}°`], ['Drop', `${n(r.dropFt)} ft`], ['Top', `${n(r.topFt)} ft`], ['Terrain', RATING[r.rating]], ['Open snow', `${Math.round(r.open * 100)}%`]]) { const d = el('div'); d.append(el('dt', a), el('dd', b)); dl.append(d); }
  const go = el('a', 'Plan this run', 'btn main'); go.href = play(id); const parts = [top, dl]; if (today) { const w = weighText(today.danger, r, wind), p = el('div', null, 'fit'); p.innerHTML = lump(w.mood, 92); p.append(el('p', w.text)); p.dataset.fit = w.fit; parts.push(p); }
  parts.push(el('p', `Faces ${facing(r.faces)}. Starts from ${l.car}.${today ? ' On the dial, the yellow rim is the loaded side and red is where this run crosses it.' : ''}`), go); parts[parts.length - 2].style.marginBottom = '16px'; box.replaceChildren(...parts);
}
$('slope').onclick = () => { slopeOn = !slopeOn; $('slope').setAttribute('aria-pressed', slopeOn); $('key').hidden = !slopeOn; if (mesh) { if (slopeOn && !tex.slope) tex.slope = canvasTex(tex.img, true); mesh.material.map = slopeOn ? tex.slope : tex.snow; draw(); } };
function route() { document.querySelector('[data-bug]').href = bugLink(`Map page ${location.hash}`); const [m, r] = location.hash.slice(1).split('/'); if (data.mountains.some(q => q.id === m)) mountain(m, r); else { M = null; scene = null; $('one').hidden = true; $('all').hidden = false; document.title = 'Pick a run: Sidecountry'; } }
overview(); addEventListener('hashchange', route); route(); document.body.dataset.ready = 1;
