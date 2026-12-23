// Measures the computer's levels by letting them play each other (no browser needed; about four and a half minutes on 4 cores):
//   node tools/checks/ai-ladder.js [games per pair, default 24]
// Run it after any change to LEVELS or the search in index.html. It fails (exit code 1) when:
//  - a level does not clearly beat the one below it (a score under 65%; under 55% for level 5, which
//    plays half as many games, with less than a quarter of its time);
//  - level 3 or 4 cannot mate a lone Sdach before the count of 64 runs out (Tuuk + Neang, Tuuk + Koul + four Neang).
// Level 5 gets 600 ms a move here instead of its 2.6 s, so in the game it is stronger still than the figure shown: with
// its full time it scored 95% against level 4 (20 games). Before setting level 4 or 5 anew, measure with the full time
// (take the 600 out below, and allow a quarter of an hour): a shortened match made level 4 look close when it was not.
const fs = require('fs'), os = require('os'), path = require('path'), { fork } = require('child_process');

function engine() {
  const s = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const a = s.indexOf('>', s.indexOf('<script id="engine-src"')) + 1, g = {};
  new Function('self', s.slice(a, s.indexOf('</script>', a)))(g);
  return g.OukEngine;
}

if (process.argv[2] === 'worker') {
  const E = engine();
  const move = (S, level, recent) => E.chooseAiMove(S, level, { recent: recent.slice(-12), budget: level === 5 ? 600 : 0 });
  // one game, `a` against `b`; the result for `a`: 1, 0.5 or 0. The computer starts a count when it is losing, as in the game.
  const game = ({ a, b, aWhite }) => {
    const S = E.initialState(), level = aWhite ? [a, b] : [b, a], recent = [];
    for (let ply = 0; ply < 300; ply++) {
      const st = E.gameStatus(S);
      if (st) return st.type !== 'checkmate' ? 0.5 : (st.winner === E.WHITE) === aWhite ? 1 : 0;
      const m = move(S, level[S.turn], recent);
      recent.push(E.posKey(S));
      E.makeMove(S, m);
      for (const side of [0, 1]) if (!S.counting && level[side] > 0 && E.evaluate(S, side) < 150) {
        if (E.canCountPiece(S, side)) E.startCounting(S, side, 'piece');
        else if (E.canCountBoard(S, side)) E.startCounting(S, side, 'board');
      }
    }
    return 0.5;
  };
  // White has `army`, Black a lone Sdach on `king`: 1 when White mates before the count ends
  const ending = ({ level, army, king }) => {
    const S = E.emptyState(), at = [E.sqIndex('a1'), E.sqIndex('c1'), E.sqIndex('b2'), E.sqIndex('e2'), E.sqIndex('g2'), E.sqIndex('h3')], recent = [];
    S.captureOccurred = true; S.kingMoved = [true, true]; S.queenMoved = [true, true];
    S.board[E.sqIndex('d1')] = E.mk(E.KING, E.WHITE); S.board[E.sqIndex(king)] = E.mk(E.KING, E.BLACK);
    army.forEach((t, i) => (S.board[at[i]] = E.mk(E[t], E.WHITE)));
    E.startCounting(S, E.BLACK, 'board');
    let st = null;
    for (let ply = 0; ply < 140 && !(st = E.gameStatus(S)); ply++) {
      const m = S.turn === E.WHITE ? move(S, level, recent) : E.chooseAiMove(S, 4, { how: { depth: 4, budget: 1000 } });
      recent.push(E.posKey(S));
      E.makeMove(S, m);
    }
    return st && st.type === 'checkmate' ? 1 : 0;
  };
  process.on('message', (j) => process.send({ id: j.id, score: j.army ? ending(j) : game(j) }));
  process.send({ ready: true });
} else {
  const N = +process.argv[2] || 24, jobs = [], sum = {};
  const add = (key, need, job) => { sum[key] = sum[key] || { got: [], n: 0, need }; sum[key].n++; jobs.push({ key, id: jobs.length, ...job }); };
  for (let l = 1; l <= 5; l++) for (let g = 0; g < (l === 5 ? N / 2 : N); g++) add(`level ${l} against level ${l - 1}`, l === 5 ? 0.55 : 0.65, { a: l, b: l - 1, aWhite: g % 2 === 0 });
  for (const level of [3, 4]) for (const [name, army] of [['Tuuk + Neang', ['ROOK', 'QUEEN']], ['Tuuk + Koul + 4 Neang', ['ROOK', 'BISHOP', 'QUEEN', 'QUEEN', 'QUEEN', 'QUEEN']]])
    for (const king of ['d5', 'e4', 'g6', 'b6', 'e8', 'h7']) add(`level ${level} mates with ${name}`, 0.8, { level, army, king });
  jobs.reverse(); // (level 5's games are the longest: first, so that no process is left alone with one at the end)
  let done = 0, next = 0, failed = 0;
  for (let i = 0; i < Math.min(4, os.cpus().length); i++) {
    const p = fork(__filename, ['worker']);
    p.on('exit', (code) => { if (code) { console.log('a worker stopped with an error'); process.exit(1); } });
    p.on('message', (m) => {
      if (!m.ready) { sum[jobs.find((j) => j.id === m.id).key].got.push(m.score); done++; }
      if (next < jobs.length) p.send(jobs[next++]); else p.disconnect();
      if (m.ready || done < jobs.length) return;
      for (const key of Object.keys(sum)) {
        const { got, need } = sum[key], score = got.reduce((x, y) => x + y, 0) / got.length, ok = score >= need;
        const c = (v) => got.filter((x) => x === v).length;
        console.log((ok ? 'ok   ' : 'FAIL ') + key.padEnd(42) + (Math.round(score * 1000) / 10 + '%').padStart(7) + `  (won ${c(1)}, drawn ${c(0.5)}, lost ${c(0)})`);
        if (!ok) failed++;
      }
      console.log(failed ? '\n' + failed + ' check(s) failed' : '\nall checks passed');
      process.exitCode = failed ? 1 : 0;
    });
  }
}
