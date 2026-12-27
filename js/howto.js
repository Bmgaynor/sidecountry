// The how-to page's toys. Facts here follow Avalanche Canada and CAIC public pages; keep them simple and keep the class links.
import { lump } from './lump.js';
import { bugLink } from './version.js';
const $ = id => document.getElementById(id), INK = '#14202e', hop = e => { const s = e.querySelector('svg'); s?.classList.remove('hop'); void s?.getBoundingClientRect(); s?.classList.add('hop'); };
for (const e of document.querySelectorAll('[data-lump]')) e.innerHTML = lump(e.dataset.lump, +e.dataset.size); for (const a of document.querySelectorAll('[data-bug]')) a.href = bugLink('How to play page');
const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-44 17-12H-17zM0-28 21 6H-21z" fill="#2f6b5c" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g>`;
const kid = (x, y, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"><path d="M-30-3h56q7 0 9-7" fill="none" stroke="#d8432a" stroke-width="7"/><path d="M-10-26-2-16-6-6M4-26 10-16 6-6" fill="none" stroke="#2f62c9" stroke-width="9"/><rect x="-14" y="-54" width="26" height="30" rx="7" fill="#f07a1c"/><rect x="-24" y="-52" width="12" height="24" rx="4" fill="#1f7f8a"/><circle cx="0" cy="-66" r="13" fill="#f5f1e6"/><path d="M1-68h12" stroke-width="8"/></g>`;
const flake = '<g fill="#fff">' + [[40, 40], [120, 24], [210, 60], [300, 30], [380, 74], [440, 28], [80, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`).join('') + '</g>';

// 1. Steepness
const pos = d => (d - 10) / 50 * 100; $('deg').style.setProperty('--bands', `linear-gradient(90deg,#fff ${pos(25)}%,#fadb40 ${pos(25)}% ${pos(30)}%,#f58c21 ${pos(30)}% ${pos(35)}%,#db2924 ${pos(35)}% ${pos(45)}%,#5c296b ${pos(45)}%)`);
function angle() {
  const d = +$('deg').value, a = d * Math.PI / 180, x0 = 30, y1 = 306, w = Math.min(420, 262 / Math.tan(a)), h = w * Math.tan(a), col = d < 25 ? '#fff' : d < 30 ? '#fadb40' : d < 35 ? '#f58c21' : d < 45 ? '#db2924' : '#5c296b', t = 0.42, kx = x0 + w * t, ky = y1 - h * (1 - t);
  $('hill').innerHTML = `<svg viewBox="0 0 480 340"><rect width="480" height="340" fill="#8fb4ee"/>${flake}<path d="M0 ${y1 - h}H${x0}L${x0 + w} ${y1}H480V340H0z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M${x0 + 4} ${y1 - h + 2}L${x0 + w} ${y1 - 1}" stroke="${col === '#fff' ? '#cfdff7' : col}" stroke-width="13"/>${kid(kx, ky - 8, d)}<text x="${Math.min(452, x0 + w + 6)}" y="${y1 - 22}" text-anchor="end" font-family="Bagel Fat One" font-size="50" fill="${INK}" stroke="#fff" stroke-width="9" paint-order="stroke">${d}°</text></svg>`;
  $('degSay').textContent = d < 25 ? 'Mellow. Rarely steep enough to slide by itself, but check what is above you.' : d < 30 ? 'Getting interesting. Slides are less common here, and they do happen.' : d < 35 ? 'Slide angle starts here. The map turns orange for a reason.' : d < 45 ? 'Prime avalanche angle, and also the most fun to ski. That is the whole problem.' : d < 55 ? 'Very steep. Snow slides off often, in smaller slabs. Falling gets serious too.' : 'Cliff country. New snow mostly sluffs off before it can build a slab.';
}
$('deg').oninput = angle; angle();

// 2. Wind
let west = true;
function wind() {
  const pile = west ? 'M240 84q52-10 92 66l52 74-30 8-52-72q-26-44-62-76z' : 'M240 84q-52-10-92 66l-52 74 30 8 52-72q26-44 62-76z', dir = west ? 1 : -1, ar = y => `<path d="M${west ? 24 : 456} ${y}h${dir * 92}m${dir * -20}-15 ${dir * 20} 15 ${dir * -20} 15" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
  $('ridge').innerHTML = `<svg viewBox="0 0 480 340"><rect width="480" height="340" fill="#2f5fc4"/><path d="M0 340V300L150 176 240 84l90 92 150 124v40z" fill="#6f93d6" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M0 300 150 176 240 84l90 92 150 124" fill="none" stroke="#fff" stroke-width="7"/><path d="${pile}" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${ar(48)}${ar(92)}${tree(66, 268, 0.8)}${tree(416, 268, 0.8)}<g font-family="Bagel Fat One" font-size="23" fill="${INK}" stroke="#fff" stroke-width="6" paint-order="stroke" text-anchor="middle"><text x="${west ? 384 : 96}" y="160">Loaded</text><text x="${west ? 96 : 384}" y="190">Scoured</text><text x="54" y="328">West</text><text x="430" y="328">East</text></g></svg>`;
  $('windSay').textContent = west ? 'West wind today. The snow lands on the east side, so look west for safer snow.' : 'East wind today. Now the west side is loaded. Same mountain, different answer.';
}
$('flip').onclick = () => { west = !west; wind(); }; wind();

// 3. Signs
const SIGN = { Whumpf: ['A deep whumpf means a weak layer just collapsed under you. The slope told you no. Get off anything steep.', 'wow'], Cracks: ['Cracks shooting out from your skis mean the slab wants to break. Back away from steep slopes.', 'nope'], 'Fresh slides': ['If a slope slid today, slopes that face the same way at the same angle can too.', 'side'], 'Lots of new snow': ['A big dump or fresh wind loading adds weight faster than the snow can settle.', 'wow'], 'Fast warming': ['Sudden warmth or rain weakens the snow quickly. Morning plans go stale by lunch.', 'side'] };
const chips = document.querySelector('.chips'); const sign = k => { for (const b of chips.children) b.setAttribute('aria-pressed', b.textContent === k); $('signSay').textContent = SIGN[k][0]; $('signLump').innerHTML = lump(SIGN[k][1], 210); hop($('signLump')); };
for (const k in SIGN) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = k; b.onclick = () => sign(k); chips.append(b); } sign('Whumpf');

// 4. Look up
$('look').innerHTML = `<svg viewBox="0 0 480 340"><rect width="480" height="340" fill="#8fb4ee"/>${flake}<path d="M0 60H70L262 282H480V340H0z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M78 66 226 238" stroke="#db2924" stroke-width="14"/>${tree(446, 280, 1.1)}${kid(330, 274)}<path d="M196 118q90 30 122 74m-6-26 7 28-28-5" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><g font-family="Bagel Fat One" fill="${INK}" stroke="#fff" stroke-width="7" paint-order="stroke"><text x="206" y="104" font-size="25">This can reach you</text><text x="282" y="322" font-size="22" stroke="none">0° here</text></g></svg>`;

// Quiz
const Q = [['Shouting can set off an avalanche.', false, 'Movie magic. Weight and warming do it, not yelling. Yodel all you like.'], ['The slope under you is 15°, so you can relax.', false, 'Not until you look up. A steep slope above can run right over you.'], ['Turning around counts as a good day.', true, 'It always has. The mountain will be there next weekend. I checked. I am the mountain.']];
document.querySelector('.cards').append(...Q.map(([t, a, why]) => { const c = document.createElement('div'), h = document.createElement('h3'), d = document.createElement('div'), p = document.createElement('p'); c.className = 'q'; h.textContent = t; p.setAttribute('role', 'status'); for (const v of [true, false]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = v ? 'True' : 'False'; b.onclick = () => { c.dataset.right = v === a; p.textContent = `${v === a ? 'Yep.' : 'Nope.'} ${why}`; d.remove(); }; d.append(b); } c.append(h, d, p); return c; }));
document.body.dataset.ready = 1;
