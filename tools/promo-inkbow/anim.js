// The animated overlay for the InkBow video, in the game's own look: blue ballpoint pen on paper.
// - a strip of ruled notebook paper at the top (red margin line, torn edge) where each caption writes itself in, left to
//   right, in blue ink, with a scribbled underline and a little note circled in red pen;
// - pen notes on small paper scraps whose hand-drawn arrows follow the target word or the lit key (the recorder saved
//   where they were in every frame);
// - a red pen circle scribbled round every tap; a red ellipse drawn round the link on the end card.
// Rendered as transparent PNG frames (30 fps) that assemble.py lays over the footage.
//   node anim.js   (reads $PROMO_WORK/out/timeline.json, the clips' timelines and ov/end.json; writes $PROMO_WORK/anim/)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const WORK = process.env.PROMO_WORK || '/tmp/inkbow-promo';
const TL = JSON.parse(fs.readFileSync(WORK + '/out/timeline.json', 'utf8'));
const ENDR = JSON.parse(fs.readFileSync(WORK + '/ov/end.json', 'utf8'));
const S = Object.fromEntries(TL.segs.map((s) => [s.name, s.start]));
const END = TL.end.start, FPS = TL.fps, N = Math.round(TL.total * FPS);
// the phone screen (CSS px of the 405x720 recording) -> the video (the whole screen, 1533 px high, under the strip)
const V = (x, y) => [109 + x * 2.1292, 387 + y * 2.1292];
const clipTL = {}; for (const s of TL.segs) if (!clipTL[s.clip]) clipTL[s.clip] = JSON.parse(fs.readFileSync(path.join(WORK, 'clips', s.clip, 'timeline.json'), 'utf8'));
const rectsOf = (clip) => clipTL[clip].rects || {};
const centre = (r) => V(r[0] + r[2] / 2, r[1] + r[3] / 2);
// where the target word / lit key are at video time t (from the frame of the scene on screen then)
function anchorsAt(t) {
  let seg = null; for (const s of TL.segs) if (t >= s.start && t < s.start + s.length) seg = s; // (the later one in a cross-fade)
  if (!seg) return {};
  const ct = seg.from + (t - seg.start), fr = clipTL[seg.clip].frames;
  let lo = 0, hi = fr.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (fr[m].t <= ct) lo = m; else hi = m - 1; }
  const m = fr[lo].meta || {}, o = {};
  if (m.word) { const [x, y] = V(m.word[0], m.word[1]); o.word = [x, y, m.word[2] * 2.1292, m.word[3] * 2.1292]; }
  if (m.key) { const [x, y] = V(m.key[0], m.key[1]); o.key = [x, y, m.key[2] * 2.1292, m.key[3] * 2.1292]; }
  return o;
}

