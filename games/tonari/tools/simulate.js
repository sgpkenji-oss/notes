// 自動プレイで難しさを測る。
//   node tools/simulate.js            … 面ごと×作戦ごとの到達wave（組み合わせなし／1組だけ／制限なし）
//   node tools/simulate.js curve 5    … 5面の毎秒収穫数と、一度に収穫した数の伸び
const D = require('../js/data.js'), { Game, COURSE } = require('../js/core.js'), { fork } = require('child_process');
const { CELL, UNITS, STAGES, ORDER } = D;

// その場所から道がどれだけ届くか（道ごと）。道が2本ある面では、手薄なほうを優先する
function cover(si, c, r, R) { const x = (c + .5) * CELL, y = (r + .5) * CELL, o = {}; return COURSE[si].paths.map(p => { let n = 0; for (let s = 40; s < p.L; s += 20) { p.at(s, o); if (Math.hypot(o.x - x, o.y - y) < R) n += .8 + .4 * s / p.L; } return n; }); }
// 1人分のおおよその働き。wが進むほど野菜が密集するので、広く当たるものほど伸びる
function power(g, u, a, b) { const s = g.stat(u, a, b), dens = 1 + g.S.n[0] * g.S.n[1] ** g.w / 9, cap = { hen: s.cap, bee: s.cap * s.hop * .8, windy: s.cap * 8 }[u.k] || s.cap; return s.dmg * s.rate * Math.min(cap, dens * ({ windy: 8, cow: 2, farmer: 1.4 }[u.k] || 1.2)) * s.range / 200 * (.6 + .4 * s.prop); }

