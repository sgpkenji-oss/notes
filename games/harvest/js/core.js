// ゲーム本体（描画なし）。画面表示からも、Nodeの自動プレイからも同じものを使う。
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.D;
  const { STAGES, TYPE_HP, TYPE_VAL, TYPE_W, TILE } = D;
  const TAU = Math.PI * 2;

  // re = { n: 転生回数, star: 残りの星, bl: { ご利益: 段階 }, keep: [引き継ぐ奥義] }
  const noRe = () => ({ n: 0, star: 0, bl: {}, keep: [] });
  function newGame(heir = '', re = noRe()) {
    const G = { v: 1, gold: 0, day: 1, time: 0, stage: 0, open: 0, lv: {}, arts: [], seeds: 0, heir, reaped: [0, 0, 0, 0, 0],
      bossLeft: STAGES.map(() => 1), bossAt: [], total: 0, crops: {}, earned: 0, best: 0, maxCombo: 0, cleared: false, src: {}, re, v: 5 };
    D.SKILLS.forEach(s => G.lv[s.id] = free(G, s));
    G.arts = (re.keep || []).slice(0, re.bl.art || 0); G.seeds = re.bl.seed || 0;
    return G;
  }
  const free = (G, s) => Math.min(s.max, (G.heir && s.br === G.heir && s.row === 0 ? 2 : 0) + (s.id === 'b1' ? 3 * (G.re.bl.land || 0) : 0));
  const branchLv = (G, br) => D.SKILLS.reduce((a, s) => a + (s.br === br ? G.lv[s.id] : 0), 0);
  function cost(G, id) {
    const s = D.SK[id], l = G.lv[id] - free(G, s);
    return Math.ceil(s.cost * (s.row ? 1 : D.EARLY[G.lv[id]] || 1) * s.grow ** Math.max(0, l) * .965 ** G.lv.c3 * .7 ** (G.re.bl.off || 0) * (G.heir === s.br ? .85 : 1));
  }
  const rowOpen = (G, s) => branchLv(G, s.br) >= D.ROW_NEED[s.row];
  const canBuy = (G, id) => { const s = D.SK[id]; return rowOpen(G, s) && G.lv[id] < s.max && G.gold >= cost(G, id); };
  function buy(G, id) { if (!canBuy(G, id)) return false; G.gold -= cost(G, id); G.lv[id]++; return true; }
  function artState(G, id) {
    if (G.arts.includes(id)) return 'own';
    if (branchLv(G, id[0].toLowerCase()) < D.ART_NEED) return 'lock';
    return G.seeds > 0 ? 'ok' : 'seed';
  }
  function takeArt(G, id) { if (artState(G, id) !== 'ok') return false; G.seeds--; G.arts.push(id); return true; }

  function bossPow(G) { const lv = D.SKILLS.reduce((a, s) => a + G.lv[s.id], 0); return D.F.bossPow(lv + (D.LV_ALL - lv) * D.RE.vet(G.re.n)); }
  function effects(G) {
    const L = G.lv, A = id => G.arts.includes(id), F = D.F, R = G.re, B = id => R.bl[id] || 0;
    const pow = D.RE.pow(R.n) * 1.8 ** B('pow'), spd = 1 + .2 * B('spd');
    return {
      ph: 1.2 * 1.4 ** L.h1 * pow, pf: .85 * 1.4 ** L.f2 * F.teamPow(L.f6) * pow, pw: 3.8 * 1.4 ** L.w2 * pow,
      reach: 78 * (1 + .1 * L.h2), rate: 2.4 * (1 + .13 * L.h3) * spd, walk: 210 * (1 + .14 * L.h4) * (1 + .1 * B('spd')), feet: L.h4 > 0,
      comboRate: F.comboRate(L.h5), comboCap: F.comboCap(L.h5), blades: F.blades(L.h6), bladeLen: F.bladeLen(L.h6), bladeDmg: F.bladeDmg(L.h6), crit: F.crit(L.h7),
      wheel: L.h8, wheelEvery: F.wheelEvery(L.h8), wheelR: F.wheelR(L.h8), wheelDmg: F.wheelDmg(L.h8),
      hens: L.f1 * (A('F2') ? 2 : 1), fspd: (1 + .12 * L.f3) * spd, tractor: L.f4, bees: F.bees(L.f5) * (A('F2') ? 2 : 1), queens: F.queens(L.f5) * (A('F2') ? 2 : 1), queenR: F.queenR(L.f5), team: F.team(L.f6),
      moles: F.moles(L.f7), moleR: F.moleR(L.f7), cows: F.cows(L.f8), half: A('F2') ? .5 : 1,
      bolt: L.w1, wcd: 1 / (1 + .14 * L.w3) / spd, wind: L.w4 ? 1 + Math.floor(L.w4 / 3) : 0, windR: 46 + 7 * L.w4, rain: L.w5, rainGrow: F.rainGrow(L.w5), rainR: F.rainR(L.w5), stat: F.stat(L.w6), statJump: 5 + L.w6,
      bow: F.bow(L.w7), stars: F.stars(L.w8), starR: F.starR(L.w8),
      plots: D.plotSize(L.b1), grow: (1 + .14 * L.b2) * D.RE.grow(R.n), goldP: F.gold(L.b4) + .03 * B('gold'), jumboP: F.jumbo(L.b5),
      popP: F.pop(L.b6) + (A('B1') ? .15 : 0), popR: 66 * (A('B1') ? 1.5 : 1), popD: F.popDmg(L.b6),
      fever: F.fever(L.b7), fgain: F.fgain(L.b7) * (1 + .5 * B('fev')), fval: F.fval(L.b7), ripen: L.b7 > 0, soft: F.soft(L.b8),
      value: 1.14 ** L.b3 * 1.12 ** L.c1 * (1 + F.fame(L.c8) * G.bossAt.length) * D.RE.val(R.n) * 2 ** B('val') * (A('C2') ? 1 + .15 * Math.floor(Math.log10(Math.max(1, G.gold)) + 1) : 1),
      len: 30 + 2.5 * L.c2 + 5 * B('day'), rateI: .02 * L.c4, season: F.season(L.c5), bulk: F.bulk(L.c6), bossPow: bossPow(G), early: L.c7, dusk: A('C1'), fame: L.c8 > 0,
      clone: A('H1'), flash: A('H2'), combine: A('F1'), godbolt: A('W1'), shower: A('W2'), eldorado: A('B2'),
    };
  }

  class Day {
    constructor(G, stage, boss, opt = {}) {
      this.M = D.M; this.G = G; this.s = stage; this.S = STAGES[stage]; this.hard = D.RE.hard(G.re.n, stage); this.E = effects(G); this.rnd = opt.rnd || Math.random; this.quiet = !!opt.quiet;
      const E = this.E;
      this.t = 0; this.len = E.len + (boss ? 5 : 0); this.over = false; this.ev = []; this.later = [];
      this.held = G.gold; this.gold = 0; this.count = 0; this.got = {}; this.src = {}; this.popped = 0;
      this.combo = 100 * E.early; this.comboT = 3; this.maxCombo = 0; this.gauge = 0; this.lots = 0; this.fever = 0; this.fevers = 0; this.flashAt = 0;
      this.season = this.S.crops[Math.floor(this.rnd() * 4)];
      const [c, r] = E.plots; this.c0 = (this.M.COLS - c) / 2; this.r0 = 0; this.c1 = this.c0 + c; this.r1 = this.r0 + r;
      this.x0 = this.M.FX + this.c0 * TILE; this.x1 = this.M.FX + this.c1 * TILE; this.y0 = this.M.FY + this.r0 * TILE; this.y1 = this.M.FY + this.r1 * TILE;
      this.cx = (this.x0 + this.x1) / 2; this.cy = (this.y0 + this.y1) / 2;
      const bh = this.S.bossHp * this.hard; this.boss = boss ? { x: this.cx, y: this.cy, r: 118, max: bh, hp: bh * G.bossLeft[stage], start: bh * G.bossLeft[stage], a: 0, at: 4, hurt: 0, down: false } : null;
      this.grid = new Array(this.M.COLS * this.M.ROWS).fill(null); this.plots = [];
      for (let j = this.r0; j < this.r1; j++) for (let i = this.c0; i < this.c1; i++) {
        const p = { x: this.M.FX + (i + .5) * TILE, y: this.M.FY + (j + .5) * TILE, g: 1, k: 0, hp: 1, mhp: 1, gold: false, jumbo: false, hurt: 0, age: 9 };
        if (this.boss && Math.hypot(p.x - this.boss.x, p.y - this.boss.y) < this.boss.r + 8) continue;
        this.sow(p); p.g = 1; this.grid[j * this.M.COLS + i] = p; this.plots.push(p);
      }
      this.need = this.plots.length * 3.2;
      this.me = { x: this.cx, y: this.boss ? this.y1 - 20 : this.cy, dir: 1, a: 0, cd: 0, n: 0, sw: 0, walk: 0, feet: 0 };
      const at = () => ({ x: this.x0 + this.rnd() * (this.x1 - this.x0), y: this.y0 + this.rnd() * (this.y1 - this.y0) });
      this.hens = Array.from({ length: E.hens }, () => ({ ...at(), cd: this.rnd(), tg: null, dir: 1 }));
      this.bees = Array.from({ length: E.bees }, () => ({ ...at(), cd: this.rnd() * .5, tg: null, dir: 1 }));
      this.queens = Array.from({ length: E.queens }, () => ({ ...at(), cd: this.rnd(), tg: null, dir: 1 }));
      this.winds = Array.from({ length: E.wind }, () => ({ ...at(), a: this.rnd() * TAU, cd: 0 }));
      this.blades = []; this.cows = []; this.rains = [];
      this.trac = E.tractor ? { x: this.x0, y: this.y0 + 30 + 8 * E.tractor, dir: 1, cd: 0 } : null;
      this.comb = E.combine ? { y: this.y0, dir: 1, cd: 0 } : null;
      this.cd = { bolt: 1.5, rain: 2, star: 2.5, mole: 1.8, cow: 3.5 };
      if (E.early) { this.startFever(); this.fever += E.early; }
    }
    emit(k, a) { if (!this.quiet) { a.k = k; this.ev.push(a); } }
    sow(p) {
      let r = this.rnd(), k = 0; while (k < 3 && (r -= TYPE_W[k]) > 0) k++;
      if (this.E.season > 1 && this.rnd() < .25) k = this.S.crops.indexOf(this.season);
      p.k = k; p.g = 0; p.age = 0; p.hurt = 0;
      p.gold = this.rnd() < this.E.goldP || (this.fever > 0 && this.E.eldorado);
      p.jumbo = this.rnd() < this.E.jumboP;
      p.mhp = p.hp = this.S.hp * this.hard * TYPE_HP[k] * this.E.soft * (p.jumbo ? 4 : 1);
    }
    comboMul() { return 1 + this.E.comboRate * Math.min(this.combo, this.E.comboCap); }
    worth(p, src, crit) {
      const E = this.E;
      return this.S.val * TYPE_VAL[p.k] * (p.gold ? 8 : 1) * (p.jumbo ? 15 : 1) * E.value * this.comboMul() * (this.fever > 0 ? E.fval : 1)
        * (src === 'f' ? E.team : src === 'w' || src === 'z' ? E.bow : 1) * (crit ? D.F.critVal : 1) * (E.season > 1 && this.S.crops[p.k] === this.season ? E.season : 1)
        * (E.dusk && this.len - this.t < 12 ? 2.5 : 1);
    }
    earn(v) { this.gold += v; }
    hit(p, dmg, src, crit) {
      if (p.g < 1) return false;
      p.hp -= dmg;
      if (p.hp > 0) { p.hurt = .15; return false; }
      this.reap(p, src, crit); return true;
    }
    reap(p, src, crit) {
      const E = this.E, name = this.S.crops[p.k], v = this.worth(p, src, crit);
      this.earn(v); this.count++; this.got[name] = (this.got[name] || 0) + 1; this.src[src] = (this.src[src] || 0) + v;
      this.combo++; this.comboT = 1.6; if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      // 主がいる日は、収穫した実が主に飛んでいって当たる
      if (this.boss && !this.boss.down) this.hurtBoss(this.S.hp * this.hard * TYPE_HP[p.k] * (p.jumbo || p.gold ? 3 : 1) * this.S.toss, 'toss', p.x, p.y);
      this.emit('reap', { x: p.x, y: p.y, c: name, v, gold: p.gold, jumbo: p.jumbo, src, crit });
      if (this.fever <= 0) { this.gauge += E.fgain / this.need; if (this.gauge >= 1) this.startFever(); }
      const jumbo = p.jumbo, x = p.x, y = p.y, mhp = p.mhp / (jumbo ? 2 : 1);
      this.sow(p);
      if (jumbo || (E.popP && this.rnd() < E.popP)) this.after(.09, () => this.pop(x, y, mhp * E.popD, jumbo));
      if (E.stat && src !== 'z' && this.rnd() < E.stat) this.after(.05, () => this.bolt(x, y, E.statJump, 1, 'z'));
      if (E.bulk && this.lots < 20 && Math.floor(this.count / 200) > this.lots) { this.lots++; this.emit('ship', { n: this.lots, p: E.bulk * this.lots }); }
      if (E.flash && Math.floor(this.combo / 80) > this.flashAt) { this.flashAt = Math.floor(this.combo / 80); this.after(.02, () => this.flashCut()); }
    }
    after(d, fn) { this.later.push({ t: this.t + d, fn }); }
    startFever() {
      this.gauge = 0; this.fever = this.E.fever; this.fevers++;
      for (const p of this.plots) { if (this.E.eldorado) p.gold = true; if (this.E.ripen && p.g < 1) { p.g = 1; p.age = 0; } }
      this.emit('fever', {});
    }
    pop(x, y, dmg, big) { const r = this.E.popR * (big ? 2 : 1); this.popped++; this.emit('pop', { x, y, r, big }); this.area(x, y, r, dmg, 'b'); }
    hurtBoss(dmg, src, x, y) {
      const b = this.boss; if (!b || b.down) return;
      dmg = Math.min(dmg * this.E.bossPow, b.hp); b.hp -= dmg; /* 残りを超えた分は数えない（転生を重ねると、一撃でしずくが何万個も出て固まる） */ b.took = (b.took || 0) + dmg;
      if (src !== 'toss') { b.hurt = .12; this.emit('bhit', { x, y, dmg, src }); }
      while (b.took > b.max * .01) { b.took -= b.max * .01; const v = this.S.val * 6 * this.E.value * this.comboMul(); this.earn(v); this.emit('drip', { x: b.x, y: b.y, v }); this.combo++; this.comboT = 1.6; }
      if (b.hp <= 0) { b.down = true; b.hp = 0; const v = this.S.val * 500 * this.E.value; this.earn(v); this.emit('bossdown', { x: b.x, y: b.y, v }); this.len = Math.min(this.len, this.t + 4); }
    }
    area(x, y, r, dmg, src, crit) {
      let n = 0;
      const a = Math.max(0, Math.floor((x - r - this.M.FX) / TILE)), b = Math.min(this.M.COLS - 1, Math.floor((x + r - this.M.FX) / TILE));
      const c = Math.max(0, Math.floor((y - r - this.M.FY) / TILE)), d = Math.min(this.M.ROWS - 1, Math.floor((y + r - this.M.FY) / TILE));
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
        const p = this.grid[j * this.M.COLS + i]; if (!p || p.g < 1) continue;
        const dx = p.x - x, dy = p.y - y; if (dx * dx + dy * dy <= r * r && this.hit(p, dmg, src, crit)) n++;
      }
      const B = this.boss; if (B && !B.down && Math.hypot(B.x - x, B.y - y) < B.r + r) this.hurtBoss(dmg * (src === 'b' ? .35 : 1.5), src, x, y);
      return n;
    }
    rect(x0, x1, y0, y1, dmg, src) {
      const a = Math.max(0, Math.floor((x0 - this.M.FX) / TILE)), b = Math.min(this.M.COLS - 1, Math.floor((x1 - this.M.FX) / TILE));
      const c = Math.max(0, Math.floor((y0 - this.M.FY) / TILE)), d = Math.min(this.M.ROWS - 1, Math.floor((y1 - this.M.FY) / TILE));
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const p = this.grid[j * this.M.COLS + i]; if (p && p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) this.hit(p, dmg, src); }
      const B = this.boss; if (B && !B.down && x0 < B.x + B.r && x1 > B.x - B.r && y0 < B.y + B.r && y1 > B.y - B.r) this.hurtBoss(dmg * 1.5, src, Math.max(x0, Math.min(x1, B.x)), Math.max(y0, Math.min(y1, B.y)));
    }
    swingAt(x, y, a, ghost) {
      const E = this.E, m = this.me, wheel = E.wheel && m.n % E.wheelEvery === 0, crit = this.rnd() < E.crit;
      const r = E.reach * (wheel ? E.wheelR : 1) * (crit ? 1.3 : 1), dmg = E.ph * (wheel ? E.wheelDmg : 1) * (crit ? D.F.critDmg : 1), half = wheel ? Math.PI : 1.25;
      this.emit('swing', { x, y, a, r, wheel, crit, ghost });
      const c0 = Math.max(0, Math.floor((x - r - this.M.FX) / TILE)), c1 = Math.min(this.M.COLS - 1, Math.floor((x + r - this.M.FX) / TILE));
      const r0 = Math.max(0, Math.floor((y - r - this.M.FY) / TILE)), r1 = Math.min(this.M.ROWS - 1, Math.floor((y + r - this.M.FY) / TILE));
      for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) {
        const p = this.grid[j * this.M.COLS + i]; if (!p || p.g < 1) continue;
        const dx = p.x - x, dy = p.y - y, d2 = dx * dx + dy * dy; if (d2 > r * r) continue;
        let da = Math.abs(Math.atan2(dy, dx) - a) % TAU; if (da > Math.PI) da = TAU - da;
        if (da <= half || d2 < 900) this.hit(p, dmg, 'h', crit);
      }
      const B = this.boss;
      if (B && !B.down && Math.hypot(B.x - x, B.y - y) < B.r + r) {
        let da = Math.abs(Math.atan2(B.y - y, B.x - x) - a) % TAU; if (da > Math.PI) da = TAU - da;
        const wx = B.x + Math.cos(B.a) * B.r, wy = B.y + Math.sin(B.a) * B.r * .85, weak = !ghost && Math.hypot(wx - x, wy - y) < r + 20;
        if (da < half + .5) { this.hurtBoss(dmg * (weak ? 12 : 4), 'h', weak ? wx : B.x - Math.cos(a) * B.r * .7, weak ? wy : B.y - Math.sin(a) * B.r * .6); if (weak) this.emit('weak', { x: wx, y: wy }); }
      }
      for (let i = 0; i < E.blades; i++) { const b = a + (i - (E.blades - 1) / 2) * .3; this.blades.push({ x, y, vx: Math.cos(b) * 860, vy: Math.sin(b) * 860, a: b, left: E.bladeLen, r: 40 + E.reach * .16, dmg: E.ph * E.bladeDmg, seen: new Set() }); }
    }
    flashCut() { const m = this.me, h = 96 * this.M.long; this.emit('flash', { y: m.y, h }); this.rect(this.x0 - 1, this.x1 + 1, m.y - h, m.y + h, this.E.ph * 8, 'h'); }
    ripeNear(x, y, tries, max) {
      let best = null, bd = max || 1e9;
      for (let i = 0; i < tries; i++) { const p = this.plots[Math.floor(this.rnd() * this.plots.length)]; if (p.g < 1) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
      return best;
    }
    bolt(x, y, jumps, k, src = 'w') {
      const E = this.E, pts = [], seen = new Set(), dmg = E.pw * k; let cx = x, cy = y; const kills = [];
      const B = this.boss; if (B && !B.down && Math.hypot(B.x - x, B.y - y) < B.r + 110) { this.hurtBoss(dmg * 5 * Math.min(4, jumps / 3), 'w', B.x, B.y - 30); }
      for (let n = 0; n <= jumps; n++) {
        let best = null, bd = 105 * 105; const gi = Math.floor((cx - this.M.FX) / TILE), gj = Math.floor((cy - this.M.FY) / TILE);
        for (let j = Math.max(0, gj - 2); j <= Math.min(this.M.ROWS - 1, gj + 2); j++) for (let i = Math.max(0, gi - 2); i <= Math.min(this.M.COLS - 1, gi + 2); i++) {
          const p = this.grid[j * this.M.COLS + i]; if (!p || p.g < 1 || seen.has(p)) continue;
          const d = (p.x - cx) ** 2 + (p.y - cy) ** 2; if (d < bd) { bd = d; best = p; }
        }
        if (!best) break; seen.add(best); pts.push([best.x, best.y]); cx = best.x; cy = best.y;
      }
      this.emit('bolt', { x, y, pts, sky: src === 'w', z: src === 'z' });
      for (const p of seen) if (this.hit(p, dmg, src)) kills.push([p.x, p.y]);
      if (E.godbolt && kills.length) for (const [a, b] of kills) if (this.rnd() < .16) this.after(.1, () => this.bolt(a, b, 5, 1));
    }
    starFall(x, y, big) {
      const E = this.E, r = E.starR * (big ? 1 : .6), fall = big ? .6 : .45; this.emit('star', { x, y, r, big, life: fall });
      this.after(fall, () => { this.emit('boom', { x, y, r, big }); this.area(x, y, r, E.pw * (big ? 12 : 5), 'w'); });
    }
    // 指だけで遊ぶとき用: いちばん多く刈れる向きを選ぶ。主に届くなら主へ。何も届かないなら進む向き
    autoAim(q) {
      const m = this.me, E = this.E, B = this.boss, r = E.reach, N = 16, s = new Array(N).fill(0), M = this.M;
      if (B && !B.down && Math.hypot(B.x - m.x, B.y - m.y) < B.r + r) { q.mx = B.x; q.my = B.y; q.swing = true; return; }
      const c0 = Math.max(0, Math.floor((m.x - r - M.FX) / TILE)), c1 = Math.min(M.COLS - 1, Math.floor((m.x + r - M.FX) / TILE)), r0 = Math.max(0, Math.floor((m.y - r - M.FY) / TILE)), r1 = Math.min(M.ROWS - 1, Math.floor((m.y + r - M.FY) / TILE));
      for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) {
        const p = this.grid[j * M.COLS + i]; if (!p || p.g < 1) continue; const dx = p.x - m.x, dy = p.y - m.y; if (dx * dx + dy * dy > r * r) continue;
        const a = Math.atan2(dy, dx), v = (1 + .3 * p.k) * (p.gold ? 4 : 1) * (p.jumbo ? 6 : 1) * (1 + .5 * (1 - p.hp / p.mhp));
        for (let n = 0; n < N; n++) { let d = Math.abs(a - n * TAU / N) % TAU; if (d > Math.PI) d = TAU - d; if (d < 1.25) s[n] += v * (1.2 - d * .3); }
      }
      const go = q.dx || q.dy ? Math.atan2(q.dy, q.dx) : null, now = ((Math.round(m.a / TAU * N) % N) + N) % N; let best = -1, bv = 0;
      for (let n = 0; n < N; n++) { const v = s[n] * (n === now ? 1.12 : 1) * (go === null ? 1 : 1 + .15 * Math.cos(n * TAU / N - go)); if (v > bv) { bv = v; best = n; } }
      const a = best >= 0 ? best * TAU / N : go === null ? m.a : go; q.mx = m.x + Math.cos(a) * r; q.my = m.y + Math.sin(a) * r; q.swing = best >= 0 || E.blades > 0;
    }
    spot() { const B = this.boss; if (B && !B.down && this.rnd() < .5) return { x: B.x + (this.rnd() - .5) * 60, y: B.y + (this.rnd() - .5) * 60 }; return this.ripeNear(this.cx, this.cy, 4) || { x: this.cx, y: this.cy }; }

    step(dt, inp) {
      if (this.over) return; const E = this.E, m = this.me;
      this.t += dt;
      if (this.later.length) { const go = []; this.later = this.later.filter(l => l.t <= this.t ? (go.push(l), false) : true); for (const l of go) l.fn(); }
      if (this.fever > 0) { this.fever -= dt; if (this.fever <= 0) this.emit('feverend', {}); }
      if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) { this.combo = 0; this.flashAt = 0; } }
      // 育つ
      const g = dt / 7.5 * E.grow * (this.fever > 0 ? 3 : 1);
      for (const p of this.plots) {
        p.age += dt; if (p.hurt > 0) p.hurt -= dt;
        if (p.g < 1) {
          let k = g / (.8 + .15 * p.k);
          for (const R of this.rains) if ((p.x - R.x) ** 2 + (p.y - R.y) ** 2 < R.r * R.r) { k *= 1 + E.rainGrow; break; }
          p.g += k; if (p.g >= 1) { p.g = 1; p.age = 0; }
        }
      }
      // 自分
      let dx = inp.dx || 0, dy = inp.dy || 0; const L = Math.hypot(dx, dy);
      if (L > 0) { const k = E.walk * dt / Math.max(1, L); m.x += dx * k; m.y += dy * k; m.walk += dt; if (dx) m.dir = Math.sign(dx); } else m.walk = 0;
      m.x = Math.max(this.x0 - 30, Math.min(this.x1 + 30, m.x)); m.y = Math.max(this.y0 - 20, Math.min(this.y1 + 20, m.y));
      const B = this.boss;
      if (B && !B.down) { const bx = m.x - B.x, by = m.y - B.y, d = Math.hypot(bx, by) || 1, R = B.r + 16; if (d < R) { m.x = B.x + bx / d * R; m.y = B.y + by / d * R; } B.at -= dt; if (B.at <= 0) { B.at = 4; B.a += 1.3 + this.rnd() * 2.2; this.emit('weakmove', {}); } if (B.hurt > 0) B.hurt -= dt; }
      m.a = Math.atan2(inp.my - m.y, inp.mx - m.x); m.cd -= dt; if (m.sw > 0) m.sw -= dt * E.rate;
      if (E.feet) { m.feet -= dt; if (m.feet <= 0 && L > 0) { m.feet = .2; this.area(m.x, m.y, 30, E.ph * .5, 'h'); } }
      if (inp.swing && m.cd <= 0) {
        m.cd = 1 / E.rate; m.n++; m.sw = 1; m.dir = Math.cos(m.a) >= 0 ? 1 : -1;
        this.swingAt(m.x, m.y, m.a, false);
        if (E.clone) { this.swingAt(2 * this.cx - m.x, m.y, Math.PI - m.a, true); this.swingAt(m.x, 2 * this.cy - m.y, -m.a, true); }
      }
      for (const b of this.blades) {
        b.x += b.vx * dt; b.y += b.vy * dt; b.left -= 860 * dt;
        const a = Math.max(0, Math.floor((b.x - b.r - this.M.FX) / TILE)), z = Math.min(this.M.COLS - 1, Math.floor((b.x + b.r - this.M.FX) / TILE)), c = Math.max(0, Math.floor((b.y - b.r - this.M.FY) / TILE)), d = Math.min(this.M.ROWS - 1, Math.floor((b.y + b.r - this.M.FY) / TILE));
        for (let j = c; j <= d; j++) for (let i = a; i <= z; i++) { const p = this.grid[j * this.M.COLS + i]; if (p && p.g >= 1 && !b.seen.has(p) && (p.x - b.x) ** 2 + (p.y - b.y) ** 2 < b.r * b.r) { b.seen.add(p); this.hit(p, b.dmg, 'h'); } }
        if (B && !B.down && !b.seen.has(B) && Math.hypot(B.x - b.x, B.y - b.y) < B.r) { b.seen.add(B); this.hurtBoss(b.dmg * 3, 'h', b.x, b.y); }
      }
      if (this.blades.length) this.blades = this.blades.filter(b => b.left > 0);
      // なかま
      const crew = (u, sp, cd, r, dmg) => {
        u.cd -= dt;
        if (!u.tg || (u.tg !== B && u.tg.g < 1) || (u.tg === B && B.down)) u.tg = B && !B.down && this.rnd() < .5 ? B : this.ripeNear(u.x, u.y, 14);
        const T = u.tg; if (!T) return; const rr = T === B ? B.r * .8 : 8, ex = T.x - u.x, ey = T.y - u.y, d = Math.hypot(ex, ey);
        if (d > rr) { const k = Math.min(d, sp * E.fspd * dt) / d; u.x += ex * k; u.y += ey * k; if (Math.abs(ex) > 2) u.dir = Math.sign(ex); }
        else if (u.cd <= 0) { u.cd = cd / E.fspd; u.peck = .15; if (T === B) { this.hurtBoss(dmg * 2.5, 'f', u.x, u.y); if (this.rnd() < .15) u.tg = null; } else { if (r) this.area(u.x, u.y, r, dmg, 'f'); else this.hit(T, dmg, 'f'); if (T.g < 1) u.tg = null; } }
        if (u.peck > 0) u.peck -= dt;
      };
      for (const h of this.hens) crew(h, 170, .5, 42, E.pf);
      for (const b of this.bees) crew(b, 420, .26, 0, E.pf * 2.2);
      for (const q of this.queens) { const n = this.count; q.busy = 1; crew(q, 230, .55, E.queenR, E.pf * 6); if (this.count > n + 2) this.emit('honey', { x: q.x, y: q.y, r: E.queenR }); }
      const T = this.trac;
      if (T) {
        const hw = 30 + 8 * E.tractor, sp = (190 + 20 * E.tractor) * E.fspd; T.x += T.dir * sp * dt; T.cd -= dt;
        if (T.cd <= 0) { T.cd = .1; this.rect(T.x - 34, T.x + 34, T.y - hw, T.y + hw, E.pf * 1.4, 'f'); }
        if (T.x > this.x1 + 50 || T.x < this.x0 - 50) { T.dir *= -1; T.x = Math.max(this.x0 - 49, Math.min(this.x1 + 49, T.x)); T.y += hw * 2; if (T.y > this.y1 + hw * .5) T.y = this.y0 + hw * .8; else if (T.y > this.y1 - hw * .6) T.y = this.y1 - hw * .8; }
      }
      const C = this.comb;
      if (C) { C.y += C.dir * 130 * this.M.long * E.fspd * dt; C.cd -= dt; if (C.cd <= 0) { C.cd = .1; this.rect(this.x0 - 1, this.x1 + 1, C.y - 24, C.y + 24, E.pf * 1.6, 'f'); } if (C.y > this.y1 + 20) C.dir = -1; if (C.y < this.y0 - 20) C.dir = 1; }
      const cd = this.cd;
      if (E.moles && (cd.mole -= dt) <= 0) { cd.mole = 2.6 * E.half / E.fspd; for (let i = 0; i < E.moles; i++) this.after(i * .09, () => { const { x, y } = this.spot(), r = E.moleR; this.emit('mole', { x, y, r }); this.after(.16, () => this.area(x, y, r, E.pf * 7, 'f')); }); }
      if (E.cows && (cd.cow -= dt) <= 0) {
        cd.cow = 10 * E.half; const dir = this.rnd() < .5 ? 1 : -1, n = Math.round(E.cows * this.M.long); this.emit('cows', { dir });
        for (let i = 0; i < n; i++) this.cows.push({ x: (dir > 0 ? this.x0 - 80 : this.x1 + 80) - dir * (i === n >> 1 ? -60 : this.rnd() * 420), big: i === n >> 1, y: this.y0 + (i + .5) / n * (this.y1 - this.y0) + (this.rnd() - .5) * 20, dir, cd: 0 });
      }
      for (const c of this.cows) { c.x += c.dir * 560 * dt; c.cd -= dt; if (c.cd <= 0) { c.cd = .08; this.area(c.x, c.y, c.big ? 100 : 48, E.pf * (c.big ? 7 : 3), 'f'); } }
      if (this.cows.length) this.cows = this.cows.filter(c => c.dir > 0 ? c.x < this.x1 + 560 : c.x > this.x0 - 560);
      // てんき
      if (E.bolt && (cd.bolt -= dt) <= 0) { cd.bolt = 2.1 * E.wcd; const p = this.spot(); this.bolt(p.x, p.y, 3 + 2 * E.bolt, 1); }
      for (const w of this.winds) {
        w.a += (this.rnd() - .5) * 5 * dt; if (B && !B.down) w.a = Math.atan2(B.y - w.y, B.x - w.x) + Math.sin(this.t * 1.7 + w.x * .01) * 1.1; w.x += Math.cos(w.a) * 120 * dt; w.y += Math.sin(w.a) * 90 * dt;
        if (w.x < this.x0 || w.x > this.x1 || w.y < this.y0 || w.y > this.y1) { w.a = Math.atan2(this.cy - w.y, this.cx - w.x) + (this.rnd() - .5); w.x = Math.max(this.x0, Math.min(this.x1, w.x)); w.y = Math.max(this.y0, Math.min(this.y1, w.y)); }
        w.cd -= dt; if (w.cd <= 0) { w.cd = .25 * E.wcd; this.area(w.x, w.y, E.windR, E.pw * .4, 'w'); }
      }
      if (E.rain && (cd.rain -= dt) <= 0) { cd.rain = 9 * E.wcd; const p = this.plots[Math.floor(this.rnd() * this.plots.length)]; const R = { x: p.x, y: p.y, r: E.rainR, left: 5, b: .4 }; this.rains.push(R); this.emit('rain', { x: R.x, y: R.y }); }
      for (const R of this.rains) { R.left -= dt; R.b -= dt; if (R.b <= 0) { R.b = .8 * E.wcd; const a = this.rnd() * TAU, q = this.rnd() * R.r * .8; this.bolt(R.x + Math.cos(a) * q, R.y + Math.sin(a) * q, 5, 1); } } if (this.rains.length) this.rains = this.rains.filter(R => R.left > 0);
      if ((E.stars || E.shower) && (cd.star -= dt) <= 0) { cd.star = 7 * E.wcd * (E.shower ? .33 : 1); for (let i = 0; i < Math.max(1, E.stars); i++) this.after(i * .1, () => { const p = this.spot(); this.starFall(p.x, p.y, i === 0); }); }
      if (this.t >= this.len) this.over = true;
    }

    // 日没。Gに反映して結果を返す
    finish() {
      const G = this.G, E = this.E; this.over = true;
      const bulk = this.gold * E.bulk * this.lots;
      const interest = Math.min(this.held * E.rateI, this.gold * .5);
      const sum = Math.floor(this.gold + bulk + interest);
      G.gold += sum; G.earned += sum; G.best = Math.max(G.best, sum); G.total += this.count; G.reaped[this.s] += this.count; G.maxCombo = Math.max(G.maxCombo, this.maxCombo);
      for (const k in this.got) G.crops[k] = (G.crops[k] || 0) + this.got[k];
      for (const k in this.src) { const b = k === 'z' ? 'w' : k; G.src[b] = (G.src[b] || 0) + this.src[k]; }
      const res = { sum, sales: Math.floor(this.gold), bulk: Math.floor(bulk), interest: Math.floor(interest), count: this.count, got: this.got, day: G.day, stage: this.s, maxCombo: this.maxCombo, fevers: this.fevers };
      const B = this.boss;
      if (B) {
        if (B.down) { res.boss = 'win'; if (!G.bossAt[this.s]) { G.bossAt[this.s] = { day: G.day, time: G.time }; if (this.s < 4) { G.seeds++; G.open = Math.max(G.open, this.s + 1); G.stage = this.s + 1; } else G.cleared = true; } }
        else { res.boss = 'lose'; res.left = B.hp / B.max; G.bossLeft[this.s] = Math.min(1, (B.hp + (B.start - B.hp) * .7) / B.max); res.carry = G.bossLeft[this.s]; }
      }
      G.day++; return res;
    }
  }
  const bossReady = (G, s) => !G.bossAt[s] && s <= G.open && G.reaped[s] >= STAGES[s].quota;

  // 今の力で一日戦うと主を何割削れるかの見込み。同じ乱数で中くらいの腕前の自動プレイをする。重いので少しずつ進める
  function forecast(G, s) {
    let a = 7; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const d = new Day(G, s, true, { rnd, quiet: true }), B = d.boss, inp = { dx: 0, dy: 0, mx: 0, my: 0, swing: true }; let think = 0, tx = d.cx, ty = d.cy; const full = B.hp = B.max * 1e3;
    return ms => {
      const end = Date.now() + ms, m = d.me, dt = 1 / 20;
      while (!d.over) {
        if ((think -= dt) <= 0) { think = .4; if (rnd() < .6) { const w = B.a + (rnd() - .5) * 2; tx = B.x + Math.cos(w) * (B.r + 25); ty = B.y + Math.sin(w) * (B.r + 25); inp.mx = B.x; inp.my = B.y; } else { const p = d.ripeNear(m.x, m.y, 8); if (p) { inp.mx = tx = p.x; inp.my = ty = p.y; } } }
        const x = tx - m.x, y = ty - m.y, L = Math.hypot(x, y); inp.dx = L > 8 ? x / L : 0; inp.dy = L > 8 ? y / L : 0; d.step(dt, inp);
        if (Date.now() > end) break;
      }
      return d.over ? (full - B.hp) / B.max : null;
    };
  }
  // 前の版のセーブ: もう出ていた主はそのまま出しておき、残りを半分にする
  const OLD_QUOTA = { 4: [350, 1300, 6000, 120000, 350000], 3: [700, 5000, 20000, 75000, 150000], 2: [700, 3000, 7000, 12000, 18000] };
  function migrate(G, v) { if (v === 5) return; OLD_QUOTA[v || 2].forEach((q, i) => { if (!G.bossAt[i] && i <= G.open && G.reaped[i] >= q) { G.reaped[i] = Math.max(G.reaped[i], STAGES[i].quota); G.bossLeft[i] *= .5; } }); G.v = 5; }

  // 転生: 星を受け取り、引き継ぐものを決めて、新しい畑へ
  function pay(G) { if (!G.cleared || G.paid) return 0; const n = D.starsFor(G.time, G.re.n); G.re.star += n; G.paid = n; return n; }
  function bless(G, id) { const b = D.BLESS.find(b => b.id === id), l = G.re.bl[id] || 0, c = D.blessCost(b, l); if (l >= b.max || G.re.star < c) return false; G.re.star -= c; G.re.bl[id] = l + 1; return true; }
  const reborn = (G, heir, keep) => newGame(heir, { n: G.re.n + 1, star: G.re.star, bl: { ...G.re.bl }, keep: keep.slice(0, G.re.bl.art || 0) });

  // いま守れている縛り。家宝の Lv2 や引き継いだ奥義も「使った」に数える（ご利益で広がる畑だけは数えない）
  function binds(G) {
    const used = br => D.SKILLS.some(s => s.br === br && G.lv[s.id] > (s.id === 'b1' ? 3 * (G.re.bl.land || 0) : 0)) || G.arts.some(a => a[0].toLowerCase() === br);
    const atk = ['h', 'f', 'w'].filter(used), base = used('b') || used('c'), out = [];
    if (atk.length === 1) { if (!base) out.push(atk[0] + '2'); out.push(atk[0] + '1'); } if (!atk.length) out.push('none'); if (!G.arts.length) out.push('art');
    return out;
  }

  const Core = { binds,  forecast, migrate, newGame, noRe, pay, bless, reborn, cost, canBuy, buy, rowOpen, branchLv, artState, takeArt, effects, Day, bossReady };
  if (typeof module !== 'undefined') module.exports = Core; else root.Core = Core;
})(this);
