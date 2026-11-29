// The InkBow end card, in the game's own look: a sheet of graph paper drawn on in blue ballpoint, on the dark desk
// with the candle glow. The web link, a QR code that opens it, and "phone / computer". -> $PROMO_WORK/ov/end.png
// (and ov/end.json: where the link and the QR are, for the pulse in anim.js)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const WORK = process.env.PROMO_WORK || '/tmp/inkbow-promo';
const SITE = process.env.PROMO_SITE || 'inkbow.bykhmer.com';
const QR_URL = process.env.PROMO_QR || 'https://' + SITE;
const QR = require(WORK + '/cache/qr/node_modules/qrcode'); // (setup.sh installs it)
const HERO = fs.readFileSync(WORK + '/ov/hero.png').toString('base64'); // the menu's archer (hero.js)
// a wobbly hand-drawn rectangle (two passes of the pen), as an SVG path
const wobble = (w, h, j, seed) => { let s = seed; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - 0.5; };
  const pts = [[0, 0], [w, 0], [w, h], [0, h], [0, 0]]; let d = 'M' + (pts[0][0] + r() * j) + ' ' + (pts[0][1] + r() * j);
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += ` Q${(x0 + x1) / 2 + r() * j * 2} ${(y0 + y1) / 2 + r() * j * 2} ${x1 + r() * j} ${y1 + r() * j}`; } return d; };
(async () => {
  const qr = await QR.toString(QR_URL, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1f3a93', light: '#ffffff' } });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(`<html><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fasthand&family=Caveat:wght@500;700&family=Kalam:wght@400;700&display=block">
<style>
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#0b0a09;font-family:Fasthand,"Noto Sans Khmer",cursive;color:#1f3a93}
body{background-image:radial-gradient(1100px 900px at 100% 0%,rgba(242,154,46,.38),rgba(242,154,46,.08) 45%,transparent 70%)}
.en{font-family:Caveat,Kalam,cursive}
.card{position:absolute;left:90px;top:170px;width:900px;height:1580px;transform:rotate(-1.2deg);background:#f7f2e3;border-radius:8px 14px 9px 16px;
  box-shadow:0 30px 80px rgba(0,0,0,.6),0 3px 0 rgba(31,58,147,.25);
  background-image:linear-gradient(rgba(31,58,147,.09) 1.5px,transparent 1.5px),linear-gradient(90deg,rgba(31,58,147,.09) 1.5px,transparent 1.5px);background-size:44px 44px}
.card svg.frame{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:60px}
.hero{height:250px}
.title{font-size:160px;line-height:1.1;margin-top:0}
.sub{font-size:64px;margin-top:-6px;letter-spacing:2px}
.tag{font-size:58px;margin-top:20px}
.tagen{font-size:52px;margin-top:-4px;color:#2d4aa8}
.btn{position:relative;align-self:center;display:inline-block;margin-top:44px;padding:18px 54px 26px;font:700 80px Kalam,cursive;color:#1f3a93}
.btn svg{position:absolute;inset:-4px;width:calc(100% + 8px);height:calc(100% + 8px);overflow:visible}
.qrwrap{margin-top:50px;display:flex;align-items:center;gap:44px}
.qr{position:relative;width:380px;height:380px;padding:24px;background:#fff;transform:rotate(1deg)}
.qr svg.q{width:100%;height:100%;display:block}
.qr svg.frame{position:absolute;inset:-10px;width:calc(100% + 20px);height:calc(100% + 20px);overflow:visible}
.scan{text-align:left;font-size:62px;line-height:1.2}
.scan .en{font-size:54px;color:#2d4aa8;display:block}
.arrow{width:120px;height:80px;display:block;margin:8px 0 0 -10px}
.note{margin-top:46px;font-size:46px;color:#c8232c}
.note .en{font-size:48px}
</style></head><body><div class="card"><svg class="frame" viewBox="0 0 900 1580" preserveAspectRatio="none">
  <path d="${wobble(900, 1580, 5, 7)}" fill="none" stroke="#1f3a93" stroke-width="4" stroke-linecap="round"/>
  <path d="${wobble(900, 1580, 7, 11)}" fill="none" stroke="#1f3a93" stroke-width="2" stroke-linecap="round" opacity=".55"/></svg>
<div class="c">
  <img class="hero" src="data:image/png;base64,${HERO}">
  <div class="title">ធ្នូទឹកខ្មៅ</div><div class="sub en">InkBow</div>
  <div class="tag">លេងឥតគិតថ្លៃ ឥឡូវនេះ</div><div class="tagen en">Play free now</div>
  <div class="btn" id="btn"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${wobble(100, 100, 1.2, 3)}" fill="none" stroke="#1f3a93" stroke-width="1.1" vector-effect="non-scaling-stroke" style="stroke-width:5px"/>
    <path d="${wobble(100, 100, 1.8, 5)}" fill="none" stroke="#1f3a93" vector-effect="non-scaling-stroke" style="stroke-width:2.5px" opacity=".6"/></svg>${SITE}</div>
  <div class="qrwrap"><div class="qr" id="qr">${qr.replace('<svg ', '<svg class="q" ')}<svg class="frame" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${wobble(100, 100, 1.5, 9)}" fill="none" stroke="#1f3a93" vector-effect="non-scaling-stroke" style="stroke-width:4px"/></svg></div>
    <div class="scan">ស្កេន<br>ដើម្បីលេង<span class="en">scan to play</span>
      <svg class="arrow" viewBox="0 0 120 80"><path d="M110 18 C 80 10, 40 20, 18 52" fill="none" stroke="#c8232c" stroke-width="5" stroke-linecap="round"/><path d="M14 30 L 16 56 L 40 50" fill="none" stroke="#c8232c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>
  <div class="note">ទូរស័ព្ទ · កុំព្យូទ័រ — <span class="en">phone · computer</span></div>
</div></div></body></html>`, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  fs.mkdirSync(WORK + '/ov', { recursive: true }); await p.screenshot({ path: WORK + '/ov/end.png' });
  const rects = await p.evaluate(() => Object.fromEntries(['btn', 'qr'].map((k) => { const r = document.getElementById(k).getBoundingClientRect(); return [k, [r.left, r.top, r.width, r.height].map(Math.round)]; })));
  fs.writeFileSync(WORK + '/ov/end.json', JSON.stringify(rects));
  await b.close(); console.log('end card', SITE, '/ QR ->', QR_URL);
})();
