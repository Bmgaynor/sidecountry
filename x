
> test
> node --test

TAP version 13
# Subtest: unpack rejects malformed envelopes, extra segments, non-object JSON, and bad byte framing
ok 1 - unpack rejects malformed envelopes, extra segments, non-object JSON, and bad byte framing
  ---
  duration_ms: 3.820882
  type: 'test'
  ...
# Subtest: unpack bounds planned-line coordinates and rejects odd-length or invalid plans
ok 2 - unpack bounds planned-line coordinates and rejects odd-length or invalid plans
  ---
  duration_ms: 1.448068
  type: 'test'
  ...
# Subtest: unpack filters OOB/invalid events, sorts chronologically, and caps release spam
ok 3 - unpack filters OOB/invalid events, sorts chronologically, and caps release spam
  ---
  duration_ms: 161.881879
  type: 'test'
  ...
# Subtest: unpack checks metadata types and prevents prototype/coercion leaks
ok 4 - unpack checks metadata types and prevents prototype/coercion leaks
  ---
  duration_ms: 0.797345
  type: 'test'
  ...
# Subtest: Recorder.bytes clamps out-of-range initial coordinates to Int16 without wraparound
ok 5 - Recorder.bytes clamps out-of-range initial coordinates to Int16 without wraparound
  ---
  duration_ms: 0.761838
  type: 'test'
  ...
# Subtest: keep uses a null-prototype map so Object.prototype keys cannot collide or pollute
ok 6 - keep uses a null-prototype map so Object.prototype keys cannot collide or pollute
  ---
  duration_ms: 0.386572
  type: 'test'
  ...
# Subtest: backward compatibility: legacy 7-digit v1 links and v2 links unpack and replay
ok 7 - backward compatibility: legacy 7-digit v1 links and v2 links unpack and replay
  ---
  duration_ms: 2.245797
  type: 'test'
  ...
# Subtest: parseGpx handles signed/scientific coords, ignores data-lat/data-lon, and strips XML comments
ok 8 - parseGpx handles signed/scientific coords, ignores data-lat/data-lon, and strips XML comments
  ---
  duration_ms: 1.445367
  type: 'test'
  ...
# Subtest: parseGpx scopes track/route name before points and decodes decimal/hex numeric entities
ok 9 - parseGpx scopes track/route name before points and decodes decimal/hex numeric entities
  ---
  duration_ms: 0.34188
  type: 'test'
  ...
# Subtest: checkTrack and parseGpx enforce lat/lon bounds and 6000-point cap
ok 10 - checkTrack and parseGpx enforce lat/lon bounds and 6000-point cap
  ---
  duration_ms: 46.157128
  type: 'test'
  ...
# Subtest: parseGpx handles self-closing <name /> and <extensions>, and avoids ReDoS on malformed XML
ok 11 - parseGpx handles self-closing <name /> and <extensions>, and avoids ReDoS on malformed XML
  ---
  duration_ms: 3.1105
  type: 'test'
  ...
