# Making a vertical MP4 ad for a web game: the general pipeline

How the Ouk Chatrang ad was made, written so the same toolkit can be reused for another browser game. The scripts in
this folder are the working example; this page says what each step does, why, and what to change for a new game.

**Result:** 1080×1920 (9:16), 30–60 s, H.264 + AAC, for TikTok / Reels / Shorts / Facebook. Real game footage, animated
bilingual captions and labels, an original soundtrack under the game's own sounds, an end card with a link and a QR code.

```
storyboard ──► record scenes (slowed clock) ──► frame each scene ──► join with cross-fades
                                                                         │
     end card (HTML → PNG, QR) ──────────────────────────────────────────┤
     animated overlay (HTML → transparent PNG frames) ───────────────────┤
     music (Web Audio, offline) + game sounds at logged times ───────────┴──► final MP4
```

## 1. What the game needs first (test hooks)

The recorder drives the game from a script, so the game page should expose a few test-only functions, for example on
`window.__game`:

| Hook | Used for |
|---|---|
| load a position / level / state | start each scene exactly where it should |
| make a move / press a button by name | the action in each scene, at a set time |
| set theme, language, profile, signed-in state | the look of each scene; no sign-in walls |
| a frame counter (frames actually drawn) | capture a picture only when something new was drawn |
| a sound log (which sound, when) | put each sound in the soundtrack at the right moment |
| render a sound or music track offline | the game's own sounds as WAV files |
| a "ready" flag | know when the page has loaded |

Also needed: the game served locally (`python3 -m http.server`), its CDN libraries and fonts saved locally (`setup.sh`),
Playwright + Chromium, ffmpeg.

## 2. Storyboard

- **6–8 scenes of 4–9 s** each: hook (title + first screen) → how you start → main gameplay → variety (themes, modes,
  levels) → learning / progress → the big moment (a win) → end card (5–7 s).
- **The first 2 seconds decide** whether people keep watching: open on movement, the title and a hit in the music.
- One idea per scene, said by one caption. Keep the **end card on screen 5–7 s** so the link and QR can be read.
- Write the storyboard as a table (scene, length, what happens, caption) before recording anything.

## 3. Recording: the slowed clock (`rec.js`, `scene.js`)

Headless Chromium renders WebGL in software, at a few frames a second. Instead of a fast machine, **slow the page's
clock K times** and capture every new frame:

- An init script dilates `performance.now`, `Date.now`, `setTimeout` / `setInterval` and `requestAnimationFrame`;
  CSS / Web animations are slowed with CDP `Animation.setPlaybackRate(1/K)`. Load at normal speed, then
  `__setSlow(true)` just before the scene starts.
- **Phone-shaped window** (405×720 CSS px at device scale 2 = 810×1440), not Playwright's mobile emulation, so CDP
  `Page.captureScreenshot` (fast) sees exactly the phone screen.
- Capture **only when the game drew a new frame** (frame counter) or every 1/30 s of game time. Save each frame's game
  time, and the sound log, to the scene's `timeline.json`.
- **K ≈ 110** gave 25–30 frames per game-second for a 3D WebGL game (about 10–17 real minutes per 6–10 s scene). A 2D
  canvas game needs a much smaller K.
- The scene's actions are scheduled inside the page with `setTimeout` (slowed too), so they land at exact game times.
- Run **two scenes at a time** (`runall.sh`).

**Pitfalls met:**
- A heavy theme's first draw can stall a slowed scene: draw it once off camera first (a warm-up), then record.
- Hide anything that is not the point: toasts, streak notes, install banners, HUD buttons (one CSS rule in `clean()`).
- An AI opponent may play differently in each take: after re-recording, read the new sound log and re-time the labels.
- The local web server can stop between sessions: check it before recording.

## 4. Framing each scene (`assemble.py`)

Two framings, both under a 387 px caption band:
- **game:** crop the board / play area of the phone screen and scale it to the full width;
- **full:** the whole phone screen, centred on a blurred copy of itself (menus, start pages).

