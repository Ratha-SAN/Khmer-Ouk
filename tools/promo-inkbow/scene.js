// one scene of the InkBow promo: node scene.js <name> [seconds-override]   (K=... sets the slowdown)
// Every scene is played in the ballpoint look: Keys "Ballpoint", Layout "Straight rows".
const R = require('./rec'); const fs = require('fs'); const path = require('path');
const WORK = process.env.PROMO_WORK || '/tmp/inkbow-promo';
const name = process.argv[2], over = +process.argv[3] || 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tapMenu = (p, m) => p.evaluate((m) => document.querySelector('#gmenu button[data-m="' + m + '"]').click(), m);
const playNow = async (p) => { await tapMenu(p, 'play'); await p.waitForFunction(() => window.__ink.G(), null, { timeout: 30000 }); };
const rect = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, sel);
// prep: set up at normal speed (returns positions the video's labels need); start: runs in the page as the take begins
const SCENES = {
  // the start menu, then Play: the menu closes onto level 1
  start: { secs: 6.6, prep: async (p) => ({ play: await rect(p, '#gmenu button[data-m="play"]') }),
    start: () => { setTimeout(() => document.querySelector('#gmenu button[data-m="play"]').click(), 3300); } },
  // level 1 from its start: the words fall, the player types the lit keys, the archer shoots; the combo builds
  play: { secs: 15, prep: async (p) => { await playNow(p); return {}; }, start: () => { window.__keepLives(); window.__ink.busy(0.85); setTimeout(() => window.__autoRun(210, 30), 900); } },
  // the same game at another place and time: village by day, city at dusk, school at night
  levels: { secs: 6.4, prep: async (p) => { await playNow(p); await p.evaluate(() => { window.__keepLives(); window.__ink.busy(0.85); window.__autoRun(200, 4); }); await wait(4500); return {}; },
    start: () => { window.__keepLives(); window.__ink.busy(0.85); window.__autoRun(200, 10); setTimeout(() => window.__ink.level(2), 2000); setTimeout(() => window.__ink.level(3), 4100); } },
  // a boss (level 2: the robot dog): long words, letters fired back, a barrier that blocks the last arrow once
  boss: { secs: 7.4, prep: async (p) => { await playNow(p); await p.evaluate(() => { window.__keepLives(); window.__ink.level(2); window.__ink.boss(); }); await wait(1500); return {}; },
    start: () => { window.__keepLives(); setTimeout(() => window.__autoRun(115, 30), 300); } },
  // the lessons, on ruled notebook paper
  learn: { secs: 5.8, prep: async (p) => ({ learn: await rect(p, '#gmenu button[data-m="learn"]') }),
    start: () => { setTimeout(() => document.querySelector('#gmenu button[data-m="learn"]').click(), 700); } },
  // young kids: purple and pink pen on a sunny dotted page
  kids: { secs: 5.4, prep: async (p) => ({ young: await rect(p, '#gmenu button[data-m="young"]') }),
    start: () => { setTimeout(() => document.querySelector('#gmenu button[data-m="young"]').click(), 700); } }
};
(async () => {
  const sc = SCENES[name]; if (!sc) throw new Error('no scene ' + name);
  const { b, p, errs, slow } = await R.open({ K: +process.env.K || 12, dsf: 2 });
  await R.load(p); await R.clean(p); await p.evaluate(R.AUTO);
  await p.evaluate(() => window.__ink.look('pen', true)); await wait(800);
  const rects = await sc.prep(p);
  await wait(300);
  await slow(true);
  const dir = WORK + '/clips/' + name;
  await R.record(p, dir, over || sc.secs, `(${sc.start.toString()})()`);
  const tl = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'))); tl.rects = rects; fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify(tl));
  console.log('ERR', errs.join('|')); await b.close();
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