# careful
# 1  road  169  6967  slides 0  crash 4  top 110  air 6.1
# 2  road  153  6266  slides 0  crash 1  top 93  air 4.8
# 3  road  177  7433  slides 0  crash 3  top 94  air 4.5
# 4  road  163  8550  slides 0  crash 1  top 95  air 7.5
# 5  road  163  9042  slides 0  crash 2  top 102  air 7.3
# 6  road  171  7518  slides 0  crash 5  top 89  air 4.5
# 7  road  168  5669  slides 0  crash 4  top 98  air 6.5
# 8  road  171  6289  slides 0  crash 5  top 85  air 2.0
# 9  road  164  5834  slides 0  crash 3  top 91  air 3.5
# 10  road  157  7852  slides 0  crash 0  top 97  air 4.0
# 11  road  167  7606  slides 0  crash 5  top 113  air 6.7
# 12  road  167  7530  slides 0  crash 4  top 94  air 6.0
# reckless
# 1  road  121  slides 2  bag true  crash 1  top 134
# 2  road  119  slides 2  bag true  crash 1  top 113
# 3  road  142  slides 2  bag true  crash 6  top 115
# 4  road  138  slides 2  bag true  crash 2  top 116
# 5  road  130  slides 1  bag true  crash 3  top 129
# 6  road  137  slides 2  bag true  crash 5  top 110
# 7  road  152  slides 1  bag true  crash 5  top 112
# 8  road  128  slides 0  bag true  crash 1  top 91
# 9  road  128  slides 1  bag true  crash 1  top 111
# 10  road  127  slides 0  bag true  crash 1  top 113
# 11  road  133  slides 1  bag true  crash 2  top 114
# 12  road  129  slides 0  bag true  crash 2  top 111 
# totals 14 0
# lips 118, flew 105, clean 118, mean air 0.93
# plan caught 92% of slab, 28% false alarms
# held 0.13 road { clean: 0, up: 0, plan: 0 }
# days 327 low..high [ 100, 120, 68, 39 ] forecast { '': 312, more: 7, less: 7, null: 1 } real wind 172
# skyline slides careful 0 blind 2 
#  2024-11-20 Considerable road 161s crash 3 top 42
#  2024-12-31 Considerable road 155s crash 6 top 40
#  2025-02-10 Low road 181s crash 6 top 42
#  2025-03-23 High road 170s crash 7 top 40
#  2025-05-03 Low road 151s crash 2 top 41
#  2026-01-05 Considerable road 186s crash 6 top 42
#  2026-02-15 Moderate road 140s crash 3 top 42
#  2026-03-28 Low road 187s crash 6 top 43
# yodelin slides careful 2 blind 2 
#  2024-11-20 Considerable road 124s crash 4 top 39
#  2024-12-31 Considerable road 129s crash 9 top 39
#  2025-02-10 Low road 129s crash 5 top 41
#  2025-03-23 High road 128s crash 3 top 40
#  2025-05-03 Low road 120s crash 3 top 39
#  2026-01-05 Considerable road 117s crash 1 top 39
#  2026-02-15 Moderate buried 99s crash 3 top 38
#  2026-03-28 Low road 129s crash 4 top 39
# yodelin-back slides careful 1 blind 3 
#  2024-11-20 Considerable road 136s crash 5 top 41
#  2024-12-31 Considerable road 124s crash 4 top 41
#  2025-02-10 Low road 143s crash 7 top 43
#  2025-03-23 High road 152s crash 8 top 41
#  2025-05-03 Low road 147s crash 7 top 42
#  2026-01-05 Considerable road 150s crash 7 top 40
#  2026-02-15 Moderate road 145s crash 7 top 44
#  2026-03-28 Low road 129s crash 5 top 42
# heather slides careful 0 blind 1 
#  2024-11-20 Considerable road 230s crash 4 top 41
#  2024-12-31 Considerable road 227s crash 5 top 40
#  2025-02-10 Low road 211s crash 4 top 42
#  2025-03-23 High road 209s crash 5 top 40
#  2025-05-03 Low road 209s crash 5 top 40
#  2026-01-05 Considerable road 206s crash 3 top 40
#  2026-02-15 Moderate road 226s crash 2 top 40
#  2026-03-28 Low road 214s crash 4 top 41
# licht-ne slides careful 1 blind 2 
#  2024-11-20 Considerable road 110s crash 2 top 39
#  2024-12-31 Considerable road 124s crash 3 top 40
#  2025-02-10 Low road 99s crash 2 top 42
#  2025-03-23 High road 117s crash 0 top 41
#  2025-05-03 Low road 105s crash 1 top 43
#  2026-01-05 Considerable road 122s crash 2 top 41
#  2026-02-15 Moderate road 114s crash 1 top 42
#  2026-03-28 Low road 127s crash 4 top 49
# licht-s slides careful 2 blind 2 
#  2024-11-20 Considerable road 97s crash 4 top 42
#  2024-12-31 Considerable road 113s crash 9 top 43
#  2025-02-10 Low road 103s crash 5 top 41
#  2025-03-23 High road 105s crash 6 top 43
#  2025-05-03 Low road 118s crash 9 top 49
#  2026-01-05 Considerable road 102s crash 4 top 44
#  2026-02-15 Moderate buried 103s crash 8 top 43
#  2026-03-28 Low road 109s crash 9 top 59
# licht-sw slides careful 1 blind 6 
#  2024-11-20 Considerable road 89s crash 3 top 41
#  2024-12-31 Considerable road 102s crash 6 top 43
#  2025-02-10 Low road 95s crash 5 top 43
#  2025-03-23 High road 91s crash 4 top 44
#  2025-05-03 Low road 82s crash 0 top 43
#  2026-01-05 Considerable road 99s crash 4 top 43
#  2026-02-15 Moderate buried 33s crash 1 top 45
#  2026-03-28 Low road 80s crash 0 top 43
# mcc-s slides careful 0 blind 0 
#  2024-11-20 Considerable road 63s crash 3 top 46
#  2024-12-31 Considerable road 57s crash 0 top 61
#  2025-02-10 Low road 67s crash 3 top 42
#  2025-03-23 High road 59s crash 1 top 45
#  2025-05-03 Low road 58s crash 1 top 47
#  2026-01-05 Considerable road 61s crash 1 top 46
#  2026-02-15 Moderate road 57s crash 0 top 41
#  2026-03-28 Low road 61s crash 1 top 50
# mcc-n slides careful 2 blind 7 
#  2024-11-20 Considerable road 114s crash 5 top 47
#  2024-12-31 Considerable road 116s crash 4 top 90
#  2025-02-10 Low road 107s crash 4 top 83
#  2025-03-23 High road 116s crash 3 top 43
#  2025-05-03 Low road 119s crash 4 top 41
#  2026-01-05 Considerable road 112s crash 4 top 81
#  2026-02-15 Moderate road 120s crash 6 top 83
#  2026-03-28 Low road 119s crash 6 top 46
# mcc-e slides careful 1 blind 2 
#  2024-11-20 Considerable road 116s crash 3 top 41
#  2024-12-31 Considerable road 188s crash 8 top 42
#  2025-02-10 Low road 117s crash 5 top 41
#  2025-03-23 High road 129s crash 5 top 42
#  2025-05-03 Low road 123s crash 9 top 41
#  2026-01-05 Considerable road 195s crash 8 top 41
#  2026-02-15 Moderate road 125s crash 5 top 41
#  2026-03-28 Low road 127s crash 4 top 40
# skyline up 1.5h gain 1373 grade 31 too steep 36 exposed 76 1 0
# yodelin up 1.5h gain 1305 grade 26 too steep 84 exposed 0 0
# yodelin-back up 2.9h gain 2042 grade 26 too steep 96 exposed 1178 0 2! 0 2
# heather up 2.3h gain 1302 grade 23 too steep 0 exposed 0 0
# licht-ne up 2.4h gain 996 grade 28 too steep 36 exposed 497 2 0 2!
# licht-s up 3.3h gain 2009 grade 30 too steep 228 exposed 571 2! 2 0 0
# licht-sw up 3.1h gain 1931 grade 30 too steep 72 exposed 196 0 0
# mcc-s up 2.6h gain 938 grade 36 too steep 48 exposed 152 0 2
# mcc-n up 3.3h gain 1628 grade 60 too steep 108 exposed 1053 0 2! 2! 2
# mcc-e up 2.5h gain 1182 grade 31 too steep 60 exposed 749 0 2! 2
# link 1792 characters for 133 s
# mph in 1.2 s: start 31 coast 26 tap 13 held 5 brake 10 mash 9
# weather { storm: 64, clear: 181, wet: 48, grey: 34 }
# corn days 34
# 8 AM 10487 noon 22763 corn m 1342
# pillows: 31 stacks, 31 gave three or more, 119 bounced
# couloirs: 6 of 12 clean, 6 slid
# {
#   classic: {
#     trees: 1522.6666666666667,
#     tall: 10.999081991729327,
#     top: 0.537096589746867,
#     low: 0.4622144765757616
#   },
#   volcano: {
#     trees: 113,
#     tall: 10.992170524667017,
#     top: 0.5182839323791381,
#     low: 0.4589547684562758
#   },
#   forest: {
#     trees: 2183.6666666666665,
#     tall: 24.99903075583279,
#     top: 0.5221366543696243,
#     low: 0.46536492211767416
#   },
#   bowl: {
#     trees: 1300.3333333333333,
#     tall: 10.999081991729327,
#     top: 0.7116286338446846,
#     low: 0.479665629994817
#   }
# }
# sled: 16 of 16 up, 29 s looking, 42 s not
# Subtest: terrain is deterministic and descends
ok 12 - terrain is deterministic and descends
  ---
  duration_ms: 4.145885
  type: 'test'
  ...