function play(o) {
  if (o.ov) { const S = STAGES[o.stage]; if (o.ov.hp) S.hp[1] = o.ov.hp; if (o.ov.boss) S.bossHp = o.ov.boss; if (o.ov.n) S.n[1] = o.ov.n; }
  const g = new Game(o.stage, { quiet: true, seed: o.seed, noMix: o.noMix, maxPairs: o.maxPairs, perma: o.perma }), rnd = require('../js/core.js').seeded(o.seed * 99 + 5), dt = 1 / 30, spots = {}; let think = 0, want = null, k = 0, inc = 60, eg = 0, es = 0; const log = []; let lh = 0, lt = 0, waveMax = 0, peak = 0;
  const spot = (kind, by) => { let best = null, bs = -1; const have = COURSE[o.stage].paths.map((_, i) => g.units.reduce((a, u) => a + (spots[u.k + u.c + ',' + u.r]?.[i] || 0), 0)); for (const [c, r] of COURSE[o.stage].free) { if (g.at(c, r)) continue; const adj = by && Math.abs(by.c - c) + Math.abs(by.r - r) === 1; if (by && !adj) continue; const key = kind + c + ',' + r, cv = spots[key] ??= cover(o.stage, c, r, UNITS[kind].range), v = cv.reduce((a, q, i) => a + q / (1 + (have[i] || 0) / 60), 0) * (1 + (1 - o.skill) * rnd()) * (by ? 1 : 1 + .04 * COURSE[o.stage].free.filter(([a, b]) => Math.abs(a - c) + Math.abs(b - r) === 1 && !g.at(a, b)).length); if (v > bs) { bs = v; best = [c, r]; } } return best; };
  g.start();
  while (g.state !== 'over' && g.state !== 'clear' && g.t < 5400) {
    if ((think -= dt) <= 0) {
      think = .5 + 6 * (1 - o.skill); const waste = rnd() < .5 * (1 - o.skill);
      for (let guard = 0; guard < 8; guard++) {
        if (!want) { // 次の買い物を決める: 値段あたりの伸びがいちばん大きいもの
          let bs = 0; const kind = o.team[k % o.team.length], np = { k: kind, a: 0, b: 0 }; const pv = u => power(g, u, u.a, u.b);
          const rich = g.gold + inc * 1.5 + 60, buyable = g.units.length < 26 && (k < 2 || g.price(kind) <= rich); if (buyable) { bs = power(g, np, 0, 0) / g.price(kind) * (k < 2 * COURSE[o.stage].paths.length ? 99 : 1.25); want = { buy: kind }; } if (k % 2 && buyable) bs = 1e9; // 2人1組でそろえる
          for (const u of g.units) for (const b of ['a', 'b']) if (g.canUp(u, b) && g.upCost(u, b) <= rich) { const v = (power(g, u, u.a + (b === 'a'), u.b + (b === 'b')) - pv(u)) / g.upCost(u, b) * (1 + (1 - o.skill) * (rnd() - .5) * 1.6); if (v > bs) { bs = v; want = { u, b }; } }
          if (!want) break; if (waste) { const all = []; for (const u of g.units) for (const b of ['a', 'b']) if (g.canUp(u, b) && g.upCost(u, b) <= rich) all.push({ u, b }); if (all.length && k > 1) want = all[Math.floor(rnd() * all.length)]; }
        }
        if (want.buy) { if (g.gold < g.price(want.buy)) break; const by = k % 2 ? g.units[g.units.length - 1] : null, p = spot(want.buy, by) || spot(want.buy); if (!p) { k++; want = null; continue; } g.place(want.buy, ...p); k++; want = null; }
        else { if (!g.canUp(want.u, want.b)) { want = null; continue; } if (g.gold < g.upCost(want.u, want.b)) break; g.upgrade(want.u, want.b); want = null; }
      }
    }
    if (o.dumpAt === g.w && g.waveT > (o.dumpT || 8)) return g.save(); const w = g.w; g.step(dt); peak = Math.max(peak, g.foes.length); if (g.state !== 'wave' && w && log.length < w) { log.push({ w, hps: (g.harvest - lh) / (g.t - lt), burst: g.bestBurst, door: g.door, t: g.t, peak, gold: Math.round(g.gold), units: g.units.length }); inc = Math.max(40, g.gold + g.units.reduce((a, u) => a + u.spent, 0) - eg); eg += inc; lh = g.harvest; lt = g.t; g.bestBurst = 0; }
  }
  return { ...o, clear: g.state === 'clear', w: g.w, door: g.door, t: g.t, harvest: g.harvest, log, use: Object.fromEntries(o.team.map(t => [t, g.units.filter(u => u.k === t).reduce((a, u) => a + u.n, 0)])), top: g.units.map(u => u.k + u.a + u.b).join(' ') };
}
// 作戦: 2人1組の並び
const TEAMS = {
  0: { 蜂風: 'bee windy', 鎌鶏: 'farmer hen', 蜂鎌: 'bee farmer', 風鶏: 'windy hen', 鎌風: 'farmer windy', 鶏蜂: 'hen bee', 鶏鶏: 'hen hen' },
  1: { 蜂風鎌竜: 'bee windy mole hen', 竜鎌: 'mole farmer', 鎌鶏蜂風: 'farmer hen bee windy', 竜風: 'mole windy', 蜂鎌竜鶏: 'bee farmer mole hen', 鶏風竜蜂: 'hen windy mole bee' },
  2: { 牛風蜂竜: 'cow windy bee mole', 牛鶏鎌風: 'cow hen farmer windy', 蜂風竜鶏: 'bee windy mole hen', 牛蜂竜鎌: 'cow bee mole farmer', 鎌鶏蜂風: 'farmer hen bee windy', 竜風鶏蜂: 'mole windy hen bee' },
  3: { 雲風蜂竜: 'cloud windy bee mole', 雲鶏牛鎌: 'cloud hen cow farmer', 蜂風竜鎌: 'bee windy mole farmer', 雲竜牛風: 'cloud mole cow windy', 鎌鶏雲蜂: 'farmer hen cloud bee', 牛鶏蜂雲: 'cow hen bee cloud' },
  4: { 雲風か蜂: 'cloud windy scare bee', か鶏雲竜: 'scare hen cloud mole', 牛風蜂雲: 'cow windy bee cloud', 鎌か竜風: 'farmer scare mole windy', 蜂風か鶏: 'bee windy scare hen', 牛鎌雲か: 'cow farmer cloud scare', 鶏風竜雲: 'hen windy mole cloud' },
};
module.exports = { play, TEAMS, runAll };
function runAll(jobs, done) { const res = []; let i = 0, live = 0; for (let n = 0; n < Math.min(4, jobs.length); n++) { const c = fork(__filename, ['job']); live++; const next = () => { if (i < jobs.length) c.send(jobs[i++]); else { c.disconnect(); if (!--live) done(res); } }; c.on('message', r => { res.push(r); next(); }); next(); } }
if (process.argv[2] === 'job') process.on('message', j => { process.send(play(j)); });
else if (require.main === module) {
  const arg = process.argv.slice(2), stages = arg.filter(a => /^\d$/.test(a)).map(a => a - 1), curve = arg.includes('curve'), jobs = [];
  for (const s of stages.length ? stages : [0, 1, 2, 3, 4]) for (const [name, t] of Object.entries(TEAMS[s])) for (const [mode, m] of curve ? [['制限なし', {}]] : [['まぜない', { noMix: true }], ['1組だけ', { maxPairs: 1 }], ['制限なし', {}], ['はじめて', { skill: .2 }]]) for (const seed of curve ? [1] : [1, 2]) jobs.push({ stage: s, name, mode, team: t.split(' '), skill: .9, seed, ...m });
  let res; runAll(jobs, r => { res = r; report(); });
  const pad = (s, n) => { s = String(s); let l = 0; for (const ch of s) l += ch.charCodeAt(0) > 255 ? 2 : 1; return s + ' '.repeat(Math.max(0, n - l)); };
  function report() {
    for (const s of [...new Set(jobs.map(j => j.stage))]) {
      const R = res.filter(r => r.stage === s), S = STAGES[s]; console.log(`\n■${s + 1}面 ${S.name}（${S.waves}wave）`);
      if (curve) { const r = R.sort((a, b) => b.w - a.w)[0]; console.log(r.name, r.clear ? 'クリア' : `${r.w}で敗北`, r.top); for (const l of r.log) if (l.w === 1 || l.w % 5 === 0) console.log(`  w${pad(l.w, 3)} 毎秒${pad((r.log.slice(Math.max(0, l.w - 5), l.w).reduce((a, q) => a + q.hps, 0) / Math.min(5, l.w)).toFixed(1), 6)} 一度に${pad(l.burst, 4)} 画面${pad(l.peak, 4)} 扉${pad(l.door, 4)} 仲間${pad(l.units, 3)} 残金${pad(l.gold, 6)} ${(l.t / 60).toFixed(1)}分`); continue; }
      const modes = [...new Set(R.map(r => r.mode))]; console.log(pad('作戦', 14) + modes.map(m => pad(m, 20)).join(''));
      for (const n of Object.keys(TEAMS[s])) console.log(pad(n, 14) + modes.map(m => pad(R.filter(r => r.name === n && r.mode === m).sort((a, b) => a.seed - b.seed).map(r => r.clear ? `◎扉${r.door}` : 'w' + r.w + (r.log.length ? '(' + (r.log.find(l => l.door < 60)?.w || '主') + ')' : '')).join(' / '), 20)).join(''));
      const c = R.filter(r => r.clear); if (c.length) console.log(`  クリア時の時間 平均${(c.reduce((a, r) => a + r.t, 0) / c.length / 60).toFixed(1)}分・収穫 平均${Math.round(c.reduce((a, r) => a + r.harvest, 0) / c.length)}`);
    }
  }
}
