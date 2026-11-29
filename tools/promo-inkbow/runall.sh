#!/bin/bash
# the InkBow scenes, two at a time (about 6 minutes in all at K=12)
cd "$(dirname "$0")"
W="${PROMO_WORK:-/tmp/inkbow-promo}"; mkdir -p "$W/clips"; K="${K:-12}"
(for s in start play levels; do K=$K node scene.js $s > "$W/log_$s.txt" 2>&1; done) &
(for s in boss learn kids; do K=$K node scene.js $s > "$W/log_$s.txt" 2>&1; done) &
wait
touch "$W/all.done"
