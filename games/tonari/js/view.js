// 畑の描画と演出。ルールは縦長の座標で動き、横長の画面では縦横を入れ替えて描く
(function () {
  const TAU = Math.PI * 2, R = (a = 1, b = 0) => b + Math.random() * (a - b), { CELL, COLS, ROWS, CROPS, UNITS, PROPS } = D, W0 = COLS * CELL, H0 = ROWS * CELL;
  const V = { q: 1, shake: true, wide: false, rate: 0, pick: null, sel: null, drag: null };
  let cv, c, S, g, dpr = 1, k = 1, ox = 0, oy = 0, sw = 0, sh = 0, bg = document.createElement('canvas'), fly = [], dust = [], fx = [], txt = [], conf = [], quake = 0, clock = 0, barnJ = 0, recent = [], lite = false, flare = 0, blast = 0, clinkT = 0, pile = [];
  const X = (x, y) => V.wide ? y : x, Y = (x, y) => V.wide ? x : y;
  const propCol = k => PROPS[UNITS[k].prop].color;

  V.init = el => { cv = el; c = cv.getContext('2d'); S = Art.S; addEventListener('resize', V.size); const back = () => { if (!document.hidden) V.size(); }; document.addEventListener('visibilitychange', back); addEventListener('pageshow', back); cv.addEventListener('contextrestored', back); };
  // 畑を置ける場所は、画面の部品（上の表示・下のならび）を避けて決める
  V.size = () => {
    sw = innerWidth; sh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); if (sw * sh * dpr * dpr > 4.5e6) dpr = Math.sqrt(4.5e6 / (sw * sh)); dpr *= V.q; lite = Math.min(sw, sh) < 600;
    cv.width = Math.round(sw * dpr); cv.height = Math.round(sh * dpr); V.wide = sw > sh; const st = getComputedStyle(document.documentElement), px = n => parseFloat(st.getPropertyValue(n)) || 0;
    const L = 6, T = px('--top') + 4, Rr = px('--right') + 6, B = px('--bottom') + 4, w = V.wide ? H0 + 20 : W0, h = V.wide ? W0 : H0 + 34; k = Math.min((sw - L - Rr) / w, (sh - T - B) / h); ox = L + (sw - L - Rr - w * k) / 2; oy = T + (sh - T - B - h * k) / 2; if (g) ground();
  };
  V.cell = (px, py) => { let x = (px - ox) / k, y = (py - oy) / k; if (V.wide) [x, y] = [y, x]; return [Math.floor(x / CELL), Math.floor(y / CELL), x, y]; };
  V.screen = (x, y) => [ox + X(x, y) * k, oy + Y(x, y) * k];
  V.begin = game => { g = game; fly = []; dust = []; fx = []; txt = []; conf = []; recent = []; quake = flare = barnJ = V.rate = 0; pile = []; const r = Art.rnd(91), ids = Object.keys(g.S.intro); for (let i = 0; i < 90; i++) { const a = r() * TAU, q = 30 + Math.sqrt(i) * 9; pile.push({ x: Math.cos(a) * q, y: Math.sin(a) * q * .55, t: ids[Math.floor(r() * ids.length)], a: r() * 1.2 - .6 }); } pile.sort((a, b) => a.y - b.y); V.size(); };
  V.end = () => { g = null; };

  function ground() {
    const L = Art.LAND[g.si], r = Art.rnd(77 + g.si * 13); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.lineJoin = b.lineCap = 'round';
    const G = b.createLinearGradient(0, 0, 0, bg.height); G.addColorStop(0, L.grass[0]); G.addColorStop(1, L.grass[1]); b.fillStyle = G; b.fillRect(0, 0, bg.width, bg.height); b.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
    const x0 = -ox / k, x1 = (sw - ox) / k, y0 = -oy / k, y1 = (sh - oy) / k;
    for (let n = 0; n < 420; n++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (n % 4) { b.globalAlpha = .55; Art.ln(b, `M${x} ${y} q-2 -7 -5 -10 M${x} ${y} q0 -9 1 -13 M${x} ${y} q3 -7 6 -9`, L.grass[1], 2.6); } else { b.globalAlpha = .9; b.fillStyle = L.flower[n % 3]; for (let a = 0; a < 5; a++) b.fill(Art.EL(x + Math.cos(a * TAU / 5) * 4, y + Math.sin(a * TAU / 5) * 4, 3)); b.fillStyle = '#f7b52b'; b.fill(Art.EL(x, y, 2.4)); } } b.globalAlpha = 1;
    // 置けるマス
    for (const [cc, rr] of g.C.free) { const x = X(cc, rr) * CELL, y = Y(cc, rr) * CELL; b.fillStyle = (cc + rr) % 2 ? 'rgba(255,255,255,.17)' : 'rgba(255,255,255,.27)'; b.beginPath(); b.roundRect(x + 4, y + 4, CELL - 8, CELL - 8, 14); b.fill(); }
    // 道
    const line = p => { const q = new Path2D(); p.forEach(([a, d], i) => { const x = (X(a, d) + .5) * CELL, y = (Y(a, d) + .5) * CELL; i ? q.lineTo(x, y) : q.moveTo(x, y); }); return q; }, ps = g.S.paths.map(p => { const q = p.map(z => z.slice()), [a, d] = q[0]; q[0] = [a, d - 14]; return line(q); });
    for (const [col, w] of [['rgba(60,40,20,.18)', 82], [Art.LINE, 74], [L.soil[1], 67], [L.soil[0], 56]]) for (const p of ps) { b.save(); if (w === 82) b.translate(3, 7); b.strokeStyle = col; b.lineWidth = w; b.stroke(p); b.restore(); }
    b.setLineDash([3, 26]); for (const p of ps) { b.strokeStyle = 'rgba(255,235,200,.3)'; b.lineWidth = 7; b.stroke(p); } b.setLineDash([]);
    const barn = g.S.paths[0].at(-1), near = g.S.block.filter(z => Math.abs(z[0] - barn[0]) <= 1 && Math.abs(z[1] - barn[1]) <= 1);
    for (const z of g.S.block) if (!near.includes(z)) b.drawImage(S['bush' + g.si], X(...z) * CELL - 4, Y(...z) * CELL - 8, 88, 88);
    // まわりの木
    for (let n = 0; n < 26; n++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); const w = V.wide ? H0 : W0, h = V.wide ? W0 : H0; if (x > -46 && x < w + 46 && y > -20 && y < h + 90) continue; Art.tree(b, x, y, .7 + r() * .4, L.tree, g.si); }
  }

  const boom = n => { if (V.shake) quake = Math.min(13, quake + n); }, room = n => dust.length < (lite ? 260 : 560) * n;
  const toss = (n, x, y, sp, im, s, up = 0) => { for (let i = 0; i < n && room(1); i++) { const a = R(TAU), v = R(sp, sp * .3); dust.push({ im, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, t: 0, life: R(.6, .3), s: R(s, s * .5) }); } };
  const say = (s, o) => { txt.push({ s, t: 0, life: 1, size: 30, col: '#fff', ...o }); if (txt.length > 26) txt.shift(); }; V.say = say;
  const count = q => { let n = 0; for (const e of fx) if (e.k === q) n++; return n; };
  const mate = u => u.mate && !g.noMix ? g.unit(u.mate) : null, tint = u => { const m = mate(u); return m ? propCol(m.k) : null; };
  // 相棒の性質がのった攻撃だと分かる、色のついたはじけ方
  function mark(u, x, y) { const m = mate(u); if (!m) return; if (count('ring') < (lite ? 10 : 22)) fx.push({ k: 'ring', x, y, col: propCol(m.k), t: 0, life: .34, r: 26 + 4 * u.b }); if (room(.7)) toss(2, x, y, 130, S['g_' + m.k], 26); }
  const EV = {
    reap(e) {
      const now = clock, x = X(e.x, e.y), y = Y(e.x, e.y), hot = Math.min(1, V.rate / 50 + blast * .45); recent.push(now); mark(e.u, x, y);
      if (fly.length < (lite ? 220 : 480)) { const a = R(TAU), sp = R(240, 80) * (1 + 1.7 * hot); const big = Math.random() < .01 + .13 * hot * hot; fly.push({ im: S['j_' + e.t] || S['boss' + g.si + 'happy'], x, y, vx: Math.cos(a) * sp * (big ? 2.4 : 1), vy: Math.sin(a) * sp * .6 - R(420, 200) * (1 + .5 * hot), r: R(1, -1), vr: R(8, -8), t: 0, hold: big ? .85 : R(.5, .28) * (1 + .5 * hot), sz: (CROPS[e.t].r || 18) * 2.5, big: big ? R(5.5, 3) : R(1.5, 1.15) * (1 + .5 * hot) }); }
      if (room(.8)) toss(fly.length > 200 ? 1 : 3, x, y, 170, S['d_' + e.t], 20, 40); if (e.coin && V.rate < 20 && txt.length < 5) say('大あたり', { x, y: y - 26, size: 22, col: '#ffe45c', life: .6 });
      Snd.play('reap', Math.min(160, V.rate * 4)); if (e.boss) { boom(13); flare = 1; Snd.play('win'); for (let i = 0; i < (lite ? 120 : 300); i++) { const a = R(TAU), s = R(900, 100), ids = Object.keys(g.S.intro), t = ids[Math.floor(R(ids.length))]; fly.push({ im: S['j_' + t], x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 200, r: R(6), vr: R(9, -9), t: 0, hold: R(1.5, .6), sz: 46, big: R(4, 1) }); } party(140); }
    },
    leaf(e) { const x = X(e.x, e.y), y = Y(e.x, e.y); for (let i = 0; i < Math.min(3, e.n) && room(.8); i++) dust.push({ im: S.leafS, x, y, vx: R(150, -150), vy: -R(200, 60), t: 0, life: .7, s: 24, g: 460, vr: R(9, -9), r: R(6) }); Snd.play('leaf'); },
    hurt(e) { if (room(.5)) toss(1, X(e.x, e.y), Y(e.x, e.y), 90, S['d_' + e.t], 14); }, clink(e) { const x = X(e.x, e.y), y = Y(e.x, e.y); if (room(.6)) for (let i = 0; i < 2; i++) dust.push({ im: S.spark, x, y: y - 8, vx: R(150, -150), vy: -R(160, 40), t: 0, life: .25, s: 13 }); if (clock - clinkT > .9) { clinkT = clock; say('カン！', { x, y: y - 22, size: 20, col: '#dfe6ee', life: .5 }); } Snd.play('clink'); },
    drip(e) { const ids = Object.keys(g.S.intro), x = X(e.x, e.y), y = Y(e.x, e.y); for (let i = 0; i < 5; i++) { const t = ids[Math.floor(R(ids.length))]; fly.push({ im: S['j_' + t], x, y, vx: R(300, -300), vy: -R(500, 200), r: 0, vr: R(8, -8), t: 0, hold: R(.8, .4), sz: 46, big: R(2, 1.2) }); recent.push(clock); } Snd.play('boom'); boom(5); },
    fire(e) { const m = mate(e.u); Snd.play({ hen: 'egg', farmer: 'swing', bee: 'egg', windy: 'wind', mole: 'tick', cow: 'thud', cloud: 'bolt', scare: 'ray' }[e.u.k]); if (m) { Snd.play('mix_' + UNITS[m.k].prop); e.u.glow = .3; m.glow = Math.max(m.glow || 0, .18); } if (e.u.k === 'farmer') fx.push({ k: 'sweep', u: e.u, x: e.u.x, y: e.u.y, r: e.u.st.range, a: Math.atan2(Y(e.x, e.y) - Y(e.u.x, e.u.y), X(e.x, e.y) - X(e.u.x, e.u.y)), full: e.u.a >= 2, col: tint(e.u), t: 0, life: .22 }); },
    bolt(e) { if (count('bolt') < 14) fx.push({ k: 'bolt', x: X(e.x, e.y), y: Y(e.x, e.y), x0: X(e.u.x, e.u.y), y0: Y(e.u.x, e.u.y) - 20, col: tint(e.u), t: 0, life: .2, seed: R(99), w: (e.u.k === 'cloud' ? 9 : 4) + 2 * e.u.b }); boom(.5); mark(e.u, X(e.x, e.y), Y(e.x, e.y)); },
    arc(e) { if (count('bolt') < (lite ? 12 : 26)) fx.push({ k: 'bolt', x: X(e.x2, e.y2), y: Y(e.x2, e.y2), x0: X(e.x, e.y), y0: Y(e.x, e.y), col: '#9db4ff', t: 0, life: .16, seed: R(99), w: 3 }); },
    splash(e) { if (count('swirl') < (lite ? 7 : 16)) fx.push({ k: 'swirl', x: X(e.x, e.y), y: Y(e.x, e.y), r: e.r, t: 0, life: .3, a: R(6) }); }, stun(e) { if (count('star') < 14) fx.push({ k: 'star', x: X(e.x, e.y), y: Y(e.x, e.y) - 24, t: 0, life: .8 }); },
    ray(e) { const cx = Math.cos(e.a) * e.len, cy = Math.sin(e.a) * e.len; fx.push({ k: 'ray', x: X(e.u.x, e.u.y), y: Y(e.u.x, e.u.y), x2: X(e.u.x + cx, e.u.y + cy), y2: Y(e.u.x + cx, e.u.y + cy), w: e.w, col: tint(e.u), t: 0, life: .22 }); },
    dig(e) { const x = X(e.x, e.y), y = Y(e.x, e.y); if (count('mole') < 9) fx.push({ k: 'mole', x, y, r: e.r, t: 0, life: .5, col: tint(e.u) }); toss(lite ? 5 : 10, x, y, e.r * 4, S.dirt, 22, 160); Snd.play('mole'); mark(e.u, x, y); },
    place(e) { fx.push({ k: 'ring', x: X(e.u.x, e.u.y), y: Y(e.u.x, e.u.y), col: '#ffffff', t: 0, life: .4, r: 60 }); toss(8, X(e.u.x, e.u.y), Y(e.u.x, e.u.y) + 24, 120, S.dirt, 14, 50); Snd.play('place'); e.u.pop = .3; }, move(e) { Snd.play('place'); e.u.pop = .3; }, sell() { Snd.play('gold'); },
    link(e) { const x = (X(e.u.x, e.u.y) + X(e.v.x, e.v.y)) / 2, y = (Y(e.u.x, e.u.y) + Y(e.v.x, e.v.y)) / 2; for (let i = 0; i < 6; i++) dust.push({ im: S.heart, x, y, vx: R(120, -120), vy: -R(180, 60), t: 0, life: .8, s: 26 }); Snd.play('link'); },
    up(e) { e.u.pop = .35; const x = X(e.u.x, e.u.y), y = Y(e.u.x, e.u.y); fx.push({ k: 'ring', x, y, col: '#ffe45c', t: 0, life: .5, r: 80 }); toss(12, x, y, 220, S.gGold, 26, 60); Snd.play('buy', e.u.a + e.u.b); },
    leak(e) { fx.push({ k: 'ring', x: X(e.x, e.y), y: Y(e.x, e.y), col: '#ff5a4a', t: 0, life: .5, r: 90 }); boom(3); barnJ = .4; Snd.play('leak'); say('−' + Math.min(100, e.n), { x: X(e.x, e.y), y: Y(e.x, e.y) - 50, size: 34, col: '#ff8b7a', life: .8 }); },
    burst(e) { const x = X(e.u.x, e.u.y), y0 = Y(e.u.x, e.u.y); let y = y0 - 44; const q = Math.min(1, e.n / 60); if (e.m) { e.u.glow = e.m.glow = .6; } const old = txt.filter(q => q.b), low = old.sort((a, b) => a.b - b.b)[0]; if (e.n >= (V.rate > 60 ? 25 : V.rate > 25 ? 15 : V.rate > 12 ? 10 : 5) && (old.length < 2 || low.b < e.n)) { if (old.length >= 2) txt.splice(txt.indexOf(low), 1); const o = txt.find(q => q.b); if (o && Math.abs(o.y - y) < 80) y = o.y + (y < o.y ? -84 : 84); say((e.n >= 40 ? 'どっさり ' : 'まとめて ') + e.n + '！', { b: e.n, x, y, size: 28 + 34 * q, col: e.m ? '#ffe45c' : '#fff', edge: e.m ? propCol(e.m.k) : null, life: .9 + .5 * q }); Snd.play('burst', e.n); } if (e.n >= 20) { boom(2 + 4 * q); fx.push({ k: 'ring', x, y: y0, col: e.m ? propCol(e.m.k) : '#fff', t: 0, life: .5, r: 150 + 160 * q }); if (e.n >= 40) party(20); } },
    wave() { }, waveend() { }, clear() { party(160); }, over() { }, found() { },
  };
  const party = n => { const w = sw / k, h = sh / k; for (let i = 0; i < n * (lite ? .5 : 1) && conf.length < 300; i++) conf.push({ x: -ox / k + R(w), y: -oy / k - R(h * .4), v: R(420, 200), a: R(TAU), w: R(3, -3), c: ['#ff6b6b', '#ffd43b', '#51cf66', '#4dabf7', '#f783ac', '#fff'][i % 6] }); }; V.party = party;
  V.found = (u, m) => { flare = .8; boom(6); const x = (X(u.x, u.y) + X(m.x, m.y)) / 2, y = (Y(u.x, u.y) + Y(m.x, m.y)) / 2; for (const [q, r] of [[u, 210], [m, 290]]) fx.push({ k: 'ring', x, y, col: propCol(q.k), t: 0, life: .9, r }); toss(26, x, y, 420, S.spark, 34); toss(16, x, y, 320, S['g_' + u.k], 60); toss(16, x, y, 320, S['g_' + m.k], 60); party(40); };

  const img = (im, x, y, w, h = w, a = 0) => { if (a) { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(im, x - w / 2, y - h / 2, w, h); };
  const zig = (x0, y0, x, y, seed, amp) => { const n = 6; c.beginPath(); c.moveTo(x0, y0); for (let i = 1; i < n; i++) { const q = i / n, s = Math.sin(seed * 9.7 + i * 5.3) * amp; c.lineTo(x0 + (x - x0) * q + s, y0 + (y - y0) * q + s * .5 * (i % 2 ? 1 : -1)); } c.lineTo(x, y); };

  function drawUnit(u, ghost) {
    const x = X(u.x, u.y), y = Y(u.x, u.y), T = UNITS[u.k], tier = u.a + u.b, z = 74 * (1 + .045 * tier) * (1 + (u.pop > 0 ? Math.sin(u.pop * 10) * .18 : 0)), hit = u.hitT > 0 ? Math.sin(u.hitT / .22 * Math.PI) : 0, m = !ghost && mate(u);
    c.fillStyle = 'rgba(50,40,20,.22)'; c.beginPath(); c.ellipse(x + 2, y + 30, 32, 10, 0, 0, TAU); c.fill();
    if (tier) { c.lineWidth = 5; for (let i = 0; i < 2; i++) { const n = i ? u.b : u.a; if (!n) continue; c.strokeStyle = Art.LINE; c.fillStyle = i ? '#ffcf3f' : '#7fd15a'; for (let j = 0; j < n; j++) { c.beginPath(); c.arc(x + (i ? 1 : -1) * (8 + j * 9), y + 36 - j * 2, 4.2, 0, TAU); c.lineWidth = 2.4; c.fill(); c.stroke(); } } }
    if (u.glow > 0 && m) { c.globalAlpha = Math.min(1, u.glow * 2.2); img(S['g_' + m.k], x, y, 130); c.globalAlpha = 1; } else if (u.b >= 3 || u.a >= 3) { c.globalAlpha = .3 + .1 * Math.sin(clock * 4); img(S['g_' + u.k], x, y, 122); c.globalAlpha = 1; }
    const bob = u.k === 'bee' || u.k === 'cloud' || u.k === 'windy' ? Math.sin(clock * 3 + u.id) * 4 - 6 : Math.abs(Math.sin(clock * 2.2 + u.id)) * -2;
    c.save(); c.translate(x, y + bob - hit * 7 + (74 - z) * .3); c.scale((V.wide ? 1 : 1) * (u.face < 0 && u.k !== 'scare' ? -1 : 1) * (1 + hit * .1), 1 - hit * .06); c.drawImage(S['u_' + u.k], -z / 2, -z / 2, z, z); c.restore();
    if (tier >= 6) img(S.crown, x, y - z * .52 + bob, 34, 25);
  }
  function rope(u, m) { // つないだ手
    const x1 = X(u.x, u.y), y1 = Y(u.x, u.y) + 12, x2 = X(m.x, m.y), y2 = Y(m.x, m.y) + 12, gl = Math.max(u.glow || 0, m.glow || 0), G = c.createLinearGradient(x1, y1, x2 + .01, y2 + .01); G.addColorStop(.25, propCol(u.k)); G.addColorStop(.75, propCol(m.k)); const q = new Path2D(); q.moveTo(x1, y1); q.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 14, x2, y2);
    c.lineCap = 'round'; c.strokeStyle = Art.LINE; c.lineWidth = 15 + gl * 10; c.stroke(q); c.strokeStyle = G; c.lineWidth = 9 + gl * 10; c.stroke(q);
  }
  function drawFoe(e) {
    const T = CROPS[e.t], x = X(e.x, e.y), y = Y(e.x, e.y); let z = T.r * 2.55;
    if (T.boss) { const q = e.hit > 0 ? 'ouch' : 'smile'; z = 150; c.fillStyle = 'rgba(50,40,20,.25)'; c.beginPath(); c.ellipse(x, y + 52, 54, 16, 0, 0, TAU); c.fill(); img(S['boss' + g.si + q], x, y - 8 + Math.sin(clock * 5) * 4, z, z, Math.sin(clock * 3) * .06); const w = 120; c.fillStyle = Art.LINE; c.beginPath(); c.roundRect(x - w / 2 - 4, y - 96, w + 8, 18, 9); c.fill(); c.fillStyle = '#fff6e6'; c.beginPath(); c.roundRect(x - w / 2, y - 92, w, 10, 5); c.fill(); c.fillStyle = '#ff6b5a'; c.beginPath(); c.roundRect(x - w / 2, y - 92, Math.max(4, w * e.hp / e.max), 10, 5); c.fill(); return; }
    if (e.under) { img(S.mound, x, y + 4 + Math.sin(clock * 16 + e.id) * 1.5, 46, 28); return; }
    if (T.leaf) z *= .74 + .26 * Math.min(1, e.leaf / T.leaf); if (T.grow) z *= 1 + .2 * Math.max(0, e.hp / e.max - 1) * 3;
    if (e.sl > 0) { c.fillStyle = 'rgba(255,176,32,.75)'; c.beginPath(); c.ellipse(x, y + z * .36, z * .5, z * .2, 0, 0, TAU); c.fill(); } else { c.fillStyle = 'rgba(50,30,10,.22)'; c.beginPath(); c.ellipse(x, y + z * .4, z * .36, z * .13, 0, 0, TAU); c.fill(); }
    if (T.dash && e.tm % 3.4 < .55) { c.globalAlpha = .6; img(S.gGold, x, y, z * 2); c.globalAlpha = 1; }
    const a = T.roll || e.t === 'mikan' ? e.s / T.r * .5 : Math.sin(clock * 9 * T.sp + e.id) * .13, b = e.st > 0 ? 0 : Math.abs(Math.sin(clock * 9 * T.sp + e.id)) * 4; img(S[e.t], x, y - b, z, z, a);
    if (T.arm && e.arm > e.arm0 * .35) { c.strokeStyle = 'rgba(70,80,95,.85)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y - b, z * .47, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y - b, z * .43, 3.4, 4.6); c.stroke(); } else if (T.arm) img(S.crack, x, y - b, z * .8, z * .8, a); if (e.mk > 0) { c.strokeStyle = 'rgba(255,240,200,.9)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y - b, z * .5, 0, TAU); c.setLineDash([5, 6]); c.stroke(); c.setLineDash([]); }
  }
  function drawShot(q) {
    if (q.w > 0) return; const x = X(q.x, q.y), y = Y(q.x, q.y), m = mate(q.u), a = Math.atan2(V.wide ? q.vx : q.vy, V.wide ? q.vy : q.vx), z = 1 + .12 * q.u.b;
    if (q.k === 'egg') { if (m) { c.globalAlpha = .7; img(S['g_' + m.k], x, y, 44 * z); c.globalAlpha = 1; } img(m ? S['egg_' + m.k] : S.egg, x, y, 22 * z, 22 * z, clock * 14); }
    else if (q.k === 'bee') { if (m) { c.globalAlpha = .75; img(S['g_' + m.k], x, y, 46 * z); c.globalAlpha = 1; } c.save(); c.translate(x, y + Math.sin(clock * 20 + q.d) * 3); if ((V.wide ? q.vy : q.vx) < 0) c.scale(-1, 1); c.drawImage(S.beeS, -14 * z, -14 * z, 28 * z, 28 * z); c.restore(); }
    else if (q.k === 'cow') { const n = 1 + Math.min(4, q.u.a), w = 62 + 7 * q.u.a; if (m) { c.globalAlpha = .8; img(S['g_' + m.k], x, y, w * 2.4); c.globalAlpha = 1; } for (let i = n - 1; i >= 0; i--) { const bx = x - Math.cos(a) * i * 34 + (i % 2 ? 12 : -8) * (i > 0), by = y - Math.sin(a) * i * 34 - Math.abs(Math.sin(clock * 14 + i)) * 9; c.save(); c.translate(bx, by); if (Math.cos(a) < -.1) c.scale(-1, 1); c.drawImage(S.cowS, -w / 2, -w / 2, w, w); c.restore(); } if (room(.6)) toss(1, x, y + 20, 90, S.dirt, 16, 40); }
    else { const w = q.u.st.area * 2.3, f = Math.min(1, q.life * 3); c.globalAlpha = f * .95; if (m) img(S['g_' + m.k], x, y, w * 1.5); c.save(); c.translate(x + Math.sin(clock * 11) * 5, y - w * .2); c.scale(1 + Math.sin(clock * 22) * .08, 1); c.drawImage(m ? S['wind_' + m.k] : S.wind, -w / 2, -w / 2, w, w); c.restore(); c.globalAlpha = 1; }
  }
  function drawFx(e) {
    const p = e.t / e.life, o = 1 - p; c.lineCap = 'round';
    if (e.k === 'ring') { c.globalAlpha = o; c.strokeStyle = e.col; c.lineWidth = 3 + 8 * o; c.beginPath(); c.arc(e.x, e.y, e.r * (.25 + .75 * Math.sqrt(p)), 0, TAU); c.stroke(); }
    else if (e.k === 'sweep') { const x = X(e.x, e.y), y = Y(e.x, e.y), w = e.full ? TAU * .5 : 1.1, a = e.a + (p - .5) * (e.full ? TAU : 1.2); c.globalAlpha = o; for (const [q, col, l] of [[1, e.col || '#fff', 26], [.96, '#ffffff', 11]]) { c.strokeStyle = col; c.lineWidth = l * o + 3; c.beginPath(); c.arc(x, y, e.r * .82 * q, a - w, a + w * .5); c.stroke(); } }
    else if (e.k === 'bolt') { c.globalAlpha = o; zig(e.x0, e.y0, e.x, e.y, e.seed, 14); c.strokeStyle = e.col || '#ffe14d'; c.lineWidth = e.w * 2.4; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = e.w * .9; c.stroke(); }
    else if (e.k === 'swirl') { c.globalAlpha = o * .85; c.strokeStyle = '#c9f3fa'; c.lineWidth = 7 * o + 2; for (let i = 0; i < 3; i++) { const a = e.a + i * TAU / 3 + p * 5; c.beginPath(); c.arc(e.x, e.y, e.r * (.35 + .6 * p), a, a + 1.3); c.stroke(); } }
    else if (e.k === 'star') { c.globalAlpha = o; for (let i = 0; i < 3; i++) img(S.spark, e.x + Math.cos(e.t * 8 + i * 2.1) * 16, e.y + Math.sin(e.t * 8 + i * 2.1) * 6, 18); }
    else if (e.k === 'ray') { c.globalAlpha = o; for (const [col, w] of [[e.col || '#f0c95a', e.w * 1.7], ['#fffbe0', e.w * .7]]) { c.strokeStyle = col; c.lineWidth = w * (.4 + .6 * o); c.beginPath(); c.moveTo(e.x + (e.x2 - e.x) * p * .5, e.y + (e.y2 - e.y) * p * .5); c.lineTo(e.x2, e.y2); c.stroke(); } }
    else if (e.k === 'mole') { c.globalAlpha = Math.min(1, o * 2) * .5; c.fillStyle = '#6f4327'; c.beginPath(); c.ellipse(e.x, e.y + 8, e.r, e.r * .5, 0, 0, TAU); c.fill(); if (e.col) { c.strokeStyle = e.col; c.lineWidth = 7; c.globalAlpha = o; c.stroke(); } c.globalAlpha = Math.min(1, o * 3); const w = e.r * 1.35; img(S.moleS, e.x, e.y - Math.sin(p * Math.PI) * e.r * .7, w); }
    c.globalAlpha = 1;
  }

  V.frame = (dt, real) => {
    clock += dt; const nz = quake * quake * .06; quake = Math.max(0, quake - real * 18); flare = Math.max(0, flare - real * 1.6); barnJ = Math.max(0, barnJ - real); while (recent.length && recent[0] < clock - 2) recent.shift(); V.rate += (recent.length / 2 - V.rate) * Math.min(1, real * 3);
    c.setTransform(1, 0, 0, 1, 0, 0); if (!g) return; let n0 = 0; for (const e of g.ev) if (e.k === 'reap') n0++; blast = Math.max(n0 / 9, blast * Math.exp(-dt * 7)); for (const e of g.ev) EV[e.k](e); g.ev.length = 0; if (n0 >= 12) boom(2 + n0 / 10);
    c.drawImage(bg, 0, 0); c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (ox + R(nz, -nz)), dpr * (oy + R(nz, -nz)));
    // 選んでいるとき: 置けるマスと届く範囲
    const act = V.pick || V.drag || V.sel; if (act) { const pul = .3 + .14 * Math.sin(performance.now() / 200); c.fillStyle = `rgba(255,248,170,${V.pick || V.drag ? pul + .16 : pul * .6})`; for (const [cc, rr] of g.C.free) if (!g.at(cc, rr)) { c.beginPath(); if (V.pick || V.drag) c.roundRect(X(cc, rr) * CELL + 5, Y(cc, rr) * CELL + 5, 70, 70, 14); else c.arc((X(cc, rr) + .5) * CELL, (Y(cc, rr) + .5) * CELL, 10, 0, TAU); c.fill(); } }
    const range = (x, y, r, mn) => { c.beginPath(); c.arc(X(x, y), Y(x, y), r, 0, TAU); c.fillStyle = 'rgba(255,255,255,.2)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.stroke(); if (mn) { c.beginPath(); c.arc(X(x, y), Y(x, y), mn, 0, TAU); c.fillStyle = 'rgba(200,60,40,.2)'; c.fill(); c.strokeStyle = 'rgba(226,85,63,.9)'; c.stroke(); } }; if (V.sel && !V.drag) range(V.sel.x, V.sel.y, V.sel.st.range, UNITS[V.sel.k].min);
    // 納屋と、収穫の山
    const pt = g.C.paths[0], b = pt.at(pt.L, {}), bx = X(b.x, b.y), by = Y(b.x, b.y), jx = barnJ ? R(6, -6) : 0; c.drawImage(S.barn, bx - 88 + jx, by - 112, 176, 167); const np = Math.min(90, Math.floor(Math.sqrt(g.harvest) * 1.5)); for (let i = 0; i < pile.length; i++) { const q = pile[i]; if (q.i === undefined) q.i = Math.floor(Math.random() * 90); if (q.i < np) img(S['j_' + q.t] || S[q.t], bx + q.x * .82, by + 62 + q.y * .5, 34, 34, q.a); }
    let lord = null; for (const e of g.foes) if (!e.dead && e.s > -10) { if (e.t === 'boss') lord = e; else drawFoe(e); } if (lord) drawFoe(lord); // 主は群れに埋もれないよう最後に描く
    for (const [u, m] of g.pairs()) if (!g.noMix) rope(u, m); const us = g.units.slice().sort((a, z) => Y(a.x, a.y) - Y(z.x, z.y)); for (const u of us) { if (u.glow > 0) u.glow -= dt; if (u.pop > 0) u.pop -= real; if (V.drag && V.drag.u === u) c.globalAlpha = .35; drawUnit(u); c.globalAlpha = 1; }
    for (const q of g.shots) drawShot(q);
    if (V.sel) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.setLineDash([12, 8]); c.lineDashOffset = -performance.now() / 40; c.strokeRect(X(V.sel.x, V.sel.y) - 37, Y(V.sel.x, V.sel.y) - 37, 74, 74); c.setLineDash([]); }
    const hov = V.drag || (V.pick && V.pick.c !== undefined ? V.pick : null); if (hov && g.can(hov.c, hov.r)) { const x = (hov.c + .5) * CELL, y = (hov.r + .5) * CELL, kd = hov.u ? hov.u.k : hov.k; range(x, y, hov.u ? hov.u.st.range : UNITS[kd].range, UNITS[kd].min); c.globalAlpha = .8; img(S['u_' + kd], X(x, y), Y(x, y) - (V.drag ? 12 : 0), 80); c.globalAlpha = 1; }
    let n = 0; for (const e of fx) if ((e.t += dt) < e.life) { drawFx(e); fx[n++] = e; } fx.length = n;
    n = 0; for (const e of dust) if ((e.t += dt) < e.life) { e.vy += (e.g || 260) * dt; e.x += e.vx * dt; e.y += e.vy * dt; c.globalAlpha = 1 - e.t / e.life; if (e.vr) e.r += e.vr * dt; img(e.im, e.x, e.y, e.s, e.s, e.r || 0); dust[n++] = e; } dust.length = n; c.globalAlpha = 1;
    // 収穫した野菜が、はじけて納屋へ飛んでいく
    n = 0; for (const e of fly) { e.t += dt; let z = e.sz; if (e.t < e.hold) { e.vy += 700 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.r += e.vr * dt; z *= 1 + (e.big - 1) * Math.sin(Math.min(1, e.t / e.hold) * Math.PI * .5); e.hx = e.x; e.hy = e.y; } else { const q = (e.t - e.hold) / .42; if (q >= 1) { barnJ = Math.max(barnJ, .05); continue; } const s = q * q; e.x = e.hx + (bx - e.hx) * s; e.y = e.hy + (by - 20 - e.hy) * s - Math.sin(q * Math.PI) * 60; z *= e.big * (1 - q) + .35 * q; e.r += e.vr * dt; } img(e.im, e.x, e.y, z, z, e.r); fly[n++] = e; } fly.length = n;
    n = 0; for (const e of conf) { e.y += e.v * real; e.a += e.w * real * 2; e.x += Math.sin(e.a) * 40 * real; if (e.y < (sh - oy) / k + 20) { c.save(); c.translate(e.x, e.y); c.rotate(e.a); c.fillStyle = e.c; c.fillRect(-8, -5 * Math.abs(Math.cos(e.a)), 16, 10 * Math.abs(Math.cos(e.a)) + 1); c.restore(); conf[n++] = e; } } conf.length = n;
    c.textAlign = 'center'; c.lineJoin = 'round'; n = 0; for (const e of txt) if ((e.t += real) < e.life) { const p = e.t / e.life, s = (e.t < .12 ? .5 + e.t / .12 * .7 : 1.2 - Math.min(.2, (e.t - .12) * 2)) * e.size / Math.max(.62, Math.min(1, k * 1.25)); c.globalAlpha = Math.min(1, (1 - p) * 3); c.font = `400 ${s}px "Mochiy Pop One","Zen Maru Gothic",sans-serif`; const w = c.measureText(e.s).width / 2 + 8, x = Math.max(-ox / k + w, Math.min((sw - ox) / k - w, e.x)), y = Math.max((-oy + 90) / k, e.y - p * 34); if (e.edge) { c.strokeStyle = '#fff'; c.lineWidth = s * .44; c.strokeText(e.s, x, y); } c.strokeStyle = Art.LINE; c.lineWidth = s * .26; c.strokeText(e.s, x, y); c.fillStyle = e.col; c.fillText(e.s, x, y); txt[n++] = e; } txt.length = n; c.globalAlpha = 1;
    if (flare > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(255,252,225,${Math.min(.5, flare * .5)})`; c.fillRect(0, 0, cv.width, cv.height); }
  };
  V.stats = () => ({ fly: fly.length, dust: dust.length, fx: fx.length, k, sw, sh });
  window.V = V;
})();
