// InkBow's own sounds, rendered offline from the game's synth (through the hook in rec.js): the typewriter key,
// the bow's shot, a hit, a combo, a power-up, ... three takes of each (the game varies them).
//   node sounds.js   ->  $PROMO_WORK/audio/<kind>_<n>.wav   (kind: ui_key, g_shoot, g_hit, ...)
const R = require('./rec'); const fs = require('fs');
const WORK = process.env.PROMO_WORK || '/tmp/inkbow-promo';
const KINDS = ['ui:key', 'ui:space', 'ui:bell', 'g:shoot', 'g:weak', 'g:hit', 'g:break', 'g:boom', 'g:combo', 'g:power', 'g:spark', 'g:blast', 'g:splat', 'g:dirt', 'g:rattle', 'g:glass', 'g:pop', 'g:hurt'];
(async () => {
  const { b, p, errs } = await R.open({ K: 1, dsf: 1 }); await R.load(p);
  fs.mkdirSync(WORK + '/audio', { recursive: true });
  const peaks = [];
  for (const k of KINDS) for (let i = 0; i < 3; i++) {
    const r = await p.evaluate(({ k }) => window.__ink.render(k, 1.4), { k });
    fs.writeFileSync(WORK + '/audio/' + k.replace(':', '_') + '_' + i + '.wav', Buffer.from(r.wav, 'base64'));
    if (i === 0) peaks.push(k + ' ' + r.peak.toFixed(2));
  }
  console.log('sounds:', peaks.join(', ')); if (errs.length) console.log('ERR', errs.join(' | '));
  await b.close();
})();
