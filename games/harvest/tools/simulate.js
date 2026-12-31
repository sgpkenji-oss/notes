// 自動プレイで所要時間を測る:  node tools/simulate.js [回数]
const D = require('../js/data.js'), C = require('../js/core.js');
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 作物の多い方向へ歩いて刈る。skill: 0(下手)〜1(上手)
function playDay(G, stage, boss, skill, rnd, dt = 1 / 30) {
  const d = new C.Day(G, stage, boss, { rnd, quiet: true }); let think = 0, tx = d.cx, ty = d.cy, inp = { dx: 0, dy: 0, mx: d.cx + 50, my: d.cy, swing: true }, idle = 0;
  while (!d.over) {
    think -= dt; const m = d.me;
    if (think <= 0) {
      think = .7 - .5 * skill; idle = rnd() < .25 * (1 - skill) ? 1 : 0;
      const B = d.boss;
      if (B && !B.down && (rnd() < .5 + .5 * skill)) { const a = skill > .5 ? B.a : B.a + (rnd() - .5) * 4; tx = B.x + Math.cos(a) * (B.r + 25); ty = B.y + Math.sin(a) * (B.r + 25); inp.mx = B.x; inp.my = B.y; }
      else {
        let best = -1; const n = 4 + Math.round(20 * skill);
        for (let i = 0; i < n; i++) { const p = d.plots[Math.floor(rnd() * d.plots.length)]; let s = 0; for (let k = 0; k < 10; k++) { const c = Math.floor((p.x - d.M.FX) / D.TILE) + (k % 4) - 1, r = Math.floor((p.y - d.M.FY) / D.TILE) + Math.floor(k / 4) - 1, q = d.grid[r * d.M.COLS + c]; if (q && q.g >= 1) s += D.TYPE_VAL[q.k] * (q.gold ? 5 : 1); } s /= 1 + Math.hypot(p.x - m.x, p.y - m.y) / (120 + 200 * skill); if (s > best) { best = s; tx = p.x; ty = p.y; } }
        inp.mx = tx; inp.my = ty;
      }
    }
    const ex = tx - m.x, ey = ty - m.y, L = Math.hypot(ex, ey), stop = d.boss ? 4 : 34;
    inp.dx = L > stop && !idle ? ex / L : 0; inp.dy = L > stop && !idle ? ey / L : 0; inp.swing = !idle; if (D.M === D.SHAPES.tall && !idle) d.autoAim(inp); // スマホは向きを自動でねらう
    d.step(dt, inp);
  }
  return d;
}

// 目安の効率表（枝の重みでスタイルを表す）
const GAIN = { h1: 1, h2: 1.1, h3: 1, h4: .5, h5: .9, h6: .9, h7: .9, h8: .8, f1: 1, f2: 1, f3: .8, f4: 1.1, f5: 1, f6: .9, f7: 1, f8: .9, w1: .9, w2: 1, w3: .9, w4: 1, w5: .5, w6: .9, w7: .9, w8: .9,
  b1: 1.2, b2: .9, b3: 1, b4: .8, b5: .6, b6: 1.1, b7: .8, b8: .6, c1: .9, c2: .6, c3: .3, c4: .3, c5: .7, c6: .7, c7: .4, c8: .5 };
