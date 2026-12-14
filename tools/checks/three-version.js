// Checks index.html's use of three.js after an upgrade (no browser needed):  node tools/checks/three-version.js
// Fails (exit code 1) when:
//  - the import map and the preload links name different three.js versions (the game would load two copies);
//  - three.core.js (where three.js keeps its core since r171) is not preloaded with three.module.js;
//  - something three.js has retired is back in the code (each was replaced in the 0.160 -> 0.187 upgrade):
//      PCFSoftShadowMap (soft shadows are now PCFShadowMap), THREE.Clock (the game's own `clock`),
//      iridescenceThicknessRange (iridescenceThicknessMinimum / Maximum), and setting scene.environment, which since
//      r17x overrides every material's own envMapIntensity -- the game hands the environment map to each material
//      instead (syncSceneEnvironment in index.html).
const fs = require('fs'); const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
const fails = []; const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fails.push(what); };
const versions = [...new Set([...html.matchAll(/three@([0-9.]+)/g)].map((m) => m[1]))];
check(versions.length === 1, 'one three.js version everywhere (' + versions.join(', ') + ')');
const minor = +((versions[0] || '0.0').split('.')[1]);
check(minor < 171 || /modulepreload" href="[^"]*three@[0-9.]+\/build\/three\.core\.js"/.test(html), 'three.core.js is preloaded');
for (const [re, what] of [[/THREE\.PCFSoftShadowMap/, 'PCFSoftShadowMap'], [/new THREE\.Clock\(/, 'THREE.Clock'],
  [/iridescenceThicknessRange/, 'iridescenceThicknessRange'], [/scene\.environment\s*=(?!=)/, 'setting scene.environment']])
  check(!re.test(html), 'no ' + what);
console.log(fails.length ? '\n' + fails.length + ' check(s) failed' : '\nall checks passed');
process.exit(fails.length ? 1 : 0);
