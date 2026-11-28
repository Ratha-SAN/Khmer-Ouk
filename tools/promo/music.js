// An original track for the ad in the style of a Khmer pinpeat / pradal serey ensemble (120 BPM, D major pentatonic):
// a sralai (quadruple-reed oboe) lead with slides and vibrato, kong vong (gong circle) on the beat, roneat ek
// (xylophone) octave rolls, sampho and skor thom drums and the chhing's "chhing-chhap". Rendered offline with Web Audio
// in headless Chromium (no samples, nothing licensed) and timed to the video: a gong on the first frame, a build into
// the checkmate (an impact when the win sound plays), the fullest part under the end card, a final gong.
// Also makes two small effects for the video: tap.wav (a soft wooden tap) and whoosh.wav (a theme change).
//   node music.js   ->  $PROMO_WORK/audio/music_ad.wav, tap.wav, whoosh.wav
const { chromium } = require('playwright'); const fs = require('fs');
const WORK = process.env.PROMO_WORK || '/tmp/ouk-promo';
const SECS = +process.env.MUSIC_SECS || 49;
const WIN_AT = +process.env.MUSIC_WIN_AT || 37.23; // when the checkmate's win sound plays in the video (assemble.py prints it)
const END_AT = +process.env.MUSIC_END_AT || 46.0;  // the final gong (the video ends at about 48.4 s)

