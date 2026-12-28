# Sidecountry
Browser backcountry ski game about planning: real Stevens Pass terrain on real days from past winters. Static files, no build step, no backend, no paid services.
Served by GitHub Pages from `main` at https://bradgaynor.com/sidecountry/ (progress page: `/log/`).

## Layout
- `js/terrain.js` seeded heightfield (the practice mountain, with its groomer, rope and gate), wind loading, trees. Pure.
- `js/sim.js` physics, scoring, avalanche. Pure, fixed 120 Hz step, no `Math.random()`.
- `js/days.js` past days from SNOTEL: `read()` gives the morning brief and, separately, `reveal`. Pure. The brief must never use anything recorded after that morning; a test checks it.
- `js/weather.js` cloud, snowfall, flat light and deep snow for a day, from the brief alone (never `reveal`). Pure. `render.js` draws it, `sim.js` feels it.
- `js/corn.js` where the sun is, which spring days are corn days, and how soft each slope is by the hour. Pure, from the brief, date and clock only. Drop-in hour travels in links as `at=` and in replay format 2. A run has `hour` or `lit`, never both.
- `js/realterrain.js` a real line: ground and trees from USGS lidar, plus that day's wind. Lines are defined in `tools/line_defs.json`; pushing a change runs `tools/region.py` and `tools/build_lines.py` in the Terrain workflow, which commits `data/lines*`. `tools/fetch_stevens.py` (snow, forecasts) runs in the Data workflow. Claude's workspace cannot reach those sources directly.
- `js/tour.js` the climb, its warning signs, and `verdict()`, which judges the decision and never the luck. Pure.
- Practice mountain only: `KINDS` in `terrain.js` sets its character (`kind=` in links; none means classic, and classic seeds should not change shape without good reason). `terrain.js` also makes `pillows` and one `chute`, the couloir (never on real terrain, which must stay as surveyed). Tree gaps count everywhere, in `sim.thread()`.
- `js/sled.js` the snowmobile ride back up. Pure, and practice mountain only: never on real lines.
- Two players (`duo` in `main.js`): two Sims on one terrain, two Renderers on two canvases. Computers only, saves nothing, fixed keys. Anything that reads `sim` alone must check `duo`.
- `js/settings.js` clear slope colors, larger text, key bindings. Pure. The game only ever checks the stock key codes; `translate()` turns a player's own key into them.
- `js/pad.js` game controllers (standard layout). Pure; `pads()` in `main.js` polls it and drives the menus.
- `js/safe.js` safe spots, chosen from slope, wind side and what hangs above, never from where the slab really is. Stopping in one banks the score. Pure.
- `js/partner.js` Robin, the ski partner: follows, waits, calls hazards from slope and wind side only. Silent during a slide, never caught or hurt. Pure.
- `js/talk.js` Robin has an opinion: on some days Robin wants another line, and the player says yes, talks it over or keeps theirs. Pure, from the map and wind side only. What Robin says must never hint whether the line is good: sometimes it is. `chat` in `main.js` holds the answer; a line taken from Robin never overwrites the saved plan. `__robin` forces it in tests. Always say the talk is made up.
- `js/call.js` call the danger yourself: the brief covers the game's estimate until the player has made a call (`waiting()` in `main.js`; nothing on screen may give the answer away), then compares. Kept in `sidecountry.calls`, first call per day only. `danger.why` and `danger.span` come from `days.js`, from before 7 AM only. Pure. Always say it is the game's estimate.
- `js/tendays.js` the ten days before, in the brief: the chart and the days that matter. Pure, from station readings up to that midnight only; a test checks it. Always say the layers are a guess.
- `js/layers.js` the same guesses drawn in the pit, at the depth of snow landed since, and which one the column likely broke on. Pure, from `tendays.js` only, never from where the slab really is. Every label keeps its question mark.
- `js/dare.js` send a friend the morning: day, run and your call in a `#call=` link. Pure. Links come from strangers: `open()` must reject anything odd, and old links must keep working. The other call and the estimate stay covered until the friend has called it; the shared text must never hint at the day, the run or a call.
- `js/morning.js` which morning would you pick: two real days on one run, estimates covered until the player picks one or neither. Pure. Judged on what was known before 7 AM and the run, never on how the day turned out. Nothing on screen may give the estimate away first. Rounds in `sidecountry.picks`; both days are then marked seen in `calls`.
- `js/week.js` one run, one week: seven real mornings in a row, go or wait, one ski. Pure. Judged on each brief and the run only, never on how a day turned out or on a morning not yet seen. The week in progress and the tally live in `sidecountry.week`; mornings shown are marked seen in `calls`.
- `js/fieldnote.js` write down what you saw at the end of a real day (`field` in `main.js`), then the game's list beside it. Pure. Not offered when someone was caught or buried, in the guided day or in a race. Always say the signs are made up and nothing is sent, and never invite anyone to send a real center a note from the game. The log keeps it as `seen`.
- `js/habits.js` those notes added up in the season log: signs caught and missed, the loaded side, how sure, and one line of advice from three notes on. Pure, from `fn` in the log entries (the first note for a day and run counts; it survives skiing the day again). Must say it is practice, not a measure of real skill.
- `js/planb.js` plan B: a second line (`alt` in `planmap.js`, third part of the saved plan), chosen at the top after the climb, and whether the player used what the climb showed. Pure, from signs met and the map only. Nothing is said about it when someone was caught or buried.
- `js/climb.js` the climb itself: place on the track, pace, clock, kick turns, signs met and choices, for any number of skiers (`Climb`), and one skinning skier that draws like a Sim (`Hiker`). Pure. The map's quick climb and the 3D climb walk the same `Climb`, so signs, odds and verdict must stay the same in both. State `hike` in `main.js`. Signs are always labelled as made up, and nothing on screen may hint that the suggested track is safe.
- `js/change.js` changing over at the car and the top: the steps, what really has to come first, and the minutes. Pure. Only a real dependency counts as a fumble. Its minutes move the climb's clock (`gear`, `late` and `dropAt` in `climb.js`) and, on corn days, the hour you drop in. Nothing else.
- `js/windsign.js` the marks wind leaves in the snow (ridges, ripples, smooth lee, drift tails behind trees) and what a tapped patch says. Pure, from slope facing, tree cover and the day's wind, never from where the slab really is. `render.js` draws it (`marks` on the ground tiles, `tailMesh`), as drawing only. The words may never call a slope safe or loaded, and always say the game drew it. None on corn or rain days.
- `js/whichway.js` which way did it blow: five slopes with the wind covered (`drill` in `main.js`): where to stand, what a patch says without naming the direction, and the marking. Pure, built on `windsign.js`, never from where the slab really is. Only days with wind on record, clear marks and nothing falling; every direction is as likely as the next. Nothing on screen may give the wind away before the answer. Scores in `sidecountry.drill`; the day is then marked seen in `calls`.
- `js/steep.js` how steep is it, by eye: five real slopes with a ring on a patch (`drill` with `eye` set in `main.js`, sharing the wind drill's skier and cards): where to stand, the measured angle, the marking and which way you lean. Pure, from lidar height and trees only; the terrain is built with no slab, so the lens shows angle alone. No patch sits on 30° or on a color break. The words may never call a slope safe, and the end links to a real class. Sets in `sidecountry.steep`.
- `js/stops.js` where would you stop: five slopes on the topo map, a partner's line, and the place you'd wait (`waits` in `main.js`, `stop` and `drawStop` in `planmap.js`, which saves no plan while it is on). Pure, from the map and wind side only, never from where the slab really is. The map hides its own safe spots here. The words may never call a spot safe, and the end links to a real class. Sets in `sidecountry.stops`; the day is then marked seen in `calls`.
- `js/daylight.js` sunrise, sunset, expected times at the top and the car, and the day bar on the climb. Pure. `setSun()` in `render.js` moves the light with the climb's clock; the descent keeps the light you arrived in (`arrive()` in `main.js`), as drawing only: snow uses `t.hour` as before. The run keeps that hour as `lit` (replay format 3), for drawing only, so replays and races look the same. `skip()` on a `Hiker` may never pass a sign or a kick turn.
- Your own times (also in `daylight.js`): `leave` and `turn` on the plan map, `turnBy()` in `climb.js`, which adds one clock stop that is never counted as a sign from the snow, and `clockCard()` at the end. Nothing about the clock when someone was caught or buried. The headlamp (`lamp` in `render.js`) is only in the scene when a climb or run touches the dark.
- `js/word.js` the note left at home: what it says, whether it still fits the plan, and how the day measured up. Pure. Its stops (10 minutes a sign, 5 a fall) count for the note only, never the climb's clock. Always say nothing is sent, and link to real trip plan pages. Null when someone was caught or buried.
- `js/pit.js` the snowpack test: taps to break a column. Pure. Reads the slab in the ground at one spot, varies, and sometimes misses. A quiet result must never read as safe.
- `beacon/` + `js/beacon.js` (pure: the search, hints, result) + `js/field.js` (drawing, input, beeps): beacon practice, its own small page with no Three.js. Always a practice beacon in a bag, never a person. No Lump and no jokes there. Must always say it is not rescue training, say its times are quicker than real life, and link to a real class. Best times in `sidecountry.beacon`.
- `js/standin.js` dig in the right place (`site` in `planmap.js`): the slope the player asks about, and how well the spot they pick stands in for it. Pure, from the map only, never from where the slab really is. No digging under or in a big suspect slope. Even a good match never reads as safe.
- `js/below.js` what's below you: what a slide on each suspect stretch of a drawn line would run into (trees, gully, cliff, open), on the map (`under` and `drawBelow` in `planmap.js`) and on the end card. Pure, from ground and trees only, never from where the slab really is. Open ground below never reads as safe. Nothing about it when someone was caught or buried.
- `js/gpx.js` reads a player's own GPX track, finds its run and turns the descent into a plan. Pure. The track stays in localStorage (`sidecountry.gpx`): never uploaded, never in backups.
- `js/goals.js` season goals: marks earned by good calls only, kept in `sidecountry.goals`. Pure.
- `js/second.js` second look: the line from a day that went badly (kept in the log entry as `way`, `up`, `slid`, `hour`, `m`), its suspect stretches, and this time against last time. Pure, from what the map showed only, never from where the slab really was.
- `js/weekend.js` two days in a row: the notes from day one (`sidecountry.trek`), what they mean for day two, and the verdict on both. Pure. Day two's terrain gets `old`, the first day's slab at reduced strength (`stale()`, `prime()` in `realterrain.js`); an ordinary day never has it. No jokes when someone was caught or buried.
- `js/guide.js` the guided first day: which real day, the words for five steps, and when to offer it. Pure, from the brief and map only. `coach()` in `main.js` moves one card between the brief, the map and the end screen. No Lump and no jokes when someone was buried.
- `js/daily.js` today's day: one past day and run per date, picked by hash so everyone gets the same one, and the streak (`sidecountry.daily`). Pure. The shared text must never hint at the day, the run or what the player did.
- `js/report.js` trip reports: one dated picture of a finished day, or of two days in a row, drawn on a canvas on the device. Must always carry the game-only warning, and no Lump when someone was caught or buried.
- `js/season.js` the words and shares for the season picture, from the log alone; `drawSeason` in `report.js` draws it. Good calls first, never points or vertical. Same warning rule as trip reports, and no Lump if any day in the log ended caught or buried. Pure.
- `js/plan.js` slope, aspect and line maths. Pure. `js/planmap.js` draws the topo map.
- `js/pace.js` trades sharpness for speed on slow phones. Pure.
- `js/render.js` Three.js view of a Sim. Ground is built a few rows a frame and trees are readied ahead (`stream`); keep long work out of a single frame. `js/audio.js` synthesised sound. `js/main.js` input, HUD, screens.
- `map/` + `js/atlas.js` the Stevens to Snoqualmie map and the 3D pick-a-run mountains. `js/runs.js` ratings, aspect dial, danger-plus-terrain rule, and `versus()`, two runs side by side ("calmer", never "safe"). Data in `data/map/`, built by `tools/build_overview.py` (network) and `tools/build_runs.py` (offline, rerun it after changing lines). Mountains: `tools/mountains.json`. Areas: `tools/areas.json`.
- `js/relief.js` ridge shadows and wind sides on the 3D mountains' height grids. Pure, from the brief, date and clock only.
- `how-to/` + `js/howto.js` how to play. Every player-facing feature is listed there; add new ones. `SHOTS=1 python3 tools/runthrough.py` refreshes its pictures.
- `look.css` shared colours, type, buttons. `js/lump.js` Lump. `js/skier.js` wardrobe. `js/gear.js` what skis and packs cost and give (stock gear changes nothing; new options go on the end of their list, because links store positions). `js/version.js` version and bug link (must match the newest entry in `updates.json`).
- `js/replay.js` records a run (position 3 times a second), packs it into a `#watch=` link and plays it back. Saved runs live in localStorage (`sidecountry.runs`). Links come from strangers: `unpack()` must reject anything odd. Changing the format needs a new version number, and old links must keep working.
- `vendor/three.min.js` bundled Three.js 0.188 plus `mergeGeometries`.
- `updates.json` feeds the progress page. Its `upcoming` list is the Coming up section, one entry per planned issue (`later: true` for the far-off ones): take an entry out when its issue closes. `GOAL.md` says where this is heading.
- GitHub issues drive the work. Labels set the order (see `GOAL.md`). Finish one with `Closes #N` in the commit message.
- Friends contribute by pull request (`CONTRIBUTING.md`). Only Bradley merges. Issues from other people wait until Bradley labels them.
- To propose ideas, append to `.github/ideas.json` with label `idea`; a workflow opens the issues.

## Design rules
- Reading terrain is the game. Whoever reads wind and slope angle must do better than whoever does not; `npm test` asserts it.
- +z is downhill and +x is the skier's LEFT.
- Must play well on a phone with touch, and stay at 60 fps on a mid-range one.
- Text is plain and short. Two accents: rope yellow and patrol red. Bagel Fat One for headings and main buttons, Barlow Condensed for everything else.
- The feel is fun and kooky, but clean and polished. Lump the mountain is the voice of it: he reacts to plans, with dry jokes. Lump and jokes never appear when someone is caught or buried.
- Teach real backcountry ideas where it's fun, from public safety sources (Avalanche Canada, CAIC, NWAC pages), and always point to a real class.
- Never present the game as avalanche training. Handle burial soberly: no gore, no jokes.
- Original art and sound only. Real Stevens Pass place names and public data are fine; no logos, no copied photos, guidebook text or site designs.
- The MVP is the Stevens Pass zone. Real terrain must always carry "Game only. Not for trip planning." plus a link to the current NWAC forecast. Past conditions are always labelled with their date.

## Before every push
1. `npm test`
2. `npm run test:play` (walkthrough, run-through, playtest; needs Playwright and Chrome), then look at the screenshots.
3. Never push if either fails. Revert instead.

## Stevens Pass rules
- `data/obs-stevens.json` (from `tools/fetch_obs.py`, daily) splits each day into `am`, known before 7 AM, and `pm`. `pm` may only reach `reveal`; a test checks it. Loading wind comes from the forecast, then the dawn balloon, then a labelled guess.
- Danger is the game's own estimate and is labelled that way. Do not copy, scrape or call NWAC or avalanche.org data; link to nwac.us. This changes only if Bradley says NWAC has given permission.
- Days less than a month old are never playable, so a past day cannot be mistaken for today.
- No Tunnel Creek (fatal 2012 avalanche), no recreations of real accidents, no in-bounds resort runs.
- SNOTEL is fetched with `periodRef=START`. The API's default dates a reading at the END of the day, which leaks the day into its own brief. Never change this.
- Forecasts are National Weather Service text (public domain) as issued before 7 AM that day, shown unaltered with the issue time and credit. Do not take NWAC forecasts from the Wayback Machine or any mirror.
- A player may enter their own rating for a day (`read(days, day, mine, nws)`). It stays on their device.
- Always check lidar coverage in the build log (`lidar cover`). Blank areas are missing data, not open slopes. `estimated` trees come from the aerial photo and must be labelled in the game.
- Run angles are measured on our lidar, never copied from a guidebook. Do not reproduce a guidebook's run list, names or numbers.
- Say what is invented: wind on days when neither the forecast nor the balloon gives a direction, and every sign met on the climb.
- The suggested skin track knows nothing about avalanches, on purpose. Never present it as safe.
