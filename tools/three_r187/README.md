# three.js r187 bundle

The game runs on three.js **r187** with the classic `WebGLRenderer` (not WebGPU / TSL). r187 ships only as ES modules, so the game bundles it
(plus the four post-processing add-ons it uses) into one script that sets the global `window.THREE`, the same shape the game always used.

| file | what |
| --- | --- |
| `make_entry.mjs` | scans `rush-hour-routes.html` and `tools/geo/world/*.js` for every `THREE.<name>` they use and writes the esbuild entry that re-exports exactly those names (tree-shaking drops the rest) |
| `entry.js` | the generated entry (committed so the build is reproducible; regenerate with `make_entry.mjs`) |
| `three187.min.js` | the esbuild output (committed, about 600 KB; MIT licence banner kept at the end of the file). `rush-hour-routes.html` loads it with `<script src="tools/three_r187/three187.min.js">`, `build_dist.py` inlines it |

## Rebuild the bundle

    mkdir work && cd work && npm install three@0.187.0 esbuild@0.25
    node ../tools/three_r187/make_entry.mjs entry.js
    ./node_modules/.bin/esbuild entry.js --bundle --minify --format=iife --target=es2019 --outfile=../tools/three_r187/three187.min.js

Do this whenever the game or the explorer starts using a `THREE.<name>` that is not in `entry.js` yet (the symptom is `THREE.X is not a constructor`).

## Build the shipped file

    python3 build_dist.py [tools/three_r187/three187.min.js] [path/to/terser]     # writes dist/rush-hour-routes.html

(terser is optional: `npm install terser`, then pass `node_modules/.bin/terser`; it only minifies the game script, the bundle is already minified.)
The globe / world explorer (`tools/geo/world`, built with `node build.mjs` there) has no three.js of its own: it uses the global `THREE` of this bundle.

## Colour, light and shader conventions that differ from r128 (keep them when editing)

* **Colour management is off** (`ColorManagement.enabled = false` in the entry). The game converts hex colours by hand (`lin()`), tags canvas textures with
  `colorSpace = THREE.SRGBColorSpace`, renders the post chain into linear half-float targets and writes sRGB in its own final `fin` pass (ACES + grade). The renderer's
  own tone mapping is used only when the post chain is off (Battery saver / phones / quality governor). The explorer sets `outputColorSpace = LinearSRGBColorSpace` (it always drew raw colours).
* **Punctual light intensities are physical units since r155** (no hidden x PI), so the game scales its lights with `LP = Math.PI` (sun, hemisphere; the explorer scales its own).
* `vColor` is a `vec4` in r187 vertex shaders (the people / car shader patches write `vColor.rgb`); a map's uv varying is `vMapUv`, not `vUv`;
  `#include <encodings_fragment>` is `<colorspace_fragment>`; `PCFSoftShadowMap` is gone (`PCFShadowMap` is soft now).
* `UnrealBloomPass` composes x3 stronger than r128 and uses half-float targets: the game clamps the bright pass to 1.0 and scales the strength by `BLOOM_K = 1/3` to keep the tuned look.
* Transparent double-sided materials draw twice in r155+; the two that need it flat (route arrows, flow dots) set `forceSinglePass: true`.