// ---- the captions (on the paper strip) ----
const CAPS = [
  { from: 0, to: 3.4, intro: true },
  { from: 3.4, to: S.play + 0.15, kh: 'ចុចម្ដង ចូលលេងភ្លាម', en: "One tap and you're playing", noteKh: 'ឥតគិតថ្លៃ', noteEn: 'free' },
  { from: S.play + 0.15, to: S.combo + 0.15, kh: 'វាយពាក្យ បាញ់ព្រួញ!', en: 'Type the word, shoot the arrow', noteKh: 'ក្ដារចុច NiDA', noteEn: 'NiDA keyboard' },
  { from: S.combo + 0.15, to: S.levels + 0.15, kh: 'វាយលឿន ពិន្ទុកើនទ្វេ', en: 'Type fast, double your score', noteKh: 'ជាប់គ្នា ×២ ×៣', noteEn: 'combos' },
  { from: S.levels + 0.15, to: S.boss + 0.15, kh: 'ភូមិ ទីក្រុង សាលា វត្ត', en: 'New places, day to night', noteKh: 'កម្រិតថ្មីៗ', noteEn: 'new levels' },
  { from: S.boss + 0.15, to: S.learn + 0.15, kh: 'ប្រយុទ្ធជាមួយមេធំ!', en: 'Beat the boss!', noteKh: 'ដ្រូន · ឆ្កែយន្ត · មនុស្សយន្ត', noteEn: '' },
  { from: S.learn + 0.15, to: S.kids + 0.15, kh: 'រៀនមួយជំហានម្ដងៗ', en: 'Learn step by step', noteKh: 'មេរៀនវាយអក្សរ', noteEn: 'typing lessons' },
  { from: S.kids + 0.15, to: END + 0.1, kh: 'សម្រាប់ក្មេងៗ ផងដែរ', en: 'For young kids too', noteKh: 'សំឡេងណែនាំ', noteEn: 'with voices' }
];
// ---- pen notes: [from, to, note x, note y (centre, video px), Khmer, English, arrow target, tilt] ----
// arrow target: null, [x, y] (video px), 'word' or 'key' (followed frame by frame)
const sr = rectsOf('start'), lr = rectsOf('learn'), kr = rectsOf('kids');
const playBtn = sr.play ? centre(sr.play) : [700, 1000];
const NOTES = [
  [S.start + 1.4, S.start + 3.45, 720, 1680, 'ចុច «លេង»', 'tap Play', [playBtn[0] + 30, playBtn[1] + 80], -2],
  [S.start + 4.1, S.start + 6.3, 540, 560, 'កម្រិត ១ ចាប់ផ្ដើម!', 'level 1 begins', null, 1.5],
  [S.play + 0.8, S.play + 4.0, 300, 560, 'វាយពាក្យនេះ', 'type this word', 'word', -2],
  [S.play + 4.3, S.play + 8.2, 760, 1010, 'ចុចគ្រាប់ដែលភ្លឺ', 'tap the lit key', 'key', 2],
  [S.combo + 0.8, S.combo + 5.6, 640, 700, 'ជាប់គ្នា! ពិន្ទុ ×២', 'combo: double points', V(95, 288), -1.5],
  [S.levels + 0.2, S.levels + 1.85, 850, 530, 'ភូមិ · ពេលថ្ងៃ', 'village · day', null, -1],
  [S.levels + 2.15, S.levels + 3.95, 850, 530, 'ទីក្រុង · ពេលល្ងាច', 'city · dusk', null, 1.5],
  [S.levels + 4.25, S.levels + 6.2, 850, 530, 'សាលារៀន · ពេលយប់', 'school · night', null, -1.5],
  [S.boss + 0.5, S.boss + 3.6, 330, 580, 'ឆ្កែយន្ត!', 'the robot dog', V(318, 282), -2],
  [S.boss + 3.9, S.boss + 7.0, 300, 560, 'ពាក្យវែងៗ', 'long words', 'word', 1.5],
  [S.learn + 1.3, S.learn + 5.3, 760, 1760, 'ជួរគោល · ជួរលើ · Shift', 'row by row', null, -2],
  [S.kids + 1.3, S.kids + 4.9, 760, 1760, 'អក្សរម្ដងមួយ', 'one letter at a time', null, 2]
];
// ---- taps: [time, x, y] (the same moments as the taps in scene.js and their sounds in assemble.py) ----
const TAPS = [[S.start + 3.0, ...playBtn]];
if (lr.learn) TAPS.push([S.learn + 0.15, ...centre(lr.learn)]);
if (kr.young) TAPS.push([S.kids + 0.15, ...centre(kr.young)]);

