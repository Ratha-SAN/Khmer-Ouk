// The animated overlay for the whole video: the caption band with captions that pop in (word by word, with a gold
// shimmer) and slide out, small labels that say what is happening on screen (placed in empty areas: the gap under a
// button, the space under the board, the empty right side of the menu buttons), tap ripples where the screen is
// touched, and a pulse around the end card's link and QR code. Rendered as transparent PNG frames (30 fps) that
// assemble.py lays over the footage.
//   node anim.js   (reads $PROMO_WORK/out/timeline.json and ov/end.json, writes $PROMO_WORK/anim/f_00000.png ...)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const WORK = process.env.PROMO_WORK || '/tmp/ouk-promo';
const FONT = WORK + '/cache/font/package/files/';
const ICON = fs.readFileSync(path.join(__dirname, '../../icon.svg'), 'utf8');
const TL = JSON.parse(fs.readFileSync(WORK + '/out/timeline.json', 'utf8'));
const ENDR = JSON.parse(fs.readFileSync(WORK + '/ov/end.json', 'utf8'));
const S = Object.fromEntries(TL.segs.map((s) => [s.name, s.start])); // when each scene starts in the video
const END = TL.end.start, FPS = TL.fps, N = Math.round(TL.total * FPS);
// a point on the phone screen (CSS px of the 405x720 recording) -> the video, for scenes shown as the whole screen
const full = (x, y) => [109 + x * 2.1292, 387 + y * 2.1292];
const BOTTOM = 1700; // the label row under the board (between the board and the player cards)

// ---- the captions (in the band at the top) ----
const CAPS = [
  { from: 0, to: 3.4, intro: true },
  { from: 3.4, to: S.menu + 0.15, kh: 'ចុចម្ដង ចូលលេងភ្លាម', en: "One tap and you're playing", chipKh: 'គ្មានការដំឡើង', chipEn: 'no download needed' },
  { from: S.menu + 0.15, to: S.menu + 3.0, kh: 'ជ្រើសរបៀបលេង', en: 'Computer · 2 players · online', chipKh: 'អញ្ជើញមិត្តភក្ដិ', chipEn: 'invite a friend' },
  { from: S.menu + 3.0, to: S.play + 0.2, kh: '៦ កម្រិតកុំព្យូទ័រ', en: '6 computer levels', chipKh: 'ពីអ្នកចាប់ផ្ដើម ដល់អ្នកជំនាញ', chipEn: 'Starter to Expert' },
  { from: S.play + 0.2, to: S.themes + 0.15, kh: 'លេងជាមួយកុំព្យូទ័រ', en: 'Play the computer', chipKh: 'គូប្រកួតឆ្លាតវៃ', chipEn: 'a smart opponent' },
  { from: S.themes + 0.15, to: S.themes2d + 0.2, kh: 'ស្បែកស្រស់ស្អាតជាង ២០', en: '20+ beautiful themes', chipKh: 'ក្ដារ 3D', chipEn: 'realistic 3D boards' },
  { from: S.themes2d + 0.2, to: S.learn + 0.2, kh: 'ក្ដារ 2D ក៏មាន', en: 'Clean 2D boards too', chipKh: 'ស្រួលមើលលើទូរស័ព្ទ', chipEn: 'easy on a phone screen' },
  { from: S.learn + 0.2, to: S.win + 0.2, kh: 'រៀនលេង · ល្បែងប្រាជ្ញា', en: 'Learn to play · daily puzzles', chipKh: 'សម្រាប់អ្នកចាប់ផ្ដើម', chipEn: 'great for beginners', size: 84 },
  { from: S.win + 0.2, to: END + 0.1, kh: 'អុកងាប់!', en: 'Checkmate: you win!', chipKh: 'លេងជាមួយមិត្តភក្ដិអនឡាញ', chipEn: 'play friends online', size: 104 }
];
// ---- labels: [from, to, x, y, Khmer, English, align] (x is the centre, or the right edge for align 'r') ----
const bt = (seg, list) => list.map(([a, b, kh, en]) => [S[seg] + a, S[seg] + b, 540, BOTTOM, kh, en, 'c']);
const TAGS = [
  [S.start + 1.5, S.start + 3.5, 540, full(0, 422)[1], 'ចុច «លេងឥឡូវ»', 'Tap PLAY NOW', 'c'], // (in the gap under the button)
  [S.start + 4.2, S.start + 6.3, 540, BOTTOM, 'ក្ដារអុកត្រៀមហើយ', 'The board is ready', 'c'],
  // English for the Khmer menu buttons, on their empty right side, one after another
  [S.menu + 1.0, S.menu + 2.75, 870, full(0, 274)[1], '', 'vs Computer', 'r'],
  [S.menu + 1.12, S.menu + 2.75, 870, full(0, 334)[1], '', '2 Players', 'r'],
  [S.menu + 1.24, S.menu + 2.75, 870, full(0, 394)[1], '', 'Online', 'r'],
  [S.menu + 5.0, S.menu + 6.9, 888, full(0, 538)[1], 'កម្រិត ៥ · ជំនាញ', 'Level 5: Expert', 'r'],
  ...bt('play', [[1.25, 2.2, 'ស៊ីបាន!', 'Capture!'], [2.3, 4.6, 'កុំព្យូទ័រឆ្លើយភ្លាម', 'The computer replies'], [5.75, 7.6, 'កុំព្យូទ័រស៊ីវិញ!', 'The computer strikes back!'], [7.75, 9.5, 'ពីងាយ ដល់ពិបាក', 'From easy to expert']]), // (the take: capture 1.21, reply 1.86, move 5.15, the computer's capture 5.71)
  ...bt('themes', [[0.12, 0.85, 'ឈើពិត', 'Realistic Wood'], [1.2, 1.95, 'ត្បូងភ្លឺចាំង', 'Gem Blitz'], [2.3, 3.05, 'ទឹកខ្មៅ', 'Ink & Watercolour'], [3.4, 4.15, 'មរកត', 'Jade']]),
  ...bt('themes2d', [[0.15, 0.85, 'រាបស្មើ 2D', 'Flat 2D'], [1.2, 1.95, 'រាបស្មើ ខ្មែរ', 'Flat Khmer'], [2.3, 3.05, 'រាបស្មើ បុរាណ', 'Flat Classic'], [3.4, 4.15, 'រាបស្មើ យប់', 'Flat Night'], [4.5, 5.5, 'ទឹកខ្មៅ 2D', 'Watercolour 2D']]),
  ...bt('learn', [[0.9, 2.4, 'ជ្រើសទូក', 'Pick the Tuuk'], [2.9, 5.5, 'ត្រឹមត្រូវ! អុក!', 'Correct: check!']]),
  ...bt('win', [[0.85, 3.4, 'សេះធ្វើអុកងាប់', 'The Ses gives checkmate']])
];
// ---- tap ripples: [time, x, y] (the same moments as the taps in scene.js, and their sounds in assemble.py) ----
const TAPS = [[S.start + 3.3, ...full(202.5, 350.5)], [S.menu + 2.6, ...full(202.5, 564.5)], [S.menu + 4.8, ...full(313.5, 490.5)]];

