# Graphics audit and improvements

Scope: rendering code only in `rush-hour-routes.html`. Screenshots live in the audit scratch folder (`shots/`), prefix `cb_` = before, `cn_` = after, 1200x760 and 390x780 (`m41_*`).

## Flaws found

1. Far and locked districts: roads and water rendered nearly black. Cause: triangles wound downward in the double-sided vertex-coloured ground mesh (normals fixed up), so they were lit from below (`cb_l41_zout`, `cb_l45_zout`, `cb_l52_zout`, `cb_l59_zout`).
2. Far water too dark and flat; hard shore edge; far roads with no centre line; no fade at free borders of the playable town; locked districts same saturation as playable ones.
3. Terrain close-up: flat colour grass, visible tiling-free but featureless (`cb_l41_bldg`).
4. Generic houses all look the same (box + roof) (`cb_l41_bldg`).
5. Bridges: bare ribbons, no parapets (`cb_l41_junc`).
6. Cars: no contact shadow, appear to float (`cb_l41_junc`, `cb_l41_saver_close`).
7. Buses: no bumpers or mirrors (`cb_l41_bus`).
8. Night windows too dim (`cb_l41_night`); water foam static.

## Changes

- Winding fix loop in wStageGround (the main bug), lighter far roads with centre lines, brighter far water, smooth shore blend, fringe gradient at free borders, 30% desaturation for locked districts, subtle noise on terrain/ground materials, close-up micro-detail in the ground shader.
- House block variety (plinth, shutters, porch or canopy), bridge fascia/parapets, bus bumpers and wing mirrors, instanced car contact shadows (one draw call), brighter window emissive, foam opacity pulse.
- Extras (house, bridge, bus, car shadow, centre lines) are skipped in saver mode. Existing materials are reused so draw calls do not grow.

## Performance (forced render, `__rhr.info()`; calls are noisy by about 5 percent)

| Scene | Base calls / tris | New calls / tris |
|---|---|---|
| L41 standard | 128 / 225.8k | 128 / 242.4k (+7.4%) |
| L41 saver | 66 / 76.1k | 66 / 76.1k |
| L22 standard | 114 / 123.8k | 114 / 127.6k (+3.1%) |
| L39 standard | 168 / 136.0k | 112 / 145.4k (+6.9%) |
| L0 standard | 144 / 230.5k | 150 / 234.6k (+1.8%) |
| L45 standard | 447 / 940.6k | 129 / 942.5k (+0.2%) |
| Saver (all) | within noise | tris within 0.1% |

The base call count for L45/L39 varied between runs (the world scenery job queue was at a different stage); geometry and texture counts are unchanged (+-1). No texture above 1024, no new per-frame allocations.

## Verification

- Syntax check passed.
- All 77 levels load with selfCheck 0, no page errors or three.js warnings (large maps one per browser); saver sample (0, 22, 39, 41, 45, 59, 63) also clean.
- Tutorial flow on level 1: 2 stops, 1 route, 1 bus, 6 riders delivered in standard and saver, no errors.

## Not fixed / weak

- Real-map survey fog (design choice), bus route-number sign texture (would add a draw call per bus), sky stars, tree variety, remaining shoreline banding on some coasts.
- Untested: real phone GPU performance (all numbers are from software rendering).

## HD polish pass (shader and UI only, no new geometry or draw calls)

Scope: perceived resolution and finish. Everything below is a shader, texture-filter or CSS change; nothing touches gameplay, saves, level data or the tutorial. Scratch scripts (screenshots, budgets, all-levels check) were run in headless chromium with SwiftShader at 1100x700 and 390x780.

### Changes

- Final post pass: 4-tap unsharp mask on the linear image (clamped to +-0.09 so lit windows and bloom sources do not ring), faded out inside the tilt-shift blur bands, texel size from `W*dpr` so it is correct on high-DPI. Strength 0.7 normally, 0.35 once the quality governor drops the look extras. Free of cost for Battery saver / Light (no post chain there, unchanged).
- Anisotropic filtering: `aniso()` helper, up to 8x (GPU capped) for facade normal maps, procedural world textures and `srgbTex` (was 2x or 4x). Battery saver keeps the old 2x / 4x values.
- Water (standard mode only, existing shader hook): two drifting noise layers tilt the normal (finite differences) so reflections and sun glints shimmer; low-frequency world-space depth tint so large lakes and the sea are not one flat blue. Both are static under Reduce motion (they read the same frozen time uniform) and off in Battery saver.
- Sky: procedural stars after dark (value-noise cells, twinkle, fade with night and with fog or storm, hidden near the horizon) and a faint wide sun halo. A new `nt` uniform; zero in Battery saver and in the environment-map sky.
- Sun shadow: `shadow.radius = 1.6` for softer PCF edges at no cost.
- UI: text smoothing and kerning; layered panel shadows with an inner highlight; gradient fills for toolbar, control, primary and secondary buttons; a lit "on" state for the active tool; hover states on fine pointers only (`hover:hover and pointer:fine`), with a light backdrop blur on panels only there (phones and touch keep the cheaper opaque panels); softer toast and card shadows; slightly heavier, `geometricPrecision` icon strokes. The existing focus-visible rings and press scale are kept.

### Budgets (`__rhr.info()`, fitted wide view, level loaded and settled 14 s; the first of three reads, i.e. without the periodic shadow-map pass)

| Scene | Before calls / tris | After calls / tris |
|---|---|---|
| Classic L0 standard | 104 / 165,636 | 104 / 165,636 |
| World L41 standard | 101 / 158,984 | 101 / 158,912 |
| World L66 standard | 101 / 311,235 | 101 / 311,139 |
| Classic L0 saver | 70 / 93,618 | 70 / 93,618 |
| World L41 saver | 71 / 76,026 | 71 / 76,146 (world scatter varies by about 0.2% per load) |
| World L66 saver | 73 / 189,163 | 73 / 189,163 |

Geometry and texture counts are unchanged. Time to `__rhrReady` 6.8 s before, 6.3 s after (noise). `dist/rush-hour-routes.html` 2,027,023 to 2,031,089 bytes (+4.1 KB). No new textures, no new materials, no new passes.

### Verification

- All 77 levels load with selfCheck 0 and no page errors or three.js warnings, in standard (5 chunks) and Battery saver (2 chunks), from the built dist file.
- `regress_world.js` (all ok, no page errors), `test_merge.js` PASS, `test_cap.js` PASS, `play_world.js one 0` clears level 1 with 3 stars.
- Explorer: globe opens, bundled Bridgeport sample enters world mode, no errors (it has its own renderer and is untouched). Ride camera enters and renders at night and by day.
- Phone viewport (390x780, touch, 1x): menu, campaign card, HUD, toolbar, Buses sheet, Classic L0 and World L41 / L66 render with no errors.

### Not done / not verified

- No geometry upgrades (tree sphere segments, bus or people detail): they would spend the +15% triangle budget for little visible gain on phones. Facade textures stay 256x512 (doubling them would roughly quadruple texture memory and load time).
- Stop-marker outline rings would add a draw call per stop; rejected.
- Real phone GPUs and real 2x/3x DPR screens were not available: the sharpen strength, blur on panels and anisotropy cost are judged from SwiftShader only.
