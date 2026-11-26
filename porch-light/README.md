# Porch Light

A 78-second short film of an old man on his porch on a stormy night, made entirely from code.
It uses no footage, no 3D models, no image assets and no sample libraries. Every pixel and every sound is generated.

`porch-light.mp4`: 1920×816 (2.35:1), 24 fps, H.264 + AAC stereo.

## The film

| Time | Shot | What happens |
|---|---|---|
| 0:00–0:24 | **A: Approach** | Fades up from black on a farmhouse in the rain. The camera slowly dollies over the picket fence. The title *PORCH LIGHT* appears, and a lightning strike lights up the whole valley. |
| 0:24–0:38 | **B: The porch** | A rack focus pulls from the drips off the roof edge to the man. He sips from an enamel mug. A close strike hits: the lamp flickers, the dog lifts its head and the man looks up at the sky. |
| 0:38–0:45 | **C: Reflection** | The camera starts low on the porch's reflection in a puddle, with rain rippling it. It then tilts up and pulls focus to reveal the real porch. |
| 0:45–0:58 | **D: Close-up** | Steam curls from the mug and drips from the roof fall out of focus in the foreground. He sips again and breathes out a cloud of warm vapor. |
| 0:58–1:18 | **E: Pullback** | The camera cranes back into the storm. One more flash, the house glows in the dark, and the picture fades to black on a last roll of thunder. |

## How it is made

**Picture.** The picture is drawn with Canvas 2D in headless Chromium.
- **Lighting**
  - A small 2.5D engine (`lib.js`) projects world-space geometry (meters) through a moving camera with pitch, yaw, roll, focal length and focus distance.
  - The hanging lantern is a real point light that swings in the wind.
  - Light falls off by inverse square on the walls, ceiling, floor and ground.
  - The light spills onto the yard through the porch opening, with shadow wedges from the posts.
  - The man casts a soft shadow onto the siding.
- **Characters** (`man.js`)
  - The characters are drawn as vector shapes.
  - Each body part is relit per frame: albedo × lamp-falloff light, a rim light toward the lamp, a back rim from the window, and edge occlusion.
- **Rain** (`env.js`)
  - The rain is stateless: wrapped 3D volumes of drops, so any frame can be rendered independently.
  - Each drop is lit with forward scattering when the lamp is behind it.
  - Screen-space sheets add density, and drips run off the roof edge.
  - Splashes, ripple rings and puddle reflections come from a mirrored render pass with wobble from the ripples.
- **Depth of field.** Layers are grouped by depth, and each group is blurred by its circle of confusion. This makes the rack focus possible.
- **Post** (`post.js`, WebGL2)
  - Bloom
  - Anamorphic streaks
  - Raindrops on the lens that refract the scene
  - Chromatic aberration
  - ACES tonemap
  - Teal/amber grade
  - Vignette
  - Film grain

**Sound.** The sound is synthesized with `audio.py` (numpy/scipy).
- **Rain.** The rain is a bed of layered filtered noise, dense micro-impacts and roof patter, all modulated by the same wind function the visuals use.
- **Drips.** Drips plink into puddles and splat on the steps. They get louder as the camera nears the porch.
- **Thunder** is synced to each flash, with a delay set by distance. Close strikes add a crack and a rip, and the music ducks under them.
- **Small sounds.** Wind chimes are inharmonic tubular partials. Chair creaks are stick-slip impulses on the rocking beat. There's also the lamp's power-flicker buzz and a contented exhale.
- **Score.** A felt-piano score is built from additive inharmonic partials with detuned unison strings, hammer noise, a damper and a convolution reverb. It plays a 16-bar progression in E♭ and resolves as the picture fades.

## Rendering it yourself

```bash
node render.js frames 4          # renders frames/f00000.jpg … (resumable, 4 parallel browsers)
python3 audio.py timeline.json audio.wav
ffmpeg -framerate 24 -i frames/f%05d.jpg -i audio.wav -c:v libx264 -preset slow -crf 18 \
       -pix_fmt yuv420p -c:a aac -b:a 256k -shortest -movflags +faststart porch-light.mp4
node still.js prev 8.62 30 50     # render individual stills for preview
```

The renderer needs Node with Playwright and Chromium. The audio script needs Python with numpy and scipy.
