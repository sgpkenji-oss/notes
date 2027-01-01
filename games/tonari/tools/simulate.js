// 自動プレイで難しさを測る（永続アップグレードなしが基準）。
//   node tools/simulate.js 1 [回数]        … 1面を、いろいろな遊び方で
//   node tools/simulate.js curve 5         … 5面の毎秒収穫数と、一度に収穫した数の伸び
// 遊び方:  でたらめ=何も考えずに買って置く  ○○だけ=1種類しか使わない  ふつう=特徴を読み、次のwaveに合う仲間を選ぶが読みは甘い
//          まぜない=よく考えるが、組み合わせだけ使わない  ○○ぬき=よく考えるが、その1種類は使わない  よく考える=置き方を何通りも先読みして選ぶ
const D = require('../js/data.js'), { Game, COURSE, waveOf, seeded } = require('../js/core.js'), { fork } = require('child_process');
const { CELL, UNITS, STAGES, CROPS, P } = D, dt = 1 / 30;

function cover(si, c, r, k) { const x = (c + .5) * CELL, y = (r + .5) * CELL, o = {}, T = UNITS[k]; return COURSE[si].paths.map(p => { let n = 0; for (let s = 40; s < p.L; s += 20) { p.at(s, o); const d = Math.hypot(o.x - x, o.y - y); if (d < T.range && d > (T.min || 0)) n++; } return n; }); }
const spots = {}; const cov = (si, c, r, k) => spots[si + k + c + ',' + r] ??= cover(si, c, r, k);

// 読みで出す働き: 次のwaveたちの野菜に対して、1秒あたりどれだけ収穫できそうか
function worth(g, st, pr, k, ahead) {
  let sum = 0; for (let j = 0; j < ahead; j++) { const W = waveOf(g.si, Math.min(g.S.waves, g.w + 1 + j)); for (const q of W.groups) {
    const T = CROPS[q.t], hp = T.boss ? g.S.bossHp : T.hp, arm = T.boss ? g.S.bossArm : T.arm || 0, crowd = T.boss ? 1 : Math.max(1, Math.min(60, 70 / (q.gap * 74 * T.sp + 1) * 1.6)), leaf = T.leaf || 0;
    let hits = k === 'bee' ? st.cap * 2 : Math.min(st.cap, crowd * (k === 'farmer' ? 2.4 : k === 'scare' ? 3 : k === 'cow' ? 4 : 1)), rate = st.rate * (k === 'windy' ? st.life / .3 : 1), d = st.dmg;
    if (pr.again) rate *= 1 + P.again(pr.again); if (pr.crit) d *= 1 + 3 * P.crit(pr.crit); const sh = pr.shell ? .4 : 1, eff = Math.max(d * .1, d - arm * sh); let v = rate * hits * eff; if (pr.chain) v *= 1 + Math.min(P.chainN(pr.chain), crowd) * .5; if (pr.splash) v *= 1 + Math.min(P.splashN(pr.splash), crowd) * .4;
    v = Math.min(v / (hp + leaf * eff / (1 + (pr.shell ? P.peel(pr.shell) : 0))), rate * hits); if (pr.slow && !T.thorn) v += .12 * rate * hits * P.slow(pr.slow); if (pr.stun) v += .05 * rate * hits; sum += v * T.size * (T.boss ? hp / 60 : 1);
  } } return sum * st.range / 180;
}
const total = (g, ahead) => { let n = 0; for (const u of g.units) n += worth(g, u.st, u.pr, u.k, ahead) * Math.min(1.3, cov(g.si, u.c, u.r, u.k).reduce((a, b) => a + b, 0) / 18); return n; };
const roads = si => COURSE[si].free.filter(([c, r]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => COURSE[si].road.has((c + a) + ',' + (r + b))));
function bestSpot(g, k, rnd, noise, by) { const have = COURSE[g.si].paths.map((_, i) => g.units.reduce((a, u) => a + cov(g.si, u.c, u.r, u.k)[i], 0)); let b = null, bs = -1; for (const [c, r] of COURSE[g.si].free) { if (g.at(c, r) || (by && Math.abs(by.c - c) + Math.abs(by.r - r) !== 1)) continue; const v = cov(g.si, c, r, k).reduce((a, q, i) => a + q / (1 + have[i] / 60), 0) * (1 + noise * rnd()); if (v > bs) { bs = v; b = [c, r]; } } return b; }
const legal = g => { const o = []; for (const u of g.units) for (const b of ['a', 'b']) if (g.canUp(u, b)) o.push({ at2: [u.c, u.r], b, cost: g.upCost(u, b) }); return o; };
const apply = (g, m) => m.kind ? g.place(m.kind, ...m.at) : g.upgrade(g.at(...m.at2), m.b);
const copy = g => { const h = Game.load(g.save()); h.quiet = true; h.noMix = g.noMix; h.maxPairs = g.maxPairs; h.restat(); return h; };