# Subtest: a careful skier reaches the road on most seeds
ok 13 - a careful skier reaches the road on most seeds
  ---
  duration_ms: 1887.388155
  type: 'test'
  ...
# Subtest: ignoring wind loading triggers slides; reading it mostly does not
ok 14 - ignoring wind loading triggers slides; reading it mostly does not
  ---
  duration_ms: 4950.900544
  type: 'test'
  ...
# Subtest: wind lips throw you and most can be landed
ok 15 - wind lips throw you and most can be landed
  ---
  duration_ms: 222.60432
  type: 'test'
  ...
# Subtest: every zone has a real cliff
ok 16 - every zone has a real cliff
  ---
  duration_ms: 1.338289
  type: 'test'
  ...
# Subtest: state never becomes NaN under random input
ok 17 - state never becomes NaN under random input
  ---
  duration_ms: 35.725336
  type: 'test'
  ...
# Subtest: planning reads slope and aspect the way the mountain is built
ok 18 - planning reads slope and aspect the way the mountain is built
  ---
  duration_ms: 54.048655
  type: 'test'
  ...
# Subtest: a line only goes down, and holding it pays
ok 19 - a line only goes down, and holding it pays
  ---
  duration_ms: 630.482826
  type: 'test'
  ...
# Subtest: last winter: the brief never leaks the day, and the default is this date last year
ok 20 - last winter: the brief never leaks the day, and the default is this date last year
  ---
  duration_ms: 12.451068
  type: 'test'
  ...
