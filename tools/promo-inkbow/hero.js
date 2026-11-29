// the archer from InkBow's start menu (drawn on a canvas by the game), captured at 4x for the end card -> ov/hero.png
const { chromium } = require('playwright'); const fs = require('fs');
const WORK = process.env.PROMO_WORK || '/tmp/inkbow-promo';
const URL = process.env.INKBOW_URL || 'http://127.0.0.1:8792/inkbow.html';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 405, height: 720 }, deviceScaleFactor: 4 });
  await p.goto(URL); await p.waitForSelector('#gmenu canvas.hero'); await p.waitForTimeout(2500);
  fs.mkdirSync(WORK + '/ov', { recursive: true });
  await (await p.$('#gmenu canvas.hero')).screenshot({ path: WORK + '/ov/hero.png', omitBackground: true });
  await b.close(); console.log('hero.png');
})();
