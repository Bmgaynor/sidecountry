# Sidecountry
Browser backcountry ski game about planning: real Stevens Pass terrain on real days from past winters. Static files, no build step, no backend, no paid services.
Served by GitHub Pages from `main` at https://bradgaynor.com/sidecountry/ (progress page: `/log/`).

## Layout
- `js/terrain.js` seeded heightfield, wind loading, trees. Pure.
- `js/sim.js` physics, scoring, avalanche. Pure, fixed 120 Hz step, no `Math.random()`.
- `js/days.js` past days from SNOTEL: `read()` gives the morning brief and, separately, `reveal`. Pure. The brief must never use anything recorded after that morning; a test checks it.
- `js/realterrain.js` a real line: ground and trees from USGS lidar, plus that day's wind. Lines are defined in `tools/line_defs.json`; pushing a change runs `tools/region.py` and `tools/build_lines.py` in the Terrain workflow, which commits `data/lines*`. `tools/fetch_stevens.py` (snow, forecasts) runs in the Data workflow. Claude's workspace cannot reach those sources directly.
- `js/tour.js` the climb, its warning signs, and `verdict()`, which judges the decision and never the luck. Pure.
- `js/plan.js` slope, aspect and line maths. Pure. `js/planmap.js` draws the topo map.
- `js/render.js` Three.js view of a Sim. `js/audio.js` synthesised sound. `js/main.js` input, HUD, screens.
- `vendor/three.min.js` bundled Three.js 0.188 plus `mergeGeometries`.
- `updates.json` feeds the progress page. `GOAL.md` says where this is heading.
- GitHub issues drive the work. Labels set the order (see `GOAL.md`). Finish one with `Closes #N` in the commit message.
- To propose ideas, append to `.github/ideas.json` with label `idea`; a workflow opens the issues.

## Design rules
- Reading terrain is the game. Whoever reads wind and slope angle must do better than whoever does not; `npm test` asserts it.
- +z is downhill and +x is the skier's LEFT.
- Must play well on a phone with touch, and stay at 60 fps on a mid-range one.
- Text is plain and short. Two accents: rope yellow and patrol red. Barlow Condensed.
- Never present the game as avalanche training. Handle burial soberly: no gore, no jokes.
- Original art and sound only. Real Stevens Pass place names and public data are fine; no logos, no copied photos, guidebook text or site designs.
- The MVP is the Stevens Pass zone. Real terrain must always carry "Game only. Not for trip planning." plus a link to the current NWAC forecast. Past conditions are always labelled with their date.

## Before every push
1. `npm test`
2. `python3 tools/playtest.py` (needs Playwright and Chrome), then look at the screenshots.
3. Never push if either fails. Revert instead.

## Stevens Pass rules
- Danger is the game's own estimate and is labelled that way. Do not copy, scrape or call NWAC or avalanche.org data; link to nwac.us. This changes only if Bradley says NWAC has given permission.
- Days less than a month old are never playable, so a past day cannot be mistaken for today.
- No Tunnel Creek (fatal 2012 avalanche), no recreations of real accidents, no in-bounds resort runs.
- SNOTEL is fetched with `periodRef=START`. The API's default dates a reading at the END of the day, which leaks the day into its own brief. Never change this.
- Forecasts are National Weather Service text (public domain) as issued before 7 AM that day, shown unaltered with the issue time and credit. Do not take NWAC forecasts from the Wayback Machine or any mirror.
- A player may enter their own rating for a day (`read(days, day, mine, nws)`). It stays on their device.
- Always check lidar coverage in the build log (`lidar cover`). Blank areas are missing data, not open slopes. `estimated` trees come from the aerial photo and must be labelled in the game.
- Say what is invented: wind on days when the forecast gives no direction, and every sign met on the climb.
- The suggested skin track knows nothing about avalanches, on purpose. Never present it as safe.