# Subtest: forecast wording
ok 21 - forecast wording
  ---
  duration_ms: 0.578651
  type: 'test'
  ...
# Subtest: real lines match the survey and can be skied
ok 22 - real lines match the survey and can be skied
  ---
  duration_ms: 41349.567461
  type: 'test'
  ...
# Subtest: every real run starts by going down, even hands off
ok 23 - every real run starts by going down, even hands off
  ---
  duration_ms: 495.09049
  type: 'test'
  ...
# Subtest: a rating you enter replaces the estimate and changes the mountain
ok 24 - a rating you enter replaces the estimate and changes the mountain
  ---
  duration_ms: 9.126308
  type: 'test'
  ...
# Subtest: a suggested track reaches the top, skins well and is not avalanche advice
ok 25 - a suggested track reaches the top, skins well and is not avalanche advice
  ---
  duration_ms: 437.000858
  type: 'test'
  ...
# Subtest: a run packs into a link, plays back where it was skied, and bad links are refused
ok 26 - a run packs into a link, plays back where it was skied, and bad links are refused
  ---
  duration_ms: 369.534426
  type: 'test'
  ...
# Subtest: a skid dumps speed, holds the course, keeps linked turns, and is rough on slab
ok 27 - a skid dumps speed, holds the course, keeps linked turns, and is rough on slab
  ---
  duration_ms: 27.926615
  type: 'test'
  ...
