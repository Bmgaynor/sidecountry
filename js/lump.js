// Lump, the mountain. He reacts to your plan. He is never on screen when someone is buried or caught.
const INK = '#14202e', EYES = { neutral: [0, 0], happy: [0, -1], side: [6, 1], nope: [0, 3], wow: [0, -2], sleepy: [0, 0] };
const MOUTH = {
  neutral: '<path d="M84 129q16 8 32 0"/>', happy: '<path d="M76 122q24 32 50 0z" fill="#d8432a"/><path d="M87 134q14-7 27 0" stroke="#f3b8ac" stroke-width="4"/>',
  side: '<path d="M80 131q8-8 15 0t15 0 14-2"/>', nope: '<path d="M80 136q20-18 42 0"/>', wow: '<ellipse cx="101" cy="131" rx="10" ry="12" fill="#d8432a"/>', sleepy: '<path d="M92 130q9 6 18 0"/>',
};
const BROW = { neutral: '', happy: 'M62 74q10-9 21-4M114 69q14-6 23 4', side: 'M62 76l22-3M114 66q12-9 24 1', nope: 'M62 71l24 11M140 69l-27 13', wow: 'M61 70q10-12 22-6M114 62q14-9 24 3', sleepy: '' };
export const MOODS = Object.keys(EYES);
export function lump(mood = 'neutral', size = 120, label = '') {
  const [x, y] = EYES[mood], shut = mood === 'sleepy';
  return `<svg class="lump" viewBox="0 0 200 172" width="${size}" height="${size * 0.86}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none">
<path d="M166 107l13-30 13 30zM179 107v12" fill="#2f6b5c"/><path d="M8 168c2-34 26-48 40-78 10-22 24-76 52-78 30-2 32 42 50 62 24 26 42 50 42 94z" fill="#6f93d6"/>
<path d="M48 90c10-22 24-76 52-78 30-2 32 42 50 62-6 15-15 1-23 7-9 8-15-5-26 0-10 6-17-7-27 2-9 8-20 13-26 7z" fill="#fff"/><path d="M30 150q8-7 15-2M150 152q9-8 17-1" stroke="#4b6cae"/>
<g class="eyes">${shut ? '<path d="M62 100q12 9 25 0M113 100q13 9 26 0"/>' : `<circle cx="75" cy="98" r="16" fill="#fff"/><circle cx="126" cy="96" r="20" fill="#fff"/><g class="pupils"><circle cx="${76 + x}" cy="${99 + y}" r="6" fill="${INK}" stroke="none"/><circle cx="${125 + x}" cy="${98 + y}" r="7.5" fill="${INK}" stroke="none"/></g>`}</g>
<path d="${BROW[mood]}"/>${MOUTH[mood]}${shut ? '<path d="M152 40h14l-14 16h14M174 16h10l-10 12h10" stroke-width="4"/>' : ''}</g></svg>`;
}
