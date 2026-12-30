# Help build Sidecountry

Glad you're here. Sidecountry is a free browser game about planning a day of backcountry skiing. It uses real Stevens Pass terrain and real past days. Everything is plain files: no build step, no server, nothing to sign up for.

## Get it running

You need Git and [Node](https://nodejs.org/) 20 or newer.

```sh
git clone https://github.com/Bmgaynor/sidecountry.git
cd sidecountry
npm start        # then open the address it prints
```

Change a file, refresh the browser, and you'll see it. To try it on your phone, open the "network" address it prints while on the same wifi.

## Send a change

1. Pick something. [Issues](https://github.com/Bmgaynor/sidecountry/issues) labelled `now` come first, then `next`, then `bug`. Comment that you've got it, because an automatic builder works through the same list.
2. Fork the repo, or make a branch if you've been added to it.
3. Make one change per pull request. Small ones get merged fastest.
4. Open the pull request. The tests run by themselves and attach pictures of every screen.
5. Bradley merges it. The live site updates a minute or two later.

Please don't push straight to `main`, because `main` is the live site.

## Test it

| Command | What it does |
|---|---|
| `npm test` | Physics, scoring, snow and forecast rules. About a minute. |
| `npm run test:walk` | **Walkthrough.** Visits every page like a new player: clicks each toy, link and setting on a phone and a desktop. |
| `npm run test:run` | **Run-through.** Plays a whole day on every run: map, plan, climb, ski, verdict, log. |
| `npm run test:play` | Both of those, plus the older playtest of maps, forecasts and jumps. |

The last three need Python 3, Chrome, and `pip install playwright pillow`. Pictures land in `/tmp`, or wherever `OUT` points. To test one run: `python3 tools/runthrough.py yodelin`.

New feature? Add a check to the walkthrough or the run-through. If a player can click it, a test should click it too.

## Where things are

| Place | What's there |
|---|---|
| `index.html`, `style.css`, `js/main.js` | The game's screens and buttons |
| `js/sim.js`, `js/terrain.js` | Physics, snow, avalanches. No drawing in here. |
| `js/render.js` | Everything 3D |
| `js/planmap.js`, `js/plan.js`, `js/tour.js` | The topo map, the climb, and judging the call |
| `js/climb.js` | The climb: the clock, kick turns, signs and choices, on the map or in 3D |
| `js/howlong.js` | Guessing how long the climb will take |
| `js/trail.js`, `js/oldtrack.js` | Breaking trail, swapping leads, and the old skin track somebody left |
| `js/packing.js` | What goes in the pack, what it weighs and what leaving it costs |
| `js/tell.js` | What you tell Robin before you go, and what nobody mentioned |
| `js/word.js` | The note you leave at home |
| `js/days.js` | Turns a past day into a morning brief |
| `map/`, `js/atlas.js`, `js/runs.js` | The big map, the 3D mountains, ratings and the aspect dial |
| `how-to/`, `js/howto.js` | How to play, and Lump's snow school |
| `js/call.js`, `js/dare.js` | Calling the danger yourself, and sending that morning to a friend |
| `js/morning.js` | Which morning would you pick |
| `js/week.js`, `js/fieldnote.js`, `js/habits.js` | One run, one week, the field note at the end of a day, and what your notes add up to |
| `js/windsign.js`, `js/whichway.js` | The marks wind leaves in the snow, and the drill on reading them |
| `js/steep.js` | The drill on judging slope angle by eye |
| `js/whichview.js`, `js/whereami.js` | The two drills on matching a map to a view, with pictures from `js/vista.js` |
| `js/whichtrack.js` | The drill on matching a climb's profile to a track on the map |
| `js/sketch.js` | The drill on drawing a climb's profile from the map |
| `js/sunup.js` | The drill on when the sun reaches each slope |
| `js/missed.js` | The drill on a forecast that did not match the morning |
| `js/winter.js` | One winter on one page, to pick a morning from |
| `js/weakday.js` | The drill on which day left the weak layer |
| `js/ripe.js` | The drill on when a spring slope turns to corn |
| `js/live.js`, `js/wire.js` | Racing a friend live, straight from one browser to the other |
| `js/signals.js` | Arm signals in a live race, and how often you skied one at a time |
| `js/pact.js` | Agreeing with a friend where to stop before a live race |
| `js/series.js` | Turns to pick the next live race, and the count so far |
| `js/raceback.js` | Watching a live race back from above, both lines at once |
| `js/awake.js` | Keeping the screen on while you wait or watch |
| `js/qr.js` | QR codes, drawn on the device |
| `js/leftout.js` | What you keep leaving out of the talk with Robin, in the season log |
| `js/glass.js`, `js/scope.js` | Binoculars: what there is to notice on the hill, and the view through them |
| `js/lookback.js` | Looking back up at your tracks from the bottom |
| `js/stops.js` | The drill on picking a place to wait for your partner |
| `js/setskin.js` | The drill on setting a skin track between two flags |
| `js/runout.js` | The drill on how far a slide would run |
| `js/keep.js` | Up to three lines for a run, side by side |
| `js/sunmap.js` | The sun and shade on the plan map, hour by hour |
| `js/bearing.js` | Skiing by compass and altimeter when cloud is down on the run |
| `js/cursor.js` | The map cursor for arrow keys, controllers and screen readers |
| `js/refix.js` | Stopping in the cloud to work out where you are |
| `js/threedays.js` | One run drawn for a storm, a windy day and a corn day |
| `js/markup.js` | The drill on finding the lines that matter in a real forecast |
| `js/turnback.js` | The drill on turning around part way up |
| `js/stranger.js` | The drill on reading other people's trip reports |
| `js/overnight.js` | The drill on yesterday's plan and this morning's changes |
| `js/carpark.js` | The drill on hearing the worry in the car |
| `js/briefing.js` | The drill on giving the morning talk |
| `js/radio.js` | The drill on telling your partner what they can't see |
| `js/heads.js` | The drill on a partner who is late to the stop |
| `js/misses.js` | What the drills say you tend to miss, and which one to do next |
| `js/endcards.js` | Which end card to read, and which ones fold away |
| `js/drivehome.js` | Three questions on the drive home |
| `js/mixed.js` | A mixed bag: five questions from five drills |
| `js/paint.js` | The drill on coloring in the wind side |
| `js/trail.js` | Breaking trail in new snow, and swapping leads with Robin |
| `js/meet.js` | Planning where you and Robin stop, and Robin holding back until you do |
| `js/whatif.js` | Turning the wind on the plan map |
| `js/topcheck.js` | The talk with Robin before you drop in |
| `js/pit.js`, `js/standin.js` | The snowpack test, and choosing where to dig |
| `js/below.js` | What a slide on each suspect stretch would run into |
| `js/tendays.js`, `js/layers.js` | The ten days before, in the morning brief and in the pit |
| `beacon/`, `js/beacon.js`, `js/field.js` | Beacon practice |
| `js/lump.js`, `js/skier.js` | Lump the mountain, and what the skier wears |
| `js/replay.js` | Recording a run, sharing it as a link, playing it back |
| `look.css` | Colors, type and buttons for the whole site |
| `tools/`, `.github/workflows/` | Terrain and snow data, tests |
| `CLAUDE.md` | The full rules, also read by the automatic builder |

### Add a run

Add its top and bottom points to `tools/line_defs.json`, and its id to a mountain in `tools/mountains.json`. Once that's merged, GitHub fetches the lidar and measures the run by itself.

## House rules

These keep the game honest, legal and safe to share.

- **Reading terrain is the game.** Someone who reads wind and slope angle must do better than someone who guesses. A test checks this.
- **The brief never knows the future.** Only what was known that morning.
- **It's a game, not avalanche training.** Real terrain always shows "Game only. Not for trip planning." and a link to NWAC.
- **Burial is serious.** No jokes, no gore, and Lump stays off that screen.
- **Our own work only.** No guidebook text, photos, drawn routes or run lists. No logos. Don't copy or fetch NWAC data; link to it.
- **Places we leave alone.** No Tunnel Creek, no recreations of real accidents, no in-bounds ski runs.
- **Plain, short words.** Fun and a little kooky is good. Clean always wins.
- **It has to work on a phone,** with thumbs, at a smooth frame rate, for free.

## Found a bug?

Tap **Report a bug** in the game, or [open one here](https://github.com/Bmgaynor/sidecountry/issues/new?template=bug.yml). Bradley sorts new issues with labels, and unsorted ones wait for him.