# Subtest: the version matches the latest update, and a wardrobe survives bad data
ok 28 - the version matches the latest update, and a wardrobe survives bad data
  ---
  duration_ms: 4.903037
  type: 'test'
  ...
# Subtest: a run is weighed against the day, and its measurements hold together
ok 29 - a run is weighed against the day, and its measurements hold together
  ---
  duration_ms: 0.672153
  type: 'test'
  ...
# Subtest: the log judges decisions, not luck
ok 30 - the log judges decisions, not luck
  ---
  duration_ms: 0.437985
  type: 'test'
  ...
# Subtest: measurements sharpen the brief, and nothing after dawn leaks into it
ok 31 - measurements sharpen the brief, and nothing after dawn leaks into it
  ---
  duration_ms: 32.742032
  type: 'test'
  ...
# Subtest: safe spots are gentle, clear above, and stopping in one banks the score
ok 32 - safe spots are gentle, clear above, and stopping in one banks the score
  ---
  duration_ms: 276.433603
  type: 'test'
  ...
# Subtest: a partner follows, waits when asked, calls the loaded side and keeps quiet in a slide
ok 33 - a partner follows, waits when asked, calls the loaded side and keeps quiet in a slide
  ---
  duration_ms: 105.98004
  type: 'test'
  ...
# Subtest: a GPX track lands on the right run, in the right place
ok 34 - a GPX track lands on the right run, in the right place
  ---
  duration_ms: 5.875337
  type: 'test'
  ...
# Subtest: the practice mountain starts on a groomer, and the gate is the way out
ok 35 - the practice mountain starts on a groomer, and the gate is the way out
  ---
  duration_ms: 5.783083
  type: 'test'
  ...
# Subtest: the pit draws the layers the brief guessed at, from before that morning only
ok 36 - the pit draws the layers the brief guessed at, from before that morning only
  ---
  duration_ms: 164.953208
  type: 'test'
  ...
# Subtest: the day goes by on the climb: sunrise, sunset, and skipping ahead never skips a decision
ok 37 - the day goes by on the climb: sunrise, sunset, and skipping ahead never skips a decision
  ---
  duration_ms: 145.364104
  type: 'test'
  ...
# Subtest: your own times: the clock speaks up once, and a late start is a risk the map showed
ok 38 - your own times: the clock speaks up once, and a late start is a risk the map showed
  ---
  duration_ms: 182.537228
  type: 'test'
  ...
# Subtest: which morning: a fair pair, judged before 7 AM and never on how the day went
ok 39 - which morning: a fair pair, judged before 7 AM and never on how the day went
  ---
  duration_ms: 188.024587
  type: 'test'
  ...
# Subtest: a snowpack test reads the slab under it, repeats itself, and is never a promise
ok 40 - a snowpack test reads the slab under it, repeats itself, and is never a promise
  ---
  duration_ms: 75.135917
  type: 'test'
  ...
# Subtest: the weather on the hill comes from the brief, and never from what the day did
ok 41 - the weather on the hill comes from the brief, and never from what the day did
  ---
  duration_ms: 8.575459
  type: 'test'
  ...
# Subtest: deep snow is slower and pays more, and in flat light the trees pay again
ok 42 - deep snow is slower and pays more, and in flat light the trees pay again
  ---
  duration_ms: 62.99886
  type: 'test'
  ...
# Subtest: the sun goes round, and spring snow thaws in that order
ok 43 - the sun goes round, and spring snow thaws in that order
  ---
  duration_ms: 29.437708
  type: 'test'
  ...
# Subtest: picking the right hour pays, and soaked steep slopes are the ones to stay off
ok 44 - picking the right hour pays, and soaked steep slopes are the ones to stay off
  ---
  duration_ms: 760.395765
  type: 'test'
  ...
# Subtest: a link remembers the hour, and older links still open
ok 45 - a link remembers the hour, and older links still open
  ---
  duration_ms: 9.193489
  type: 'test'
  ...