const CSS = `
html,body{margin:0;width:1080px;height:1920px;background:transparent;overflow:hidden}
body{font-family:Fasthand,"Noto Sans Khmer",cursive;color:#1f3a93}
.en{font-family:Caveat,Kalam,cursive}
#strip{position:absolute;left:0;top:0;width:1080px;height:430px}
.cap{position:absolute;left:96px;right:30px;top:28px;height:350px;display:flex;flex-direction:column;justify-content:center;opacity:0}
.kh{font-size:96px;line-height:1.25;white-space:nowrap;color:#1f3a93}
.enl{font-size:56px;line-height:1.1;color:#2d4aa8;margin-top:-4px;white-space:nowrap}
.row{display:flex;align-items:center;gap:26px;margin-top:10px}
.pnote{position:relative;font-size:40px;color:#c8232c;padding:4px 22px 10px;white-space:nowrap}
.pnote .en{font-size:38px}
.pnote svg{position:absolute;inset:-6px -10px;width:calc(100% + 20px);height:calc(100% + 12px);overflow:visible}
.wr{display:inline-block;width:max-content}
.note{position:absolute;left:0;top:0;padding:10px 26px 14px;background:#fbf7ea;border-radius:3px 6px 4px 7px;box-shadow:0 6px 18px rgba(0,0,0,.35);opacity:0;white-space:nowrap;
  background-image:linear-gradient(rgba(31,58,147,.12) 1.5px,transparent 1.5px);background-size:100% 30px}
.note .nk{font-size:42px;color:#c8232c;line-height:1.25;display:block}
.note .ne{font-size:36px;color:#1f3a93;line-height:1;display:block}
svg.ink{position:absolute;inset:0;width:1080px;height:1920px;overflow:visible;pointer-events:none}
`;
// a torn bottom edge for the strip, and its ruled lines
function stripSVG() {
  let d = 'M0 0 H1080 V392', s = 3; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let x = 1080; x >= 0; x -= 18) d += ' L' + x + ' ' + (392 + r() * 16);
  d += ' Z'; let lines = '';
  for (let y = 70; y < 392; y += 58) lines += `<line x1="0" y1="${y}" x2="1080" y2="${y}" stroke="rgba(31,58,147,.16)" stroke-width="2"/>`;
  return `<svg width="1080" height="430" style="position:absolute;left:0;top:0;overflow:visible;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))">
    <defs><clipPath id="tear"><path d="${d}"/></clipPath></defs>
    <g clip-path="url(#tear)"><rect width="1080" height="430" fill="#f7f2e3"/>${lines}<line x1="70" y1="0" x2="70" y2="430" stroke="rgba(200,35,44,.45)" stroke-width="2.5"/></g></svg>`;
}
const SCRIBBLE = 'M4 30 C 20 10, 40 46, 60 26 S 100 12, 120 30 S 160 44, 180 24 S 220 14, 240 30 S 280 44, 300 26 S 340 12, 360 30 S 400 42, 420 26 S 460 14, 480 30 S 520 42, 540 26 S 580 14, 600 30';

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(`<html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fasthand&family=Caveat:wght@500;700&family=Kalam:wght@400;700&display=block">
    <style>${CSS}</style></head><body><div id="strip">${stripSVG()}</div><svg class="ink" id="ink"></svg>
    <div style="position:absolute;opacity:0"><span>ក Ab</span><span class="en">Ab</span></div></body></html>`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  await p.evaluate(({ CAPS, NOTES, TAPS, ENDR, END, SCRIBBLE }) => {
    const NS = 'http://www.w3.org/2000/svg', ink = document.getElementById('ink');
    const el = (cls, html, parent) => { const d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; (parent || document.body).appendChild(d); return d; };
    const sv = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || ink).appendChild(e); return e; };
    // a hand-drawn ellipse (a little more than one turn, wobbly), as a path with pathLength 1
    const penEllipse = (cx, cy, rx, ry, seed) => { let s = seed; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - 0.5; };
      let d = ''; for (let i = 0; i <= 44; i++) { const a = -2.2 + i / 40 * 6.6, k = 1 + r() * 0.06 + i / 44 * 0.06; d += (i ? ' L' : 'M') + (cx + Math.cos(a) * rx * k).toFixed(1) + ' ' + (cy + Math.sin(a) * ry * k).toFixed(1); } return d; };
    window.__caps = CAPS.map((c, i) => {
      const d = el('cap');
      if (c.intro) d.innerHTML = `<div class="wr w1" style="display:flex;align-items:baseline;gap:30px"><span class="kh" style="font-size:130px;line-height:1.1">ធ្នូទឹកខ្មៅ</span><span class="en" style="font-size:78px;color:#1f3a93">InkBow</span></div>
        <div class="wr w2 enl" style="margin-top:10px"><span style="font-family:Fasthand;font-size:52px">ហ្គេមវាយអក្សរខ្មែរ</span> · Khmer typing game</div>`;
      else d.innerHTML = `<div class="wr w1 kh">${c.kh}</div><div class="row"><div class="wr w2 enl">${c.en}</div>
        <div class="pnote w3"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${penEllipse(50, 50, 48, 44, 5 + i * 7)}" fill="none" stroke="#c8232c" stroke-width="3.2" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>${c.noteKh}${c.noteEn ? ' · <span class="en">' + c.noteEn + '</span>' : ''}</div></div>`;
      const ul = sv('path', { d: SCRIBBLE, fill: 'none', stroke: '#1f3a93', 'stroke-width': 4, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1, opacity: 0 });
      // shrink to fit the strip if the lines are too long
      d.style.opacity = '1'; const wide = Math.max(...[...d.children].map((x) => x.scrollWidth)); d.style.opacity = '0';
      const k = Math.min(1, 940 / wide); if (k < 1) [...d.children].forEach((x) => { x.style.transform = 'scale(' + k.toFixed(3) + ')'; x.style.transformOrigin = 'left center'; x.style.marginBottom = (-(1 - k) * x.offsetHeight).toFixed(0) + 'px'; });
      return { c, d, w: [...d.querySelectorAll('.wr')], circ: d.querySelector('.pnote path'), pn: d.querySelector('.pnote'), ul, k };
    });
    window.__notes = NOTES.map(([t0, t1, x, y, kh, en, target, tilt]) => {
      const d = el('note', `<span class="nk">${kh}</span><span class="ne en">${en}</span>`); const r = d.getBoundingClientRect();
      const ar = sv('path', { fill: 'none', stroke: '#c8232c', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1, opacity: 0 });
      const head = sv('path', { fill: 'none', stroke: '#c8232c', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0 });
      x = Math.max(r.width / 2 + 24, Math.min(1080 - r.width / 2 - 24, x)); // (always inside the frame)
      return { t0, t1, x, y, w: r.width, h: r.height, target, tilt, d, ar, head };
    });
    window.__taps = TAPS.map(([t, x, y], i) => ({ t, x, y, c: sv('path', { d: penEllipse(x, y, 92, 70, 3 + i * 11), fill: 'none', stroke: '#c8232c', 'stroke-width': 6, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1, opacity: 0 }),
      rays: [0, 1, 2].map((k) => sv('path', { d: `M${x + 70 + k * 6} ${y - 70 + k * 26} l${26 - k * 4} ${-14 + k * 14}`, fill: 'none', stroke: '#c8232c', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0 })) }));
    const [bx, by, bw, bh] = ENDR.btn;
    window.__endRing = { r: ENDR.btn, p: sv('path', { fill: 'none', stroke: '#c8232c', 'stroke-width': 6, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1, opacity: 0 }) };
    const clamp = (v) => Math.max(0, Math.min(1, v)), out = (x) => 1 - Math.pow(1 - x, 3), back = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
    window.__render = (t, A) => {
      const st = [];
      // the strip: until the end card has come in
      const so = 1 - clamp((t - END) / 0.35); document.getElementById('strip').style.opacity = so; st.push(so.toFixed(2));
      for (const k of window.__caps) {
        const { c, d } = k, u = t - c.from;
        if (t < c.from - 0.01 || t > c.to + 0.01) { if (d.style.opacity !== '0') { d.style.opacity = '0'; k.ul.setAttribute('opacity', 0); } st.push('-'); continue; }
        const ex = clamp((t - (c.to - 0.22)) / 0.22);
        d.style.opacity = (1 - ex).toFixed(3); d.style.transform = `translateY(${(-18 * out(ex)).toFixed(1)}px)`;
        // written in left to right, as a pen would: the Khmer line, then the English, then the red note
        const wq = [clamp(u / 0.55), clamp((u - 0.4) / 0.45), clamp((u - 0.75) / 0.3)];
        k.w.forEach((w, i) => { w.style.clipPath = `inset(-30px ${(100 - 100 * out(wq[i])).toFixed(1)}% -30px -10px)`; });
        if (k.pn) { const q = wq[2]; k.pn.style.clipPath = `inset(-30px ${(100 - 100 * out(q)).toFixed(1)}% -30px -10px)`; k.circ.setAttribute('stroke-dashoffset', (1 - clamp((u - 1.0) / 0.45)).toFixed(3)); }
        // the scribbled underline under the Khmer line
        const r = k.w[0].getBoundingClientRect(), uq = clamp((u - 0.45) / 0.35);
        k.ul.setAttribute('transform', `translate(${r.left - 4} ${r.bottom - 26 * k.k}) scale(${(Math.min(r.width, 900) / 600).toFixed(3)} ${(0.6 * k.k).toFixed(3)})`);
        k.ul.setAttribute('stroke-dashoffset', (1 - uq).toFixed(3)); k.ul.setAttribute('opacity', (1 - ex) * (c.intro ? 0 : 0.8));
        st.push(d.style.opacity + d.style.transform + wq.map((q) => q.toFixed(3)).join() + uq.toFixed(3) + (k.circ ? k.circ.getAttribute('stroke-dashoffset') : ''));
      }
      for (const n of window.__notes) {
        if (t < n.t0 || t > n.t1) { if (n.d.style.opacity !== '0') { n.d.style.opacity = '0'; n.ar.setAttribute('opacity', 0); n.head.setAttribute('opacity', 0); } st.push('-'); continue; }
        const q = clamp((t - n.t0) / 0.3), ex = clamp((t - (n.t1 - 0.22)) / 0.22), a = clamp(q * 2) * (1 - ex);
        n.d.style.opacity = a.toFixed(3);
        n.d.style.transform = `translate(${(n.x - n.w / 2).toFixed(1)}px, ${(n.y - n.h / 2 + 10 * (1 - out(q))).toFixed(1)}px) rotate(${n.tilt}deg) scale(${(0.7 + 0.3 * back(q)).toFixed(3)})`;
        // the arrow: from the note's edge to the target, drawn on, bending a little
        let tg = n.target === 'word' ? (A.word ? [A.word[0], A.word[1] + A.word[3] + 8] : null) : n.target === 'key' ? (A.key ? [A.key[0], A.key[1] - A.key[3] / 2 - 6] : null) : n.target;
        if (tg) {
          const dx = tg[0] - n.x, dy = tg[1] - n.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
          const sx = n.x + ux * (Math.abs(ux) * n.w / 2 + Math.abs(uy) * n.h / 2 + 10), sy = n.y + uy * (Math.abs(ux) * n.w / 2 + Math.abs(uy) * n.h / 2 + 10);
          const mx = (sx + tg[0]) / 2 - uy * len * 0.18, my = (sy + tg[1]) / 2 + ux * len * 0.18;
          n.ar.setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${tg[0].toFixed(1)} ${tg[1].toFixed(1)}`);
          const dq = clamp((t - n.t0 - 0.2) / 0.35); n.ar.setAttribute('stroke-dashoffset', (1 - dq).toFixed(3)); n.ar.setAttribute('opacity', (1 - ex).toFixed(3));
          // the arrowhead, along the last part of the curve
          const hx = tg[0] - mx, hy = tg[1] - my, hl = Math.hypot(hx, hy) || 1, ax = hx / hl, ay = hy / hl, L = 30;
          n.head.setAttribute('d', `M${(tg[0] - ax * L - ay * L * 0.6).toFixed(1)} ${(tg[1] - ay * L + ax * L * 0.6).toFixed(1)} L${tg[0].toFixed(1)} ${tg[1].toFixed(1)} L${(tg[0] - ax * L + ay * L * 0.6).toFixed(1)} ${(tg[1] - ay * L - ax * L * 0.6).toFixed(1)}`);
          n.head.setAttribute('opacity', (dq >= 0.98 ? 1 - ex : 0).toFixed(3));
        } else { n.ar.setAttribute('opacity', 0); n.head.setAttribute('opacity', 0); }
        st.push(n.d.style.opacity + n.d.style.transform + n.ar.getAttribute('d') + n.ar.getAttribute('stroke-dashoffset'));
      }
      for (const k of window.__taps) {
        const u = t - k.t, on = u >= -0.05 && u < 0.9;
        k.c.setAttribute('opacity', on ? (1 - clamp((u - 0.6) / 0.3)).toFixed(3) : 0); k.c.setAttribute('stroke-dashoffset', (1 - out(clamp((u + 0.05) / 0.3))).toFixed(3));
        k.rays.forEach((r, i) => r.setAttribute('opacity', on && u > 0.15 + i * 0.04 ? (1 - clamp((u - 0.55) / 0.3)).toFixed(3) : 0));
        st.push(k.c.getAttribute('opacity') + k.c.getAttribute('stroke-dashoffset'));
      }
      // the end card: a red pen ellipse drawn round the link (following the card's 2% push-in)
      const e = window.__endRing, z = 1 + 0.02 * clamp((t - END) / 7), eu = t - END - 0.9;
      if (eu > 0) { const [x, y, w, h] = e.r, cx = 540 + (x + w / 2 - 540) * z, cy = 960 + (y + h / 2 - 960) * z;
        e.p.setAttribute('d', penEllipse(cx, cy, (w / 2 + 26) * z, (h / 2 + 34) * z, 17)); e.p.setAttribute('opacity', 1); e.p.setAttribute('stroke-dashoffset', (1 - out(clamp(eu / 0.6))).toFixed(3));
        st.push(e.p.getAttribute('stroke-dashoffset') + z.toFixed(4)); } else { e.p.setAttribute('opacity', 0); st.push('-'); }
      return st.join('|');
    };
  }, { CAPS, NOTES, TAPS, ENDR, END, SCRIBBLE });
  const dir = WORK + '/anim'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let prev = null, prevFile = null, drawn = 0; const t0 = Date.now();
  const only = process.env.ANIM_ONLY ? process.env.ANIM_ONLY.split(',').map(Number) : null; // (a few times only, for a quick look)
  for (let i = 0; i < N; i++) {
    const t = i / FPS; if (only && !only.some((x) => Math.abs(x - t) < 0.5 / FPS)) continue;
    const sig = await p.evaluate(({ t, A }) => window.__render(t, A), { t, A: anchorsAt(t) });
    const f = path.join(dir, 'f_' + String(i).padStart(5, '0') + '.png');
    if (sig === prev && prevFile) fs.linkSync(prevFile, f);
    else { await p.screenshot({ path: f, omitBackground: true }); drawn++; }
    prev = sig; prevFile = f;
  }
  console.log('anim: ' + N + ' frames (' + drawn + ' drawn) in ' + Math.round((Date.now() - t0) / 1000) + ' s');
  await b.close();
})();
