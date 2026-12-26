# Sidecountry
Browser backcountry ski game. Static files, no build step, no backend, no paid services.
Served by GitHub Pages from `main` at https://bradgaynor.com/sidecountry/ (progress page: `/log/`).

## Layout
- `js/terrain.js` seeded heightfield, wind loading, trees. Pure.
- `js/sim.js` physics, scoring, avalanche. Pure, fixed 120 Hz step, no `Math.random()`.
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
- Original art, names and sound only. No real brands, resorts or people.

## Before every push
1. `npm test`
2. `python3 tools/playtest.py` (needs Playwright and Chrome), then look at the screenshots.
3. Never push if either fails. Revert instead.