// 1手ぶんの案をつくる
function idea(g, team, rnd, noise) {
  const single = g.units.filter(u => !u.mate), k = team[Math.floor(rnd() * team.length)], up = legal(g).filter(m => m.cost <= g.gold);
  if (up.length && rnd() < Math.min(.75, .12 * g.units.length)) return up[Math.floor(rnd() * up.length)]; if (g.price(k) > g.gold || g.units.length > 24) return up.length ? up[Math.floor(rnd() * up.length)] : null;
  const by = single.length && rnd() < .75 ? single[Math.floor(rnd() * single.length)] : null, at = bestSpot(g, k, rnd, noise, by) || bestSpot(g, k, rnd, noise); return at ? { kind: k, at } : null;
}
const rate = (g, w0, d0) => { let far = 0, n = 0; for (const e of g.foes) { far = Math.max(far, e.s / COURSE[g.si].paths[e.p].L); n += e.hp; } return g.state === 'clear' ? 1e6 + g.door : g.state === 'over' ? -1e5 + g.t : (g.door - d0) * 40 - far * 60 + g.harvest * .02 - n * .002; };

function play(o) {
  if (o.ov) { const S = STAGES[o.stage]; if (o.ov.b) S.b[1] = o.ov.b; if (o.ov.b0) S.b[0] = o.ov.b0; if (o.ov.script) S.script = o.ov.script; if (o.ov.boss) S.bossHp = o.ov.boss; if (o.ov.gold) S.gold = o.ov.gold; if (o.ov.n) S.n = o.ov.n; if (o.ov.bonus) S.bonus = o.ov.bonus; }
  const g = new Game(o.stage, { quiet: true, seed: o.seed, noMix: o.noMix, maxPairs: o.maxPairs, perma: o.perma || {} }), rnd = seeded(o.seed * 99 + 5), all = D.ORDER.slice(0, g.S.units), team = o.team || all, log = []; let lh = 0, lt = 0, peak = 0, think = 0, seenW = -1;
  const nearRoad = roads(o.stage);
  const dumb = () => { for (let i = 0; i < 6; i++) { const k = team[Math.floor(rnd() * team.length)], up = legal(g); if (g.units.length > 2 && rnd() < .5 && up.length) { const m = up[Math.floor(rnd() * up.length)]; if (m.cost <= g.gold) apply(g, m); } else if (g.price(k) <= g.gold) { const f = nearRoad.filter(([c, r]) => !g.at(c, r)); if (f.length) g.place(k, ...f[Math.floor(rnd() * f.length)]); } } };
  const plain = (g, sp = .8) => { const done = []; for (let i = 0; i < 5; i++) { let best = null, bs = 0; const base = total(g, 2); for (const m of legal(g)) if (m.cost <= g.gold) { const u = g.at(...m.at2), old = u[m.b]; u[m.b]++; g.restat(); const v = (total(g, 2) - base) / m.cost * (1 + rnd() * sp); u[m.b] = old; g.restat(); if (v > bs) { bs = v; best = m; } }
    for (const k of team) { const c = g.price(k); if (c > g.gold || g.units.length > 24) continue; const lone = g.units.find(u => !u.mate), at = (lone && bestSpot(g, k, rnd, .3, lone)) || bestSpot(g, k, rnd, .3); if (!at) continue; const u = g.place(k, ...at), v = (total(g, 2) - base) / c * (1 + rnd() * sp), mate = u.mate; g.part(u); g.units.splice(g.units.indexOf(u), 1); g.gold += c; g.restat(); if (v > bs) { bs = v; best = { kind: k, at }; } } if (!best) return done; done.push(best); apply(g, best); if (sp > 1 && rnd() < .25) return done; } return done; };
  // 余裕があるうちは、上の段の強化のためにお金をためる
  let goal = null; const gain = m => { const u = g.at(...m.at2), base = total(g, 3); u[m.b]++; g.restat(); const v = (total(g, 3) - base) / m.cost; u[m.b]--; g.restat(); return v; };
  const deep = () => { const K = o.k || 14; let best = null, bs = -1e9; if (goal && (!g.at(...goal.at2) || !g.canUp(g.at(...goal.at2), goal.b))) goal = null; if (goal && g.gold >= goal.cost) { apply(g, goal); goal = null; }
    if (!goal && g.w > 8) { const L = legal(g).filter(m => m.cost > g.gold && m.cost < 6 * (g.S.bonus[0] + g.S.bonus[1] * g.w) + g.gold); if (L.length) goal = L.map(m => [gain(m) * (.7 + .6 * rnd()), m]).sort((a, b) => b[0] - a[0])[0][1]; } for (let j = 0; j < K; j++) { const h = copy(g), plan = [], w0 = h.w, d0 = h.door; if (j % 3 === 1) plan.push(...plain(h, 2)); else if (j) for (let i = 0; i < 4; i++) { const m = idea(h, team, rnd, .35); if (!m) break; apply(h, m); plan.push(m); if (rnd() < .2) break; } if (h.state === 'ready') h.start(); const end = h.t + (o.look || 24); while (h.t < end && h.state !== 'over' && h.state !== 'clear') h.step(dt); const v = rate(h, w0, d0); if (!j && goal && h.door === d0 && !h.foes.some(e => e.s > .55 * COURSE[g.si].paths[e.p].L)) return; if (v > bs) { bs = v; best = plan; } } for (const m of best) apply(g, m); };
  const act = { dumb, plain, deep }[o.mind || 'deep']; act(g); g.start();
  while (g.state !== 'over' && g.state !== 'clear' && g.t < 5400) {
    if (o.dumpAt === g.w && g.waveT > (o.dumpT || 8)) return g.save(); if (o.mind === 'deep' ? g.w !== seenW || (think -= dt) <= 0 : (think -= dt) <= 0) { seenW = g.w; think = o.mind === 'deep' ? 9 : 2; act(g); }
    const w = g.w; g.step(dt); peak = Math.max(peak, g.foes.length); if (g.state !== 'wave' && w && log.length < w) { log.push({ w, hps: (g.harvest - lh) / (g.t - lt), burst: g.bestBurst, door: g.door, t: g.t, peak, gold: Math.round(g.gold), units: g.units.length }); lh = g.harvest; lt = g.t; g.bestBurst = 0; }
  }
  const use = {}; for (const u of g.units) use[u.k] = (use[u.k] || 0) + u.n; return { ...o, clear: g.state === 'clear', w: g.w, door: g.door, t: g.t, harvest: g.harvest, log, use, top: g.units.map(u => u.k + u.a + u.b).join(' ') };
}
const MINDS = { でたらめ: { mind: 'dumb' }, ふつう: { mind: 'plain' }, まぜない: { mind: 'deep', noMix: true }, '1組だけ': { mind: 'deep', maxPairs: 1 }, よく考える: { mind: 'deep' } };
function jobsFor(s, n) { const J = []; for (let i = 1; i <= n; i++) { for (const [mode, m] of Object.entries(MINDS)) J.push({ stage: s, mode, seed: i, ...m }); for (const k of D.ORDER.slice(0, STAGES[s].units)) if (i <= 3) J.push({ stage: s, mode: UNITS[k].name + 'だけ', seed: i, mind: 'deep', k: 8, team: [k] }, { stage: s, mode: UNITS[k].name + 'ぬき', seed: i, mind: 'deep', team: D.ORDER.slice(0, STAGES[s].units).filter(q => q !== k) }); } return J; }
function runAll(jobs, done, each) { const res = []; let i = 0, live = 0; for (let n = 0; n < Math.min(4, jobs.length); n++) { const c = fork(__filename, ['job']); live++; const next = () => { if (i < jobs.length) c.send(jobs[i++]); else { c.disconnect(); if (!--live) done(res); } }; c.on('message', r => { res.push(r); next(); }); next(); } }
function table(R, s) { const W = STAGES[s].waves; for (const m of [...new Set(R.map(r => r.mode))]) { const q = R.filter(r => r.mode === m).sort((a, b) => a.seed - b.seed), c = q.filter(r => r.clear).length, l = q.filter(r => !r.clear).map(r => r.w).sort((a, b) => a - b); let w = 0; for (const ch of m) w += 2; console.log('  ' + m + ' '.repeat(Math.max(1, 18 - w)) + `クリア ${c}/${q.length}`.padEnd(14) + (l.length ? `負けたwave ${l.join(' ')}` : '') + (c ? `  残りの扉 ${q.filter(r => r.clear).map(r => r.door).join(' ')}` : '')); } }
module.exports = { play, runAll, table, jobsFor, MINDS };
if (process.argv[2] === 'job') process.on('message', j => { process.send(play(j)); });
else if (require.main === module) {
  const arg = process.argv.slice(2), curve = arg.includes('curve'), nums = arg.filter(a => /^\d+$/.test(a)).map(Number), s = (nums[0] || 1) - 1;
  if (curve) { const r = play({ stage: s, seed: 1, mind: 'deep' }); console.log(`${s + 1}面 ${r.clear ? 'クリア' : r.w + 'で敗北'} ${r.top}`); for (const l of r.log) if (l.w === 1 || l.w % 5 === 0) console.log(`  w${l.w}  毎秒${(r.log.slice(Math.max(0, l.w - 5), l.w).reduce((a, q) => a + q.hps, 0) / Math.min(5, l.w)).toFixed(1)}  一度に${l.burst}  画面${l.peak}  扉${l.door}  仲間${l.units}  残金${l.gold}  ${(l.t / 60).toFixed(1)}分`); }
  else runAll(jobsFor(s, nums[1] || 6), R => { console.log(`■${s + 1}面 ${STAGES[s].name}（${STAGES[s].waves}wave）`); table(R, s); });
}
