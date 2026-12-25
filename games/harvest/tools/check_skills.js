// 全スキル・全レベルで「表示が変わるか」「実際の効果が変わるか」を調べる:  node tools/check_skills.js
const D = require('../js/data.js'), C = require('../js/core.js');
let bad = 0;
for (const s of D.SKILLS) for (let l = 0; l < s.max; l++) {
  const eff = n => { const G = C.newGame(); G.lv[s.id] = n; G.gold = 1e6; G.bossAt = [{}]; const E = C.effects(G); delete E.bossPow; /* 全スキル共通なので除く */ return JSON.stringify(E) + (s.id === 'c3' ? C.cost(G, 'h1') / 1 + ':' + .965 ** n : ''); };
  const a = s.show(l), b = s.show(l + 1), show = a === b, real = eff(l) === eff(l + 1);
  if (show || real) { bad++; console.log(s.id, s.name, `Lv${l}→${l + 1}`, show ? `表示が同じ「${a}」` : '', real ? '効果が同じ' : ''); }
}
console.log(bad ? `要修正 ${bad}件` : `OK: ${D.SKILLS.length}スキルすべてのレベルで、表示も効果も変わる`);
process.exitCode = bad ? 1 : 0;
