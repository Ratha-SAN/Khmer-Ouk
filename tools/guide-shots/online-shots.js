// Screenshots for the "Play online with friends" guide (/online/): two phones in Khmer, a host (សុខា) who invites and a
// friend (ដារ៉ា) who joins, through a shared Firebase stand-in (fbmock-shared.js + store.js). Red boxes and numbers mark
// what to tap. Serve the repo on port 8791 first.  node online-shots.js  ->  online/img/*.jpg
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const FB = fs.readFileSync(path.join(__dirname, 'fbmock-shared.js'), 'utf8'); const store = require('./store.js')();
const CACHE = process.env.SHOTS_CACHE || '/tmp/ouk-promo/cache'; // three / react / react-dom and the Khmer font (../promo/setup.sh)
const CDN = CACHE + '/cdn/', FONT = CACHE + '/font/package/files/';
const OUT = path.join(__dirname, '../../online/img/'); fs.mkdirSync(OUT, { recursive: true });
const W = 390, H = 844;
const MARK = `window.__mark = function (items) {
  document.querySelectorAll('.__mk').forEach((e) => e.remove());
  items.forEach(function (it) {
    var el = typeof it.sel === 'string' ? document.querySelector(it.sel) : it.sel; if (!el) return;
    var r = el.getBoundingClientRect(), pad = it.pad == null ? 5 : it.pad;
    var box = document.createElement('div'); box.className = '__mk';
    box.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;border:3px solid #ff4b2b;border-radius:12px;box-shadow:0 0 0 3px rgba(255,75,43,.25),0 0 18px rgba(255,75,43,.55);left:' + (r.left - pad) + 'px;top:' + (r.top - pad) + 'px;width:' + (r.width + 2 * pad) + 'px;height:' + (r.height + 2 * pad) + 'px';
    document.body.appendChild(box);
    if (it.n) { var b = document.createElement('div'); b.className = '__mk'; b.textContent = it.n;
      var bx = it.side === 'left' ? r.left - pad - 14 : r.right + pad - 16, by = r.top - pad - 14;
      b.style.cssText = 'position:fixed;z-index:100000;pointer-events:none;width:30px;height:30px;border-radius:50%;background:#ff4b2b;color:#fff;font:700 17px/30px system-ui,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.4);left:' + Math.max(2, Math.min(innerWidth - 32, bx)) + 'px;top:' + Math.max(2, by) + 'px';
      document.body.appendChild(b); }
  });
};`;
(async () => {
  const browser = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const phone = async (name, displayName, uid) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.exposeBinding('__fsOp', store.binding);
    await ctx.route('https://cdn.jsdelivr.net/**', (r) => { const u = new URL(r.request().url()).pathname.replace('/npm/', ''); const m = u.match(/^(three|react|react-dom)@[^/]+\/(.*)$/); if (!m) return r.abort(); return r.fulfill({ path: CDN + (m[1] === 'three' ? 'three-' + u.match(/^three@([0-9.]+)/)[1] : m[1] + '-18.3.1') + '/package/' + m[2], contentType: 'application/javascript' }); });
    await ctx.route('https://www.gstatic.com/**', (r) => r.fulfill({ body: /firebase-app-compat/.test(r.request().url()) ? FB : '', contentType: 'application/javascript' }));
    await ctx.route('https://fonts.local/**', (r) => r.fulfill({ path: FONT + 'noto-sans-khmer-khmer-' + new URL(r.request().url()).pathname.slice(1) + '-normal.woff2', contentType: 'font/woff2' }));
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
    await p.addInitScript(() => { try { localStorage.setItem('oukLangPref', 'kh'); localStorage.setItem('oukLastSeenVersion', '9.9.9'); localStorage.setItem('oukAiLevel', '1'); } catch (e) {} });
    await p.addInitScript(MARK);
    p.__name = displayName; p.__uid = uid; p.__errs = errs; return p;
  };
  const load = async (p, q) => {
    await p.goto('http://127.0.0.1:8791/index.html' + (q || ''));
    await p.waitForFunction(() => window.__oukReady && window.__oukAuth.ready, null, { timeout: 60000 });
    // (this machine has no Khmer font; phones have their own. Noto Sans Khmer is what Android uses)
    await p.addStyleTag({ content: [400, 600, 700].map((w) => `@font-face{font-family:"Noto Sans Khmer";font-weight:${w};src:url(https://fonts.local/${w})}`).join('') });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1000);
  };
  const named = (p) => p.evaluate(({ n, u }) => window.__ouk.debugSetProfile({ uid: u, displayName: n, provider: 'anonymous', avatarGradient: u === 'host-sokha' ? 'linear-gradient(135deg,#f6d365,#fda085)' : 'linear-gradient(135deg,#84fab0,#8fd3f4)' }), { n: p.__name, u: p.__uid });
  const playNow = async (p) => { await p.evaluate(() => document.getElementById('playNowBtn').click());
    await p.waitForFunction(() => getComputedStyle(document.getElementById('startScreen')).display === 'none', null, { timeout: 60000 }); await p.waitForTimeout(1500); await named(p); await p.waitForTimeout(600); };
  // a picture of one pop-up (its box, with a margin), or of the whole phone screen
  const shot = async (p, name, boxSel) => {
    await p.waitForTimeout(500); let clip;
    if (boxSel) { const r = await p.evaluate((s) => { const b = document.querySelector(s).getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; }, boxSel);
      const m = 22; clip = { x: Math.max(0, r.x - m), y: Math.max(0, r.y - m), width: Math.min(W - Math.max(0, r.x - m), r.w + 2 * m), height: Math.min(H - Math.max(0, r.y - m), r.h + 2 * m) }; }
    await p.screenshot({ path: OUT + name + '.jpg', type: 'jpeg', quality: 78, clip, timeout: 60000 });
    await p.evaluate(() => document.querySelectorAll('.__mk').forEach((e) => e.remove()));
    console.log('saved', name);
  };
  const host = await phone('host', 'សុខា', 'host-sokha'), friend = await phone('friend', 'ដារ៉ា', 'guest-dara');

  // ---- the host invites ----
  await load(host); await playNow(host);
  await host.evaluate(() => window.__mark([{ sel: '#settingsBtn', n: '1', pad: 4 }]));
  await shot(host, '1-settings');
  await host.evaluate(() => { document.getElementById('settingsBtn').click(); }); await host.waitForTimeout(800);
  await host.evaluate(() => document.getElementById('changeModeBtn').scrollIntoView({ block: 'center' })); await host.waitForTimeout(400);
  await host.evaluate(() => window.__mark([{ sel: '#changeModeBtn', n: '2' }]));
  await shot(host, '2-mode');
  await host.evaluate(() => document.getElementById('changeModeBtn').click()); await host.waitForTimeout(800);
  await host.evaluate(() => window.__mark([{ sel: '#pickInvite', n: '3' }, { sel: '#pickOnline', n: '★' }]));
  await shot(host, '3-invite', '#modeBox');
  await host.evaluate(() => document.getElementById('pickInvite').click()); await host.waitForTimeout(1500);
  const code = await host.evaluate(() => document.getElementById('onlineCodeValue').textContent.trim());
  await host.evaluate(() => window.__mark([{ sel: '#onlineCodeValue', n: '1', pad: 4 }, { sel: '#inviteCopyLinkBtn', n: '2', pad: 3 }, { sel: '#inviteQuickLinks', n: '3', pad: 4 }]));
  await shot(host, '4-code', '#onlineMatchScreen .box');

  // ---- the friend opens the link and joins ----
  await load(friend, '?join=' + code);
  await friend.evaluate(() => window.__mark([{ sel: '#startInviteNote', n: '1', pad: 4 }, { sel: '#playNowBtn', n: '2' }]));
  await shot(friend, '5-link', '#startScreen .box');
  await playNow(friend); await friend.waitForTimeout(800);
  // (the banner names the host; it was looked up before the friend's name was set)
  await friend.evaluate(() => window.__mark([{ sel: '#onlineInviteBanner', n: '3', pad: 4 }, { sel: '#onlineJoinCodeBtn', n: '4', pad: 4 }]));
  await shot(friend, '6-join', '#onlineMatchScreen .box');
  await friend.evaluate(() => document.getElementById('onlineJoinCodeBtn').click());
  await friend.waitForFunction(() => window.__ouk.currentMode() === 'online', null, { timeout: 30000 });
  await host.waitForFunction(() => window.__ouk.currentMode() === 'online', null, { timeout: 30000 });
  await friend.waitForTimeout(2500); await host.waitForTimeout(500);
  await host.evaluate(() => window.__mark([{ sel: '#scoreB', n: '', pad: 3 }]));
  await friend.evaluate(() => window.__mark([{ sel: '#scoreB', n: '', pad: 3 }]));
  await host.screenshot({ path: OUT + '7a-host.jpg', type: 'jpeg', quality: 78 }); await friend.screenshot({ path: OUT + '7b-friend.jpg', type: 'jpeg', quality: 78 });
  console.log('saved 7a-host, 7b-friend');

  // ---- joining with the code typed in, and searching for anyone ----
  const errs = [host, friend].flatMap((p) => p.__errs);
  await host.context().close(); await friend.context().close(); // (three 3D pages at once is too much for a test machine)
  const third = await phone('third', 'វិចិត្រ', 'third-vichet'); await load(third); await playNow(third);
  await third.evaluate(() => { window.__oukActions.changeMode(); document.getElementById('pickOnline').click(); }); await third.waitForTimeout(900);
  await third.evaluate(() => { const i = document.getElementById('onlineCodeInput'); i.value = 'ABC123'; i.blur(); });
  await third.evaluate(() => window.__mark([{ sel: '#onlineCodeInput', n: '1', pad: 4 }, { sel: '#onlineJoinCodeBtn', n: '2', pad: 4 }]));
  await shot(third, '8-code', '#onlineMatchScreen .box');
  await third.evaluate(() => { document.getElementById('onlineCodeInput').value = ''; });
  await third.evaluate(() => window.__mark([{ sel: '#onlineQuickBtn', n: '1', pad: 4 }]));
  await shot(third, '9-search', '#onlineMatchScreen .box');
  errs.push(...third.__errs); if (errs.length) console.log('ERRORS', errs.join(' | '));
  await browser.close();
})();
