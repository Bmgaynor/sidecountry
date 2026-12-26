// Creates labels, then one issue per entry in ideas.json. Skips any title that already exists, open or closed.
import { readFileSync } from 'node:fs';
const { GITHUB_TOKEN, GITHUB_REPOSITORY: repo } = process.env;
const api = async (path, body) => {
  const r = await fetch(`https://api.github.com/repos/${repo}/${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) });
  if (!r.ok && !(r.status === 422 && path === 'labels')) throw new Error(`${path}: ${r.status} ${await r.text()}`);
  return r.json();
};
for (const [name, color, description] of [['now', 'd8432a', 'Build before anything else'], ['next', 'f4c430', 'Build soon, lowest number first'], ['idea', 'c3d3ea', 'Not sorted yet'], ['not now', '8a94a3', 'Leave alone']]) await api('labels', { name, color, description });
const have = new Set();
for (let page = 1; ; page++) { const list = await api(`issues?state=all&per_page=100&page=${page}`); list.forEach(i => have.add(i.title)); if (list.length < 100) break; }
for (const i of JSON.parse(readFileSync(new URL('./ideas.json', import.meta.url)))) {
  if (have.has(i.title)) continue;
  const made = await api('issues', { title: i.title, body: i.body, labels: [i.label] }); console.log(`#${made.number} ${i.title}`);
}