# Subtest: gear trades one thing for another, and stock gear changes nothing
ok 46 - gear trades one thing for another, and stock gear changes nothing
  ---
  duration_ms: 59.534178
  type: 'test'
  ...
# Subtest: pillow lines bounce, and threading two close trees pays only when they are close
ok 47 - pillow lines bounce, and threading two close trees pays only when they are close
  ---
  duration_ms: 271.85109
  type: 'test'
  ...
# Subtest: every practice mountain has a couloir: steep, walled in, and worth more clean
ok 48 - every practice mountain has a couloir: steep, walled in, and worth more clean
  ---
  duration_ms: 567.565106
  type: 'test'
  ...
# Subtest: each kind of mountain has its own character, and reading wind pays on all of them
ok 49 - each kind of mountain has its own character, and reading wind pays on all of them
  ---
  duration_ms: 8004.053004
  type: 'test'
  ...
# Subtest: the snowmobile gets up every kind of mountain, and looking where you go is quicker
ok 50 - the snowmobile gets up every kind of mountain, and looking where you go is quicker
  ---
  duration_ms: 860.732476
  type: 'test'
  ...
# Subtest: a controller steers smoothly, ignores drift, and odd devices are left alone
ok 51 - a controller steers smoothly, ignores drift, and odd devices are left alone
  ---
  duration_ms: 0.443338
  type: 'test'
  ...
# Subtest: keys can be changed or traded, and settings survive bad data
ok 52 - keys can be changed or traded, and settings survive bad data
  ---
  duration_ms: 0.673549
  type: 'test'
  ...
# Subtest: the big map: ridges throw shade away from the sun, and the loaded side matches the topo map
ok 53 - the big map: ridges throw shade away from the sun, and the loaded side matches the topo map
  ---
  duration_ms: 4.832987
  type: 'test'
  ...
# Subtest: drop-in times: five on a corn day, two on a clear one, none under cloud
ok 54 - drop-in times: five on a corn day, two on a clear one, none under cloud
  ---
  duration_ms: 0.343144
  type: 'test'
  ...
# Subtest: season goals pay for good calls, never for luck, and survive bad data
ok 55 - season goals pay for good calls, never for luck, and survive bad data
  ---
  duration_ms: 0.686034
  type: 'test'
  ...
# Subtest: each season goal can be reached: there is corn facing three ways, and timber on a storm day
ok 56 - each season goal can be reached: there is corn facing three ways, and timber on a storm day
  ---
  duration_ms: 325.165462
  type: 'test'
  ...
# Subtest: slow frames blur the picture only when that makes them faster
ok 57 - slow frames blur the picture only when that makes them faster
  ---
  duration_ms: 0.996852
  type: 'test'
  ...
# Subtest: a second look marks where the line crossed suspect slopes, from what the brief knew, and a line that keeps off them compares better
ok 58 - a second look marks where the line crossed suspect slopes, from what the brief knew, and a line that keeps off them compares better
  ---
  duration_ms: 283.247597
  type: 'test'
  ...
# Subtest: a second look survives an old log and a strange backup
ok 59 - a second look survives an old log and a strange backup
  ---
  duration_ms: 1.177135
  type: 'test'
  ...
# Subtest: two runs compare on the same day, and the calmer mark follows angle and wind, never taste
ok 60 - two runs compare on the same day, and the calmer mark follows angle and wind, never taste
  ---
  duration_ms: 4.249708
  type: 'test'
  ...
# Subtest: a trip report always says when it was and that it is a game, and its words fit
ok 61 - a trip report always says when it was and that it is a game, and its words fit
  ---
  duration_ms: 3.263987
  type: 'test'
  ...
# Subtest: two days in a row: the first wind side stays suspect on the second day, weaker, and only on a trip
ok 62 - two days in a row: the first wind side stays suspect on the second day, weaker, and only on a trip
  ---
  duration_ms: 86.884953
  type: 'test'
  ...
