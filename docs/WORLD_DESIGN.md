# World campaign design: Aldermere

The default campaign ("World") is set in **Aldermere**, an invented continent: one connected world of 7 cities and 36 districts. Nothing in it is a real place. Real street networks were used only as a loose style reference (see "What is learned from real data").

## The world

| City | Districts | Character |
|---|---|---|
| Pennywick | 4 | harbour village on the Southern Sea: the tutorial-easy start |
| Brackenford | 5 | market town on the River Brack |
| Highmoor | 4 | moorland villages, snow, a pass |
| Orrinmere | 5 | lakeside university city on Lake Orrin |
| Sunreach | 4 | hot palm coast, lagoon and airfield |
| Port Calloway | 6 | docks, old grid, island, downtown |
| Vellamore | 8 | the capital: river, rings, diagonals; the last district, **Vellamore Crown**, is the "world capital" |

The 36 districts are tiled by a guillotine tree (`tools/world/world_data.js`, `tree`) into one 16900 x 14060 unit world. Every district frame touches its neighbours; the largest sliver between two frames is 80 units (whole-cell tiling) and the 3D world bridges it with the gate road. World-wide water (the Southern Sea, Lake Orrin, Kettle Tarn, the Rivers Brack, Vell and Palm) is defined once in world coordinates and clipped to each district, so coasts and rivers continue across borders.

## What is generated and what is authored

* **Authored (data):** world tree, city names and colours, district names, archetypes, sizes, node targets, seeds, climates, blurbs, mayor letters, landmark names, world features (sea, lakes, rivers), difficulty ramp.
* **Generated at run time (`tools/world/world_arch.js`, deterministic from the seed):** every street, bridge, park, wood, zone and landmark position of every district. 15 archetypes: harbour village, coastal, river town, old grid core, downtown with diagonals, ring-road suburb, hill suburb, cul-de-sac suburb, mountain pass, industrial strip, university quarter, airport, lakeside, bridge/island, capital.
* Roads continue across district borders: both sides compute the same list of gates (`WG.gates`) and each district grows a road from every gate.
* Street names come from per-city invented lists. Output is the game's `ff` format (`src:'invented'`), built by `WG.district(id)` and handed to the existing `buildCityFF`.
* Determinism: the generator uses only exact arithmetic (+ - * / sqrt, no trig or pow, a custom hash RNG) and rounds output to 0.1, so the same node ids appear on every device and saved games load identically. `node tools/world/test_world.js` builds everything twice and compares byte for byte. Each district also stores the street-spacing factor `k` found by `tools/world/tune_k.js` (`world_k.js`), so the game builds a district in one pass.

## What is learned from real data

`tools/world/measure_style.py` reads the Bridgeport OpenStreetMap extract that is already bundled and writes `style_stats.json` (block length, curvature, junction mix, dead-end share, branch spacing). These statistics set generator parameters. No real coordinates, shapes or names reach the output. Credits: "invented, inspired by statistics of real street networks (OpenStreetMap contributors, ODbL)".

## Surroundings (the neighbours are the next levels)

The playable district is drawn by the normal game. Around it the existing world renderer (`worldLayout`, `worldRect`, `farTown`, `T.world`) draws the nearest districts (the neighbours plus the next ring, at most 13) at low detail with their real generated roads, parks and water, slightly dimmed while not yet reached. Districts further away are plain ground with the world's sea, lakes and rivers cut into them, and a few woods, so the camera never sees empty space; the world edge is the engine's mountain rim and the sea to the south.

When a district is cleared and you move on, it is simply a neighbour of the next one: it is drawn in full colour and detail ("reached"), while districts you have not reached stay a little lower, sparser and dimmer, as for the other campaigns. Completing a district opens its neighbours on the campaign map (a district opens when a neighbour that comes earlier in the campaign is cleared; the first is always open).

## Difficulty ramp

`tools/world/world_ramp.js` is data plus a linear interpolation, with t = level / 35. Level 1: 40 riders a day for 2 days, patience 96 s, goals 50% / give up under 50 / $200 profit, no events, no required routes (one route wins). Growth: riders per day 40 to 940, patience 96 to 46, goal share 50% to 86%, bigger maps (about 75 to 590 nodes), days 2 to 5, events introduced one kind at a time (closures from level 4, concerts from 7, breakdowns from 11, storms and fog from 16, parades from 22, accidents, floods and snow from 28), morning event chances from level 12 and midday ones from level 15, extra requirements: routes (2 from level 6 up to 5), buses (4 from level 12 up to 16), stops (10 from level 17 up to 22). A missed requirement means the district is not cleared (no star). Stars stay capped at 3 (the three core goals).