// the page-side synth: returns {b64, peak} of a 16-bit stereo WAV
async function renderInPage({ SECS, WIN_AT, END_AT, what }) {
  const SR = 44100, ctx = new OfflineAudioContext(2, Math.ceil(SECS * SR), SR);
  const BPM = 120, BEAT = 60 / BPM, STEP = BEAT / 4, BAR = BEAT * 4;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.15;
  const master = ctx.createGain(); master.gain.value = 0.8; master.connect(comp); comp.connect(ctx.destination);
  const verb = ctx.createConvolver(); { const n = SR * 2.2, ir = ctx.createBuffer(2, n, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); } verb.buffer = ir; }
  const verbIn = ctx.createGain(); verbIn.gain.value = 0.3; verbIn.connect(verb); verb.connect(master);
  const bus = (g, pan, wet) => { const x = ctx.createGain(); x.gain.value = g; const s = ctx.createStereoPanner(); s.pan.value = pan || 0; x.connect(s); s.connect(master); if (wet) { const w = ctx.createGain(); w.gain.value = wet; x.connect(w); w.connect(verbIn); } return x; };
  const noise = (() => { const n = SR * 2, buf = ctx.createBuffer(1, n, SR), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return buf; })();
  const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
  const osc = (type, f, t, out, gain, a, dec) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; env(g, t, a, gain, dec); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + dec + 0.05); return o; };
  const nz = (t, dur, out, gain, type, f, q, a) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; env(g, t, a || 0.002, gain, dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + (a || 0.002) + dur + 0.05); };

  if (what === 'tap') { // a soft, high wooden tap (a muted roneat key)
    const out = bus(1); osc('triangle', 1760, 0.01, out, 0.5, 0.001, 0.06); osc('sine', 3520, 0.01, out, 0.15, 0.001, 0.03); nz(0.01, 0.015, out, 0.25, 'bandpass', 3000, 2);
  } else if (what === 'whoosh') { // a light airy sweep
    const out = bus(1); const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; fl.type = 'bandpass'; fl.Q.value = 1.4;
    fl.frequency.setValueAtTime(600, 0); fl.frequency.exponentialRampToValueAtTime(5000, 0.32); g.gain.setValueAtTime(0.0001, 0); g.gain.exponentialRampToValueAtTime(0.5, 0.16); g.gain.exponentialRampToValueAtTime(0.0001, 0.42);
    s.connect(fl); fl.connect(g); g.connect(out); s.start(0); s.stop(0.5);
  } else {
    const SRALAI = bus(0.5, 0, 0.35), KONG = bus(0.34, -0.3, 0.4), RON = bus(0.3, 0.3, 0.3), SAMPHO = bus(0.55, -0.1, 0.1), SKOR = bus(0.75, 0.05, 0.15), CHH = bus(0.3, 0.2, 0.25), GONG = bus(0.45, 0, 0.5);
    // ---- voices ----
    const kong = (t, m, v = 1) => { const f = mtof(m); [[1, 0.5, 0.9], [2.02, 0.16, 0.5], [3.01, 0.08, 0.3], [4.1, 0.05, 0.2]].forEach(([k, g, d]) => osc('sine', f * k, t, KONG, g * v, 0.002, d)); nz(t, 0.01, KONG, 0.08 * v, 'bandpass', f * 6, 2); };
    const roneat = (t, m, v = 1) => { const f = mtof(m); osc('triangle', f, t, RON, 0.5 * v, 0.002, 0.22); osc('sine', f * 3.9, t, RON, 0.07 * v, 0.001, 0.05); nz(t, 0.01, RON, 0.07 * v, 'bandpass', f * 4, 2); };
    const chhing = (t, open, v = 1) => { nz(t, open ? 0.28 : 0.04, CHH, (open ? 0.35 : 0.5) * v, 'highpass', open ? 6500 : 5000); [3135, 4699, 6272].forEach((f, i) => osc('sine', f * (1 + i * 0.004), t, CHH, (open ? 0.05 : 0.02) * v, 0.001, open ? 0.35 : 0.04)); };
    const tup = (t, v = 1) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(78, t + 0.07); env(g, t, 0.002, 0.8 * v, 0.2); o.connect(g); g.connect(SAMPHO); o.start(t); o.stop(t + 0.3); };
    const tak = (t, v = 1) => { nz(t, 0.05, SAMPHO, 0.5 * v, 'bandpass', 2200, 1.5); osc('triangle', 420, t, SAMPHO, 0.25 * v, 0.001, 0.05); };
    const skor = (t, v = 1) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.25); env(g, t, 0.003, 0.9 * v, 0.55); o.connect(g); g.connect(SKOR); o.start(t); o.stop(t + 0.7); nz(t, 0.04, SKOR, 0.25 * v, 'lowpass', 700); };
    const gong = (t, m, v = 1) => { const f = mtof(m); [[1, 0.5, 3.2], [1.48, 0.2, 2.2], [2.16, 0.14, 1.6], [2.9, 0.08, 1.0]].forEach(([k, g, d]) => osc('sine', f * k, t, GONG, g * v, 0.006, d)); nz(t, 0.04, GONG, 0.1 * v, 'lowpass', 900); };
    // the sralai: one reed voice per phrase, sliding between notes (with an upper grace note on long ones), vibrato
    // that grows on held notes, and a breath of air; notes are [step, midi, length in 16ths]
    const sralai = (t0, notes, v = 1) => {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain(), vg = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 6; lfo.frequency.value = 5.6; lfoG.gain.value = 0;
      lfo.connect(lfoG); lfoG.connect(o1.frequency); lfoG.connect(o2.frequency);
      const sum = ctx.createGain(); o1.connect(sum); o2.connect(sum);
      [[1150, 3, 1], [2650, 4, 0.55], [3600, 0.7, 0.18]].forEach(([f, q, g], i) => { const fl = ctx.createBiquadFilter(), fg = ctx.createGain(); fl.type = i === 2 ? 'lowpass' : 'bandpass'; fl.frequency.value = f; fl.Q.value = q; fg.gain.value = g; sum.connect(fl); fl.connect(fg); fg.connect(vg); });
      const air = ctx.createBufferSource(), airF = ctx.createBiquadFilter(), airG = ctx.createGain(); air.buffer = noise; air.loop = true; airF.type = 'bandpass'; airF.frequency.value = 2600; airF.Q.value = 1.2; airG.gain.value = 0.05; air.connect(airF); airF.connect(airG); airG.connect(vg);
      vg.gain.value = 0.0001; vg.connect(SRALAI);
      const first = mtof(notes[0][1]); o1.frequency.setValueAtTime(first, t0); o2.frequency.setValueAtTime(first, t0);
      notes.forEach(([s, m, len], i) => {
        const t = t0 + s * STEP, d = len * STEP, f = mtof(m), up = mtof(m + (m % 12 === 2 || m % 12 === 9 ? 2 : 3));
        [o1, o2].forEach((o) => { if (len >= 4 && i > 0) { o.frequency.setTargetAtTime(up, Math.max(0, t - 0.012), 0.01); o.frequency.setTargetAtTime(f, t + 0.05, 0.02); } else o.frequency.setTargetAtTime(f, Math.max(0, t - 0.012), 0.018); });
        vg.gain.setTargetAtTime(0.5 * v, t, 0.012);                                   // tongue the note
        if (len >= 4) { lfoG.gain.setTargetAtTime(0, t, 0.02); lfoG.gain.setTargetAtTime(f * 0.012, t + d * 0.35, 0.12); } else lfoG.gain.setTargetAtTime(f * 0.004, t, 0.05);
        vg.gain.setTargetAtTime(0.32 * v, t + d - 0.035, 0.01);                       // a small dip before the next
      });
      const last = notes[notes.length - 1], tEnd = t0 + (last[0] + last[2]) * STEP;
      vg.gain.setTargetAtTime(0.0001, tEnd - 0.03, 0.05);
      [o1, o2, lfo, air].forEach((o) => { o.start(Math.max(0, t0 - 0.02)); o.stop(tEnd + 0.4); });
    };
    // ---- the tune: four two-bar phrases (D major pentatonic: D E F# A B) ----
    const P = [
      [[0, 81, 4], [4, 83, 2], [6, 81, 2], [8, 78, 4], [12, 76, 2], [14, 78, 2], [16, 81, 6], [22, 78, 2], [24, 76, 4], [28, 74, 4]],
      [[0, 74, 2], [2, 76, 2], [4, 78, 4], [8, 81, 2], [10, 83, 2], [12, 86, 4], [16, 83, 4], [20, 81, 2], [22, 78, 2], [24, 81, 8]],
      [[0, 86, 4], [4, 88, 2], [6, 86, 2], [8, 83, 4], [12, 81, 4], [16, 83, 2], [18, 86, 2], [20, 88, 4], [24, 86, 4], [28, 83, 2], [30, 81, 2]],
      [[0, 81, 4], [4, 78, 4], [8, 76, 2], [10, 78, 2], [12, 81, 4], [16, 78, 2], [18, 76, 2], [20, 74, 4], [24, 74, 8]]
    ];
    const noteAt = (phrase, step) => { let m = phrase[0][1]; phrase.forEach(([s, mm]) => { if (s <= step) m = mm; }); return m; };
    const winBar = Math.floor(WIN_AT / BAR), endBar = Math.round(END_AT / BAR), bars = Math.ceil(SECS / BAR);
    // sections (by bar): A 0-5, B 6-11, C 12-15 (the chorus), BUILD 16..winBar, DROP ..endBar-1 (the chorus), END
    const sec = (bar) => bar < 6 ? 'A' : bar < 12 ? 'B' : bar < 16 ? 'C' : bar <= winBar ? 'BUILD' : bar < endBar ? 'DROP' : 'END';
    gong(0.0, 50, 1.1); skor(0.0, 1); chhing(0.0, true, 1);
    for (let bar = 0; bar < bars; bar++) {
      const t0 = bar * BAR, s = sec(bar), half = bar % 2, ph = (s === 'C' || s === 'DROP') ? P[2 + (Math.floor(bar / 2) % 2)] : P[Math.floor(bar / 2) % 2];
      if (s === 'END') { if (bar === endBar) { gong(t0, 50, 1.3); skor(t0, 1.1); chhing(t0, true, 1.2); kong(t0, 62, 1); kong(t0, 74, 0.8); [74, 76, 78, 81, 83, 86, 88, 90, 93].forEach((m, i) => roneat(t0 - 0.36 + i * 0.04, m, 0.5 + i * 0.05)); } continue; }
      const busy = s !== 'A', build = s === 'BUILD';
      // chhing: "chhap" (closed, on the beat) and "chhing" (open, off the beat)
      for (let e = 0; e < 8; e++) { if (build && e % 2 === 0 && bar < winBar - 1) continue; chhing(t0 + e * BEAT / 2, e % 2 === 1, e % 2 ? 0.7 : 1); }
      // sampho: the dance pattern; skor thom on the downbeats (and the "and" of four) once things get going
      if (!build) {
        [0, 6, 8].forEach((st) => tup(t0 + st * STEP, st === 0 ? 1 : 0.8));
        [4, 10, 12, 14].forEach((st) => tak(t0 + st * STEP, 0.9)); [3, 7, 15].forEach((st) => tak(t0 + st * STEP, 0.3));
        if (busy) { skor(t0, 0.9); if (half) skor(t0 + 14 * STEP, 0.6); }
        if (bar % 4 === 3) [12, 13, 14, 15].forEach((st, i) => tak(t0 + st * STEP, 0.5 + i * 0.15));
      }
      // the melody: the sralai leads; the kong vong strikes its notes on each beat; the roneat ek plays octave rolls
      if (half === 0) sralai(t0, ph, build ? 0.75 : 1);
      for (let beat = 0; beat < 4; beat++) { const st = half * 16 + beat * 4, m = noteAt(ph, st); kong(t0 + beat * BEAT, m - 12, beat === 0 ? 0.9 : 0.6); }
      if (busy && !build) for (let st = 0; st < 16; st += (s === 'B' ? 2 : 1)) { const m = noteAt(ph, half * 16 + st); roneat(t0 + st * STEP, st % 2 ? m - 12 : m, st % 4 === 0 ? 0.8 : 0.5); }
      if (bar % 4 === 0 && !build) gong(t0, 50, 0.7);
    }
    // the build: the roneat rolls faster and louder, the skor rolls and speeds up, into the checkmate
    const b0 = 16 * BAR, b1 = WIN_AT;
    for (let t = b0, gap = STEP; t < b1 - 0.02; t += gap, gap = Math.max(STEP / 3, gap * 0.985)) { const k = (t - b0) / (b1 - b0); roneat(t, 86 + (Math.floor((t - b0) / STEP) % 2 ? -12 : 0), 0.25 + 0.6 * k); }
    for (let t = b0 + BAR, gap = BEAT / 2; t < b1 - 0.03; t += gap, gap = Math.max(STEP / 2, gap * 0.9)) { const k = (t - b0) / (b1 - b0); skor(t, 0.3 + 0.6 * k); }
    // the impact on the win: a big gong, the skor and an open chhing; then the chorus
    gong(b1, 45, 1.5); skor(b1, 1.2); chhing(b1, true, 1.3); kong(b1, 74, 1);
  }
  const buf = await ctx.startRendering();
  const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, dv = new DataView(new ArrayBuffer(44 + n * 4));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, SR, true); dv.setUint32(28, SR * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 4, true);
  let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const k = peak > 0.89 ? 0.89 / peak : 1; // (scaled down if it would clip)
  for (let i = 0; i < n; i++) { dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i] * k)) * 32767, true); dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i] * k)) * 32767, true); }
  let bin = ''; const by = new Uint8Array(dv.buffer); for (let i = 0; i < by.length; i += 32768) bin += String.fromCharCode.apply(null, by.subarray(i, i + 32768));
  return { b64: btoa(bin), peak };
}

(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  fs.mkdirSync(WORK + '/audio', { recursive: true });
  for (const [what, secs, file] of [['music', SECS, 'music_ad.wav'], ['tap', 0.3, 'tap.wav'], ['whoosh', 0.6, 'whoosh.wav']]) {
    const r = await p.evaluate(renderInPage, { SECS: secs, WIN_AT, END_AT, what });
    fs.writeFileSync(WORK + '/audio/' + file, Buffer.from(r.b64, 'base64'));
    console.log(file, secs + ' s, peak ' + r.peak.toFixed(2));
  }
  await b.close();
})();