Frames go through an ffconcat list with each frame's real duration, then `fps=30`, `tpad` (hold the last frame) and
`trim` to the exact scene length, then **0.35 s cross-fades** (`xfade`). Image inputs need `-framerate 30` (without it
the end card came out 25 fps and short).

## 5. The animated overlay (`anim.js`)

One HTML page drawn for **every frame of the final video** (a `render(t)` function sets every element from the time;
no CSS animations), saved as transparent PNGs and laid over the footage. Frames that did not change are hard-linked.

- **Captions** in the band: pop in word by word (back-out easing), gold shimmer, slide out at the scene change.
- **Labels** that say what is on screen, small pills **only in empty areas**: under a button, under the board, on the
  empty side of a menu button. Positions come from `getBoundingClientRect()` in the recording, mapped to the video.
- **Tap ripples** where the screen is touched, at the same moments as the taps and their sounds.
- **End card pulse** around the link button and the QR code (following the card's slow push-in).
- Scene start times come from `out/timeline.json`, which `assemble.py` writes, so the overlay always lines up.

For scripts like Khmer, load the real font (Noto Sans Khmer) and give words explicit spacing.

## 6. End card (`endcard.js`)

HTML rendered to PNG: logo, name, "Play free now", the web link as a big button, a **QR code** (npm `qrcode`) for the
app link (here Telegram), short "phone · computer · no download". **Test the QR** by decoding the PNG (npm `jsqr`) at
full and half size. Save the button and QR positions for the pulse. The video adds a 2% push-in.

## 7. Sound (`music.js`, `audio.js`, `assemble.py`)

- **Original music, generated** with Web Audio in an `OfflineAudioContext` (no samples, nothing to license). Timed to
  the video: a hit on frame one, energy rising scene by scene, a build into the big moment, an impact on it, the
  fullest part under the end card, a final hit.
- Fit the music to the game's culture: here a Khmer pinpeat / pradal serey feel (roneat xylophones in octaves with
  tremolo rolls, kong vong gongs, sampho and skor drums, chhing cymbals, a pentatonic tune).
- **The game's own sounds** rendered from its synth and placed at the times in the sound log; soft taps on touches,
  a whoosh on scene changes inside a scene.
- **Mix:** the music well under the game sounds (game sounds peaking 4–6 dB above the music), sidechain ducking while
  they play, a limiter, `loudnorm` to −14…−16 LUFS.
- **Send the music alone first** for approval: changing it costs ~4 minutes, re-recording costs far more.

## 8. Checking before sending

- A contact sheet of frames at the key moments (captions, labels, ripples, the end card): nothing covers the action.
- `ffprobe` length; `ebur128` loudness; levels at the game sounds vs music-only stretches.
- The QR decodes; non-Latin text renders (no boxes); no stray pop-ups in the footage.
- Nobody can hear the audio in an automated check: say so, and ask for a listen.

## 9. Costs of changes

| Change | Time |
|---|---|
| captions, labels, end card, sound balance | ~4 min (re-assemble) |
| music | ~1 min to render + ~4 min to re-assemble |
| re-record one scene | 10–17 min |
| record everything | 45–55 min (two scenes at a time) |

## 10. Adapting it to another game

1. Add the test hooks (section 1) to the game; list its CDN files and fonts in `setup.sh`.
2. `rec.js`: the page URL, the ready check, the CSS that hides clutter, the sound-log hook.
3. `scene.js`: one entry per scene: start state, theme, actions with their game times, length.
4. `assemble.py`: `SEGS` (clip, in, out, length, framing), crop numbers for the play area, taps and whooshes.
5. `anim.js`: captions, labels and their positions, ripples.
6. `endcard.js`: name, logo, link, QR target (`PROMO_SITE`, `PROMO_TG`).
7. `music.js`: tempo, scale, instruments and the timing points (start, build, impact, end).
8. Record (`runall.sh`), check, send the music on its own, then assemble and send the video.