Difficulty chart (generated by `node tools/world/test_world.js --chart`; nodes are the generator's count, the game counts about the same; R/B/S = required routes/buses/stops; Events = number of event types allowed):

| # | District | City | Archetype | Size | Nodes | Riders/day | Days | Patience | Goal sat/gave/profit | Needs | Events |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Quay Row | Pennywick | village | 15x9 | 74 | 40 | 2 | 150 | 50% / 50 / $200 |  | 0 |
| 2 | Ferry Landing | Pennywick | rivertown | 17x11 | 116 | 50 | 2 | 147 | 52% / 55 / $300 |  | 0 |
| 3 | Lantern Hill | Pennywick | hillsub | 17x15 | 165 | 60 | 2 | 144 | 55% / 65 / $350 |  | 0 |
| 4 | Saltmarsh Road | Pennywick | coastal | 15x17 | 153 | 70 | 3 | 141 | 57% / 110 / $450 |  | 1 |
| 5 | Old Brackenford | Brackenford | oldgrid | 34x16 | 335 | 85 | 3 | 139 | 59% / 125 / $600 |  | 1 |
| 6 | Tannery Bend | Brackenford | rivertown | 16x19 | 236 | 95 | 3 | 136 | 61% / 135 / $750 | 2R | 1 |
| 7 | Bracken Heights | Brackenford | hillsub | 16x19 | 273 | 110 | 3 | 133 | 63% / 145 / $900 | 2R | 2 |
| 8 | Millrace Yard | Brackenford | industrial | 16x20 | 263 | 120 | 3 | 130 | 64% / 150 / $1050 | 2R | 2 |
| 9 | Westgate Ring | Brackenford | ringsub | 16x20 | 292 | 140 | 3 | 128 | 65% / 165 / $1200 | 2R | 2 |
| 10 | Moorgate | Highmoor | hillsub | 16x23 | 295 | 155 | 3 | 125 | 66% / 180 / $1350 | 2R | 2 |
| 11 | Heather Row | Highmoor | oldgrid | 16x24 | 257 | 175 | 3 | 123 | 67% / 190 / $1500 | 2R | 3 |
| 12 | Kettle Tarn | Highmoor | lakeside | 16x24 | 305 | 195 | 3 | 120 | 69% / 195 / $1750 | 2R 4B | 3 |
| 13 | Windcutter Pass | Highmoor | pass | 16x23 | 325 | 215 | 3 | 118 | 70% / 200 / $2100 | 2R 4B | 3 |
| 14 | Orrin Wharf | Orrinmere | lakeside | 33x15 | 342 | 230 | 3 | 116 | 71% / 205 / $2400 | 3R 4B | 3 |
| 15 | Collegiate Quarter | Orrinmere | campus | 33x15 | 378 | 250 | 4 | 113 | 72% / 275 / $2750 | 3R 4B | 3 |
| 16 | Millbrook Commons | Orrinmere | ringsub | 33x15 | 335 | 270 | 4 | 111 | 73% / 275 / $3050 | 3R 4B | 5 |
| 17 | Pinewood Close | Orrinmere | cul | 33x15 | 356 | 295 | 4 | 109 | 74% / 270 / $3400 | 3R 4B 10S | 5 |
| 18 | Long Shore | Orrinmere | lakeside | 34x31 | 381 | 315 | 4 | 106 | 75% / 265 / $3700 | 3R 4B 10S | 5 |
| 19 | Palm Parade | Sunreach | coastal | 26x34 | 403 | 335 | 4 | 104 | 76% / 265 / $4050 | 3R 4B 10S | 5 |
| 20 | Lagoon Flats | Sunreach | island | 26x33 | 449 | 355 | 4 | 102 | 77% / 275 / $4350 | 3R 4B 10S | 5 |
| 21 | Aerodrome Field | Sunreach | airport | 26x33 | 428 | 380 | 4 | 100 | 77% / 280 / $4700 | 3R 8B 10S | 5 |
| 22 | Citrus Exchange | Sunreach | downtown | 26x33 | 472 | 400 | 4 | 98 | 78% / 290 / $5000 | 3R 8B 10S | 6 |
| 23 | Calloway Docks | Port Calloway | industrial | 33x16 | 471 | 425 | 4 | 96 | 79% / 295 / $5500 | 4R 8B 10S | 6 |
| 24 | Customs Quarter | Port Calloway | oldgrid | 33x16 | 457 | 445 | 4 | 95 | 79% / 300 / $6000 | 4R 8B 10S | 6 |
| 25 | Breakwater Isle | Port Calloway | island | 33x16 | 496 | 470 | 4 | 93 | 80% / 305 / $6500 | 4R 8B 10S | 6 |
| 26 | Lighthouse Point | Port Calloway | coastal | 33x16 | 420 | 490 | 4 | 91 | 80% / 310 / $7000 | 4R 8B 16S | 6 |
| 27 | Shipyard Row | Port Calloway | industrial | 34x16 | 454 | 515 | 4 | 89 | 81% / 310 / $7500 | 4R 8B 16S | 6 |
| 28 | Harbour Exchange | Port Calloway | downtown | 34x16 | 523 | 535 | 4 | 87 | 81% / 315 / $8000 | 4R 8B 16S | 9 |
| 29 | Riverside Gate | Vellamore | rivertown | 32x18 | 506 | 560 | 5 | 85 | 82% / 390 / $8500 | 4R 12B 16S | 9 |
| 30 | Garden Ward | Vellamore | ringsub | 34x18 | 497 | 590 | 5 | 83 | 83% / 395 / $9000 | 4R 12B 16S | 9 |
| 31 | Royal Academy | Vellamore | campus | 34x18 | 501 | 615 | 5 | 81 | 83% / 395 / $9500 | 4R 12B 16S | 9 |
| 32 | Old Vellamore | Vellamore | oldgrid | 30x30 | 548 | 645 | 5 | 79 | 84% / 395 / $10000 | 5R 12B 16S | 9 |
| 33 | Exchange Row | Vellamore | downtown | 30x30 | 530 | 675 | 5 | 78 | 84% / 395 / $10500 | 5R 12B 22S | 9 |
| 34 | Crown Heights | Vellamore | hillsub | 51x18 | 531 | 705 | 5 | 76 | 85% / 390 / $11000 | 5R 12B 22S | 9 |
| 35 | Vellamore Airfield | Vellamore | airport | 50x18 | 557 | 730 | 5 | 74 | 85% / 385 / $11500 | 5R 16B 22S | 9 |
| 36 | Vellamore Crown | Vellamore | capital | 40x30 | 600 | 760 | 5 | 72 | 86% / 380 / $12000 | 5R 16B 22S | 9 |

## One growing city (merging districts)

The World campaign is a single city that grows. Clearing a district does not reload anything: you choose a neighbour on the world map, and its streets are merged into the running city. Stops, routes, buses, riders, money, the day and the season carry on.

* **Model.** `WDM.list` is the ordered list of merged districts (saved in the save slot as `wdm`, and in `localStorage` as `rhr.wdrun`). The city's street graph (`wdGraph`) is the districts' own graphs placed at their layout positions, in merge order, each followed by the border roads that join it to the earlier ones (the gate roads of both sides, bridged across the gap of up to 80 units). Node and edge ids are append-only: merging never renumbers anything (`wdMerge` verifies this before it changes the game, and refuses otherwise; `test_merge.js` checks it again). When a district lies north or west of the city, every position shifts by the same amount; ids do not move.
* **Progression.** `wdMergeable()` = districts next to the merged set that come earlier in the campaign (`WG.parents`). After the goals of the newest district are met, the win card offers "Choose the next district to join"; the world map shows the city as one green region, mergeable neighbours dashed, locked ones dimmed, and its button reads "Merge X into your city". The newest district's ramp row (riders a day, patience, profit target, extra goals) applies to the whole city, so the demand grows with the city. Its extra required goal is "connect X to the rest of the city" (one route that has stops both in the new streets and in the old ones). Each merge pays an opening grant of 40% of that district's starting cash. Goals are counted per district (delivered, gave up, profit restart at each merge, days count from the merge); stars stay keyed by the district's level index. A short reveal eases the camera out to the larger city.
* **Restart campaign** clears the World stars and the merged list; the next Start is district 1 alone. Connecticut and Classic are untouched. Districts opened by old saves (before merging existed) are cities of one.
* **Scale.** Edge keys are now `a*65536+b` (the limit was 4096 nodes). Rider destinations in a merged city are local (nearest of three random candidates). Street graph, building and ground generation are per merge, not per frame. The 3D world renders the merged city as one tile; every district that is not merged is plain ground (no near-neighbour window). See the measured numbers below for what a phone can carry.

## Tests

* `node tools/world/test_world.js`: layout, overlap, neighbours, byte-identical determinism, one decimal, gate matching, ramp monotone, level 1 tutorial easy, node budget.
* `node tools/world/check_levels.js <game.html> k0 k1`: loads each level in headless Chromium, builds the surroundings, runs selfCheck, prints nodes, frame size against the layout tile, draw calls.
* `node tools/world/test_merge.js <game.html> 8`: the growing city. Append-only ids after each of 8 merges, byte-identical merged graph on a rebuild, selfCheck 0 after every merge, stops, routes, buses and money survive, the connect goal, save and load of a 9 district city (second save equals the first).
* `node tools/world/play_merge.js <game.html> 5`: plays the first stages as one growing city.
* `node tools/world/play_world.js <game.html> one|scaled k0 k1`: plays a level with a scripted strategy through the game's own functions and prints delivered, gave up, profit, stars.

## Measured results (headless Chromium, software GL, so timings are pessimistic)

* All 36 districts load, are connected, have a frame size equal to their layout tile, and selfCheck returns 0 (`check_levels.js`). Game node counts 73 (level 1) to 594 (capital); draw calls 63 to 148 (`__rhr.info()`); triangles 69k to 1.4M in the biggest late districts at full quality (saver mode on level 33: 63 calls, 520k triangles).
* Scripted strategies (`play_world.js`): a single route with 3 buses clears level 1 (3 stars) and level 2 to 3; a bot that covers homes and workplaces and runs several routes clears levels 1, 3 and 6 and loses from level 10 on. That bot is far weaker than a person (stops are free for it, routes are naive chains), so levels 10 to 36 are **not verified winnable**; the ramp was eased once after the bot lost everything beyond level 3 (patience and demand were lowered, and the bot was not re-run on every level afterwards). Treat the late levels as untuned.
* `regress_world.js`: World is the default mode; Connecticut and Classic still start; Metropolis stays at index 22; old levels still load with selfCheck 0; save and load of a world level is exact.

## Growing city: measured numbers and scale strategy

Headless Chromium with software GL, `__rhr.info()` after `fitCam` (the whole city in view), the highest and lowest of six frames (the shadow pass doubles the count on every second frame). Districts merged in layout order from Quay Row.

| districts | nodes | homes | draw calls | triangles (no shadow pass / with) | view |
|---|---|---|---|---|---|
| 2 | 188 | 573 | 100 | 225k | 1200x760 |
| 4 | 503 | 1574 | 103 | 260k | 1200x760 |
| 6 | 1069 | 3263 | 111 to 151 | 497k / 876k | 1200x760 |
| 9 | 1850 | 5276 | 157 | 1.29M | 1200x760 |
| 2 | 188 | 573 | 89 | 152k | 390x780 (Saver) |
| 4 | 503 | 1574 | 89 | 260k | 390x780 (Saver) |
| 6 | 1069 | 3263 | 94 | 497k | 390x780 (Saver) |

Before the building and tree LOD below, the same runs gave 407k (2), 667k to 1.2M (4), 1.9M to 3.7M (6) and 4.7M (9) triangles. The 9 district phone run is not measured (the screenshot timed out in software GL).

What keeps it light:
* **Edge keys** are `a*65536+b`, so a city may have up to 65,536 nodes (it was 4096).
* **Build LOD.** From three merged districts the 3D city is built with the Saver look (plain boxes) whatever the graphics setting, with a third of the trees and the 20 triangle leaf blobs (`wdLodOn`, `build3D`). This took 6 districts from 1.9M to 0.5M triangles. The look of the first two districts is unchanged.
* **Local trips.** In a merged city a rider's destination is the nearest of three random candidates, so trips stay mostly inside the neighbourhood and the long cross-city flows do not drown the network.
* **One frame.** The merged city is a single tile of the 3D world; every district not yet merged is plain ground. The pathfinding caches are per network version, unchanged.
* **The cap.** One live city may have at most 1700 street nodes on desktop (about 8 districts of this world) and 1100 on phones (touch screens or Saver graphics, 6 districts in this world order, tested by `test_cap.js`). At the cap, merging is refused with a message and the map offers "Your city is full. Found a new city in X": the old city is kept in the record (shown as a lighter green region), its buses stay with it, and a new city starts at the chosen district with the campaign's normal start. Nothing in a running city is dropped. The whole 36 district world is therefore several cities in a row, not one.
* **Fleet.** The fleet limit of a World city grows by 12 buses for every merged district (30 for one).
* **Merge time** (software GL, includes the first texture generation): 0.4 s to 1 s for graph, buildings and ground; 0.1 to 1 s for the 3D rebuild; the first time a new climate or season texture is needed it can take far longer in software canvas.

Scripted play (`play_merge.js`, simple bot: greedy cover of the newest district, a connecting route, two buses per route, buses bought up to demand): districts 1 to 5 are cleared with 2 to 3 stars while all buses, stops, routes and the money carry over each merge (checked at each merge). The 6th district (Tannery Bend, 95 riders a day, 34 routes, 68 buses) is lost: 63% of riders delivered, game over. The ramp was not retuned in this round; the bot is far weaker than a person (no transfers, no frequency tuning, all stops free).

## Limits (stated plainly)

* The engine draws every district as a rectangle of whole 100 unit cells with a 90 unit margin, so district borders are straight lines and the world is a rectangle, not an organic coast line. Water, roads and ground continue across them.
* Node counts overshoot the target in the biggest districts (the capital has about 590 nodes against a cap of about 500) because the gate, ring and river roads alone cost that many.
* No highways and no ambient world traffic between districts in this campaign (the world plan is empty).
* The surroundings far beyond the nearest ring are plain ground, not full towns.

## Ramp retune and the bot (after the Connecticut removal)

The Connecticut campaign and the real-map levels are gone (level slots 23 to 40 stay as inert stubs, a stored campaign mode of 'ct' becomes 'world'). The ramp was retuned so the World campaign can be won with a reasonable strategy:

- perDay curve `[[0,40],[.06,60],[.2,110],[.4,220],[.6,360],[.8,520],[1,720]]`, patience `150 -> 80`, transfers on from the second district.
- A founded city is eased back: from district 7 on, `wdEase` scales riders per day by `.55 + .15 * (districts merged so far in this city - 1)`, capped at 1, so the first districts of a new city are not a wall.
- Day growth counts days since the last merge, not since the campaign began.

`tools/world/play_merge.js` is the bot: it pays $30 per stop and the real bus price, covers new streets with a greedy stop set (at most 36 per district), chains routes of 7 stops that share an end stop (trunk plus feeders, transfers), and tops buses up each day to about one per 20 riders of demand. Result (22-stage run, one growing city):

| stage | district | riders/day | routes | buses | delivered % | bank | stars | result |
|---|---|---|---|---|---|---|---|---|
| 1-4 | Pennywick (4 districts) | 40-70 | 2-13 | 4-26 | 100 | 9.5k-31k | 3 | cleared |
| 5-6 | Old Brackenford, Tannery Bend | 80-90 | 19-25 | 38-50 | 100-98 | 42k-50k | 3 | cleared |
| 7-8 | Bracken Heights, Millrace Yard | 100-110 | 31-37 | 62-74 | 96-95 | 52k | 2 | cleared |
| 9 | Westgate Ring (new city) | 69 | 6 | 12 | 94 | 7.9k | 2 | cleared |
| 10-13 | Highmoor (4 districts) | 98-190 | 12-30 | 24-60 | 96-94 | 12k-28k | 2-3 | cleared |
| 14 | Orrin Wharf (new city) | 113 | 6 | 12 | 94 | 14k | 2 | cleared |
| 15 | Collegiate Quarter | 154 | 12 | 24 | 88 | 18k | - | LOST |

The bot never builds more than 36 stops per district, which is what finally loses stage 15; a human who adds stops and buses where riders wait would continue. Early districts have a lot of slack, the late ones are tight (profit negative for the bot at stages 7-8).
