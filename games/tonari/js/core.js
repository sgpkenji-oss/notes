// ゲーム本体。描画はしない（自動プレイの測定と共用）。座標はすべて縦長の 720×960。
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.D;
  const { CELL, COLS, ROWS, UNITS, P, GIVE, TWIN, BOUNCE, UP, CROPS, RULE } = D;
  const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // 道: 折れ線を「進んだ距離 → 座標」に直す
  function makePath(pts) {
    const p = pts.map(([c, r]) => [(c + .5) * CELL, (r + .5) * CELL]), seg = []; let L = 0;
    for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.abs(bx - ax) + Math.abs(by - ay); seg.push({ ax, ay, dx: (bx - ax) / l, dy: (by - ay) / l, s: L, l }); L += l; }
    return { seg, L, at(s, o) { let i = 0; while (i < seg.length - 1 && s > seg[i].s + seg[i].l) i++; const g = seg[i], q = s - g.s; o.x = g.ax + g.dx * q; o.y = g.ay + g.dy * q; o.dx = g.dx; o.dy = g.dy; return o; } };
  }
  const COURSE = D.STAGES.map(S => {
    const paths = S.paths.map(makePath), road = new Set(), o = {};
    for (const p of paths) for (let s = 0; s <= p.L; s += CELL / 2) { p.at(s, o); road.add(Math.floor(o.x / CELL) + ',' + Math.floor(o.y / CELL)); }
    const no = new Set([...road, ...S.block.map(b => b.join(','))]), free = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!no.has(c + ',' + r)) free.push([c, r]);
    return { paths, road, no, free };
  });

  // 波の中身。種を固定しているので、同じ面の同じ波はいつも同じ
  // 野菜の体力・皮・葉は、どのwaveでも同じ。後半の難しさは、丈夫な種類と数を増やして作る。
  //   N: そのwaveの収穫数（はじけた粒も数える）  B: そのwaveの手ごわさの合計（D.heft の合計）
  function waveOf(si, w) {
    const S = D.STAGES[si], last = w === S.waves, rnd = seeded(si * 1000 + w * 7 + 3), in_ = Math.min(w, S.waves) - 1, over = Math.max(0, w - S.waves);
    const N = Math.min(1300, S.n[0] * S.n[1] ** in_ * 1.05 ** over), B = S.b[0] * S.b[1] ** in_ * 1.1 ** over, dur = S.dur[0] + (S.dur[1] - S.dur[0]) * Math.min(1, w / S.waves);
    const open = Object.entries(S.intro).filter(([, a]) => a <= w).sort((a, b) => a[1] - b[1]), fresh = open.filter(([, a]) => a === w).map(e => e[0]), rush = !last && w % 5 === 0;
    if (S.script && w <= S.waves) return { w, groups: S.script[w - 1].map(([t, n, at, len]) => ({ t, n, at, gap: len / n })), fresh, last, rush };
    const g = [], used = new Set(), worth = t => 1 + (CROPS[t].kids ? CROPS[t].kids[1] : 0), special = t => CROPS[t].arm || CROPS[t].leaf || CROPS[t].dig;
    const use = t => { const k = CROPS[t].kind; used.add(k); if (k === 'hard' || k === 'dig') used.add('hard').add('dig'); }; // かたい皮ともぐる野菜は、同じwaveに重ねない（もぐら頼みにしない）
    let small = open.filter(([t]) => CROPS[t].size <= 1.2).map(e => e[0]); if (!small.length) small = [open[0][0]]; const fill = small[Math.floor(rnd() * small.length)];
    // 主役を決める: [種類, 手ごわさの割合, 出はじめ, 出きるまで]。1個も出せないほど重い種類は選ばない
    const body = Math.max(B * .35, B - N * .45 * D.heft(fill)), P = [], take = (t, share, at, len) => { use(t); P.push({ t, share, at, len }); };
    const pick = share => { const fit = open.filter(([t]) => t !== fill && D.heft(t) <= body * share * 1.3), o = fit.filter(([t]) => !used.has(CROPS[t].kind)), q = o.length ? o : fit.length ? fit : open; return q[Math.min(q.length - 1, Math.floor((1 - rnd() ** 1.5) * q.length))][0]; };
    if (last) open.slice(-5).forEach((e, i) => take(e[0], .2, i * dur / 6, dur * .5));
    else if (rush) { const t = fresh[0] || pick(.75); take(t, special(t) ? .5 : .75, 0, dur * .72); take(pick(.25), special(t) ? .5 : .25, dur * .25, dur * .55); } // 5の倍数は大群
    else if (fresh[0]) { const s = special(fresh[0]) ? .3 : .55; take(fresh[0], s, 0, dur * .8); take(pick(1 - s), 1 - s, dur * .3, dur * .6); } // 特殊能力の野菜は、初めは少しだけ
    else { take(pick(.36), .36, 0, dur * .6); take(pick(.34), .34, dur * .25, dur * .6); take(pick(.3), .3, dur * .55, dur * .45); }
    // 軽い種類から数を決める。数の上限で使いきれなかった手ごわさは、重い種類へ回す
    let left = N, rest = body, sh = P.reduce((a, p) => a + p.share, 0); for (const p of [...P].sort((a, b) => D.heft(a.t) - D.heft(b.t))) { const n = Math.max(1, Math.min(Math.round(rest * p.share / sh / D.heft(p.t)), Math.ceil(N * .4 / worth(p.t)))); g.push({ t: p.t, n, at: p.at, gap: p.len / n }); rest = Math.max(0, rest - n * D.heft(p.t)); sh -= p.share; left -= n * worth(p.t); }
    if (rest > body * .12) { const q = open.filter(([t]) => !(special(t) && P.some(p => special(p.t))) && D.heft(t) <= rest * 1.3).sort((a, b) => D.heft(b[0]) / worth(b[0]) - D.heft(a[0]) / worth(a[0]))[0]; if (q) { const n = Math.max(1, Math.min(Math.round(rest / D.heft(q[0])), Math.ceil(Math.max(left, N * .3) / worth(q[0])))); g.push({ t: q[0], n, at: dur * .2, gap: dur * .6 / n }); left -= n * worth(q[0]); } }
    if (last) g.push({ t: 'boss', n: 1, at: dur * .35, gap: 1 });
    if (left >= 1) { const n = Math.round(left); g.push({ t: fill, n, at: dur * .1, gap: dur * .85 / n }); } // 残りは小さい野菜の群れ。進むほど必ずにぎやかになる
    return { w, groups: g, fresh, last, rush };
  }

  class Game {
    constructor(si, o = {}) {
      this.si = si; this.S = D.STAGES[si]; this.C = COURSE[si]; this.perma = o.perma || {}; this.endless = !!o.endless; this.quiet = !!o.quiet; this.noMix = !!o.noMix; this.maxPairs = o.maxPairs ?? 99;
      this.seed = o.seed || 1; this.rnd = seeded(this.seed); this.t = 0; this.gold = this.S.gold; this.door = RULE.door; this.w = 0; this.state = 'ready'; this.rest = 0; this.q = []; this.waveT = 0; this.tail = 0;
      this.units = []; this.foes = []; this.shots = []; this.later = []; this.ev = []; this.nid = 1; this.harvest = 0; this.count = {}; this.seen = {}; this.best = {}; this.grid = new Map(); this.bestBurst = 0;
      this.pm = { dmg: D.permaMul(this.perma, 'dmg'), rate: D.permaMul(this.perma, 'rate') };
    }
    emit(k, o) { if (!this.quiet && this.ev.length < 900) { o.k = k; this.ev.push(o); } }

    // ---- 置く・つなぐ ---- 置いた仲間は動かせない（売ることはできる）
    at(c, r) { return this.units.find(u => u.c === c && u.r === r); }
    can(c, r) { return c >= 0 && r >= 0 && c < COLS && r < ROWS && !this.C.no.has(c + ',' + r); }
    price(k) { return Math.round(UNITS[k].cost * UP.same ** this.units.filter(u => u.k === k).length); }
    place(k, c, r) {
      const cost = this.price(k); if (this.gold < cost || !this.can(c, r) || this.at(c, r)) return null; this.gold -= cost;
      const u = { id: this.nid++, k, c, r, x: (c + .5) * CELL, y: (r + .5) * CELL, a: 0, b: 0, mate: 0, cd: .3, spent: cost, n: 0, aim: UNITS[k].aim || 0, face: 1, bn: 0, bt: 0, hitT: 0 };
      this.units.push(u); this.seek(u); this.restat(); this.emit('place', { u }); return u;
    }
    unit(id) { return id ? this.units.find(u => u.id === id) : null; }
    near(u) { return this.units.filter(v => v !== u && Math.abs(v.c - u.c) + Math.abs(v.r - u.r) === 1); }
    seek(u) { if (u.mate || this.pairs().length >= this.maxPairs) return; const v = this.near(u).find(v => !v.mate); if (v) { u.mate = v.id; v.mate = u.id; this.emit('link', { u, v }); } }
    part(u) { const v = this.unit(u.mate); u.mate = 0; if (v) v.mate = 0; return v; }
    pairs() { return this.units.filter(u => u.mate > u.id).map(u => [u, this.unit(u.mate)]); }
    choices(u) { return this.near(u); }
    link(u, v) { const a = this.part(u), b = this.part(v); u.mate = v.id; v.mate = u.id; if (a && a !== v) this.seek(a); if (b && b !== u) this.seek(b); this.restat(); this.emit('link', { u, v }); }
    sell(u) { const v = this.part(u); this.gold += Math.floor(u.spent * UP.refund); this.units.splice(this.units.indexOf(u), 1); if (v) this.seek(v); this.restat(); this.emit('sell', { u }); }
    upCost(u, b) { const l = u[b]; return l >= 4 ? 0 : Math.round(UNITS[u.k].cost * UP.cost[l]); }
    canUp(u, b) { const l = u[b], o = u[b === 'a' ? 'b' : 'a']; return l < 4 && !(l >= UP.cross && o > UP.cross); }
    upgrade(u, b) { const c = this.upCost(u, b); if (!this.canUp(u, b) || this.gold < c) return false; this.gold -= c; u.spent += c; u[b]++; this.restat(); this.emit('up', { u, b }); return true; }

    // 今の強さをまとめて計算しておく
    stat(u, a = u.a, b = u.b) {
      const T = UNITS[u.k], m = q => (T.A[q] ? T.A[q][a] : 1) * (T.B[q] ? T.B[q][b] : 1), add = (T.A.cap ? T.A.cap[a] : 0) + (T.B.cap ? T.B.cap[b] : 0), pp = D.permaMul(this.perma, u.k);
      return { cap: T.cap + add, range: T.range * m('range'), area: T.area * m('area'), dmg: T.dmg * m('dmg') * this.pm.dmg, rate: T.rate * m('rate') * this.pm.rate, life: 2.4 * m('life'), own: T.own * m('own') * pp, give: GIVE[a + b] * m('give') * pp, a, b };
    }
    // 自分の性質（使える仲間だけ）に、手をつないだ相棒の力を足す
    restat() { for (const u of this.units) u.st = this.stat(u); for (const u of this.units) { const m = this.noMix ? null : this.unit(u.mate), pr = {}; if (u.st.own) pr[UNITS[u.k].prop] = u.st.own; if (m) { const q = UNITS[m.k].prop; pr[q] = (pr[q] || 0) + m.st.give * (m.k === u.k ? TWIN : 1); } u.pr = pr; } }

    // ---- 波 ----
    start() { if (this.state !== 'ready' && this.state !== 'rest') return; this.w++; this.wave = waveOf(this.si, this.w); this.waveT = 0; this.tail = 0; this.state = 'wave'; this.q = this.wave.groups.map((g, i) => ({ ...g, i, left: g.n, next: g.at })); this.emit('wave', { w: this.w, wave: this.wave }); }
    spawn(t, path, s, off) {
      const T = CROPS[t], e = { id: this.nid++, t, p: path, s, hp: T.boss ? this.S.bossHp : T.hp, sp: RULE.speed * T.sp * (.94 + this.rnd() * .12), off: off ?? (this.rnd() - .5) * 38, leaf: T.leaf || 0, sl: 0, slT: 0, st: 0, stC: 0, kb: 0, mk: 0, mkT: 0, arm: T.boss ? this.S.bossArm : T.arm || 0, arm0: 0, under: false, tm: this.rnd() * 3, x: 0, y: 0, dead: false, hit: 0, drip: 9 };
      e.max = e.hp; e.arm0 = e.arm; this.locate(e); this.foes.push(e); return e;
    }
    locate(e) { const o = this.C.paths[e.p].at(e.s, this.tmp || (this.tmp = {})); e.x = o.x - o.dy * e.off; e.y = o.y + o.dx * e.off; e.dx = o.dx; e.dy = o.dy; }

    step(dt) {
      if (this.state === 'over' || this.state === 'clear') return; this.t += dt;
      if (this.state === 'rest') { this.rest -= dt; if (this.rest <= 0 && this.auto !== false) this.start(); }
      if (this.state === 'wave') { this.waveT += dt; for (const g of this.q) while (g.left > 0 && this.waveT >= g.next) { const cl = CROPS[g.t].clump; g.left--; g.next += cl ? ((g.n - g.left) % cl ? .07 : g.gap * cl - .07 * (cl - 1)) : g.gap; this.spawn(g.t, g.t === 'boss' ? 0 : (g.n - g.left + g.i) % this.C.paths.length, g.t === 'boss' ? 0 : -this.rnd() * 20, g.t === 'boss' ? 0 : undefined); } }
      this.walk(dt); if (this.state === 'over') return;
      this.regrid(); this.act(dt); this.fly(dt);
      let n = 0; for (const e of this.foes) if (!e.dead) this.foes[n++] = e; this.foes.length = n;
      if (this.state === 'wave' && this.q.every(g => !g.left)) this.tail += dt; // 出そろってしばらくたつと、残っていても次の波が来る（最後の波だけは、すべて収穫するまで待つ）
      if (this.state === 'wave' && this.q.every(g => !g.left) && (!n || (this.tail > RULE.linger && (this.w < this.S.waves || this.endless)))) {
        const b = this.S.bonus[0] + this.S.bonus[1] * this.w; this.gold += b; this.emit('waveend', { w: this.w, b });
        if (this.w >= this.S.waves && !this.endless) { this.state = 'clear'; this.emit('clear', {}); } else { this.state = 'rest'; this.rest = RULE.gap; }
      }
    }
    walk(dt) {
      for (const e of this.foes) {
        const T = CROPS[e.t]; e.hit = Math.max(0, e.hit - dt); if (e.kb > 0) e.kb -= dt; if (e.stC > 0) e.stC -= dt; if (e.mkT > 0 && (e.mkT -= dt) <= 0) e.mk = 0; if (e.slT > 0 && (e.slT -= dt) <= 0) e.sl = 0;
        if (e.push > 0) { const q = Math.min(e.push, 420 * dt); e.push -= q; e.s = Math.max(0, e.s - q); this.locate(e); continue; }
        if (e.st > 0) { e.st -= dt; continue; }
        let v = e.sp * (1 - e.sl); e.tm += dt; const L = this.C.paths[e.p].L;
        if (T.roll) v *= .8 + .6 * e.s / L; if (T.dash && e.tm % 3.4 < .55) v *= 2.6; if (T.dig) e.under = e.tm % 4 > 3 && e.s > 60 && e.s < L - 160; if (T.grow && e.hit <= 0 && e.hp < e.max) e.hp = Math.min(e.max, e.hp + e.max * T.grow * dt);
        e.s += v * dt; if (e.s >= L - 30) { e.dead = true; const k = D.leak(e.t); this.door = Math.max(0, this.door - k); this.emit('leak', { x: e.x, y: e.y, n: k, t: e.t }); if (this.door <= 0) { this.state = 'over'; this.emit('over', {}); return; } } else this.locate(e);
      }
    }
    regrid() { const G = this.grid; G.clear(); for (const e of this.foes) if (!e.dead && e.s > 8) { const k = Math.floor(e.x / 80) * 64 + Math.floor(e.y / 80) + 2000; const a = G.get(k); if (a) a.push(e); else G.set(k, [e]); } }
    around(x, y, r, dig, out = []) { const x0 = Math.floor((x - r - 30) / 80), x1 = Math.floor((x + r + 30) / 80), y0 = Math.floor((y - r - 30) / 80), y1 = Math.floor((y + r + 30) / 80); for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const a = this.grid.get(i * 64 + j + 2000); if (a) for (const e of a) { if (e.dead || (e.under && !dig)) continue; const R = r + CROPS[e.t].r * .7, dx = e.x - x, dy = e.y - y; if (dx * dx + dy * dy <= R * R) out.push(e); } } return out; }

    // ---- 攻撃 ----
    left(e) { return this.C.paths[e.p].L - e.s; }
    targets(u) { let f = this.around(u.x, u.y, u.st.range, 'shell' in u.pr); const mn = UNITS[u.k].min; if (mn) f = f.filter(e => Math.hypot(e.x - u.x, e.y - u.y) > mn); const m = u.aim; return f.sort(m === 1 ? (a, b) => (b.hp + b.leaf * 2) - (a.hp + a.leaf * 2) : m === 2 ? (a, b) => this.left(b) - this.left(a) : (a, b) => this.left(a) - this.left(b)); }
    act(dt) {
      for (const u of this.units) {
        if (u.bt > 0 && (u.bt -= dt) <= 0) { if (u.bn > 1) this.burst(u); u.bn = 0; } if (u.hitT > 0) u.hitT -= dt;
        u.cd -= dt; if (u.cd > 0) continue; const f = this.targets(u); if (!f.length) { u.cd = .06; continue; }
        u.cd += 1 / u.st.rate; if (u.cd < 0) u.cd = 0; this.fire(u, f, 0);
      }
      for (let i = 0; i < this.later.length; i++) { const q = this.later[i]; if ((q.t -= dt) > 0) continue; this.later.splice(i--, 1); if (!this.units.includes(q.u)) continue; if (q.kind === 'again') { const f = this.targets(q.u); if (f.length) this.fire(q.u, f, q.n); } else if (q.kind === 'dig') this.dig(q); }
    }
    fire(u, f, rep) {
      const s = u.st, e0 = rep ? f[Math.floor(this.rnd() * Math.min(f.length, 12))] : f[0], n = s.cap; u.face = e0.x < u.x ? -1 : 1; u.hitT = .22;
      if (u.mate && !this.noMix && !rep) { const m = this.unit(u.mate), key = D.pairKey(u.k, m.k); if (!this.seen[key]) { this.seen[key] = 1; this.emit('found', { u, m, key }); } }
      const list = rep && f.length > n ? f.slice().sort(() => this.rnd() - .5) : f;
      switch (u.k) {
        case 'hen': for (let i = 0; i < n; i++) { const e = list[i % list.length]; if (i >= list.length * 3) break; this.shots.push({ k: 'egg', u, e, x: u.x, y: u.y - 16, v: 640, d: s.dmg, w: i * .018 }); } break;
        case 'bee': for (let i = 0; i < n; i++) { const e = list[i % list.length]; if (i >= list.length * 3) break; this.shots.push({ k: 'bee', u, e, x: u.x + (this.rnd() - .5) * 30, y: u.y - 10, v: 380, d: s.dmg, w: i * .03, hop: 2, was: [] }); } break;
        case 'farmer': for (let i = 0; i < Math.min(n, list.length); i++) this.strike(u, list[i], s.dmg); break;
        case 'mole': this.later.push({ kind: 'dig', u, e: e0, x: e0.x, y: e0.y, t: .22 }); break;
        case 'cow': this.shots.push({ k: 'cow', u, p: e0.p, s: Math.min(this.C.paths[e0.p].L - 40, e0.s + 50), len: 300 + 60 * u.a, v: 430, d: s.dmg, n, was: new Set(), x: e0.x, y: e0.y, w: 0 }); break;
        case 'windy': this.shots.push({ k: 'wind', u, p: e0.p, s: e0.s + 6, v: 26, d: s.dmg, life: s.life, tick: 0, x: e0.x, y: e0.y, w: 0 }); break;
        case 'cloud': for (let i = 0; i < Math.min(n, list.length); i++) { this.emit('bolt', { u, x: list[i].x, y: list[i].y }); this.strike(u, list[i], s.dmg); } break;
        case 'scare': { const len = s.range * 1.5, a = this.bestLine(u, f, len, e0), cx = Math.cos(a), cy = Math.sin(a), hits = []; for (const e of this.around(u.x + cx * len / 2, u.y + cy * len / 2, len / 2 + 20, 'shell' in u.pr)) { const dx = e.x - u.x, dy = e.y - u.y, al = dx * cx + dy * cy, ac = Math.abs(dx * cy - dy * cx); if (al > 0 && al < len && ac < s.area + CROPS[e.t].r * .7) hits.push([al, e]); } hits.sort((a, b) => a[0] - b[0]); for (let i = 0; i < Math.min(n, hits.length); i++) this.strike(u, hits[i][1], s.dmg); this.emit('ray', { u, a, len, w: s.area }); break; }
      }
      this.emit('fire', { u, x: e0.x, y: e0.y, rep });
      if (u.pr.again && rep < 3) { const c = P.again(u.pr.again) - (rep ? 1 : 0); if (rep ? c > 0 && this.rnd() < c : this.rnd() < c) this.later.push({ kind: 'again', u, t: .16, n: rep + 1 }); }
    }
    // かかしは、いちばん多くの野菜が一直線に並ぶ向きをねらう
    bestLine(u, f, len, e0) {
      let best = Math.atan2(e0.y - u.y, e0.x - u.x), bn = -1; const near = this.around(u.x, u.y, len, false), st = Math.max(1, Math.floor(f.length / 9));
      for (let i = 0; i < f.length; i += st) { const a = Math.atan2(f[i].y - u.y, f[i].x - u.x), cx = Math.cos(a), cy = Math.sin(a); let n = i === 0 ? .5 : 0; for (const e of near) { const dx = e.x - u.x, dy = e.y - u.y; if (dx * cx + dy * cy > 0 && Math.abs(dx * cy - dy * cx) < u.st.area + 10) n++; } n = Math.min(n, u.st.cap + .5); if (n > bn) { bn = n; best = a; } }
      return best;
    }
    dig(q) { const u = q.u, x = q.e.dead ? q.x : q.e.x, y = q.e.dead ? q.y : q.e.y, f = this.around(x, y, u.st.area, true); this.emit('dig', { u, x, y, r: u.st.area }); for (let i = 0; i < Math.min(f.length, u.st.cap); i++) this.strike(u, f[i], u.st.dmg); }
    fly(dt) {
      const S = this.shots; let n = 0;
      for (const q of S) {
        let live = true; if (q.w > 0) { q.w -= dt; S[n++] = q; continue; } const u = q.u;
        if (q.k === 'egg' || q.k === 'bee') {
          if (q.e.dead || (q.e.under && u.k !== 'mole' && !('shell' in u.pr))) { let b = null, bd = 150; for (const e of this.around(q.x, q.y, 150, false)) { const d = Math.hypot(e.x - q.x, e.y - q.y); if (d < bd && !(q.was && q.was.includes(e.id))) { b = e; bd = d; } } if (b) q.e = b; else live = false; }
          if (live) { const dx = q.e.x - q.x, dy = q.e.y - q.y, d = Math.hypot(dx, dy), m = q.v * dt; if (d <= m + 8) { q.x = q.e.x; q.y = q.e.y; const e = q.e; this.strike(u, e, q.d); live = false; if (q.k === 'bee' && --q.hop > 0) { q.was.push(e.id); const f = this.around(q.x, q.y, 130, false).filter(z => !q.was.includes(z.id)); if (f.length) { q.e = f[Math.floor(this.rnd() * f.length)]; live = true; } } } else { q.vx = dx / d; q.vy = dy / d; q.x += dx / d * m; q.y += dy / d * m; } }
        } else if (q.k === 'cow') {
          q.s -= q.v * dt; q.len -= q.v * dt; this.C.paths[q.p].at(Math.max(0, q.s), q); q.vx = -q.dx; q.vy = -q.dy;
          for (const e of this.around(q.x, q.y, u.st.area, false)) if (q.n > 0 && !q.was.has(e.id)) { q.was.add(e.id); q.n--; this.strike(u, e, q.d); } live = q.len > 0 && q.s > 0 && q.n > 0;
        } else { q.s = Math.max(0, q.s - q.v * dt); q.life -= dt; q.tick -= dt; this.C.paths[q.p].at(q.s, q); if (q.tick <= 0) { q.tick += .3; const f = this.around(q.x, q.y, u.st.area, false); for (let i = 0; i < Math.min(f.length, u.st.cap); i++) this.strike(u, f[i], q.d); } live = q.life > 0; }
        if (live) S[n++] = q;
      } S.length = n;
    }
    // 1回の命中。自分と相棒の性質をここで効かせる。伝わった先・巻きこんだ先にも、残りの性質が乗る
    strike(u, e, d, skip = '') {
      if (e.dead) return; const T = CROPS[e.t], pr = u.pr; if (e.under && !pr.shell) return; let peel = 1, coin = 0, big = false; const soft = T.boss ? .35 : 1; if (T.boss && u.st.cap > 1) d *= 1 + .06 * (u.st.cap - 1); // 主には、広く当たる攻撃がまとめて当たる
      if (pr.shell) { peel += P.peel(pr.shell); e.mk = Math.max(e.mk, P.mark(pr.shell) * (T.boss ? .6 : 1)); e.mkT = P.markT; e.arm = Math.max(0, e.arm - e.arm0 * P.strip(pr.shell) * soft); }
      if (pr.crit && this.rnd() < P.crit(pr.crit)) { d *= P.critMul; coin = 1; big = true; peel++; }
      if (!T.thorn) {
        if (pr.slow) { const s = P.slow(pr.slow) * (T.boss ? .5 : 1); if (s >= e.sl) { e.sl = s; } e.slT = P.slowT; }
        if (pr.stun && e.stC <= 0 && this.rnd() < P.stun(pr.stun) * soft) { e.st = P.stunT; e.stC = P.stunCd + P.stunT; this.emit('stun', { x: e.x, y: e.y }); }
        if (pr.knock && e.kb <= 0 && !T.heavy) { e.push = P.knock(pr.knock) * soft; e.kb = P.knockCd; }
      }
      e.hit = 1; const x = e.x, y = e.y;
      if (e.leaf > 0) { const n = Math.min(e.leaf, peel); e.leaf -= n; this.emit('leaf', { x, y, n, t: e.t }); }
      else { let q = d; if (e.arm > 0) { q = Math.max(d * BOUNCE, d - e.arm); if (q < d * .34) this.emit('clink', { x, y }); } e.hp -= q * (1 + e.mk); if (e.hp <= 0) this.reap(u, e, coin); else this.emit('hurt', { x, y, big, t: e.t }); }
      if (T.boss && !e.dead) while (e.hp < e.max * e.drip / 10) { e.drip--; this.emit('drip', { x, y }); this.harvest += 5; this.gold += 6 + this.w; }
      if (pr.chain && !skip.includes('c')) { const f = this.around(x, y, P.chainR, false), n = P.chainN(pr.chain); let i = 0, px = x, py = y; for (const z of f) { if (z === e || z.dead) continue; if (i++ >= n) break; this.emit('arc', { x: px, y: py, x2: z.x, y2: z.y }); px = z.x; py = z.y; this.strike(u, z, d * P.chainD, skip + 'c'); } }
      if (pr.splash && !skip.includes('s')) { const r = P.splashR(pr.splash), f = this.around(x, y, r, false), n = P.splashN(pr.splash); let i = 0; this.emit('splash', { x, y, r }); for (const z of f) { if (z === e || z.dead) continue; if (i++ >= n) break; this.strike(u, z, d * P.splashD, skip + 's'); } }
    }
    reap(u, e, coin) {
      if (e.dead) return; e.dead = true; const T = CROPS[e.t], v = D.val(e.t) * (coin ? 2 : 1); this.gold += v; this.harvest++; this.count[e.t] = (this.count[e.t] || 0) + 1; u.n++; u.bn++; if (u.bt <= 0) u.bt = .45;
      this.emit('reap', { x: e.x, y: e.y, t: e.t, u, coin, boss: T.boss });
      if (T.kids) for (let i = 0; i < T.kids[1]; i++) { const z = this.spawn(T.kids[0], e.p, Math.max(0, e.s - this.rnd() * 26), (this.rnd() - .5) * 50); z.sl = e.sl; z.slT = e.slT; }
    }
    burst(u) { if (u.bn > this.bestBurst) this.bestBurst = u.bn; const m = this.unit(u.mate); if (m && !this.noMix) { const k = D.pairKey(u.k, m.k); if (u.bn > (this.best[k] || 0)) this.best[k] = u.bn; } if (u.bn >= 5) this.emit('burst', { u, m, n: u.bn }); }

    // ---- 中断と再開 ---- 飛んでいる弾だけは捨てる
    save() { const { si, perma, endless, seed, t, gold, door, w, state, rest, q, waveT, tail, units, foes, nid, harvest, count, seen, best, bestBurst, auto } = this; return JSON.parse(JSON.stringify({ v: 1, si, perma, endless, seed, t, gold, door, w, state, rest, q, waveT, tail, units: units.map(({ st, pr, ...u }) => u), foes, nid, harvest, count, seen, best, bestBurst, auto })); }
    static load(o) { const g = new Game(o.si, { perma: o.perma, endless: o.endless, seed: (o.seed * 31 + Math.floor(o.t * 60)) | 0 }); Object.assign(g, o); if (g.w) g.wave = waveOf(g.si, g.w); g.restat(); return g; }
  }
  const Core = { Game, waveOf, COURSE, seeded };
  if (typeof module !== 'undefined') module.exports = Core; else root.Core = Core;
})(this);
