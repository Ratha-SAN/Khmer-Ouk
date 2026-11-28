// the end card: 1080x1920, the game blurred behind, the call to play
const { chromium } = require('playwright'); const fs = require('fs');
const WORK = process.env.PROMO_WORK || '/tmp/ouk-promo'; // recordings, audio, captions and the result (see README.md)
const FONT = WORK + '/cache/font/package/files/';
const ICON = fs.readFileSync(require('path').join(__dirname, '../../icon.svg'), 'utf8');
// the blurred background: a frame of the play scene (record it first), or a given image
const BG = process.argv[2] || WORK + '/clips/play/00000.jpg';
if (!fs.existsSync(BG)) { console.error('no background image ' + BG + ': run runall.sh first, or pass an image: node endcard.js frame.jpg'); process.exit(1); }
const bg = fs.readFileSync(BG).toString('base64');
// the web link shown, and the Telegram link in the QR code (PROMO_SITE / PROMO_TG to change them)
const SITE = process.env.PROMO_SITE || 'ouk.bykhmer.com';
const TG = process.env.PROMO_TG || 'https://t.me/Oukkhmerbot';
const QR = require(WORK + '/cache/qr/node_modules/qrcode'); // (setup.sh installs it)
(async () => {
  const qr = await QR.toString(TG, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1a1006', light: '#ffffff' } });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.route('https://fonts.local/**', (r) => r.fulfill({ path: FONT + 'noto-sans-khmer-khmer-' + new URL(r.request().url()).pathname.slice(1) + '-normal.woff2', contentType: 'font/woff2' }));
  await p.setContent(`<html><head><style>
@font-face{font-family:"Noto Sans Khmer";font-weight:400;src:url(https://fonts.local/400)}
@font-face{font-family:"Noto Sans Khmer";font-weight:700;src:url(https://fonts.local/700)}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#140c06;font-family:"Noto Sans Khmer","Inter",sans-serif;color:#fff}
.bg{position:absolute;inset:-60px;background:url(data:image/jpeg;base64,${bg}) center/cover;filter:blur(22px) brightness(.45) saturate(1.1)}
.shade{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,rgba(20,12,6,.35),rgba(20,12,6,.92) 75%)}
.c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 70px}
.en{font-family:"Inter",sans-serif}
.title{font-weight:700;color:#f0c35e;font-size:124px;line-height:1.15;text-shadow:0 6px 24px rgba(0,0,0,.6)}
.sub{font-size:40px;letter-spacing:13px;color:#f0c35e;font-weight:600;margin-top:4px}
.play{margin-top:46px;font-size:66px;font-weight:700}
.playen{font-size:42px;font-weight:600;opacity:.92;margin-top:2px}
.btn{margin-top:34px;padding:26px 60px;border-radius:999px;background:linear-gradient(180deg,#f6d27a,#e2b048);color:#2a1806;font:800 66px Inter,sans-serif;letter-spacing:.5px;box-shadow:0 14px 40px rgba(0,0,0,.5),inset 0 2px 0 rgba(255,255,255,.5)}
.tg{margin-top:58px;display:flex;align-items:center;gap:40px;padding:30px 40px 30px 30px;border-radius:40px;background:rgba(255,255,255,.07);border:2px solid rgba(240,195,94,.45);text-align:left}
.qr{width:330px;height:330px;padding:22px;background:#fff;border-radius:26px;box-shadow:0 10px 30px rgba(0,0,0,.45)}
.qr svg{width:100%;height:100%;display:block}
.tgk{font-size:52px;font-weight:700;color:#fff;line-height:1.35}
.tge{font-size:38px;font-weight:600;color:#ffe7ae;margin-top:2px}
.tgl{margin-top:18px;display:inline-block;padding:10px 24px;border-radius:999px;background:#2aabee;color:#fff;font:700 36px Inter,sans-serif}
.note{margin-top:46px;font-size:36px;opacity:.85}
</style></head><body><div class="bg"></div><div class="shade"></div><div class="c">
  <div style="width:180px;height:180px;margin-bottom:18px">${ICON.replace('<svg ', '<svg width="180" height="180" ')}</div>
  <div class="title">អុកចត្រង្គ</div><div class="sub en">OUK CHATRANG</div>
  <div class="play">លេងឥតគិតថ្លៃឥឡូវនេះ</div><div class="playen en">Play free now</div>
  <div class="btn">${SITE}</div>
  <div class="tg"><div class="qr">${qr}</div>
    <div><div class="tgk">លេងក្នុង Telegram</div><div class="tge en">Play in Telegram</div>
    <div class="tgk" style="font-size:38px;font-weight:400;margin-top:14px;opacity:.9">ស្កេន QR · <span class="en">scan the QR</span></div>
    <div class="tgl">✈ @${TG.replace(/^https:\/\/t\.me\//, '').split('/')[0]}</div></div></div>
  <div class="note">ទូរស័ព្ទ · កុំព្យូទ័រ — <span class="en">phone · computer · no download</span></div>
</div></body></html>`);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  fs.mkdirSync(WORK + '/ov', { recursive: true }); await p.screenshot({ path: WORK + '/ov/end.png' });
  // where the link button and the QR code are, for the pulse in the animated overlay (anim.js)
  const rects = await p.evaluate(() => Object.fromEntries(['.btn', '.qr'].map((k) => { const r = document.querySelector(k).getBoundingClientRect(); return [k.slice(1), [r.left, r.top, r.width, r.height].map(Math.round)]; })));
  fs.writeFileSync(WORK + '/ov/end.json', JSON.stringify(rects)); await b.close(); console.log('end card');
})();
