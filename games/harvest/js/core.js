// ゲーム本体（描画なし）。画面表示からも、Nodeの自動プレイからも同じものを使う。
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.D;
  const { STAGES, TYPE_HP, TYPE_VAL, TYPE_W, COLS, ROWS, TILE, FX, FY } = D;
  const TAU = Math.PI * 2;

  function newGame(heir = '') {
    const G = { v: 1, gold: 0, day: 1, time: 0, stage: 0, open: 0, lv: {}, arts: [], seeds: 0, heir, reaped: [0, 0, 0, 0, 0],
      bossLeft: STAGES.map(() => 1), bossAt: [], total: 0, crops: {}, earned: 0, best: 0, maxCombo: 0, cleared: false, src: {} };
    D.SKILLS.forEach(s => G.lv[s.id] = heir && s.br === heir && s.row === 0 ? 2 : 0);
    return G;
  }
  const branchLv = (G, br) => D.SKILLS.reduce((a, s) => a + (s.br === br ? G.lv[s.id] : 0), 0);
  function cost(G, id) {
    const s = D.SK[id], base = G.heir === s.br ? 2 : 0;
    const l = G.lv[id] - (s.row === 0 ? base : 0);
    return Math.ceil(s.cost * s.grow ** Math.max(0, l) * .965 ** G.lv.c3 * (G.heir === s.br ? .85 : 1));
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

  function effects(G) {
    const L = G.lv, A = id => G.arts.includes(id);
    return {
      ph: 1.2 * 1.4 ** L.h1, pf: 1 * 1.4 ** L.f2, pw: 3.8 * 1.4 ** L.w2,
      reach: 78 * (1 + .1 * L.h2), rate: 2.4 * (1 + .13 * L.h3), walk: 210 * (1 + .14 * L.h4), feet: L.h4 > 0,
      comboCap: 100 + 100 * L.h5, blade: L.h6, crit: .07 * L.h7, wheel: L.h8,
      hens: L.f1 * (A('F2') ? 2 : 1), fspd: 1 + .12 * L.f3, tractor: L.f4, bees: 2 * L.f5 * (A('F2') ? 2 : 1), team: 1 + .14 * L.f6,
      mole: L.f7, cows: L.f8, half: A('F2') ? .5 : 1,
      bolt: L.w1, wcd: 1 / (1 + .14 * L.w3), wind: L.w4 ? 1 + Math.floor(L.w4 / 3) : 0, windR: 46 + 7 * L.w4, rain: L.w5, stat: .015 * L.w6,
      bow: 1 + .16 * L.w7, star: L.w8,
      plots: D.plotSize(L.b1), grow: 1 + .14 * L.b2, goldP: .003 + .008 * L.b4, jumboP: .007 * L.b5,
      popP: L.b6 ? .035 * L.b6 + (A('B1') ? .15 : 0) : (A('B1') ? .15 : 0), popR: 62 * (A('B1') ? 1.5 : 1), popD: .4 + .08 * L.b6,
      fever: 5 + .8 * L.b7, fgain: 1 + .15 * L.b7, soft: .93 ** L.b8,
      value: 1.14 ** L.b3 * 1.12 ** L.c1 * (1 + .08 * L.c8 * G.bossAt.length) * (A('C2') ? 1 + .15 * Math.floor(Math.log10(Math.max(1, G.gold)) + 1) : 1),
      len: 30 + 2.5 * L.c2, rateI: .02 * L.c4, season: 1 + .5 * L.c5, bulk: .008 * L.c6, early: L.c7, dusk: A('C1'),
      clone: A('H1'), flash: A('H2'), combine: A('F1'), godbolt: A('W1'), shower: A('W2'), eldorado: A('B2'),
    };
  }

  class Day {
    constructor(G, stage, boss, opt = {}) {
      this.G = G; this.s = stage; this.S = STAGES[stage]; this.E = effects(G); this.rnd = opt.rnd || Math.random; this.quiet = !!opt.quiet;
      const E = this.E;
      this.t = 0; this.len = E.len + (boss ? 5 : 0); this.over = false; this.ev = []; this.later = [];
      this.held = G.gold; this.gold = 0; this.count = 0; this.got = {}; this.src = {}; this.popped = 0;
      this.combo = 30 * E.early; this.comboT = 3; this.maxCombo = 0; this.gauge = Math.min(.95, .18 * E.early); this.fever = 0; this.fevers = 0; this.flashAt = 0;
      this.season = this.S.crops[Math.floor(this.rnd() * 4)];
      const [c, r] = E.plots; this.c0 = (COLS - c) / 2; this.r0 = 0; this.c1 = this.c0 + c; this.r1 = this.r0 + r;
      this.x0 = FX + this.c0 * TILE; this.x1 = FX + this.c1 * TILE; this.y0 = FY + this.r0 * TILE; this.y1 = FY + this.r1 * TILE;
      this.cx = (this.x0 + this.x1) / 2; this.cy = (this.y0 + this.y1) / 2;
      this.boss = boss ? { x: this.cx, y: this.cy, r: 118, max: this.S.bossHp, hp: this.S.bossHp * G.bossLeft[stage], start: this.S.bossHp * G.bossLeft[stage], a: 0, at: 4, hurt: 0, down: false } : null;
      this.grid = new Array(COLS * ROWS).fill(null); this.plots = [];
      for (let j = this.r0; j < this.r1; j++) for (let i = this.c0; i < this.c1; i++) {
        const p = { x: FX + (i + .5) * TILE, y: FY + (j + .5) * TILE, g: 1, k: 0, hp: 1, mhp: 1, gold: false, jumbo: false, hurt: 0, age: 9 };
        if (this.boss && Math.hypot(p.x - this.boss.x, p.y - this.boss.y) < this.boss.r + 8) continue;
        this.sow(p); p.g = 1; this.grid[j * COLS + i] = p; this.plots.push(p);
      }
      this.need = this.plots.length * 3.2;
      this.me = { x: this.cx, y: this.boss ? this.y1 - 20 : this.cy, dir: 1, a: 0, cd: 0, n: 0, sw: 0, walk: 0, feet: 0 };
      const at = () => ({ x: this.x0 + this.rnd() * (this.x1 - this.x0), y: this.y0 + this.rnd() * (this.y1 - this.y0) });
      this.hens = Array.from({ length: E.hens }, () => ({ ...at(), cd: this.rnd(), tg: null, dir: 1 }));
      this.bees = Array.from({ length: E.bees }, () => ({ ...at(), cd: this.rnd() * .5, tg: null, dir: 1 }));
      this.winds = Array.from({ length: E.wind }, () => ({ ...at(), a: this.rnd() * TAU, cd: 0 }));
      this.blades = []; this.cows = []; this.rains = [];
      this.trac = E.tractor ? { x: this.x0, y: this.y0 + 30 + 8 * E.tractor, dir: 1, cd: 0 } : null;
      this.comb = E.combine ? { y: this.y0, dir: 1, cd: 0 } : null;
      this.cd = { bolt: 1.5, rain: 2, star: 3, mole: 2, cow: 4 };
    }
    emit(k, a) { if (!this.quiet) { a.k = k; this.ev.push(a); } }
    sow(p) {
      let r = this.rnd(), k = 0; while (k < 3 && (r -= TYPE_W[k]) > 0) k++;
      p.k = k; p.g = 0; p.age = 0; p.hurt = 0;
      p.gold = this.rnd() < this.E.goldP || (this.fever > 0 && this.E.eldorado);
      p.jumbo = this.rnd() < this.E.jumboP;
      p.mhp = p.hp = this.S.hp * TYPE_HP[k] * this.E.soft * (p.jumbo ? 4 : 1);
    }
    comboMul() { return 1 + .002 * Math.min(this.combo, this.E.comboCap); }
    worth(p, src, crit) {
      const E = this.E;
      return this.S.val * TYPE_VAL[p.k] * (p.gold ? 8 : 1) * (p.jumbo ? 10 : 1) * E.value * this.comboMul() * (this.fever > 0 ? 1.5 : 1)
        * (src === 'f' ? E.team : src === 'w' ? E.bow : 1) * (crit ? 2 : 1) * (E.season > 1 && this.S.crops[p.k] === this.season ? E.season : 1)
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
      this.emit('reap', { x: p.x, y: p.y, c: name, v, gold: p.gold, jumbo: p.jumbo, src, crit });
      if (this.fever <= 0) { this.gauge += E.fgain / this.need; if (this.gauge >= 1) this.startFever(); }
      const jumbo = p.jumbo, x = p.x, y = p.y, mhp = p.mhp / (jumbo ? 2 : 1);
      this.sow(p);
      if (jumbo || (E.popP && this.rnd() < E.popP)) this.after(.09, () => this.pop(x, y, mhp * E.popD, jumbo));
      if (E.stat && src !== 'z' && this.rnd() < E.stat) this.after(.05, () => this.bolt(x, y, 5, .7));
      if (E.flash && Math.floor(this.combo / 80) > this.flashAt) { this.flashAt = Math.floor(this.combo / 80); this.after(.02, () => this.flashCut()); }
    }
    after(d, fn) { this.later.push({ t: this.t + d, fn }); }
    startFever() {
      this.gauge = 0; this.fever = this.E.fever; this.fevers++;
      if (this.E.eldorado) for (const p of this.plots) p.gold = true;
      this.emit('fever', {});
    }
    pop(x, y, dmg, big) { const r = this.E.popR * (big ? 1.4 : 1); this.popped++; this.emit('pop', { x, y, r }); this.area(x, y, r, dmg, 'b'); }
    hurtBoss(dmg, src, x, y) {
      const b = this.boss; if (!b || b.down) return;
      b.hp -= dmg; b.hurt = .12; b.took = (b.took || 0) + dmg;
      this.emit('bhit', { x, y, dmg, src });
      while (b.took > b.max * .01) { b.took -= b.max * .01; const v = this.S.val * 6 * this.E.value * this.comboMul(); this.earn(v); this.emit('drip', { x: b.x, y: b.y, v }); this.combo++; this.comboT = 1.6; }
      if (b.hp <= 0) { b.down = true; b.hp = 0; const v = this.S.val * 500 * this.E.value; this.earn(v); this.emit('bossdown', { x: b.x, y: b.y, v }); this.len = Math.min(this.len, this.t + 4); }
    }
    area(x, y, r, dmg, src, crit) {
      let n = 0;
      const a = Math.max(0, Math.floor((x - r - FX) / TILE)), b = Math.min(COLS - 1, Math.floor((x + r - FX) / TILE));
      const c = Math.max(0, Math.floor((y - r - FY) / TILE)), d = Math.min(ROWS - 1, Math.floor((y + r - FY) / TILE));
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
        const p = this.grid[j * COLS + i]; if (!p || p.g < 1) continue;
        const dx = p.x - x, dy = p.y - y; if (dx * dx + dy * dy <= r * r && this.hit(p, dmg, src, crit)) n++;
      }
      const B = this.boss; if (B && !B.down && Math.hypot(B.x - x, B.y - y) < B.r + r) this.hurtBoss(dmg * (src === 'b' ? .35 : 1.5), src, x, y);
      return n;
    }
    rect(x0, x1, y0, y1, dmg, src) {
      const a = Math.max(0, Math.floor((x0 - FX) / TILE)), b = Math.min(COLS - 1, Math.floor((x1 - FX) / TILE));
      const c = Math.max(0, Math.floor((y0 - FY) / TILE)), d = Math.min(ROWS - 1, Math.floor((y1 - FY) / TILE));
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const p = this.grid[j * COLS + i]; if (p && p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) this.hit(p, dmg, src); }
      const B = this.boss; if (B && !B.down && x0 < B.x + B.r && x1 > B.x - B.r && y0 < B.y + B.r && y1 > B.y - B.r) this.hurtBoss(dmg * 1.5, src, Math.max(x0, Math.min(x1, B.x)), Math.max(y0, Math.min(y1, B.y)));
    }
    swingAt(x, y, a, ghost) {
      const E = this.E, m = this.me, wheel = E.wheel && m.n % 5 === 0, crit = this.rnd() < E.crit;
      const r = E.reach * (wheel ? 1.5 + .15 * E.wheel : 1), dmg = E.ph * (wheel ? 1.5 + .3 * E.wheel : 1) * (crit ? 3 : 1), half = wheel ? Math.PI : 1.25;
      this.emit('swing', { x, y, a, r, wheel, crit, ghost });
      const c0 = Math.max(0, Math.floor((x - r - FX) / TILE)), c1 = Math.min(COLS - 1, Math.floor((x + r - FX) / TILE));
      const r0 = Math.max(0, Math.floor((y - r - FY) / TILE)), r1 = Math.min(ROWS - 1, Math.floor((y + r - FY) / TILE));
      for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) {
        const p = this.grid[j * COLS + i]; if (!p || p.g < 1) continue;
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
      if (E.blade) this.blades.push({ x, y, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, a, left: 220 + 70 * E.blade, r: 34 + E.reach * .12, dmg: E.ph * (.5 + .1 * E.blade), seen: new Set() });
    }
    flashCut() { const m = this.me, h = 70; this.emit('flash', { y: m.y, h }); this.rect(this.x0 - 1, this.x1 + 1, m.y - h, m.y + h, this.E.ph * 4, 'h'); }
    ripeNear(x, y, tries, max) {
      let best = null, bd = max || 1e9;
      for (let i = 0; i < tries; i++) { const p = this.plots[Math.floor(this.rnd() * this.plots.length)]; if (p.g < 1) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
      return best;
    }
    bolt(x, y, jumps, k) {
      const E = this.E, pts = [], seen = new Set(), dmg = E.pw * k; let cx = x, cy = y; const kills = [];
      const B = this.boss; if (B && !B.down && Math.hypot(B.x - x, B.y - y) < B.r + 110) { this.hurtBoss(dmg * 5 * Math.min(4, jumps / 3), 'w', B.x, B.y - 30); }
      for (let n = 0; n <= jumps; n++) {
        let best = null, bd = 105 * 105; const gi = Math.floor((cx - FX) / TILE), gj = Math.floor((cy - FY) / TILE);
        for (let j = Math.max(0, gj - 2); j <= Math.min(ROWS - 1, gj + 2); j++) for (let i = Math.max(0, gi - 2); i <= Math.min(COLS - 1, gi + 2); i++) {
          const p = this.grid[j * COLS + i]; if (!p || p.g < 1 || seen.has(p)) continue;
          const d = (p.x - cx) ** 2 + (p.y - cy) ** 2; if (d < bd) { bd = d; best = p; }
        }
        if (!best) break; seen.add(best); pts.push([best.x, best.y]); cx = best.x; cy = best.y;
      }
      this.emit('bolt', { x, y, pts, sky: k >= 1 });
      for (const p of seen) if (this.hit(p, dmg, k >= 1 ? 'w' : 'z')) kills.push([p.x, p.y]);
      if (E.godbolt && kills.length) for (const [a, b] of kills) if (this.rnd() < .16) this.after(.1, () => this.bolt(a, b, 5, 1));
    }
    starFall(x, y) {
      const E = this.E, l = Math.max(1, E.star), r = 110 + 14 * l; this.emit('star', { x, y, r });
      this.after(.55, () => { this.emit('boom', { x, y, r }); this.area(x, y, r, E.pw * 5, 'w'); });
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
          for (const R of this.rains) if ((p.x - R.x) ** 2 + (p.y - R.y) ** 2 < R.r * R.r) { k *= 2 + .5 * E.rain; break; }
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
        b.x += b.vx * dt; b.y += b.vy * dt; b.left -= 720 * dt;
        const a = Math.max(0, Math.floor((b.x - b.r - FX) / TILE)), z = Math.min(COLS - 1, Math.floor((b.x + b.r - FX) / TILE)), c = Math.max(0, Math.floor((b.y - b.r - FY) / TILE)), d = Math.min(ROWS - 1, Math.floor((b.y + b.r - FY) / TILE));
        for (let j = c; j <= d; j++) for (let i = a; i <= z; i++) { const p = this.grid[j * COLS + i]; if (p && p.g >= 1 && !b.seen.has(p) && (p.x - b.x) ** 2 + (p.y - b.y) ** 2 < b.r * b.r) { b.seen.add(p); this.hit(p, b.dmg, 'h'); } }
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
      for (const b of this.bees) crew(b, 380, .28, 0, E.pf * 1.6);
      const T = this.trac;
      if (T) {
        const hw = 30 + 8 * E.tractor, sp = (190 + 20 * E.tractor) * E.fspd; T.x += T.dir * sp * dt; T.cd -= dt;
        if (T.cd <= 0) { T.cd = .1; this.rect(T.x - 34, T.x + 34, T.y - hw, T.y + hw, E.pf * 1.4, 'f'); }
        if (T.x > this.x1 + 50 || T.x < this.x0 - 50) { T.dir *= -1; T.x = Math.max(this.x0 - 49, Math.min(this.x1 + 49, T.x)); T.y += hw * 2; if (T.y > this.y1 + hw * .5) T.y = this.y0 + hw * .8; else if (T.y > this.y1 - hw * .6) T.y = this.y1 - hw * .8; }
      }
      const C = this.comb;
      if (C) { C.y += C.dir * 130 * E.fspd * dt; C.cd -= dt; if (C.cd <= 0) { C.cd = .1; this.rect(this.x0 - 1, this.x1 + 1, C.y - 24, C.y + 24, E.pf * 1.6, 'f'); } if (C.y > this.y1 + 20) C.dir = -1; if (C.y < this.y0 - 20) C.dir = 1; }
      const cd = this.cd;
      if (E.mole && (cd.mole -= dt) <= 0) { cd.mole = 3 * E.half / E.fspd; const p = this.spot(), r = 70 + 9 * E.mole; this.emit('mole', { x: p.x, y: p.y, r }); const { x, y } = p; this.after(.2, () => this.area(x, y, r, E.pf * 5, 'f')); }
      if (E.cows && (cd.cow -= dt) <= 0) {
        cd.cow = 12 * E.half; const dir = this.rnd() < .5 ? 1 : -1, n = 2 + E.cows; this.emit('cows', { dir });
        for (let i = 0; i < n; i++) this.cows.push({ x: (dir > 0 ? this.x0 - 80 : this.x1 + 80) - dir * this.rnd() * 160, y: this.y0 + (i + .5) / n * (this.y1 - this.y0) + (this.rnd() - .5) * 20, dir, cd: 0 });
      }
      for (const c of this.cows) { c.x += c.dir * 480 * dt; c.cd -= dt; if (c.cd <= 0) { c.cd = .08; this.area(c.x, c.y, 44, E.pf * 2.5, 'f'); } }
      if (this.cows.length) this.cows = this.cows.filter(c => c.dir > 0 ? c.x < this.x1 + 260 : c.x > this.x0 - 260);
      // てんき
      if (E.bolt && (cd.bolt -= dt) <= 0) { cd.bolt = 2.1 * E.wcd; const p = this.spot(); this.bolt(p.x, p.y, 3 + 2 * E.bolt, 1); }
      for (const w of this.winds) {
        w.a += (this.rnd() - .5) * 5 * dt; if (B && !B.down) w.a = Math.atan2(B.y - w.y, B.x - w.x) + Math.sin(this.t * 1.7 + w.x * .01) * 1.1; w.x += Math.cos(w.a) * 120 * dt; w.y += Math.sin(w.a) * 90 * dt;
        if (w.x < this.x0 || w.x > this.x1 || w.y < this.y0 || w.y > this.y1) { w.a = Math.atan2(this.cy - w.y, this.cx - w.x) + (this.rnd() - .5); w.x = Math.max(this.x0, Math.min(this.x1, w.x)); w.y = Math.max(this.y0, Math.min(this.y1, w.y)); }
        w.cd -= dt; if (w.cd <= 0) { w.cd = .25 * E.wcd; this.area(w.x, w.y, E.windR, E.pw * .4, 'w'); }
      }
      if (E.rain && (cd.rain -= dt) <= 0) { cd.rain = 9 * E.wcd; const p = this.plots[Math.floor(this.rnd() * this.plots.length)]; const R = { x: p.x, y: p.y, r: 150 + 22 * E.rain, left: 5 }; this.rains.push(R); this.emit('rain', { x: R.x, y: R.y }); }
      for (const R of this.rains) R.left -= dt; if (this.rains.length) this.rains = this.rains.filter(R => R.left > 0);
      if ((E.star || E.shower) && (cd.star -= dt) <= 0) { cd.star = 8 * E.wcd * (E.shower ? .33 : 1); const p = this.spot(); this.starFall(p.x, p.y); }
      if (this.t >= this.len) this.over = true;
    }

    // 日没。Gに反映して結果を返す
    finish() {
      const G = this.G, E = this.E; this.over = true;
      const bulk = this.gold * E.bulk * Math.min(20, Math.floor(this.count / 200));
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

  const Core = { newGame, cost, canBuy, buy, rowOpen, branchLv, artState, takeArt, effects, Day, bossReady };
  if (typeof module !== 'undefined') module.exports = Core; else root.Core = Core;
})(this);
