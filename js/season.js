// Your season in one picture: what the log adds up to, as words and shares for the canvas in report.js. Pure.
// Good calls come first. No points and no vertical, on purpose.
const HOWS = ['road', 'home', 'turned', 'caught', 'buried'], ORDER = [10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9], fmt = (d, o) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }).format(new Date(d + 'T00:00:00Z'));
const some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
// A log can come from a backup file, so anything odd is left out
export const clean = log => (Array.isArray(log) ? log : []).filter(e => e && /^\d{4}-\d\d-\d\d$/.test(e.day) && !Number.isNaN(Date.parse(e.day)) && HOWS.includes(e.how) && [true, false, null].includes(e.good) && typeof e.line === 'string');
export function months(log) {
  const by = {}; for (const e of log) { const m = by[+e.day.slice(5, 7)] ||= { good: 0, fine: 0, learn: 0 }; m[e.good ? 'good' : e.good === false ? 'learn' : 'fine']++; }
  return ORDER.filter(m => by[m]).map(m => ({ name: fmt(`2024-${String(m).padStart(2, '0')}-01`, { month: 'short' }), ...by[m] }));
}
// How much of your skiing faced each way, from the runs you skied. Shares of the whole, north first
export function faced(log, runs) {
  const sum = Array(8).fill(0); for (const e of log) if (e.how === 'road' || e.how === 'buried') (runs[e.line]?.faces || []).forEach((v, i) => { sum[i] += v; }); const all = sum.reduce((a, b) => a + b, 0); return all ? sum.map(v => v / all) : null;
}
// `runs` has each run's faces, `nameOf` its name, `goals` [done, of], `calls` the danger-call tally
export function seasonText(raw, { runs = {}, nameOf = id => id, goals = [0, 0], calls = null } = {}) {
  const log = clean(raw), n = log.length; if (!n) return null; const is = h => log.filter(e => e.how === h).length, days = log.map(e => e.day).sort(), my = { month: 'short', year: 'numeric' }, a = fmt(days[0], my), b = fmt(days[n - 1], my), grim = is('caught') + is('buried');
  const good = log.filter(e => e.good).length, learn = log.filter(e => e.good === false).length, back = log.filter(e => e.how === 'home' || e.how === 'turned'), right = back.filter(e => e.good).length, by = {};
  for (const e of log) if (e.how === 'road' || e.how === 'buried') by[e.line] = (by[e.line] || 0) + 1; const top = Object.entries(by).sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1));
  return {
    name: 'My season', under: `Stevens Pass zone. Past days, ${a === b ? a : `${a} to ${b}`}`, n, good, head: good === 1 ? 'good call' : 'good calls', of: `out of ${some(n, 'day')}.${learn ? ` ${learn} to learn from.` : good ? ' None to regret.' : ''}`,
    tiles: [[is('road'), 'Skied'], [is('turned'), 'Turned around'], [is('home'), 'Stayed home'], ...(grim ? [[grim, 'Caught or buried']] : [])],
    back: !back.length ? '' : right ? `You turned around or stayed home on ${some(back.length, 'day')}. ${right === back.length ? right === 1 ? 'It' : right === 2 ? 'Both' : `All ${right}` : right} turned out dangerous.` : `You turned around or stayed home on ${some(back.length, 'day')}. None turned out dangerous, and waiting cost you nothing.`,
    months: months(log), faces: faced(log, runs), top: top.slice(0, 5).map(([id, k]) => [nameOf(id), k]), more: Math.max(0, top.length - 5),
    notes: [goals[0] ? `${goals[0]} of ${goals[1]} season goals done.` : '', calls?.n ? `Called the danger on ${some(calls.n, 'morning')}: ${calls.same} level with the game's estimate, ${calls.low} too low, ${calls.high} too high.` : ''].filter(Boolean),
    grim: grim > 0, warn: 'Sidecountry. Game only. Not for trip planning. Past days, not today. Real forecast: nwac.us',
  };
}