const CSS = `
@font-face{font-family:"Noto Sans Khmer";font-weight:400;src:url(https://fonts.local/400)}
@font-face{font-family:"Noto Sans Khmer";font-weight:700;src:url(https://fonts.local/700)}
html,body{margin:0;width:1080px;height:1920px;background:transparent;overflow:hidden}
body{font-family:"Noto Sans Khmer","Inter",sans-serif;color:#fff}
.en{font-family:"Inter",sans-serif}
.band{position:absolute;left:0;right:0;top:0;height:460px;background:linear-gradient(180deg,#140c06 0%,#140c06 80%,rgba(20,12,6,0) 100%)}
.cap{position:absolute;left:40px;right:40px;top:40px;height:360px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;opacity:0}
.khw{display:flex;gap:.28em;justify-content:center;filter:drop-shadow(0 4px 14px rgba(0,0,0,.6))}
.kh{font-weight:700;font-size:92px;line-height:1.3;display:inline-block;
  background:linear-gradient(100deg,#e9b649 0%,#f0c35e 42%,#fff4c8 50%,#f0c35e 58%,#e9b649 100%);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent}
.enl{font-size:48px;font-weight:600;color:#fff;margin-top:2px;letter-spacing:.3px}
.chip{display:inline-block;margin-top:22px;padding:10px 28px;border-radius:999px;background:rgba(240,195,94,.14);border:2px solid rgba(240,195,94,.7);font-size:34px;color:#ffe7ae}
.chip .en{font-size:31px}
.tag{position:absolute;left:0;top:0;white-space:nowrap;padding:12px 30px 14px;border-radius:999px;background:rgba(20,12,6,.8);border:2px solid rgba(240,195,94,.85);box-shadow:0 8px 24px rgba(0,0,0,.45);opacity:0;display:flex;align-items:baseline;gap:14px}
.tag .tk{font-weight:700;font-size:38px;color:#f6cf6d}
.tag .te{font-size:31px;font-weight:600;color:#fff}
.tag .dot{width:12px;height:12px;border-radius:50%;background:#f6cf6d;align-self:center}
.ring{position:absolute;left:0;top:0;border-radius:50%;border:5px solid #fff;box-shadow:0 0 0 3px rgba(240,195,94,.7);opacity:0}
.tapdot{position:absolute;left:0;top:0;border-radius:50%;background:rgba(255,255,255,.55);opacity:0}
.pulse{position:absolute;left:0;top:0;border:5px solid #f6cf6d;opacity:0}
`;

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.route('https://fonts.local/**', (r) => r.fulfill({ path: FONT + 'noto-sans-khmer-khmer-' + new URL(r.request().url()).pathname.slice(1) + '-normal.woff2', contentType: 'font/woff2' }));
  await p.setContent(`<html><head><style>${CSS}</style></head><body><div class="band" id="band"></div><div id="fl" style="position:absolute;opacity:0"><b>ក Ab</b>ក Ab</div></body></html>`);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); // (the fonts first: the labels are measured)
  await p.evaluate(({ CAPS, TAGS, TAPS, ENDR, END, ICON }) => {
    const el = (cls, html, parent) => { const d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; (parent || document.body).appendChild(d); return d; };
    window.__caps = CAPS.map((c) => {
      const d = el('cap');
      if (c.intro) {
        d.innerHTML = `<div class="row" style="display:flex;align-items:center;gap:28px"><div class="logo" style="width:130px;height:130px">${ICON.replace('<svg ', '<svg width="130" height="130" ')}</div>
          <div style="text-align:left"><div class="khw" style="justify-content:flex-start"><span class="kh w" style="font-size:112px;line-height:1.15">អុកចត្រង្គ</span></div>
          <div class="en sub" style="font-size:40px;letter-spacing:10px;color:#f0c35e;font-weight:600">OUK CHATRANG</div></div></div>
          <div class="e1" style="font-size:52px;font-weight:700;margin-top:22px">អុកខ្មែរ · លេងឥតគិតថ្លៃ</div>
          <div class="en enl e2" style="font-size:40px;font-weight:500;opacity:.9">Khmer chess · free to play</div>`;
      } else {
        const words = c.kh.split(' ').map((w) => `<span class="kh w" style="font-size:${c.size || 92}px">${w}</span>`).join('');
        d.innerHTML = `<div class="khw" style="gap:${Math.round((c.size || 92) * 0.3)}px">${words}</div><div class="en enl e1">${c.en}</div><div class="chip e2">${c.chipKh} · <span class="en">${c.chipEn}</span></div>`;
      }
      return { c, d, ws: [...d.querySelectorAll('.w, .logo, .sub')], e1: d.querySelector('.e1'), e2: d.querySelector('.e2') };
    });
    window.__tags = TAGS.map(([t0, t1, x, y, kh, en, align]) => {
      const d = el('tag', `<span class="dot"></span>${kh ? `<span class="tk">${kh}</span>` : ''}<span class="te en">${en}</span>`);
      const r = d.getBoundingClientRect();
      return { t0, t1, d, x: align === 'r' ? x - r.width : x - r.width / 2, y: y - r.height / 2 };
    });
    window.__taps = TAPS.map(([t, x, y]) => ({ t, x, y, r1: el('ring'), r2: el('ring'), dot: el('tapdot') }));
    window.__pulses = [ENDR.btn, ENDR.qr].map((r, i) => ({ r, d: el('pulse'), rad: i ? 30 : 80, off: i * 0.45 }));
    const clamp = (v) => Math.max(0, Math.min(1, v)), back = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }, out = (x) => 1 - Math.pow(1 - x, 3);
    window.__render = (t) => {
      const st = [];
      // the band: until the end card has faded in
      const bo = 1 - clamp((t - END) / 0.35); document.getElementById('band').style.opacity = bo; st.push(bo.toFixed(3));
      for (const k of window.__caps) {
        const { c, d } = k, u = t - c.from;
        if (t < c.from - 0.01 || t > c.to + 0.01) { if (d.style.opacity !== '0') d.style.opacity = '0'; st.push('-'); continue; }
        const ex = clamp((t - (c.to - 0.22)) / 0.22); // leaving: up and out
        d.style.opacity = (1 - ex).toFixed(3); d.style.transform = `translateY(${(-26 * out(ex)).toFixed(1)}px)`;
        k.ws.forEach((w, i) => { const q = clamp((u - i * 0.07) / 0.38); w.style.opacity = clamp(q * 2.5).toFixed(3); w.style.transform = `translateY(${((1 - q) * 30).toFixed(1)}px) scale(${(0.55 + 0.45 * back(q)).toFixed(3)})`;
          w.style.backgroundPosition = `${(150 - ((u % 2.4) / 2.4) * 200).toFixed(1)}% 0`; });
        [[k.e1, 0.16], [k.e2, 0.3]].forEach(([e, dl]) => { if (!e) return; const q = clamp((u - dl) / 0.32); e.style.opacity = q.toFixed(3); e.style.transform = `translateY(${((1 - out(q)) * 24).toFixed(1)}px)`; });
        st.push(d.style.opacity + d.style.transform + k.ws.map((w) => w.style.transform + w.style.backgroundPosition).join() + (k.e1 ? k.e1.style.transform : '') + (k.e2 ? k.e2.style.transform : ''));
      }
      for (const g of window.__tags) {
        if (t < g.t0 || t > g.t1) { g.d.style.opacity = '0'; st.push('-'); continue; }
        const q = clamp((t - g.t0) / 0.3), ex = clamp((t - (g.t1 - 0.2)) / 0.2), fl = Math.sin((t - g.t0) * 3.2) * 3;
        g.d.style.opacity = (clamp(q * 2) * (1 - ex)).toFixed(3);
        g.d.style.transform = `translate(${g.x.toFixed(1)}px, ${(g.y + fl - 8 * ex).toFixed(1)}px) scale(${(0.6 + 0.4 * back(q)).toFixed(3)})`;
        st.push(g.d.style.opacity + g.d.style.transform);
      }
      for (const k of window.__taps) {
        const u = t - k.t;
        [[k.r1, 0], [k.r2, 0.13]].forEach(([r, dl]) => { const q = clamp((u - dl) / 0.6); const rad = 22 + 95 * out(q); r.style.opacity = (u >= dl && q < 1 ? 0.95 * (1 - q) : 0).toFixed(3); r.style.width = r.style.height = (2 * rad).toFixed(1) + 'px'; r.style.transform = `translate(${(k.x - rad - 5).toFixed(1)}px, ${(k.y - rad - 5).toFixed(1)}px)`; });
        const dq = clamp(u / 0.35); k.dot.style.opacity = (u >= 0 && dq < 1 ? 0.8 * (1 - dq) : 0).toFixed(3); k.dot.style.width = k.dot.style.height = '56px'; k.dot.style.transform = `translate(${k.x - 28}px, ${k.y - 28}px) scale(${(0.6 + 0.5 * out(dq)).toFixed(3)})`;
        st.push(k.r1.style.opacity + k.r1.style.width + k.r2.style.opacity + k.r2.style.width + k.dot.style.opacity);
      }
      // the end card: a soft pulse around the link button and the QR code (the card pushes in 2% over its 7 s)
      const z = 1 + 0.02 * clamp((t - END) / 7);
      for (const ps of window.__pulses) {
        const u = t - END - 0.8 - ps.off, ph = u > 0 ? (u % 1.5) / 1.5 : -1;
        if (ph < 0) { ps.d.style.opacity = '0'; st.push('-'); continue; }
        const [x, y, w, h] = ps.r, grow = 34 * out(ph), cx = 540 + (x + w / 2 - 540) * z, cy = 960 + (y + h / 2 - 960) * z, W = w * z + 2 * grow, H = h * z + 2 * grow;
        ps.d.style.opacity = (0.9 * (1 - ph)).toFixed(3); ps.d.style.width = W.toFixed(1) + 'px'; ps.d.style.height = H.toFixed(1) + 'px'; ps.d.style.borderRadius = (ps.rad * z + grow) + 'px';
        ps.d.style.transform = `translate(${(cx - W / 2 - 5).toFixed(1)}px, ${(cy - H / 2 - 5).toFixed(1)}px)`;
        st.push(ps.d.style.opacity + ps.d.style.width + ps.d.style.transform);
      }
      return st.join('|');
    };
  }, { CAPS, TAGS, TAPS, ENDR, END, ICON });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  const dir = WORK + '/anim'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let prev = null, prevFile = null, drawn = 0; const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const sig = await p.evaluate((t) => window.__render(t), i / FPS);
    const f = path.join(dir, 'f_' + String(i).padStart(5, '0') + '.png');
    if (sig === prev) fs.linkSync(prevFile, f); // nothing moved: the same picture
    else { await p.screenshot({ path: f, omitBackground: true }); drawn++; }
    prev = sig; prevFile = f;
  }
  console.log('anim: ' + N + ' frames (' + drawn + ' drawn) in ' + Math.round((Date.now() - t0) / 1000) + ' s');
  await b.close();
})();
