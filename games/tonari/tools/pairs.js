// 36通りの組み合わせを、その2種類だけで戦わせて比べる:  node tools/pairs.js [面]
const D = require('../js/data.js'), { runAll } = require('./simulate.js'), s = (+process.argv[2] || 3) - 1, jobs = [];
D.ORDER.forEach((a, i) => D.ORDER.slice(i).forEach(b => { for (const seed of [1, 2]) jobs.push({ stage: s, name: a + b, a, b, team: [a, b], mind: 'deep', k: 5, seed }); }));
runAll(jobs, R => { const W = D.STAGES[s].waves, sc = {}; for (const r of R) { const v = r.clear ? W + r.door / D.RULE.door * 3 : r.w; (sc[r.a + '+' + r.b] ??= []).push(v); } const f = (a, b) => { const v = sc[a + '+' + b] || sc[b + '+' + a]; return (v[0] + v[1]) / 2; };
  console.log(`${s + 1}面: 数字は到達wave（${W}より大きければクリア、${W + 3}が無傷）`); console.log('          ' + D.ORDER.map(k => k.padEnd(7)).join(''));
  for (const a of D.ORDER) { const v = D.ORDER.map(b => f(a, b)); console.log(a.padEnd(10) + v.map(x => ((x > W ? '*' : ' ') + x.toFixed(0)).padEnd(7)).join('') + ' 最良の相棒 ' + D.ORDER[v.indexOf(Math.max(...v))]); } console.log('クリアできる組: ' + Object.values(sc).filter(v => (v[0] + v[1]) / 2 > W).length + ' / 36'); });
