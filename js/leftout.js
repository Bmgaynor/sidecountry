// What you keep leaving out of the morning talk: every talk with Robin added up, from what the end card (tell.js) already said. Pure, from the log alone.
// Only days that had a card count, the first talk for each day and run. It is practice, never a measure of real skill, and the page must say so.
export const KINDS = {
  wind: { name: 'The wind', drill: 'drill', tip: "The wind was there, and nobody had brought it up. Before you leave the car, say which way it blew and which side it loaded." },
  line: { name: 'Your own line', drill: 'setskin', tip: 'You talk about the weather and leave out your own line. Say where the way up and the way down cross steep or suspect ground.' },
  snow: { name: 'The snow and the weather', drill: 'marks', tip: 'New snow, rain or a warm night met you out there, and nobody had said so. Read the numbers in the brief out loud first.' },
  clock: { name: 'The clock', drill: 'turns', tip: 'Time keeps catching up with you unannounced. Agree on a time to turn around before anyone clips in.' },
};
export const SMALL = 'things that change nothing', ENOUGH = 3;
const OF = { wind: 'wind', up: 'line', down: 'line', steep: 'line', clock: 'clock', snow: 'snow', storm: 'snow', due: 'snow', rain: 'snow', temp: 'snow', corn: 'snow' }, ALL = Object.keys(KINDS);
const uniq = a => [...new Set(a.filter(Boolean))], times = n => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`), some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`, low = s => s[0].toLowerCase() + s.slice(1);
// What the log keeps of one talk: the kinds of thing you said, and the kinds you met. `lines` are the seven, `got` the keys of the ones that were really there
export function keep(lines, said, got) {
  const of = k => lines.find(l => l.key === k), kind = k => (of(k)?.say === 'no' ? 'small' : OF[k]);
  return { said: uniq(said.map(kind)), met: uniq(got.filter(k => of(k)?.say === 'yes' || said.includes(k)).map(k => OF[k])) };
}
// A log can come from a backup file, so anything odd is left out
const tidy = (a, from) => (Array.isArray(a) ? from.filter(k => a.includes(k)) : null);
export const clean = log => (Array.isArray(log) ? log : []).map(e => e?.talk).map(q => q && typeof q === 'object' && { said: tidy(q.said, [...ALL, 'small']), met: tidy(q.met, ALL) }).filter(q => q?.said?.length && q.met);
export function leftOut(log) {
  const all = clean(log), n = all.length; if (!n) return null;
  const kinds = ALL.map(k => { const met = all.filter(q => q.met.includes(k)), got = met.filter(q => q.said.includes(k)).length; return { kind: k, name: KINDS[k].name, met: met.length, got, said: all.filter(q => q.said.includes(k)).length }; }).sort((a, b) => (b.met - b.got) - (a.met - a.got) || b.met - a.met);
  const small = all.filter(q => q.said.includes('small')).length, most = Math.max(...kinds.map(k => k.said)), top = kinds.filter(k => k.said === most), early = n < ENOUGH;
  const worst = early ? null : kinds.find(k => k.met - k.got >= 2 && k.got <= k.met / 2), idle = !early && !worst && small >= 2 && small * 2 >= n, missed = kinds.some(k => k.got < k.met);
  const tip = early ? `Have ${some(ENOUGH - n, 'more talk')} with Robin before a real day and the game will say what stands out.` : worst ? KINDS[worst.kind].tip : idle ? 'You spend one of your three on something that changes nothing. Ask what anyone would do differently because of it.' : missed ? 'No one thing keeps getting left out. Keep asking what could change the plan.' : 'You said everything that came up. Keep having the talk, on quiet mornings too.';
  const text = [`${some(n, 'talk')} so far.`, most ? `You mostly bring up ${top.slice(0, 2).map(k => low(k.name)).join(' and ')}${top.length < 3 ? `, ${top.length > 1 ? `${times(most)} each` : times(most)}` : ''}.` : '', small ? `You brought up ${SMALL} ${times(small)}.` : ''].filter(Boolean).join(' ');
  return { n, kinds, small, early, worst: worst?.kind || '', drill: worst ? KINDS[worst.kind].drill : idle ? 'briefing' : '', tip, text };
}