# Subtest: two days in a row: notes carry over, both calls are judged, and a grim day is told plainly
ok 63 - two days in a row: notes carry over, both calls are judged, and a grim day is told plainly
  ---
  duration_ms: 13.51338
  type: 'test'
  ...
# Subtest: the two-day report: both days dated, warnings first, and saved lines checked
ok 64 - the two-day report: both days dated, warnings first, and saved lines checked
  ---
  duration_ms: 4.251763
  type: 'test'
  ...
# Subtest: signs on the climb become notes that say which way the slope faced
ok 65 - signs on the climb become notes that say which way the slope faced
  ---
  duration_ms: 196.713148
  type: 'test'
  ...
# Subtest: the guided first day: offered once, teaches from the brief alone, and can be planned clean
ok 66 - the guided first day: offered once, teaches from the brief alone, and can be planned clean
  ---
  duration_ms: 8.044785
  type: 'test'
  ...
# Subtest: today's day: same for everyone, steady as days are added, first try counts, and sharing gives nothing away
ok 67 - today's day: same for everyone, steady as days are added, first try counts, and sharing gives nothing away
  ---
  duration_ms: 30.64461
  type: 'test'
  ...
# Subtest: Robin has an opinion: some days, sometimes right, and only the map tells you which
ok 68 - Robin has an opinion: some days, sometimes right, and only the map tells you which
  ---
  duration_ms: 8919.7746
  type: 'test'
  ...
# Subtest: plan B: the last look uses what the climb showed, and judges using it, not luck
ok 69 - plan B: the last look uses what the climb showed, and judges using it, not luck
  ---
  duration_ms: 57.828067
  type: 'test'
  ...
# Subtest: beacon practice: the hints lead to the bag, care beats rushing, and it is never a person
ok 70 - beacon practice: the hints lead to the bag, care beats rushing, and it is never a person
  ---
  duration_ms: 93.421639
  type: 'test'
  ...
# Subtest: calling the danger: what moved the estimate is in the brief, quiet days are judged gently, and the first call counts
ok 71 - calling the danger: what moved the estimate is in the brief, quiet days are judged gently, and the first call counts
  ---
  duration_ms: 140.952142
  type: 'test'
  ...
# Subtest: the season picture: good calls first, no points, always marked as a game, and a strange log cannot break it
ok 72 - the season picture: good calls first, no points, always marked as a game, and a strange log cannot break it
  ---
  duration_ms: 1.952304
  type: 'test'
  ...
# Subtest: the ten days before: only what was on record that morning, and the days that matter are there in the numbers
ok 73 - the ten days before: only what was on record that morning, and the days that matter are there in the numbers
  ---
  duration_ms: 101.950015
  type: 'test'
  ...
# Subtest: a morning sent to a friend: comes back whole, gives nothing away, and anything odd is refused
ok 74 - a morning sent to a friend: comes back whole, gives nothing away, and anything odd is refused
  ---
  duration_ms: 3.676483
  type: 'test'
  ...
# Subtest: the climb: the map and the 3D view walk the same one, kick turns wait, and choices end it the same way
ok 75 - the climb: the map and the 3D view walk the same one, kick turns wait, and choices end it the same way
  ---
  duration_ms: 1354.518445
  type: 'test'
  ...
# Subtest: changing over: only a real mistake is a fumble, and its minutes move the clock and nothing else
ok 76 - changing over: only a real mistake is a fumble, and its minutes move the clock and nothing else
  ---
  duration_ms: 2321.995214
  type: 'test'
  ...
# Subtest: a run keeps the light it was skied in, and links from before still open
ok 77 - a run keeps the light it was skied in, and links from before still open
  ---
  duration_ms: 0.937155
  type: 'test'
  ...
# Subtest: leave word: the note says what the plan says, and the end of the day holds you to it
ok 78 - leave word: the note says what the plan says, and the end of the day holds you to it
  ---
  duration_ms: 573.968526
  type: 'test'
  ...
