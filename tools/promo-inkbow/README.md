# InkBow promo video (vertical, about 50 s)

The `/shortmp4ads` pipeline (see `../promo/PIPELINE.md`) applied to **InkBow (ធ្នូទឹកខ្មៅ)**, the typing game in
[Ratha-SAN/typinggames](https://github.com/Ratha-SAN/typinggames) (`public/inkbow.html`). The scripts live here only
because this session could not push to that repo; they only read the game, so they can move there as they are.

Everything is in the game's own look: **Keys "🖊 Ballpoint", Layout "▭ Straight rows"**, and an overlay of blue
ballpoint pen on notebook paper (Fasthand for Khmer, Caveat for English, red-pen notes and arrows).

InkBow has no test hooks, so `rec.js` adds a small hook object (`window.__ink`) to the page **as it is served** (the
game's files are not changed): it logs every sound (typewriter and game), renders sounds offline, jumps to a level or
the boss, keeps more words in the sky, and reports where the target word and the lit key are in every frame (the pen
arrows follow them). An auto-player presses the key the game highlights, like a player following the hints.

## Steps

```bash
export PROMO_WORK=/tmp/inkbow-promo TYPINGGAMES=/path/to/typinggames
bash ../promo/setup.sh                                         # the QR library (npm) into $PROMO_WORK/cache
(cd "$TYPINGGAMES/public" && python3 -m http.server 8792 &)    # the recorder opens http://127.0.0.1:8792/inkbow.html
bash runall.sh                                                 # six scenes, two at a time, K=12 (about 6 min: InkBow is 2D)
node sounds.js                                                 # the game's own sounds as WAV (3 takes of each)
MUSIC_SECS=50.5 MUSIC_BUILD_AT=21.8 MUSIC_WIN_AT=25.8 MUSIC_END_AT=46 node music.js   # roneat track; the boss is the big moment
node hero.js && node endcard.js                                # the menu's archer; the end card (PROMO_SITE, PROMO_QR)
python3 assemble.py                                            # -> $PROMO_WORK/inkbow-promo-vertical.mp4
AUDIO_ONLY=1 python3 assemble.py                               # (remix the sound only, about 1 min)
```

## Storyboard

| Scene | Length | What happens | Caption |
|---|---|---|---|
| start | 6.4 s | The ballpoint menu card; Play is tapped; level 1 begins | ធ្នូទឹកខ្មៅ InkBow · Khmer typing game, then One tap and you're playing |
| play | 8.5 s | Words fall; the lit keys are typed; the archer shoots (notes: "type this word", "tap the lit key") | វាយពាក្យ បាញ់ព្រួញ! / Type the word, shoot the arrow |
| combo | 6.0 s | The same game: the combo climbs | វាយលឿន ពិន្ទុកើនទ្វេ / Type fast, double your score |
| levels | 6.3 s | Village by day → city at dusk → school at night | ភូមិ ទីក្រុង សាលា វត្ត / New places, day to night |
| boss | 7.2 s | The robot dog boss (level 2) | ប្រយុទ្ធជាមួយមេធំ! / Beat the boss! |
| learn | 5.5 s | The lessons on ruled notebook paper | រៀនមួយជំហានម្ដងៗ / Learn step by step |
| kids | 5.1 s | Young kids: purple pen on dotted paper | សម្រាប់ក្មេងៗ ផងដែរ / For young kids too |
| end card | 7.0 s | Graph-paper card: the archer, inkbow.bykhmer.com (circled in red pen), a QR code to it | |

For the ad the archer never loses (the hearts are kept full) and new words come every 0.85 s instead of every 3 s.

## Sound

The game's own sounds at the times they played (typewriter keys, the bow, hits, combos, power-ups; no hurt / lose
sounds), soft taps on touches, a whoosh as the level changes, over the roneat track from `../promo/music.js` with its
build-up moved to lead into the boss. Mix: −16 LUFS, true peak −1.2 dB. ffmpeg's AAC encoder overshoots on the
typewriter's sharp clicks: the audio is low-passed at 16 kHz, limited after resampling, and encoded at 320 kbps
(`twoloop`); at 192 kbps the peaks went over 0 dB.
