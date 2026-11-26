# THE MORAL LOOP · Ep. 07 · *The Secret*

A 103-second vertical (1080×1920, 60 fps) short film about a moral dilemma:

> Your two best friends are a couple. One of them, Alex, tells you they've been cheating,
> and begs you to keep it from Sam. Then Sam texts: *"has alex seemed off to you lately?"*

Every pixel and every sound in the video comes from the code in this folder. There's no stock footage, no samples, and no assets beyond three open-source fonts.

## The film

| Time | Scene | What happens |
|---|---|---|
| 0:00 | **Cold open** | Lock screen at 11:47 PM. Two buzzes. *"It always starts with a text."* Glitches out. |
| 0:04 | **Title** | Impact. An infinity loop draws itself in the three friends' colours. |
| 0:09 | **The triangle** | You, Alex, Sam: three glowing nodes. Polaroids of the night they met, a road trip, their 4-year anniversary. |
| 0:21 | **The confession** | Camera dives into Alex's node and lands in the chat. A live ECG tracks your heart (100 BPM). Typing… stops… starts… *"i've been seeing someone else."* The screen cracks and your heart jumps to 143 BPM. |
| 0:38 | **Sam asks** | Sam's notification morphs into a chat. You type a reply, then delete it. The phone cracks, and the Alex–Sam edge of the triangle fractures. |
| 0:45 | **The dilemma** | **DO YOU TELL SAM?** A balance scale swings over a ticking clock. Two choice cards appear. |
| 0:50 | **Path A: tell** | A timeline of consequences. Alex's link snaps. Best friends: **2 → 1**. |
| 1:02 | **Rewind** | VHS rewind of the whole path, backwards. Card A gets stamped *PLAYED*. |
| 1:04 | **Path B: stay silent** | Sam finds the messages: **"you KNEW??"** Both links snap. **2 → 0**. |
| 1:16 | **Rewind → "Or…"** | Tape snaps to static, then silence. |
| 1:19 | **Path C: the third door** | A door of light opens. *"you tell sam by sunday. or i will."* |
| 1:26 | **Three lenses** | Kant (duty), Mill (consequences) and Aristotle (virtue) appear on flipping cards. |
| 1:36 | **What would you do?** | A / B / C. *Comment below.* Then: *"…and then your phone buzzes."* The film loops seamlessly back into the opening buzz. |

## How it's built

- **`timeline.js`**: the single source of truth for scene boundaries, heartbeat schedule and ~100 sound cues. Both the renderer and the audio engine read it, so picture and sound can't drift. The score is at 100 BPM and every cut lands on a bar line (2.4 s).
- **`engine.js`**: a deterministic Canvas 2D frame engine. Each frame is a pure function of `t`, so frames can render in parallel and in any order. It provides easing and springs, value noise, word-by-word text reveals with blur, scramble text, and a post-processing stack: two-scale bloom, chromatic aberration (true RGB channel split), slice glitch, VHS (band displacement, tracking noise, scanlines, OSD), radial zoom blur, whip blur, shake/roll, flashes and vignette.
- **`comps.js`**: components: avatar orbs, an iOS-style lock screen and chat (spring-animated bubbles, typing indicators, read receipts, typed and deleted input), procedurally generated glass cracks, illustrated polaroids, a balance scale, a digit-roll counter, a consequence timeline, the friendship triangle (3D-projected, with edges that snap and throw sparks), and an infinity logo with a comet spark.
- **`scenes.js`**: the storyboard.
- **`audio.py`**: the complete score and sound design, synthesised with numpy/scipy. It covers PolyBLEP saw pads, additive plucks, piano and bells, kicks, claps, toms, a heartbeat locked to the on-screen ECG, convolution reverb and ping-pong delay. Effects include phone buzz, glitches, impacts, a tinnitus ring after the reveal, glass cracks, line snaps, a riser, a clock, keyboard taps and card flips. Each rewind sound is the film's own music played backwards at 10× through a "tape" filter with wow and flutter. Master target is ≈ −14.6 LUFS.
- **`render.cjs`**: four headless Chromium workers screenshot frames into four ffmpeg encoders, adding subtle temporal film grain. The segments are then concatenated and muxed with the soundtrack.

## Rebuild

Requires Node 18+, Playwright with Chromium, ffmpeg (libx264), and Python 3 with numpy and scipy.

```bash
python3 audio.py                                      # → build/soundtrack.wav
node render.cjs --crf 20 --grain 3                    # → build/the-moral-loop.mp4 (~10 min on 4 cores)
node render.cjs --from 28 --to 36 --out build/clip.mp4   # render just a section
node stills.cjs build/stills 31.3 47 72.2             # single frames for review
```

Open `index.html?play` in a browser to watch it live in real time (click to start the soundtrack), or `index.html?t=31.3` to inspect a single frame.

Fonts: Inter, Instrument Serif and JetBrains Mono, all under the SIL Open Font License (via Fontsource).
