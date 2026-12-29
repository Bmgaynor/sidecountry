// Settings that make the game easier to see and to steer. Pure, saved on the device.
export const ACTIONS = { left: ['Turn left', 'ArrowLeft'], right: ['Turn right', 'ArrowRight'], tuck: ['Tuck', 'ArrowUp'], brake: ['Brake', 'ArrowDown'], skid: ['Skid', 'KeyX'], pop: ['Jump', 'Space'], lens: ['Slope lens', 'ShiftLeft'], map: ['Map', 'KeyM'], pause: ['Pause', 'KeyP'], wait: ['Robin, wait', 'KeyF'], again: ['Start over', 'KeyR'] };
export const STOCK_KEYS = Object.fromEntries(Object.entries(ACTIONS).map(([k, v]) => [k, v[1]]));
const CODE = /^(Key[A-Z]|Digit\d|Arrow(Left|Right|Up|Down)|Space|Tab|Enter|Backspace|(Shift|Control|Alt)(Left|Right)|Numpad\w{1,8}|Comma|Period|Slash|Semicolon|Quote|Bracket(Left|Right)|Backslash|Minus|Equal|Backquote)$/;
export function clean(o) {
  const keys = { ...STOCK_KEYS }; for (const k in ACTIONS) if (CODE.test(o?.keys?.[k])) keys[k] = o.keys[k]; const used = Object.values(keys);
  return { alt: o?.alt === true, big: o?.big === true, time: o?.time === true, real: o?.real === true, keys: new Set(used).size === used.length ? keys : { ...STOCK_KEYS } };
}
export const parse = s => { try { return clean(JSON.parse(s)); } catch { return clean(); } };
// Give an action a new key. If another action had it, they trade.
export function bind(keys, action, code) {
  if (!CODE.test(code) || !ACTIONS[action]) return keys; const other = Object.keys(keys).find(k => keys[k] === code && k !== action); return { ...keys, ...(other && { [other]: keys[action] }), [action]: code };
}
// The rest of the game only knows the stock keys. A pressed key is read as the stock key of whatever it is set to do.
export function translate(keys, code) { const a = Object.keys(keys).find(k => keys[k] === code); return a ? STOCK_KEYS[a] : code; }
export const keyName = c => c.replace(/^Key|^Digit/, '').replace(/^Arrow/, '').replace(/^Numpad/, 'Num ').replace(/^(Shift|Control|Alt|Bracket)(Left|Right)$/, (_, a, b) => `${b} ${a.toLowerCase()}`);
// Slope colors from 27°, 30°, 35° and 45°. The second set runs from pale yellow to dark blue, so it reads by lightness as well as color.
export const BANDS = { stock: ['', '#fadb40', '#f58c21', '#db2924', '#5c296b'], alt: ['', '#ffe680', '#5fb3e6', '#1f5fbf', '#1a1236'] };
