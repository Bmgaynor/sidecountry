// What the skier wears. Pure, saved on the device.
import { RIDES } from './gear.js';
export const SWATCH = { orange: 0xf07a1c, red: 0xd8432a, yellow: 0xf4c430, green: 0x2f8f6b, teal: 0x1f7f8a, blue: 0x2f62c9, purple: 0x7446b8, pink: 0xf08bb4, white: 0xf5f1e6, black: 0x242a36 };
export const HATS = { helmet: 'Helmet', pom: 'Pom-pom hat', fin: 'Shark fin' };
export const PACKS = { airbag: 'Airbag pack', day: 'Day pack', none: 'No pack', twin: 'Two canisters' };   // links store the position, so only ever add to the end
export const PACK_NOTE = { airbag: 'Floats you out of one slide per run.', twin: 'Two canisters: floats you out twice per run. Heavier all day long.', day: 'Light, no airbag. A big slide ends the day.', none: 'Nothing on your back, and nothing to help in a slide.' };
export const STOCK = { hat: 'helmet', hatColor: 'white', jacket: 'orange', pants: 'blue', pack: 'airbag', packColor: 'teal', skis: 'red', ride: 'all' };
const keys = o => Object.keys(o), OK = { hat: keys(HATS), hatColor: keys(SWATCH), jacket: keys(SWATCH), pants: keys(SWATCH), pack: keys(PACKS), packColor: keys(SWATCH), skis: keys(SWATCH), ride: keys(RIDES) };
export const clean = o => Object.fromEntries(keys(STOCK).map(k => [k, OK[k].includes(o?.[k]) ? o[k] : STOCK[k]]));
export const parse = s => { try { return clean(JSON.parse(s)); } catch { return { ...STOCK }; } };
export const surprise = (r = Math.random) => clean({ ...Object.fromEntries(keys(OK).map(k => [k, OK[k][Math.floor(r() * OK[k].length)]])), pack: 'airbag', ride: 'all' });