# Subtest: the suggested track is direct, and a lucky low day is not called a careful plan
ok 79 - the suggested track is direct, and a lucky low day is not called a careful plan
  ---
  duration_ms: 117.71501
  type: 'test'
  ...
# Subtest: a field note is set beside what the game really gave you, and never on a grim day
ok 80 - a field note is set beside what the game really gave you, and never on a grim day
  ---
  duration_ms: 2159.788769
  type: 'test'
  ...
# Subtest: field notes add up to what you tend to miss, and a strange backup cannot break it
ok 81 - field notes add up to what you tend to miss, and a strange backup cannot break it
  ---
  duration_ms: 1.5916
  type: 'test'
  ...
# Subtest: the wind leaves marks that match the brief, and never give the slab away or call a slope safe
ok 82 - the wind leaves marks that match the brief, and never give the slab away or call a slope safe
  ---
  duration_ms: 2204.328675
  type: 'test'
  ...
# Subtest: one run, one week: judged on what each morning showed, never on how it turned out
ok 83 - one run, one week: judged on what each morning showed, never on how it turned out
  ---
  duration_ms: 956.091501
  type: 'test'
  ...
# Subtest: which way did it blow: fair mornings, a spot with something to read, and the clue never names the wind
ok 84 - which way did it blow: fair mornings, a spot with something to read, and the clue never names the wind
  ---
  duration_ms: 1454.440817
  type: 'test'
  ...
# Subtest: dig in the right place: judged on the map only, no digging under a loaded slope, and a match is never a promise
ok 85 - dig in the right place: judged on the map only, no digging under a loaded slope, and a match is never a promise
  ---
  duration_ms: 1692.720436
  type: 'test'
  ...
# Subtest: what is below you: trees, gullies, cliffs or open ground, read from the hill alone, and open never means safe
ok 86 - what is below you: trees, gullies, cliffs or open ground, read from the hill alone, and open never means safe
  ---
  duration_ms: 543.685925
  type: 'test'
  ...
# Subtest: how steep is it: slopes you can see, measured fairly, and the end says which way you lean
ok 87 - how steep is it: slopes you can see, measured fairly, and the end says which way you lean
  ---
  duration_ms: 461.803687
  type: 'test'
  ...
# Subtest: where would you stop: judged from the map alone, with a good answer on every slope
ok 88 - where would you stop: judged from the map alone, with a good answer on every slope
  ---
  duration_ms: 8192.137413
  type: 'test'
  ...
# Subtest: binoculars: every sign is really in view, comes from the morning alone, and nothing seen is never good news
ok 89 - binoculars: every sign is really in view, comes from the morning alone, and nothing seen is never good news
  ---
  duration_ms: 17116.53237
  type: 'test'
  ...
# Subtest: plan your stops: checked from the map alone, a better spot when there is one, and a partner who waits
ok 90 - plan your stops: checked from the map alone, a better spot when there is one, and a partner who waits
  ---
  duration_ms: 2891.615642
  type: 'test'
  ...
# Subtest: look back up: only after a clean run, the morning’s signs in the afternoon’s light, and no false comfort
ok 91 - look back up: only after a clean run, the morning’s signs in the afternoon’s light, and no false comfort
  ---
  duration_ms: 234.510171
  type: 'test'
  ...
# Subtest: turn the wind: agrees with the map on the real one, changes nothing, and never calls a line safe
ok 92 - turn the wind: agrees with the map on the real one, changes nothing, and never calls a line safe
  ---
  duration_ms: 251.580059
  type: 'test'
  ...
# Subtest: talk before you drop: skipping costs a little, nobody is left behind, and a grim day says nothing
ok 93 - talk before you drop: skipping costs a little, nobody is left behind, and a grim day says nothing
  ---
  duration_ms: 20.521953
  type: 'test'
  ...
1..93
# tests 93
# suites 0
# pass 93
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 115586.959558
npm notice
npm notice New major version of npm available! 10.9.9 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