const STYLES = {
  手しごと: { h: 1.6, f: .15, w: .15, b: 1, c: .9, arts: ['H1', 'H2', 'B1', 'B2'] },
  なかま: { h: .3, f: 1.6, w: .15, b: 1, c: .9, arts: ['F1', 'F2', 'B1', 'B2'] },
  おてんき: { h: .3, f: .15, w: 1.6, b: 1, c: .9, arts: ['W2', 'W1', 'B1', 'B2'] },
  はじける: { h: .9, f: .1, w: .1, b: 1.8, c: .7, arts: ['B1', 'B2', 'H1', 'C1'] },
  あきない: { h: 1, f: .1, w: .1, b: .9, c: 1.6, arts: ['C1', 'C2', 'H1', 'H2'] },
  // 縛り: 決めた枝しか上げない
  なかま縛り: { f: 1, b: 1, c: .9, arts: ['F1', 'F2', 'B1', 'B2'] }, 手しごと縛り: { h: 1, b: 1, c: .9, arts: ['H1', 'H2', 'B1', 'B2'] }, おてんき縛り: { w: 1, b: 1, c: .9, arts: ['W2', 'W1', 'B1', 'B2'] },
  なかま一筋: { f: 1, arts: ['F1', 'F2'] }, 手しごと一筋: { h: 1, arts: ['H1', 'H2'] }, おてんき一筋: { w: 1, arts: ['W2', 'W1'] },
  ごちゃまぜ: { h: 1, f: 1, w: 1, b: 1, c: 1, arts: ['F1', 'W2', 'H1', 'B1'] },
};
function shop(G, P, rnd) {
  const st = STYLES[P.style];
  for (const a of st.arts) C.takeArt(G, a);
  for (let guard = 0; guard < 400; guard++) {
    let pick = null, best = -1;
    for (const s of D.SKILLS) {
      if (!st[s.br] || !C.canBuy(G, s.id)) continue; const c = C.cost(G, s.id);
      let v = GAIN[s.id] * st[s.br]; v = v ** (1 + P.wise) / (c / (G.gold + 1) + .02) ** (.35 + .9 * P.wise) * (P.wise > .8 ? 1 : .3 + rnd() * (2.5 - P.wise * 1.5));
      if (v > best) { best = v; pick = s.id; }
    }
    if (!pick) break; C.buy(G, pick);
  }
}
function run(P, seed, log) {
  const rnd = rng(seed), G = P.from || C.newGame(P.heir || ''); let fails = 0, wait = 0; const marks = [];
  while (!G.cleared && G.day < (P.cap || 400) && G.time < (P.maxMin || 400) * 60) {
    shop(G, P, rnd); G.time += P.shop + (G.day < 6 ? P.shop : 0);
    let s = G.open; const boss = C.bossReady(G, s) && wait <= 0;
    // まだ硬すぎる畑なら一つ前へ（中級以上）
    if (!boss && s > 0 && P.look) { const inc = [s - 1, s].map(k => { const H = JSON.parse(JSON.stringify(G)); return playDay(H, k, false, P.skill, rng(seed + G.day), 1 / 20).gold; }); if (inc[0] > inc[1] * 1.6) s = s - 1; }
    const d = playDay(G, s, boss, P.skill, rnd); G.time += d.t + 2; const r = d.finish(); wait--;
    if (r.boss === 'lose') wait = P.retry; if (r.boss === 'win') marks.push(Math.round(G.time / 60) + '分');
    if (log) console.log(String(r.day).padStart(3), 's' + r.stage, (G.time / 60).toFixed(1) + '分', '売上', r.sum, '個', r.count, 'cb', r.maxCombo, r.boss ? r.boss + ' ' + ((r.left || 0) * 100 | 0) + '%' : '', D.SKILLS.filter(x => G.lv[x.id]).map(x => x.id + ':' + G.lv[x.id]).join(' '));
  }
  return { min: G.time / 60, day: G.day - 1, marks, ok: G.cleared, G };
}
const LEVELS = {
  はじめて: { skill: .25, wise: .15, shop: 26, retry: 3 },
  慣れた: { skill: .65, wise: .7, shop: 12, retry: 2, look: true, heir: true },
  突き詰め: { skill: 1, wise: 1, shop: 6, retry: 1, look: true, heir: true },
};
// 転生をくり返したときの時間:  node tools/simulate.js 転生 [型] [腕前]
function rebirths(ln, st, n) {
  const out = []; let from = null; const L = LEVELS[ln], arts = STYLES[st].arts;
  for (let i = 0; i <= n; i++) {
    const r = run({ ...L, style: st, heir: '', from }, 100 + i); out.push(r.min.toFixed(0) + '分'); const G = r.G; if (!r.ok) { out.push('×'); break; } const got = C.pay(G);
    for (const id of ['art', 'val', 'pow', 'land', 'val', 'pow', 'spd', 'off', 'gold', 'fev', 'art', 'day', 'val', 'pow', 'seed']) C.bless(G, id);
    from = C.reborn(G, HEIR_OF[st], arts);
  }
  return out;
}
const HEIR_OF = { 手しごと: 'h', なかま: 'f', おてんき: 'w', はじける: 'b', あきない: 'c', ごちゃまぜ: 'b' };
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
if (!isMainThread) {
  if (workerData.re) { parentPort.postMessage({ re: rebirths(workerData.ln, workerData.st, 4) }); return; }
  const { ln, st, seed, log } = workerData, L = LEVELS[ln], r = run({ ...L, style: st, heir: L.heir ? HEIR_OF[st] : '' }, seed, log);
  parentPort.postMessage({ min: r.min, day: r.day, marks: r.marks, ok: r.ok, combo: r.G.maxCombo });
} else if (require.main === module && process.argv[2] === '転生') {
  for (const st of (process.argv[3] || '手しごと,なかま,おてんき').split(',')) { const ln = process.argv[4] || '慣れた'; new Worker(__filename, { workerData: { re: 1, ln, st } }).on('message', m => console.log('転生', ln, st, m.re.join(' → '))); }
} else if (require.main === module) {
  // node tools/simulate.js [回数] [型|-] [腕前|-] [log]
  const n = +process.argv[2] || 2, only = process.argv[3] || '-', lvOnly = process.argv[4] || '-', log = process.argv[5] === 'log';
  const jobs = [], res = {};
  for (const ln of Object.keys(LEVELS)) for (const st of Object.keys(STYLES)) if ((only === st || !/縛り|一筋/.test(st)) && (only === '-' || only === st) && (lvOnly === '-' || lvOnly === ln)) for (let i = 0; i < n; i++) jobs.push({ ln, st, seed: 100 + i * 7, log });
  const all = [...jobs]; let live = 0; const cpu = Math.max(1, Math.min(8, require('os').cpus().length));
  const next = () => {
    if (!jobs.length) { if (!live) for (const { ln, st, seed } of all) { if (seed !== 100) continue; const rs = res[ln + st]; console.log(ln, st.padEnd(6, '　'), (rs.reduce((a, r) => a + r.min, 0) / n).toFixed(0) + '分', '日数', (rs.reduce((a, r) => a + r.day, 0) / n).toFixed(0), rs.map(r => (r.ok ? '' : '未クリア ') + r.marks.join('/')).join(' | ')); } return; }
    const j = jobs.shift(); live++; const w = new Worker(__filename, { workerData: j });
    w.on('message', m => (res[j.ln + j.st] ||= []).push(m)); w.on('error', e => console.error(e)); w.on('exit', () => { live--; next(); });
  };
  for (let i = 0; i < cpu; i++) if (jobs.length) next();
}
module.exports = { playDay, run, shop, LEVELS, STYLES, rng };
