// An original, upbeat track for the ad (120 BPM, D major pentatonic): roneat (xylophone) melody with rolls,
// chhing cymbals and skor drums over a four-on-the-floor kick and a synth bass. Rendered offline with Web Audio in
// headless Chromium (no samples, nothing licensed) and timed to the video: a hit on the first frame, a build into the
// checkmate (an impact on the moment the win sound plays), the fullest part under the end card, a final chord.
//   node music.js   ->  $PROMO_WORK/audio/music_ad.wav
const { chromium } = require('playwright'); const fs = require('fs');
const WORK = process.env.PROMO_WORK || '/tmp/ouk-promo';
const SECS = +process.env.MUSIC_SECS || 49;
const WIN_AT = +process.env.MUSIC_WIN_AT || 37.23; // when the checkmate's win sound plays in the video (assemble.py prints it)
const END_AT = +process.env.MUSIC_END_AT || 46.0;  // the final chord (the video ends at about 48.4 s)
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const wav = await p.evaluate(async ({ SECS, WIN_AT, END_AT }) => {
    const SR = 44100, ctx = new OfflineAudioContext(2, Math.ceil(SECS * SR), SR);
    const BPM = 120, BEAT = 60 / BPM, STEP = BEAT / 4, BAR = BEAT * 4;
    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
    // the mix: every voice -> its bus -> master (a little glue compression, then a limiter-ish compressor)
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.12;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.05;
    const master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
    const bus = (g, pan) => { const x = ctx.createGain(); x.gain.value = g; if (pan) { const s = ctx.createStereoPanner(); s.pan.value = pan; x.connect(s); s.connect(master); } else x.connect(master); return x; };
    const KICK = bus(1.0), SNARE = bus(0.55), CHH = bus(0.32, 0.25), SKOR = bus(0.7, -0.15), BASS = bus(0.55), RON = bus(0.42, -0.1), ARP = bus(0.16, 0.35), STAB = bus(0.22), FX = bus(0.5), GONG = bus(0.28, 0.1);
    // a short room for the melody and the cymbals
    const verb = ctx.createConvolver(); { const n = SR * 1.6, ir = ctx.createBuffer(2, n, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } verb.buffer = ir; }
    const verbIn = ctx.createGain(); verbIn.gain.value = 0.22; verbIn.connect(verb); verb.connect(master);
    [RON, CHH, ARP, GONG, STAB].forEach((x) => x.connect(verbIn));
    const noise = (() => { const n = SR * 2, buf = ctx.createBuffer(1, n, SR), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return buf; })();
    const env = (g, t, a, peak, dec, sustain) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain || 0.0001), t + a + dec); };
    const osc = (type, f, t, dur, out, gain, a, dec) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; env(g, t, a || 0.003, gain, dec || dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + (a || 0.003) + (dec || dur) + 0.05); return o; };
    const nz = (t, dur, out, gain, type, f, q, a) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7; env(g, t, a || 0.002, gain, dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + (a || 0.002) + dur + 0.05); return fl; };
    // ---- voices ----
    const kick = (t, v = 1) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12); env(g, t, 0.002, v, 0.32); o.connect(g); g.connect(KICK); o.start(t); o.stop(t + 0.4); nz(t, 0.012, KICK, 0.25 * v, 'highpass', 3000); };
    const clap = (t, v = 1) => { [0, 0.011, 0.022].forEach((d) => nz(t + d, 0.03, SNARE, 0.5 * v, 'bandpass', 1500, 1.2)); nz(t + 0.03, 0.16, SNARE, 0.35 * v, 'bandpass', 1800, 0.9); osc('triangle', 190, t, 0.08, SNARE, 0.25 * v); };
    const chhing = (t, open, v = 1) => { nz(t, open ? 0.22 : 0.045, CHH, 0.5 * v, 'highpass', 7000); [2637, 3951, 5274].forEach((f, i) => osc('square', f * (1 + i * 0.003), t, 0, CHH, 0.03 * v, 0.001, open ? 0.25 : 0.05)); };
    const skor = (t, f = 110, v = 1) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05); env(g, t, 0.002, 0.9 * v, 0.25); o.connect(g); g.connect(SKOR); o.start(t); o.stop(t + 0.32); nz(t, 0.03, SKOR, 0.3 * v, 'bandpass', 900, 1); };
    const roneat = (t, m, v = 1) => { const f = mtof(m); osc('triangle', f, t, 0, RON, 0.55 * v, 0.002, 0.32); osc('sine', f * 2, t, 0, RON, 0.18 * v, 0.002, 0.12); osc('sine', f * 3.98, t, 0, RON, 0.08 * v, 0.001, 0.05); nz(t, 0.012, RON, 0.08 * v, 'bandpass', f * 4, 2); };
    const bass = (t, m, len, cut, v = 1) => { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = o2.frequency.value = mtof(m); o2.detune.value = -1200;
      fl.type = 'lowpass'; fl.Q.value = 6; fl.frequency.setValueAtTime(cut * 2.4, t); fl.frequency.exponentialRampToValueAtTime(cut, t + 0.09); env(g, t, 0.004, 0.5 * v, len, 0.0001);
      o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(BASS); o.start(t); o2.start(t); o.stop(t + len + 0.1); o2.stop(t + len + 0.1); };
    const stab = (t, ms, len = 0.18, v = 1) => ms.forEach((m) => { const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = (Math.random() - 0.5) * 14;
      fl.type = 'lowpass'; fl.frequency.setValueAtTime(5200, t); fl.frequency.exponentialRampToValueAtTime(900, t + len); env(g, t, 0.004, 0.32 * v, len); o.connect(fl); fl.connect(g); g.connect(STAB); o.start(t); o.stop(t + len + 0.1); });
    const gong = (t, m, v = 1) => { const f = mtof(m); [[1, 0.5, 2.2], [2.76, 0.18, 1.2], [5.4, 0.07, 0.6]].forEach(([k, gg, d]) => osc('sine', f * k, t, 0, GONG, gg * v, 0.004, d)); };
    const riser = (t0, t1) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; fl.type = 'bandpass'; fl.Q.value = 3;
      fl.frequency.setValueAtTime(400, t0); fl.frequency.exponentialRampToValueAtTime(9000, t1); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5, t1 - 0.02); g.gain.linearRampToValueAtTime(0, t1);
      s.connect(fl); fl.connect(g); g.connect(FX); s.start(t0); s.stop(t1 + 0.05);
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(880, t1); og.gain.setValueAtTime(0.0001, t0); og.gain.exponentialRampToValueAtTime(0.06, t1 - 0.02); og.gain.linearRampToValueAtTime(0, t1);
      o.connect(og); og.connect(FX); o.start(t0); o.stop(t1 + 0.05); };
    const impact = (t, v = 1) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.2); env(g, t, 0.003, 1.0 * v, 1.4); o.connect(g); g.connect(FX); o.start(t); o.stop(t + 1.6);
      nz(t, 1.6, CHH, 0.6 * v, 'highpass', 4500); nz(t, 0.25, FX, 0.5 * v, 'lowpass', 1200); gong(t, 50, 1.4 * v); };
    // ---- the music ----
    // chords, one per bar: D  Bm  G  A
    const CH = [{ root: 38, tri: [62, 66, 69] }, { root: 35, tri: [59, 62, 66] }, { root: 31, tri: [55, 59, 62] }, { root: 33, tri: [57, 61, 64] }];
    // the melody, two bars at a time (step, note, length in 16ths); long notes are played as roneat rolls
    const MEL_A = [[0, 74, 2], [2, 78, 2], [4, 81, 2], [6, 83, 1], [7, 81, 1], [8, 78, 2], [10, 76, 2], [12, 74, 2], [14, 76, 2],
                   [16, 78, 2], [18, 81, 2], [20, 86, 3], [23, 83, 1], [24, 81, 2], [26, 78, 2], [28, 81, 4]];
    const MEL_B = [[0, 86, 2], [2, 83, 2], [4, 81, 2], [6, 83, 1], [7, 86, 1], [8, 88, 2], [10, 86, 2], [12, 83, 2], [14, 81, 2],
                   [16, 78, 2], [18, 81, 1], [19, 83, 1], [20, 81, 2], [22, 78, 2], [24, 76, 2], [26, 78, 2], [28, 74, 4]];
    const playMel = (t0, mel, v) => mel.forEach(([s, m, len]) => { const t = t0 + s * STEP;
      if (len >= 3) { const n = Math.round(len * STEP / (STEP / 2)); for (let k = 0; k < n; k++) roneat(t + k * STEP / 2, m, v * (k ? 0.55 : 1)); } else roneat(t, m, v); });
    const winBar = Math.floor(WIN_AT / BAR), endBar = Math.round(END_AT / BAR), bars = Math.ceil(SECS / BAR);
    // sections (by bar): intro groove, full groove, sparkle, build, (impact) drop, finale
    const sec = (bar) => bar < 6 ? 'A' : bar < 12 ? 'B' : bar < 16 ? 'C' : bar < winBar + 1 && bar >= 16 ? 'BUILD' : bar < endBar ? 'DROP' : 'END';
    impact(0.0, 0.8);
    for (let bar = 0; bar < bars; bar++) {
      const t0 = bar * BAR, c = CH[bar % 4], s = sec(bar);
      if (s === 'END') { if (bar === endBar) { impact(t0, 1); stab(t0, [62, 66, 69, 74], 2.2, 1.2); bass(t0, 38, 2.2, 400, 1.2); roneat(t0, 86, 1.2); roneat(t0 + STEP / 2, 81, 0.8); } continue; }
      const full = s !== 'A' && s !== 'BUILD';
      // drums
      for (let beat = 0; beat < 4; beat++) {
        const tb = t0 + beat * BEAT;
        if (s !== 'BUILD') kick(tb, beat === 0 ? 1 : 0.9);
        if (full && (beat === 1 || beat === 3)) clap(tb);
        chhing(tb + BEAT / 2, false, s === 'BUILD' ? 0.6 : 1);                          // the off-beat "chhep"
        if (full) chhing(tb + BEAT * 0.75, false, 0.45);
        if (beat === 0 && bar % 2 === 0) chhing(tb, true, 0.8);                          // the open "chhing" every other bar
      }
      // skor: a pattern under everything, and a fill at the end of every fourth bar
      [0, 3, 6, 10, 11, 14].forEach((st) => { if (s !== 'BUILD' || st < 8) skor(t0 + st * STEP, st % 4 === 0 ? 100 : 140, 0.55); });
      if (bar % 4 === 3 && s !== 'BUILD') [12, 13, 14, 15].forEach((st, i) => skor(t0 + st * STEP, 180 - i * 22, 0.8));
      // bass: eighths, the octave on the off-beats; opens up in the full sections
      if (s !== 'BUILD') for (let e = 0; e < 8; e++) bass(t0 + e * BEAT / 2, c.root + (e % 2 ? 12 : 0), BEAT / 2 * 0.9, full ? 700 : 380, full ? 1 : 0.8);
      // chord stabs on the off-beats in the full sections
      if (full) [1, 3, 4.5, 6].forEach((h) => stab(t0 + h * BEAT / 2, c.tri, 0.16, 0.9));
      // the melody (two-bar phrases), A then B; quieter in the build
      if (bar % 2 === 0) playMel(t0, (Math.floor(bar / 2) % 2 ? MEL_B : MEL_A), s === 'BUILD' ? 0.6 : s === 'A' ? 0.85 : 1);
      // sparkle: 16th-note arpeggios from the themes scenes on
      if (s === 'C' || s === 'DROP') for (let st = 0; st < 16; st++) { const m = c.tri[st % 3] + 24; osc('triangle', mtof(m), t0 + st * STEP, 0, ARP, 0.5, 0.002, 0.09); }
      // a gong on the downbeat every four bars
      if (bar % 4 === 0 && s !== 'BUILD') gong(t0, c.root + 24, 0.8);
    }
    // the build: a rising sweep and an accelerating snare roll into the checkmate, then the impact on the win
    const b0 = 16 * BAR; riser(b0 + BAR * 0.5, WIN_AT);
    for (let t = b0 + BAR * 0.5, gap = BEAT / 2; t < WIN_AT - 0.03; t += gap, gap = Math.max(STEP / 2, gap * 0.93)) clap(t, 0.25 + 0.6 * (t - b0) / (WIN_AT - b0));
    impact(WIN_AT, 1.1);
    const buf = await ctx.startRendering();
    // to 16-bit stereo WAV
    const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, dv = new DataView(new ArrayBuffer(44 + n * 4));
    const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true); dv.setUint32(24, SR, true); dv.setUint32(28, SR * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 4, true);
    let peak = 0; for (let i = 0; i < n; i++) { const l = Math.max(-1, Math.min(1, L[i])), r = Math.max(-1, Math.min(1, R[i])); peak = Math.max(peak, Math.abs(l), Math.abs(r)); dv.setInt16(44 + i * 4, l * 32767, true); dv.setInt16(46 + i * 4, r * 32767, true); }
    let bin = ''; const by = new Uint8Array(dv.buffer); for (let i = 0; i < by.length; i += 32768) bin += String.fromCharCode.apply(null, by.subarray(i, i + 32768));
    return { b64: btoa(bin), peak };
  }, { SECS, WIN_AT, END_AT });
  fs.mkdirSync(WORK + '/audio', { recursive: true });
  fs.writeFileSync(WORK + '/audio/music_ad.wav', Buffer.from(wav.b64, 'base64'));
  console.log('music_ad.wav', SECS + ' s, peak ' + wav.peak.toFixed(2));
  await b.close();
})();
