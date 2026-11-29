// The InkBow promo recorder: the game on a 405x720 (9:16) phone screen, its clock slowed K times, one frame per capture.
// InkBow has no test hooks of its own, so a small hook object (window.__ink) is added to the page as it is served:
// the game's files are not changed. Serve typinggames/public on port 8792 first (see README.md).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const WORK = process.env.PROMO_WORK || '/tmp/inkbow-promo';
const URL = process.env.INKBOW_URL || 'http://127.0.0.1:8792/inkbow.html';

// added at the end of the game's own script (inside its closure, so it can reach G, S, play, gsound, ...)
const HOOK = `
window.__ink = {
  sfx: [],
  G: () => G,
  // the ballpoint keys in straight rows (Settings: Keys "Ballpoint", Layout "Straight rows")
  look(keys, flat) { S.keys = keys; S.flat = !!flat; S.deskLook = 1; applyLook(); fanKey = ''; buildBars(); follow.n = 0; layout(); if (G) gameHint(); save(); },
  level(L) { if (!G) return; G.level = L; gApplyTheme(); },
  // more words in the sky at once (for the video): a new word every iv seconds from now on
  busy(iv) { if (!G) return; G.interval = iv; G.spawnT = 0; G.count = Math.max(G.count, 40); },
  boss() { if (!G) return; G.words = []; G.lw = 3; startBoss(); },
  // where the target word and the key to press are (page CSS px), for the labels in the video
  meta() {
    const o = {}, g = G; if (!g) return o;
    const t = gameTarget(), cv = document.getElementById('gcv');
    if (t && cv && !t.hit) { const r = cv.getBoundingClientRect(), k = r.width / g.W, cx = t.x + (t.ox || 0) + (t.jx || 0), cy = t.y + (t.oy || 0) + (t.jy || 0) - g.fs * .3;
      o.word = [r.left + cx * k, r.top + cy * k, (t.w / 2 + 9) * k, g.fs * .85 * k]; }
    const sl = [...document.querySelectorAll('#fan .slug.hint')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
    if (sl.length) { const r = sl[sl.length - 1]; o.key = [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; }
    o.score = g.score; o.combo = g.combo; o.level = g.level; o.phase = g.phase;
    return o;
  },
  // one of the game's sounds, rendered offline: 'ui:key', 'g:shoot', ... -> {wav (base64), peak}
  async render(kind, secs) {
    const saved = ac, off = new OfflineAudioContext(1, Math.ceil(44100 * secs), 44100); off.resume = () => Promise.resolve();
    ac = off; const snd = S.sound; S.sound = true;
    try { if (kind.startsWith('ui:')) play(kind.slice(3)); else gsound(kind.slice(2)); } finally { ac = saved; S.sound = snd; }
    const buf = await off.startRendering(), ch = buf.getChannelData(0), n = ch.length, dv = new DataView(new ArrayBuffer(44 + n * 2));
    const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, 44100, true); dv.setUint32(28, 88200, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 2, true);
    let peak = 0; for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, ch[i])); peak = Math.max(peak, Math.abs(x)); dv.setInt16(44 + i * 2, x * 32767, true); }
    let bin = ''; const by = new Uint8Array(dv.buffer); for (let i = 0; i < by.length; i += 32768) bin += String.fromCharCode.apply(null, by.subarray(i, i + 32768));
    return { wav: btoa(bin), peak };
  }
};
// the sound log: every typewriter sound and game sound, with the (game) time it was played
{ const p0 = play; play = function (kind) { if (kind && (S.sound || kind === 'bell')) window.__ink.sfx.push({ kind: 'ui:' + kind, t: performance.now() }); return p0.apply(this, arguments); }; }
{ const g0 = gsound; gsound = function (k, v) { if (v === undefined && S.sound) window.__ink.sfx.push({ kind: 'g:' + k, t: performance.now() }); return g0.apply(this, arguments); }; }
`;

