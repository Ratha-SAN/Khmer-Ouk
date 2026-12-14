// Checks that what removed features leave behind on players' devices still loads cleanly, so taking a theme or a
// setting out of the game can never break a returning player. Run it after removing a theme, a setting or a file:
//
//   PROMO_WORK=/tmp/ouk-promo bash tools/promo/setup.sh        # once: the CDN libraries, from npm
//   python3 -m http.server 8791 --bind 127.0.0.1 &               # from the repository root
//   PROMO_WORK=/tmp/ouk-promo node tools/checks/saved-data.js
//
// It fails (exit code 1) when:
//  - a save slot or a profile's default theme naming a theme that no longer exists does not open as Classic Wood,
//    or the save slot's board style is not applied with it;
//  - a retired setting (RETIRED_STORAGE_KEYS in index.html) is still on the device after the game starts;
//  - a theme named in the theme menus or the theme music list is missing from THEMES or from the theme picker;
//  - the service worker is not registered per version (each version must get a fresh cache, so dropped files go).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const WORK = process.env.PROMO_WORK || '/tmp/ouk-promo', CDN = WORK + '/cache/cdn/';
const ROOT = path.join(__dirname, '..', '..');
const fails = []; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fails.push(what); };
(async () => {
  // the service worker: registered with the version, and its cache named after it
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  check(/serviceWorker\.register\('sw\.js\?v=' \+/.test(html), 'the service worker is registered with the game version');
  check(/searchParams\.get\('v'\)/.test(sw) && /const CACHE = 'ouk-chatrang-' \+ VERSION/.test(sw), 'the service worker cache is named after the version');
  const retired = (html.match(/const RETIRED_STORAGE_KEYS = \[([\s\S]*?)\];/) || [])[1] || '';
  const keys = [...retired.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  check(keys.length > 0, 'RETIRED_STORAGE_KEYS lists the retired settings');

  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 405, height: 720 }, serviceWorkers: 'block' });
  await ctx.route('https://cdn.jsdelivr.net/**', (r) => { const u = new URL(r.request().url()).pathname.replace('/npm/', ''); const m = u.match(/^(three|react|react-dom)@[^/]+\/(.*)$/); if (!m) return r.abort(); return r.fulfill({ path: CDN + (m[1] === 'three' ? 'three-' + u.match(/^three@([0-9.]+)/)[1] : m[1] + '-18.3.1') + '/package/' + m[2], contentType: 'application/javascript' }); });
  await ctx.route('https://www.gstatic.com/**', (r) => r.fulfill({ body: '', contentType: 'application/javascript' }));
  await ctx.route(/telegram\.org|googletagmanager|google-analytics/, (r) => r.fulfill({ body: '', contentType: 'application/javascript' }));
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((keys) => { try { localStorage.setItem('oukLastSeenVersion', '9.9.9'); keys.forEach((k) => localStorage.setItem(k, 'stale')); } catch (e) {} }, keys);
  await p.goto('http://127.0.0.1:8791/index.html');
  await p.waitForFunction(() => window.__oukReady && window.__ouk && window.__ouk.state(), null, { timeout: 120000 });
  await p.waitForTimeout(1500);

  const left = await p.evaluate((keys) => keys.filter((k) => localStorage.getItem(k) !== null), keys);
  check(left.length === 0, 'retired settings are cleared at start-up' + (left.length ? ' (still there: ' + left.join(', ') + ')' : ''));

  const L = await p.evaluate(() => window.__ouk.debugThemeLists());
  const lost = (list) => list.filter((k) => !L.themes.includes(k) || !L.options.includes(k));
  check(lost(L.categories).length === 0, 'every theme in the theme menus exists' + (lost(L.categories).length ? ' (missing: ' + lost(L.categories).join(', ') + ')' : ''));
  const lostMusic = L.music.filter((k) => !L.themes.includes(k));
  check(lostMusic.length === 0, 'every theme in the theme music list exists' + (lostMusic.length ? ' (missing: ' + lostMusic.join(', ') + ')' : ''));

  const GONE = 'aThemeThatWasRemoved';
  check(await p.evaluate((k) => window.__ouk.debugKnownThemeKey(k), GONE) === 'wood', 'a removed theme key reads as Classic Wood');
  // a save slot made in a theme that has since been removed, with the board style flipped
  await p.evaluate(() => { const s = document.getElementById('themeSel'); s.value = 'flatVec'; s.onchange({ target: s }); });
  await p.waitForTimeout(800);
  const before = await p.evaluate(() => window.__ouk.debugBoardStyle());
  await p.evaluate((k) => { const pl = window.__ouk.debugSavePayload(); pl.themeKey = k; pl.khmerBoardStyle = !window.__ouk.debugBoardStyle().khmer; window.__ouk.debugRestorePayload(pl); }, GONE);
  await p.waitForTimeout(800);
  const after = await p.evaluate(() => ({ theme: window.__ouk.theme(), sel: document.getElementById('themeSel').value, board: window.__ouk.debugBoardStyle() }));
  check(after.theme === 'wood' && after.sel === 'wood', 'a save slot in a removed theme opens as Classic Wood (got ' + after.theme + ')');
  check(after.board.khmer === !before.khmer && after.board.grid === after.board.khmer && after.board.checkbox === !after.board.khmer, 'the save slot\'s board style is applied with it');
  // a profile whose default theme has since been removed
  await p.evaluate((k) => window.__ouk.debugSetProfile({ uid: 'check', displayName: 'Check', provider: 'google.com', defaultTheme: k }), GONE);
  await p.waitForTimeout(400);
  const ps = await p.evaluate(() => window.__ouk.debugProfileThemeSelect());
  check(ps.value === '' && ps.index === 0, 'a removed default theme shows as Automatic in the profile (got index ' + ps.index + ')');

  check(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails.length ? '\n' + fails.length + ' check(s) failed' : '\nall checks passed');
  process.exit(fails.length ? 1 : 0);
})();
