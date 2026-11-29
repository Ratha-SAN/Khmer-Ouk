---
name: shortmp4ads
description: Make a short vertical MP4 ad (1080x1920, 30-60 s, for TikTok / Reels / Shorts) for a browser game from real gameplay - scripted scenes recorded in headless Chromium with a slowed clock, animated bilingual captions and labels, an original generated soundtrack under the game's own sounds, and an end card with a link and QR code. Use when asked for a promo video, video ad, MP4 ad, trailer or short for a web game.
---

# shortmp4ads: a short vertical MP4 ad for a web game

**Result:** 1080×1920, 30–60 s, H.264 + AAC, about −16 LUFS. Real game footage, animated captions (two languages if
wanted), labels that say what is on screen, an original soundtrack under the game's own sounds, and an end card with
the web link and a QR code.

**Template toolkit:** `tools/promo/` in github.com/Ratha-SAN/Khmer-Ouk (made for Ouk Chatrang). In that repo use it
directly; for another game copy the folder and adapt it (step 10). The full method, with the reasons and pitfalls, is
in [reference.md](reference.md).

| File | Does |
|---|---|
| `setup.sh` | saves the game's CDN libraries, fonts and the QR library into `$PROMO_WORK/cache` |
| `rec.js` | opens the game in a phone-shaped headless Chromium with a slowed clock; records frames + a sound log |
| `scene.js` | one entry per scene: start state, theme, timed actions, length |
| `runall.sh` | records all scenes, two at a time |
| `endcard.js` | the end card (HTML → PNG), QR code, button/QR positions |
| `music.js` | the original soundtrack (Web Audio, offline) + tap and whoosh sounds |
| `audio.js` | the game's own move / capture / win sounds as WAV |
| `anim.js` | the animated overlay (captions, labels, tap ripples, end-card pulse) as transparent PNG frames |
| `assemble.py` | frames each scene, cross-fades, lays the overlay on, mixes the sound, writes the MP4 |

## Workflow

1. **Agree the brief** (ask only what is unknown): length (30–60 s), languages of the captions, the link, the QR target
   (e.g. a Telegram bot), the features to show.
2. **Storyboard** as a table (scene, length, what happens, caption): 6–8 scenes of 4–9 s. Order: hook (title + first
   screen, movement in the first 2 s) → how you start → gameplay → variety (themes / modes / levels) → learning →
   the big moment (a win) → end card 5–7 s.
3. **Test hooks in the game** (add them if missing): load a state / level, make a move or press a button by name, set
   theme / language / profile / signed-in state, a counter of frames actually drawn, a log of sounds played (kind and
   time), offline rendering of the game's sounds, a "ready" flag.
4. **Set up:** `export PROMO_WORK=<a scratch folder>`, `bash setup.sh`, serve the game locally on port 8791 (check the
   server is still up before each recording).
5. **Record** with `runall.sh` (or `K=110 node scene.js <name>` for one scene), in the background.
   - The page clock is slowed K times (`performance.now`, `Date.now`, timers, `requestAnimationFrame`, CSS animations
     via CDP); frames are captured only when the game drew a new one. K≈110 for software-rendered WebGL (10–17 real
     minutes per 6–10 s scene); much less for a 2D canvas.
   - Draw heavy themes once off camera first; hide toasts, banners and HUD clutter with one CSS rule.
   - A computer opponent can play differently each take: re-read the sound log and re-time the labels.
6. **End card:** `node endcard.js` (set `PROMO_SITE`, `PROMO_TG`). Decode the QR from the PNG (npm `jsqr`) at full and
   half size before using it.
7. **Music first:** `node music.js`, then send the music **on its own** (an `.m4a` with `loudnorm`) for approval: it is
   the part people most often want changed, and it costs a minute to redo.
   - Original only (no samples, nothing licensed), in the game's cultural style; timed to the video: a hit on frame
     one, energy rising, a build into the big moment, an impact on it, the fullest part under the end card, a final hit.
   - Keep notes natural: a strike that falls back, then a ring (not a hard cut-off); avoid pure sustained sines and
     detuned pairs if it should sound wooden rather than metallic; modest reverb.
8. **Assemble:** `python3 assemble.py` (runs `anim.js`): ~4 minutes.
   - Framing per scene: `game` (the play area cropped to full width) or `full` (the whole phone screen on a blurred
     copy of itself), under a 387 px caption band; exact 30 fps lengths; 0.35 s cross-fades.
   - Overlay: captions pop in word by word with a shimmer; labels only in **empty areas** (under a button, under the
     board, the empty side of a menu button), placed from `getBoundingClientRect()` mapped to the video; tap ripples
     with soft tap sounds; the end card's link and QR pulse.
   - Mix: game sounds peaking 4–6 dB above the music, the music ducking while they play, limiter, `loudnorm`.
9. **Check, then send** (SendUserFile, display "render"):
   - a contact sheet of frames at every caption, label, ripple and the end card: nothing covers the action, no stray
     pop-ups, non-Latin text renders with proper word spacing;
   - `ffprobe` length; `ebur128` loudness; levels at the game sounds vs music-only stretches; the QR decodes.
   - Automated checks cannot hear: say so and ask the user to listen.
10. **Adapting to another game:** `rec.js` (URL, ready check, clutter CSS, sound-log hook), `scene.js` (scenes),
   `assemble.py` (`SEGS`, crop numbers, taps, whooshes), `anim.js` (captions, labels, positions, ripples),
   `endcard.js` (name, logo, link, QR), `music.js` (tempo, scale, instruments, timing points), `setup.sh` (libraries).

## Time per change

| Change | Time |
|---|---|
| captions, labels, end card, sound balance | ~4 min |
| music | ~1 min + ~4 min to re-assemble |
| re-record one scene | 10–17 min |
| record everything | 45–55 min |

Keep generated files (recordings, audio, frames, the MP4) out of git; commit only script changes.