exports.open = async function (o) {
  o = o || {};
  const K = o.K || 20, dsf = o.dsf || 2;
  // a real phone-shaped window (not Playwright's emulation): 405x720 CSS px (the window size is in CSS px) at dsf x
  // scale, so the fast capture sees exactly the phone screen at 810x1440
  const b = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--window-size=405,720', '--force-device-scale-factor=' + dsf, '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: null, serviceWorkers: 'block' }); // (no touch emulation: it resets the 2x scale)
  await ctx.route('https://www.gstatic.com/**', (r) => r.fulfill({ body: '', contentType: 'application/javascript' })); // (no Firebase: no sign-in in the video)
  await ctx.route(/\/inkbow\.html(\?.*)?$/, async (r) => {
    const res = await r.fetch(); let html = await res.text();
    const end = html.lastIndexOf('})();\n</script>'); if (end < 0) throw new Error('inkbow.html: the end of the game script was not found');
    html = html.slice(0, end) + HOOK + '\n' + html.slice(end);
    r.fulfill({ response: res, body: html, headers: { ...res.headers(), 'content-type': 'text/html; charset=utf-8' } });
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('twDevice', 'android'); } catch (e) {} });
  // the slow clock: every timer, frame time and clock in the page runs K times slower than real time
  await p.addInitScript((K) => {
    const pn = performance.now.bind(performance), dn = Date.now;
    let k = 1, rp = pn(), vp = rp, rd = dn(), vd = rd;
    performance.now = () => vp + (pn() - rp) / k;
    Date.now = () => Math.round(vd + (dn() - rd) / k);
    window.__setSlow = (on) => { vp = performance.now(); vd = Date.now(); rp = pn(); rd = dn(); k = on ? K : 1; };
    const st = window.setTimeout, si = window.setInterval, raf = window.requestAnimationFrame.bind(window);
    window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) * k, ...a);
    window.setInterval = (f, ms, ...a) => si(f, Math.max(1, (ms || 0)) * k, ...a);
    window.__frames = 0; // pictures the page has drawn (every animation frame)
    window.requestAnimationFrame = (cb) => raf(() => { window.__frames++; cb(performance.now()); });
  }, K);
  const cdp = await ctx.newCDPSession(p); await cdp.send('Animation.enable');
  p.__cdp = cdp;
  const slow = async (on) => { await p.evaluate((on) => window.__setSlow(on), on); await cdp.send('Animation.setPlaybackRate', { playbackRate: on ? 1 / K : 1 }); };
  return { b, ctx, p, errs, K, cdp, slow };
};
exports.load = async function (p) {
  await p.goto(URL);
  await p.waitForFunction(() => window.__ink && document.querySelector('#gmenu button[data-m="play"]'), null, { timeout: 120000 });
  await p.evaluate(() => document.fonts.ready); await new Promise((r) => setTimeout(r, 1500));
};
// a clean picture: no toasts or install prompts
exports.clean = (p) => p.addStyleTag({ content: '#toast,.toast,#installBanner,#updateBar{display:none!important}' });
// the auto-player (in the page): presses the key the game highlights, its shift / option first, like a player
// following the hints. Returns what it pressed.
exports.AUTO = () => {
  window.__autoStep = () => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const lit = [...document.querySelectorAll('#fan .slug.hint')].filter(vis);
    if (!lit.length) return 'none';
    const fire = (sl) => { const r = sl.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerType: 'touch', isPrimary: true, pointerId: 1 };
      sl.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => sl.dispatchEvent(new PointerEvent('pointerup', o)), 70); };
    const c = (sl) => sl.closest('.tbar').dataset.c;
    const mod = lit.find((sl) => /^fn:(shift|alt)/.test(c(sl))), key = lit.find((sl) => !c(sl).startsWith('fn:'));
    if (mod) { fire(mod); return 'mod'; }
    if (key) { fire(key); return 'key'; }
    return 'other';
  };
  // for the ad, the archer never loses: the hearts are kept full (a game over would end the scene)
  window.__keepLives = () => setInterval(() => { const g = window.__ink.G(); if (g && !g.over) g.lives = 5; }, 120);
  // keep typing every `ms` (page time) for `secs`, a little unevenly like a person
  window.__autoRun = (ms, secs) => { const t0 = performance.now(); const go = () => { if (performance.now() - t0 > secs * 1000) return; window.__autoStep(); setTimeout(go, ms * (0.8 + Math.random() * 0.4)); }; go(); };
};
// record `secs` of (slow) page time; `start` runs in the page at the beginning (its setTimeouts are in page time).
// Each frame also keeps where the target word and the key to press were (for the labels in the video).
exports.record = async function (p, dir, secs, start) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  await p.evaluate(() => { window.__ink.sfx.length = 0; });
  const t0 = await p.evaluate(() => performance.now());
  if (start) await p.evaluate(start);
  const frames = []; let i = 0, real0 = Date.now(), lastDrawn = -1, lastT = -1;
  for (;;) {
    const st = await p.evaluate(() => ({ t: performance.now(), d: window.__frames }));
    const tv = (st.t - t0) / 1000;
    if (st.d !== lastDrawn && tv - lastT >= 1 / 40 || tv - lastT >= 1 / 30) {
      const r = await p.__cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true });
      const m = await p.evaluate(() => ({ z: performance.now(), meta: window.__ink.meta() }));
      const f = path.join(dir, String(i).padStart(5, '0') + '.jpg');
      fs.writeFileSync(f, Buffer.from(r.data, 'base64'));
      frames.push({ f, t: ((st.t + m.z) / 2 - t0) / 1000, meta: m.meta }); i++;
      lastDrawn = st.d; lastT = tv;
      if ((m.z - t0) / 1000 >= secs) break;
    } else await new Promise((r) => setTimeout(r, 20));
    if (tv >= secs) break;
  }
  const sfx = (await p.evaluate(() => window.__ink.sfx.splice(0))).map((s) => ({ kind: s.kind, t: (s.t - t0) / 1000 })).filter((s) => s.t >= 0 && s.t <= secs + 1);
  fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify({ secs, frames, sfx }));
  const kinds = {}; sfx.forEach((s) => { kinds[s.kind] = (kinds[s.kind] || 0) + 1; });
  console.log(path.basename(dir) + ': ' + frames.length + ' frames for ' + secs + ' s (' + (frames.length / secs).toFixed(1) + ' per s), ' + ((Date.now() - real0) / 1000).toFixed(0) + ' s real, sounds ' + JSON.stringify(kinds));
};
