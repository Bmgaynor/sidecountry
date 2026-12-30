export const VERSION = '0.129';
const NEW = 'https://github.com/Bmgaynor/sidecountry/issues/new';
// Opens the bug form with the boring parts filled in. Nothing is sent until the player presses submit on GitHub.
export function bugLink(where = '') {
  const u = new URL(NEW), n = globalThis.navigator, w = globalThis.innerWidth ? `, ${innerWidth}x${innerHeight}` : ''; u.searchParams.set('template', 'bug.yml'); u.searchParams.set('where', where || 'Somewhere on the site'); u.searchParams.set('version', VERSION);
  u.searchParams.set('device', `${/iPhone|iPad/.test(n?.userAgent) ? 'iPhone or iPad' : /Android/.test(n?.userAgent) ? 'Android' : /Mac/.test(n?.userAgent) ? 'Mac' : /Windows/.test(n?.userAgent) ? 'Windows' : 'Other'}, ${/Firefox/.test(n?.userAgent) ? 'Firefox' : /Edg\//.test(n?.userAgent) ? 'Edge' : /Chrome|CriOS/.test(n?.userAgent) ? 'Chrome' : /Safari/.test(n?.userAgent) ? 'Safari' : 'another browser'}${w}`); return u.href;
}
