# Ouk Chatrang promo video (vertical, about 45 s)

Scripts that record the real game in a headless browser and turn the recordings into a
1080×1920 MP4 ad (about 48 s) with animated Khmer and English captions and labels, an original
Khmer-style soundtrack under the game's own sounds, and an end card with the web link (ouk.bykhmer.com) and a QR code that opens the game in Telegram.

Nothing generated is committed (recordings, audio, caption images, fonts, the MP4). Everything
goes in one working folder, `$PROMO_WORK` (default `/tmp/ouk-promo`), and can be rebuilt.

For the general method (and how to reuse it for another game), see [PIPELINE.md](PIPELINE.md).

## Steps

From the repository root:

```bash
export PROMO_WORK=/tmp/ouk-promo
bash tools/promo/setup.sh                          # libraries + Khmer font into $PROMO_WORK/cache (npm)
python3 -m http.server 8791 >/dev/null 2>&1 &      # the recorder opens http://127.0.0.1:8791/index.html
cd tools/promo
node audio.js                                      # music_khmer1.wav, move/capture/win sounds from the game's own synth
node music.js                                      # music_ad.wav (the ad's own Khmer-style track), tap.wav, whoosh.wav
bash runall.sh                                     # the seven scenes, two at a time (about 55 min)
node endcard.js                                    # ov/end.png, over a blurred frame of the play scene
python3 assemble.py                                # footage + animated overlay (anim.js) + sound -> $PROMO_WORK/ouk-chatrang-promo-vertical.mp4
```

`runall.sh` writes `$PROMO_WORK/all.done` when all seven scenes are recorded, and a log per scene
(`log_play.txt` …). One scene can be re-recorded alone: `K=110 node scene.js win`.

## How the recording works

A software-rendered WebGL page in a container draws only a few frames a second, so the recorder
slows the page's whole clock instead (`rec.js`):

- `performance.now`, `Date.now`, `setTimeout`/`setInterval` and `requestAnimationFrame` run
  `K` times slower (`window.__setSlow(true)`), and CSS animations are slowed with Chrome's
  `Animation.setPlaybackRate`. The page loads at normal speed and is slowed only when a scene starts.
- The window is phone-shaped (405×720 CSS px at 2× = 810×1440), and frames are grabbed with
  Chrome's `Page.captureScreenshot`, only when the game has drawn a new frame
  (`__ouk.debugRender().frames`) or every 1/30 s of game time.
- `K=110` gives about 23–27 frames per second of game time. Each scene folder in `clips/` holds
  the frames and a `timeline.json` (game time of every frame, plus when each sound played).

## The storyboard (`scene.js`, `assemble.py`)

| Segment | Length | What happens | Caption |
|---|---|---|---|
| start | 6.4 s | The start page a new player sees; Play now is tapped and the board appears. Whole phone screen | អុកចត្រង្គ / OUK CHATRANG · free to play, then ចុចម្ដង ចូលលេងភ្លាម / One tap and you're playing |
| menu | 7.0 s | The play menu (computer, 2 players, online, invite, learn), then More options with the six computer levels; Expert is picked. Whole phone screen | ជ្រើសរបៀបលេង / Computer · 2 players · online, then ៦ កម្រិតកុំព្យូទ័រ / 6 computer levels |
| play | 9.6 s | Wood theme; White's Ses takes a Tuuk, the computer replies, White moves again | លេងជាមួយកុំព្យូទ័រ / Play the computer |
| themes | 4.2 s | The board changes between 3D themes | ស្បែកស្រស់ស្អាតជាង ២០ / 20+ beautiful themes · realistic 3D boards |
| themes2d | 5.55 s | Five flat 2D boards (blue, orange, green, night, watercolour) | ក្ដារ 2D ក៏មាន / Clean 2D boards too |
| learn | 5.55 s | A first lesson puzzle solved | រៀនលេង · ល្បែងប្រាជ្ញា / Learn to play · daily puzzles |
| win | 5.6 s | A smothered mate (e5–f7) and the win screen | អុកងាប់! / Checkmate: you win! |
| end card | 7.0 s | Logo, "Play free now", the ouk.bykhmer.com button, a Telegram QR code (t.me/Oukkhmerbot), a slow push-in | |

The web link and the Telegram link are set with `PROMO_SITE` and `PROMO_TG` when running `endcard.js`
(defaults: `ouk.bykhmer.com`, `https://t.me/Oukkhmerbot`).

Segments are joined with 0.35 s cross-fades. Game scenes are cropped to the board area
(`crop=810:1150:0:290`) and scaled to 1080 wide; menu scenes show the whole phone screen on a blurred copy of
itself. Both sit under a 387 px caption band. The captions, the labels that say what is on screen, the tap ripples
and the end card's pulse are one animated overlay (`anim.js`, transparent PNG frames over the footage).

The music (`music.js`) is an original track in the style of a Khmer pinpeat / pradal serey ensemble: a sralai
lead, kong vong, roneat octave rolls, sampho, skor thom and chhing, timed to the video (a build and an impact on the
checkmate). It sits well under the game's own move, capture and win sounds (placed at the times the game really
played them) and ducks further while they play; soft taps mark the touches and a whoosh each theme change.
The mix is normalized to -16 LUFS (`PROMO_MUSIC_VOL` sets the music level, default 0.36). Output: H.264 CRF 17, AAC 192k, `+faststart`.

`pos1.json` and `pos4.json` are the two start positions (the play/themes scenes and the mate).
