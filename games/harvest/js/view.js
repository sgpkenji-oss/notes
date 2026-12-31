// 畑の描画と演出
(function () {
  const TAU = Math.PI * 2, CART = { x: 1430, y: 118 }, R = (a = 1, b = 0) => b + Math.random() * (a - b);
  const V = { eco: false /* 省電力（スマホ・タブレット）: 1秒30コマ・粒を少し控えめに */, q: 1, shake: true, cv: null, day: null, flying: 0 };
  let view, many0 = 1, W = 1600, H = 900, tall = false, c, Z = 1, vx = 0, vy = 0, k = 1, ox = 0, oy = 0, dpr = 1, bg, day, S, fly, dust, fx, txt, quake, cartJ, pend, gulp, conf, flare = 0, warm, clock, pile, low = 1, soilCv = null, soilN = 0;
  V.init = cv => { V.cv = cv; c = cv.getContext('2d'); S = Art.S; addEventListener('resize', V.size); V.size();
    // 別のアプリから戻ったときなど、画面の中身が失われていても描き直す
    const back = () => { if (!document.hidden) V.size(); }; document.addEventListener('visibilitychange', back); addEventListener('pageshow', back); cv.addEventListener('contextrestored', back); };
  V.size = () => {
    const w = innerWidth, h = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); if (w * h * dpr * dpr > 5e6) dpr = Math.sqrt(5e6 / (w * h)); dpr *= V.q;
    // 縦長のときは、画面の縦横比に合わせて世界の高さを決め、余白を作らない
    const M = day ? day.M : D.M; tall = M === D.SHAPES.tall; W = M.W; H = tall ? Math.max(1300, Math.min(2400, W * h / w)) : M.H; V.lite = Math.min(w, h) < 600; many0 = V.lite ? V.eco ? .4 : .5 : 1; low = V.eco ? .55 : 1; soilN = 0;
    V.cv.width = w * dpr; V.cv.height = h * dpr; k = Math.min(w / W, h / H); ox = (w - W * k) / 2; oy = (h - H * k) / 2; if (day) { frameUp(day); V.land(day.s, day); }
    document.documentElement.style.setProperty('--fit', k);
  };
  V.world = (x, y) => [(x - ox) / k / Z + vx, (y - oy) / k / Z + vy];
  V.land = (i, soil) => { const M = soil.M; view = tall ? { x: vx - 24, y: vy - 24, w: W / Z + 48, h: H / Z + 48 } : { x: 0, y: 0, w: M.W, h: M.H }; bg = Art.land(i, Math.min(2, k * dpr * Z), soil, M.W, M.H, bg, view); V.bgOf = i; }; // 1枚を使い回し、縦長では見える範囲だけ描く
  // 畑が狭いうちは寄って見せ、広がるほどカメラが引いていく
  function frameUp(d) {
    if (!tall) { Z = Math.max(1, Math.min(1.5, W / (d.x1 - d.x0 + 380), H / (d.y1 - d.y0 + 270))); vy = 0; }
    else { const top = (d.boss ? 146 : 112) / k, foot = 44 / k, fh = d.y1 - d.y0 + 165; Z = Math.min(2.1, W / (d.x1 - d.x0 + 64), (H - top - foot) / fh); vy = d.y0 - 135 - (top + (H - top - foot - fh * Z) * .45) / Z; }
    vx = (W - W / Z) / 2;
  }
  V.begin = d => { day = V.day = d; fly = []; dust = []; fx = []; txt = []; conf = []; quake = 0; cartJ = 0; pend = { v: 0, n: 0, x: 0, y: 0, t: 0 }; gulp = { n: 0, t: 0, cool: 0 }; warm = 0; clock = 0; pile = 0; CART.x = d.x1 - 50; CART.y = d.y0 - 82; V.size(); };
  V.drop = () => { day = V.day = null; };
  const boom = n => { if (V.shake) quake = Math.min(16, quake + n); };
  const say = (s, o = {}) => txt.push({ s, x: W / 2, y: 330, t: 0, life: 1.5, size: 74, col: '#fff', big: true, ...o, ...(tall ? { y: H * (.1 + .82 * (o.y || 330) / 900) } : {}) });
  V.say = say;
  V.rebirth = n => { flare = 1.4; txt.length = 0; say(`転生 ${n}回目`, { size: 110, life: 2.6, col: '#ffe45c' }); Snd.play('win'); for (let i = 0; i < 140; i++) conf.push({ x: R(W), y: R(-20, -900), v: R(160, 380), a: R(TAU), w: R(3, -3), c: ['#ffd43b', '#fff3b0', '#ff9ec4', '#9fdcff'][i % 4] }); };

  function reap(e) {
    const g = e.gold, big = e.jumbo; pile++;
    if (fly.length < 650 * many0) { const a = R(TAU), sp = R(90, 260); fly.push({ im: big ? S['j_' + e.c] : S[e.c + (g ? '_g' : '')], x: e.x, y: e.y - 14, vx: Math.cos(a) * sp, vy: -R(230, 480), r: R(1, -1), vr: R(7, -7), t: 0, hold: R(.34, .62), sz: big ? 104 : g ? 50 : 42, g }); }
    const n = big ? 12 : fly.length > 300 ? 1 : 3; if (dust.length < 420 * many0 * low) for (let i = 0; i < n; i++) { const a = R(TAU), sp = R(40, 190); dust.push({ im: S['d_' + e.c], x: e.x, y: e.y - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, t: 0, life: R(.3, .6), s: R(9, 20) }); }
    if (g || e.crit) for (let i = 0; i < 2; i++) if (dust.length < 800 * many0 * low) dust.push({ im: S.spark, x: e.x + R(20, -20), y: e.y + R(20, -30), vx: 0, vy: -30, t: 0, life: .5, s: R(18, 34), sp: 1 });
    if (e.src === 'f' && day.E.team > 1 && Math.random() < .3 && dust.length < 800 * many0) dust.push({ im: S.heart, x: e.x, y: e.y - 20, vx: R(30, -30), vy: -150, t: 0, life: .8, s: 24, sp: 1 });
    if ((e.src === 'w' || e.src === 'z') && day.E.bow > 1 && dust.length < 350 * Math.min(1, many0 * 2)) dust.push({ im: [S.gPink, S.gGold, S.gBlue, S.gViolet][Math.floor(R(4))], x: e.x, y: e.y - 10, vx: R(120, -120), vy: -R(200, 60), t: 0, life: .7, s: 40 });
    pend.v += e.v; pend.n++; pend.x += e.x; pend.y += e.y; gulp.n++;
    if (g) Snd.play('gold'); Snd.play('reap', day.combo); if (big) boom(3);
  }
  const toss = (n, x, y, sp, up, sz, im = S.dirt) => { for (let i = 0; i < n * (V.eco ? .7 : 1) && dust.length < 900 * many0 * low; i++) { const a = R(TAU), v = R(sp, sp * .25); dust.push({ im, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5 - R(up, up * .4), t: 0, life: R(.5, .95), s: R(sz, sz * .45), solid: 1 }); } };
  const many = (k, n, f = () => true) => { let q = 0; for (const e of fx) if (e.k === k && f(e) && ++q >= n) return true; return false; };
  const EV = {
    reap, swing(e) { fx.push({ k: 'arc', ...e, t: 0, life: e.wheel ? .42 : .2 }); if (e.crit && !e.ghost && !many('crit', 2)) { fx.push({ k: 'crit', x: e.x + Math.cos(e.a) * e.r * .6, y: e.y + Math.sin(e.a) * e.r * .6, r: e.r, t: 0, life: .4 }); boom(4); Snd.play('weak'); if (Math.random() < .4) txt.push({ s: '会心！', x: e.x + Math.cos(e.a) * 60, y: e.y - 70, t: 0, life: .6, size: 38, col: '#ff8b5a' }); } if (!e.ghost) Snd.play('swing'); if (e.wheel && !e.ghost) boom(5); },
    pop(e) { if (!many('pop', e.big ? 9 : 16, q => !q.big === !e.big)) fx.push({ k: 'pop', lite: many('pop', 6), ...e, t: 0, life: e.big ? .5 : .32, hue: Math.floor(R(4)) }); if (e.big) { toss(14, e.x, e.y, 330, 200, 34, S.gGold); boom(5); Snd.play('boom'); } Snd.play('pop'); boom(.5); }, bolt(e) { if (e.z && many('bolt', 9, q => q.z)) return; fx.push({ k: 'bolt', ...e, t: 0, life: e.z ? .3 : .26, seed: Math.random() }); Snd.play('bolt'); if (e.sky) boom(1.6); },
    star(e) { fx.push({ k: 'star', ...e, t: 0, dx: R(260, 520) * (Math.random() < .5 ? -1 : 1) }); }, boom(e) { fx.push({ k: 'boom', ...e, t: 0, life: e.big ? .85 : .5 }); if (!many('hole', 6)) fx.push({ k: 'hole', x: e.x, y: e.y, r: e.r, t: 0, life: 1.5 }); Snd.play('boom'); boom(e.big ? 14 : 5); if (e.big) flare = Math.max(flare, .55); toss(e.big ? 34 : 12, e.x, e.y, e.r * 3, 420, e.big ? 40 : 26); toss(e.big ? 26 : 10, e.x, e.y, e.r * 3.4, 200, 52, S.gFire); },
    mole(e) { fx.push({ k: 'mole', ...e, t: 0, life: .85 }); if (!many('hole', 6)) fx.push({ k: 'hole', x: e.x, y: e.y, r: e.r * .7, t: 0, life: 1.1 }); toss(20, e.x, e.y, e.r * 3, 620, 36); Snd.play('mole'); boom(4); },
    honey(e) { if (many('honey', 4)) return; fx.push({ k: 'honey', ...e, t: 0, life: .5 }); toss(8, e.x, e.y, 260, 160, 30, S.gHoney); Snd.play('gold'); boom(1); },
    ship(e) { txt = txt.filter(q => !q.ship); say(`出荷！ 売上+${Math.round(e.p * 100)}%`, { size: 46, y: 215, life: 1.2, col: '#ffe45c', ship: 1 }); Snd.play('buy', e.n % 7); cartJ = 1.4; toss(16, CART.x, CART.y - 20, 260, 320, 34, S.gGold); },
    cows() { Snd.play('cows'); boom(10); say('モーーー！', { size: 70, y: 610, col: '#fff7d6' }); }, flash(e) { fx.push({ k: 'flash', ...e, t: 0, life: .34 }); Snd.play('flash'); boom(5); }, rain() { },
    fever() { say('大豊作タイム！', { col: '#ffe45c', size: 104, life: 1.7 }); Snd.play('fever'); boom(8); Snd.song(day.s, 1.28); for (let i = 0; i < 90; i++) conf.push({ x: R(W), y: R(-20, -500), v: R(180, 420), a: R(TAU), w: R(3, -3), c: ['#ff6b6b', '#ffd43b', '#51cf66', '#4dabf7', '#f783ac', '#fff'][i % 6] }); },
    feverend() { Snd.song(day.s); }, bhit(e) { if (dust.length < 700 * many0) for (let i = 0; i < 2; i++) dust.push({ im: S.gWhite, x: e.x + R(20, -20), y: e.y + R(20, -20), vx: R(160, -160), vy: R(20, -200), t: 0, life: .3, s: R(14, 30) }); Snd.play('thud'); },
    weak(e) { fx.push({ k: 'pop', x: e.x, y: e.y, r: 60, t: 0, life: .28 }); txt.push({ s: 'きいてる！', x: e.x, y: e.y - 30, t: 0, life: .6, size: 30, col: '#ffe45c' }); Snd.play('weak'); boom(1.5); }, weakmove() { },
    drip(e) { const ids = day.S.crops; for (let i = 0; i < 3; i++) if (fly.length < 1100) fly.push({ im: S[ids[Math.floor(R(4))]], x: e.x + R(90, -90), y: e.y - R(100), vx: R(260, -260), vy: -R(300, 560), r: 0, vr: R(8, -8), t: 0, hold: R(.5, .8), sz: 46 }); pend.v += e.v; pend.n++; pend.x += e.x; pend.y += e.y - 90; },
    bossdown(e) { say(day.S.boss + '、収穫！', { col: '#ffe45c', size: 92, life: 3.4 }); Snd.play('win'); Snd.play('boom'); boom(16); fx.push({ k: 'boom', x: e.x, y: e.y, r: 420, t: 0, life: .9 }); fx.push({ k: 'bye', x: e.x, y: e.y, t: 0, life: 2.6 }); const ids = Object.keys(D.CROP_NAME).slice(0, (day.s + 1) * 4); for (let i = 0; i < 420 * many0; i++) { const a = R(TAU), s = R(80, 900); fly.push({ im: S[ids[Math.floor(R(ids.length))] + (Math.random() < .2 ? '_g' : '')], x: e.x + Math.cos(a) * 50, y: e.y + Math.sin(a) * 50, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .7 - 420, r: 0, vr: R(9, -9), t: 0, hold: R(.9, 2.1), sz: R(40, 62) }); } pend.v += e.v; pend.n += 1; pend.x += e.x; pend.y += e.y - 140; },
  };
  V.events = list => { for (const e of list) EV[e.k](e); list.length = 0; };

  const img = (im, x, y, w, h = w * im.height / im.width) => c.drawImage(im, x - w / 2, y - h / 2, w, h);
  function spin(im, x, y, w, r, sx = 1) { const q = k * dpr * Z, co = Math.cos(r) * q, si = Math.sin(r) * q; c.setTransform(co * sx, si * sx, -si, co, V.tx + (x - vx) * q, V.ty + (y - vy) * q); const h = w * im.height / im.width; c.drawImage(im, -w / 2, -h / 2, w, h); }
  function blade(im, x, y, r, a) { const u = r / 100, q = k * dpr * Z, co = Math.cos(a) * q, si = Math.sin(a) * q; c.setTransform(co, si, -si, co, V.tx + (x - vx) * q, V.ty + (y - vy) * q); c.drawImage(im, 2 * u, -85 * u, 98 * u, 170 * u); }
  const base = () => c.setTransform(k * dpr * Z, 0, 0, k * dpr * Z, V.tx - vx * k * dpr * Z, V.ty - vy * k * dpr * Z), flat = () => c.setTransform(k * dpr, 0, 0, k * dpr, V.tx, V.ty);
  const shadow = (x, y, w) => c.drawImage(S.shade, x - w, y - w * .36, w * 2, w * .72);
  function arc(x, y, r, a, half, al, col, thick) { c.globalAlpha = al; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, a - half, a + half); c.arc(x - Math.cos(a) * r * thick, y - Math.sin(a) * r * thick, r * .9, a + half * .92, a - half * .92, true); c.fill(); c.globalAlpha = 1; }
  function zig(x0, y0, x1, y1, r, w) { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 26)); c.lineTo(x0, y0); for (let i = 1; i < n; i++) { const t = i / n; c.lineTo(x0 + (x1 - x0) * t + Math.sin(r * 99 + i * 7.3) * w, y0 + (y1 - y0) * t + Math.cos(r * 57 + i * 5.1) * w); } c.lineTo(x1, y1); }

  // 体力の帯は1列ごとにまとめて描く（1本ずつ描くと、後半は毎コマ200回を超える）
  let bars = [];
  function hpBars() { if (!bars.length) return; c.fillStyle = 'rgba(60,35,20,.65)'; c.beginPath(); for (const p of bars) c.rect(p.x - 14, p.y + 15, 28, 5); c.fill(); c.fillStyle = '#8ee04e'; c.beginPath(); for (const p of bars) c.rect(p.x - 13, p.y + 16, 26 * Math.max(0, p.hp / p.mhp), 3); c.fill(); bars.length = 0; }
  function plant(p, t) {
    const id = day.S.crops[p.k];
    if (p.g < .42) { const s = 26 + 40 * p.g; img(S.sprout, p.x, p.y + 2, s); return; }
    if (p.g < 1) { img(S[(p.gold ? 'pg_' : 'p_') + id], p.x, p.y - 4 + (1 - p.g) * 10, 44 * (.35 + .5 * p.g)); return; }
    let sz = p.jumbo ? 92 : 46, sq = 1; if (day.E.season > 1 && id === day.season) { const w = Math.sin(t * 5 + p.x * .03); sz *= 1.16; c.globalAlpha = .8 + w * .2; img(S.gPink, p.x, p.y + 2, 88); c.globalAlpha = .55 + w * .35; img(S.gWhite, p.x, p.y + 2, 62); c.globalAlpha = 1; } if (day.E.soft < .9) sq = 1 + Math.sin(t * 7 + p.x * .05 + p.y * .04) * .07; if (p.age < .3) sq = 1 + Math.sin(p.age / .3 * Math.PI) * .28; const im = S[(p.jumbo ? 'pj_' : p.gold ? 'pg_' : 'p_') + id], h = sz * 1.16;
    const sway = Math.sin(t * 1.8 + p.x * .02 + p.y * .013) * 1.4 + (p.hurt > 0 ? Math.sin(p.hurt * 90) * 3.4 : 0), w = sz * (2 - sq), hh = h * sq, by = p.y + (p.jumbo ? 24 : 20);
    c.drawImage(im, p.x - w / 2 + sway, by - hh, w, hh);
    if (p.gold && Math.sin(t * 5 + p.x) > .55) img(S.spark, p.x + 12, p.y - 20, 20);
    if (p.hp < p.mhp) bars.push(p);
  }
  // 省電力: 背景と育ち途中の苗をまとめた紙。3コマに1回だけ描き直す
  function soilOf(t) {
    const cv = soilCv || (soilCv = document.createElement('canvas')); if (soilN-- > 0) return cv; soilN = 2;
    if (cv.width !== bg.width || cv.height !== bg.height) { cv.width = bg.width; cv.height = bg.height; }
    const main = c, q = bg.width / view.w; c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); const L = Art.LAND[day.s]; c.fillStyle = L.sky[0]; c.fillRect(0, 0, cv.width, cv.height / 2); c.fillStyle = L.grass[1]; c.fillRect(0, cv.height / 2, cv.width, cv.height / 2); c.drawImage(bg, 0, 0); c.setTransform(q, 0, 0, q, -view.x * q, -view.y * q);
    for (const p of day.plots) if (p.g < 1) plant(p, t); c = main; return cv;
  }
  function me(x, y, a, sw, dir, walk, al, wheel) {
    const hot = day.E.comboCap > 100 ? Math.min(1, day.combo / 1200) : 0, ren = day.G.re ? day.G.re.n : 0; if (ren) { c.globalAlpha = .75 * al; img(S.gGold, x, y - 34, 150 + Math.sin(clock * 4) * 12); }
    if (hot > .08) { for (let i = 0; i < 5; i++) { const q = (clock * 1.8 + i / 5) % 1; c.globalAlpha = (1 - q) * .8 * al; img(S.gFire, x + Math.sin(clock * 9 + i * 2) * 14, y - 10 - q * 110 * (.5 + hot), (60 + 90 * hot) * (1 - q * .5)); } }
    c.globalAlpha = al; shadow(x, y + 4, 25); const f = walk > 0 ? 1 + Math.floor(walk * 9) % 2 : 0, bob = walk > 0 ? Math.abs(Math.sin(walk * 14)) * 5 : Math.sin(clock * 2.4) * 1.2;
    const pr = 1 - sw, sa = wheel ? a + pr * TAU : a - 1.35 + 2.7 * Math.min(1, pr * 1.7), hold = sw > 0 ? sa : a + .6 * dir, hx = x + Math.cos(hold) * 24, hy = y - 30 + Math.sin(hold) * 20, back = Math.sin(hold) < -.2;
    const tool = () => { spin(S.sickle, hx + Math.cos(hold) * 15, hy + Math.sin(hold) * 15, 62, hold + 1.05); base(); };
    if (back) tool(); const im = S['me' + f]; c.save(); c.translate(x, y - bob); c.scale(dir, 1); c.drawImage(im, -38, -84, 76, 91.2); if (ren) c.drawImage(S.crown, -19, -100, 38, 28); c.restore(); if (!back) tool(); c.globalAlpha = 1;
  }

  // 重いときは解像度を自動で下げる
  let slow = 0, seen = 0;
  const watch = dt => { seen++; if (dt > (V.eco ? .045 : .026)) slow++; if (seen >= 120) { if (slow > 70 && V.q > .5) { V.q *= .8; V.size(); } seen = slow = 0; } };
  // 刈る向きと範囲。作物にない水色に、白と濃い縁をつけて、何の上でも見えるようにする
  const SKY = '#12b4ff', DARK = '#2b1a12';
  function guide(m, r, aim) {
    const a = m.a, h = 1.25, x = m.x, y = m.y, dx = Math.cos(a), dy = Math.sin(a), far = Math.hypot(aim.mx - x, aim.my - y), px = 1 / (k * Z); // px: 画面の1ピクセル
    const line = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    c.lineCap = c.lineJoin = 'round'; c.fillStyle = 'rgba(18,180,255,.1)'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, a - h, a + h); c.closePath(); c.fill();
    c.beginPath(); c.arc(x, y, r, a - h, a + h); c.globalAlpha = .55; line(5 * px, DARK); line(2.6 * px, '#fff');
    const s0 = r + 26 * px, s1 = far - 20 * px; if (s1 > s0 + 8 * px) { c.setLineDash([1 * px, 12 * px]); c.beginPath(); c.moveTo(x + dx * s0, y + dy * s0); c.lineTo(x + dx * s1, y + dy * s1); c.globalAlpha = .4; line(5 * px, DARK); line(2.6 * px, '#fff'); c.setLineDash([]); }
    c.save(); c.translate(x + dx * r, y + dy * r); c.rotate(a); c.scale(px * .58, px * .58); c.globalAlpha = .8; c.beginPath(); c.moveTo(32, 0); c.lineTo(-8, -23); c.lineTo(0, 0); c.lineTo(-8, 23); c.closePath(); line(13, DARK); line(7, '#fff'); c.fillStyle = SKY; c.fill(); c.restore(); c.lineCap = 'butt';
  }
  // 畑でのマウスカーソル。OSのカーソルとして出すので、動きは遅れない
  V.cursor = size => { const ring = (w, col) => `<circle cx="32" cy="32" r="19" fill="none" stroke="${col}" stroke-width="${w}"/><path d="M32 6v10M32 48v10M6 32h10M48 32h10" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`; return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" opacity=".78">${ring(9, DARK)}${ring(4.5, '#fff')}<circle cx="32" cy="32" r="6.5" fill="${SKY}" stroke="#fff" stroke-width="2.5"/><circle cx="32" cy="32" r="8.5" fill="none" stroke="${DARK}" stroke-width="2"/></svg>`; };
  V.draw = (dt, aim, t) => {
    watch(dt);
    clock = t; const w = V.cv.width, h = V.cv.height; if (!day) return; quake *= Math.exp(-7 * dt);
    V.tx = ox * dpr + (quake > .3 ? R(quake, -quake) * k * dpr : 0); V.ty = oy * dpr + (quake > .3 ? R(quake, -quake) * k * dpr : 0);
    const L = Art.LAND[day.s]; c.setTransform(1, 0, 0, 1, 0, 0); if (!(tall && V.eco) || ox > .5 || oy > .5) { c.fillStyle = L.sky[0]; c.fillRect(0, 0, w, h / 2); c.fillStyle = L.grass[1]; c.fillRect(0, h / 2, w, h / 2); } // 背景の絵は世界の外（空の上など）が透明なので、下地が要る。省電力のときは soilOf の紙に塗ってある
    if (ox > 1 && !tall) { const e = vx / W * bg.width, hh = bg.height / Z; c.drawImage(bg, e, 0, 4, hh, 0, oy * dpr, ox * dpr + 12, H * k * dpr); c.drawImage(bg, bg.width - e - 5, 0, 4, hh, w - ox * dpr - 12, oy * dpr, ox * dpr + 12, H * k * dpr); }
    base(); if (tall) c.drawImage(V.eco ? soilOf(t) : bg, view.x, view.y, view.w, view.h); else c.drawImage(bg, vx / W * bg.width, 0, bg.width / Z, bg.height / Z, vx, 0, W / Z, H / Z);
    const E = day.E, m = day.me, B = day.boss;
    // 雨の下はしっとり
    for (const r of day.rains) { c.fillStyle = 'rgba(40,70,140,.2)'; c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * .92, 0, 0, TAU); c.fill(); }
    if (E.bow > 1) { const w = 15; c.globalAlpha = Math.min(.85, .5 + E.bow * .07); ['#f2574b', '#ff9f38', '#ffdc48', '#62bd57', '#4a9fe0', '#9b6fe0'].forEach((q, i) => { c.strokeStyle = q; c.lineWidth = w + 1; c.beginPath(); const rr = Math.min(545, W * .47); c.arc(W / 2, rr + 15, rr - i * w, Math.PI * 1.13, Math.PI * 1.87); c.stroke(); }); c.globalAlpha = 1; c.fillStyle = L.grass[0]; }
    if (E.fame) for (let i = 0; i < day.G.bossAt.length; i++) { const x = day.cx - 190 + i * 84, y = day.y0 - 14 - Math.abs(Math.sin(t * 3 + i)) * 9; shadow(x, day.y0 - 14, 26); img(S.gGold, x, y - 36, 118); img(S['boss' + i + 'happy'], x, y - 38, 82); }
    // 荷車
    cartJ *= Math.exp(-9 * dt); { const im = S.cart, s = 1 + cartJ * .07, heap = Math.min(1, pile / (day.plots.length * 5)); shadow(CART.x, CART.y + 64, 84); if (heap > .02) { const ids = day.S.crops, n = Math.ceil(26 * heap); for (let i = 0; i < n; i++) { const row = i < 11 ? 0 : i < 20 ? 1 : 2, q = row ? row === 1 ? i - 11 : i - 20 : i, nn = [11, 9, 6][row]; img(S[ids[(i * 7 + row) % 4]], CART.x + (q - (nn - 1) / 2) * 13.5, CART.y - 12 - row * 14 - cartJ * 5, 32); } } c.drawImage(im, CART.x - 90, CART.y - 48 * s, 180, 130 * s); }
    // 奥から手前へ
    const row = Array.from({ length: day.M.ROWS + 2 }, () => []), put = (y, fn) => row[Math.max(0, Math.min(day.M.ROWS + 1, Math.floor((y - day.M.FY) / D.TILE) + 1))].push(fn);
    for (const q of day.hens) put(q.y, () => { shadow(q.x, q.y + 4, 13); c.save(); c.translate(q.x, q.y - 16 - Math.abs(Math.sin(t * 16 + q.x * .1)) * 4); c.scale(q.dir, 1); if (q.peck > 0) c.rotate(.6); c.drawImage(S.hen, -21, -21, 42, 42); c.restore(); });
    if (day.trac) { const T = day.trac, s = 104 + 10 * E.tractor; put(T.y + 20, () => { shadow(T.x, T.y + 34, s * .46); c.save(); c.translate(T.x, T.y - 14 + Math.sin(t * 34) * 1.6); c.scale(T.dir, 1); c.drawImage(S.tractor, -s / 2, -s / 2, s, s); c.restore(); if (Math.random() < .3 && dust.length < 700 * many0) dust.push({ im: S.gWhite, x: T.x - T.dir * -8, y: T.y - s * .4, vx: -T.dir * 20, vy: -50, t: 0, life: .6, s: 26 }); }); }
    for (const q of day.cows) put(q.y, () => { shadow(q.x, q.y + 12, 34); c.save(); c.translate(q.x, q.y - 24 - Math.abs(Math.sin(t * 15 + q.y)) * 13); c.scale(q.dir, 1); c.rotate(Math.sin(t * 15 + q.y) * .1); if (q.big) { c.drawImage(S.gGold, -150, -150, 300, 300); c.drawImage(S.bull, -105, -125, 210, 210); } else c.drawImage(S.cow, -48, -48, 96, 96); c.restore(); if (q.big) quake = Math.max(quake, V.shake ? 3 : 0); if (dust.length < 700 * many0 && Math.random() < .4) dust.push({ im: S.gWhite, x: q.x - q.dir * 30, y: q.y + 8, vx: -q.dir * 60, vy: -20, t: 0, life: .5, s: q.big ? 90 : 38 }); });
    if (day.comb) put(day.comb.y + 10, () => { const q = day.comb, ww = day.x1 - day.x0 + 60; c.fillStyle = 'rgba(50,30,15,.25)'; c.fillRect(day.x0 - 24, q.y + 20, ww - 12, 12); const hh = 86, im = S.combine, u = im.width / 1000, z = hh / 110, y = q.y - hh * .66 + Math.sin(t * 30) * 1.2, x = day.x0 - 30, gap = (ww - 580 * z) / 2;
      // 車輪と運転席はそのまま、あいだの梁だけ伸ばす
      let dx = x; for (const [a, b, wd] of [[0, 180, 180 * z], [180, 400, gap], [400, 600, 200 * z], [600, 800, gap], [800, 1000, 200 * z]]) { c.drawImage(im, a * u, 0, (b - a) * u, im.height, dx, y, wd + .6, hh); dx += wd; } });
    const wheel = E.wheel && m.n % E.wheelEvery === 0;
    put(m.y, () => me(m.x, m.y, m.a, m.sw, m.dir, m.walk, 1, wheel));
    if (E.clone) { put(m.y, () => me(2 * day.cx - m.x, m.y, Math.PI - m.a, m.sw, -m.dir, m.walk, .62, wheel)); put(2 * day.cy - m.y, () => me(m.x, 2 * day.cy - m.y, -m.a, m.sw, m.dir, m.walk, .62, wheel)); }
    if (B && !B.down) put(B.y + 60, () => { const s = 330, u = B.hurt > 0 ? 1 + Math.sin(B.hurt * 60) * .03 : 1 + Math.sin(t * 2.2) * .012; shadow(B.x, B.y + 92, 128); c.save(); c.translate(B.x, B.y + 110); c.scale(2 - u, u); c.drawImage(S['boss' + day.s + (B.hurt > 0 ? 'ouch' : 'smile')], -s / 2, -s * .93, s, s); c.restore(); });
    for (let j = -1; j <= day.M.ROWS; j++) { if (j >= 0 && j < day.M.ROWS) for (let i = day.c0; i < day.c1; i++) { const p = day.grid[j * day.M.COLS + i]; if (p && (p.g >= 1 || !(tall && V.eco))) plant(p, t); } hpBars(); for (const fn of row[j + 1]) fn(); }
    if (B && !B.down) { const x = B.x + Math.cos(B.a) * B.r, y = B.y + Math.sin(B.a) * B.r * .85; c.globalAlpha = .8; img(S.gGold, x, y, 110 + Math.sin(t * 9) * 16); c.globalAlpha = 1; spin(S.spark, x, y, 58, t * 2); base(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 30 + Math.sin(t * 9) * 4, 0, TAU); c.stroke(); }
    for (const q of day.bees) { shadow(q.x, q.y + 8, 7); const y = q.y - 26 + Math.sin(t * 9 + q.x * .05) * 5; c.save(); c.translate(q.x, y); c.scale(q.dir, 1); c.drawImage(S.bee, -17, -17, 34, 34); c.restore(); if (Math.random() < .12 && dust.length < 600 * many0) dust.push({ im: S.gHoney, x: q.x, y, vx: 0, vy: 0, t: 0, life: .45, s: 18 }); }
    for (const q of day.queens) { shadow(q.x, q.y + 14, 22); const y = q.y - 52 + Math.sin(t * 6 + q.x * .02) * 9; img(S.gHoney, q.x, y, 190); c.save(); c.translate(q.x, y); c.scale(q.dir, 1); c.rotate(Math.sin(t * 20) * .05); c.drawImage(S.queen, -52, -70, 104, 125); c.restore(); if (dust.length < 700 * many0) dust.push({ im: S.gHoney, x: q.x + R(20, -20), y: y + R(20, -20), vx: 0, vy: 40, t: 0, life: .5, s: 30 }); }
    const nb = day.blades.length; for (const b of day.blades) { const al = Math.min(1, b.left / 120) * (nb > 24 ? .5 : nb > 10 ? .7 : 1); for (let i = nb > 24 ? 0 : nb > 10 ? 1 : 2; i >= 0; i--) { c.globalAlpha = [.92, .45, .22][i] * al; blade(i ? S.blade2 : S.blade1, b.x - Math.cos(b.a) * (20 + i * 26), b.y - 8 - Math.sin(b.a) * (20 + i * 26), b.r * (1.45 - i * .15), b.a); } } if (nb) { c.globalAlpha = 1; base(); }
    for (const q of day.winds) { shadow(q.x, q.y + 10, E.windR * .8); const s = E.windR * 2.4; c.globalAlpha = .88; c.save(); c.translate(q.x, q.y + 14); c.rotate(Math.sin(t * 5 + q.x * .01) * .09); c.scale(1 + Math.sin(t * 18) * .05, 1); c.drawImage(S.windy, -s / 2, -s, s, s); c.restore(); c.globalAlpha = 1; for (let i = 0; i < 3; i++) { const a = t * 9 + i * 2.1; img(S[day.S.crops[i]], q.x + Math.cos(a) * E.windR * .8, q.y - 30 - i * 34 + Math.sin(a) * 12, 26); } }
    // 効果
    for (const e of fx) {
      e.t += dt; const u = Math.min(1, e.t / e.life), v = 1 - u;
      if (e.k === 'arc') { if (e.wheel) { c.globalAlpha = v * .9; c.strokeStyle = e.crit ? '#ffd23f' : '#ffffff'; c.lineWidth = 20 * v + 3; c.beginPath(); c.arc(e.x, e.y - 8, e.r * (.7 + .3 * u), 0, TAU); c.stroke(); c.globalAlpha = 1; for (let i = 0; i < 4; i++) arc(e.x, e.y - 8, e.r * (.9 + .1 * u), e.a + u * 9 + i * TAU / 4, .7, v, e.crit ? '#ffd23f' : i % 2 ? '#ffb199' : '#fff', .4); } else arc(e.x, e.y - 8, e.r * (.86 + .16 * u), e.a - .5 + u * .7, 1.2, v * (e.ghost ? .5 : .9), e.crit ? '#ffd23f' : '#ffffff', .34); }
      if (e.k === 'pop') { const col = ['#fff3b0', '#ffb3d1', '#b6f0ff', '#c9ff9e'][e.hue || 0]; if (!e.lite) { c.globalAlpha = v * .7; img(S.gFire, e.x, e.y - 8, e.r * 2.3 * (.5 + u * .6)); } c.globalAlpha = v; c.strokeStyle = col; c.lineWidth = (e.big ? 20 : 9) * v; c.beginPath(); c.arc(e.x, e.y - 8, e.r * (.3 + .75 * u), 0, TAU); c.stroke(); c.lineWidth = 6 * v; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + e.x, q = e.r * (.35 + .8 * u), z = e.r * (.6 + .85 * u); c.moveTo(e.x + Math.cos(a) * q, e.y - 8 + Math.sin(a) * q); c.lineTo(e.x + Math.cos(a) * z, e.y - 8 + Math.sin(a) * z); } c.stroke(); c.globalAlpha = 1; }
      if (e.k === 'crit') { c.globalAlpha = v; c.save(); c.translate(e.x, e.y - 8); c.rotate(u * .5); c.beginPath(); for (let i = 0; i < 20; i++) { const q = e.r * (i % 2 ? .28 : .95) * (.5 + .7 * u), a = i * TAU / 20; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fillStyle = '#ffd23f'; c.fill(); c.strokeStyle = '#ff6b4a'; c.lineWidth = 6; c.stroke(); c.restore(); c.globalAlpha = 1; }
      if (e.k === 'honey') { c.globalAlpha = v; img(S.gHoney, e.x, e.y, e.r * 2.7); c.strokeStyle = '#ffcf3a'; c.lineWidth = 14 * v; for (const z of [.55, 1]) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + z, q = e.r * z * (.4 + .7 * u); c.lineTo(e.x + Math.cos(a) * q, e.y + Math.sin(a) * q); } c.closePath(); c.stroke(); } c.globalAlpha = 1; }
      if (e.k === 'hole') { c.globalAlpha = .42 * Math.min(1, v * 1.6); c.fillStyle = '#3a2015'; c.beginPath(); c.ellipse(e.x, e.y, e.r * .62, e.r * .5, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
      if (e.k === 'boom') { c.globalAlpha = v; if (u < .35) { c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(e.x, e.y, e.r * (.4 + 1.3 * u), 0, TAU); c.fill(); } img(S.gFire, e.x, e.y, e.r * 3.2 * (.6 + u * .5)); img(S.gGold, e.x, e.y, e.r * 1.9 * v); for (const [d, col, w] of e.big ? [[0, '#ffe45c', 30], [.16, '#ff8b3c', 20], [.32, '#fff', 12]] : [[0, '#ffe45c', 18]]) { const q = Math.max(0, u - d) / (1 - d); if (!q) continue; c.strokeStyle = col; c.lineWidth = w * (1 - q); c.beginPath(); c.arc(e.x, e.y, e.r * (.25 + 1.15 * Math.sqrt(q)), 0, TAU); c.stroke(); } if (e.big) { c.fillStyle = '#ffd24a'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + .2, z = e.r * (.5 + 1.1 * Math.sqrt(u)); c.beginPath(); c.moveTo(e.x + Math.cos(a) * z, e.y + Math.sin(a) * z); c.lineTo(e.x + Math.cos(a + .07) * z * .45, e.y + Math.sin(a + .07) * z * .45); c.lineTo(e.x + Math.cos(a - .07) * z * .45, e.y + Math.sin(a - .07) * z * .45); c.fill(); } } c.globalAlpha = 1; }
      if (e.k === 'star') { c.fillStyle = `rgba(255,90,30,${.14 + .26 * u})`; c.beginPath(); c.arc(e.x, e.y, e.r * u, 0, TAU); c.fill(); const q = u * u, m = e.big ? 300 : 130; for (let i = 5; i >= 0; i--) { const z = Math.max(0, q - i * .06), x = e.x + e.dx * (1 - z), y = e.y - 860 * (1 - z); c.globalAlpha = .75 - i * .11; img(S.gFire, x, y, m * (1.5 - i * .14)); } c.globalAlpha = 1; spin(S.meteor, e.x + e.dx * (1 - q), e.y - 860 * (1 - q), m, e.dx > 0 ? 0 : -1.57); base(); }
      if (e.k === 'bolt') { c.globalAlpha = v; c.lineJoin = 'round'; for (const [col, lw] of e.z ? [['#b46bff', 14], ['#fbeaff', 5]] : [['#6fc3ff', 16], ['#fffbd0', 6]]) { c.strokeStyle = col; c.lineWidth = lw * (.4 + v * .6); c.beginPath(); let px = e.x, py = e.y; if (e.sky) { const sy = Math.min(-20, vy); c.moveTo(e.x + 60, sy); zig(e.x + 60, sy, e.x, e.y, e.seed, 22); } else c.moveTo(px, py); for (const [x, y] of e.pts) { zig(px, py, x, y, e.seed + x, 8); px = x; py = y; } c.stroke(); } const gl = e.z ? S.gViolet : S.gBlue; img(gl, e.x, e.y, 190); for (const [x, y] of e.pts) img(gl, x, y, 84); c.globalAlpha = 1; }
      if (e.k === 'flash') { const hh = e.h * 2 * v, x0 = day.x0 - 60, x1 = day.x1 + 60; c.globalAlpha = Math.min(1, v * 1.4); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x0, e.y); c.quadraticCurveTo((x0 + x1) / 2, e.y - hh, x1, e.y); c.quadraticCurveTo((x0 + x1) / 2, e.y + hh, x0, e.y); c.fill(); c.strokeStyle = '#ff8b6b'; c.lineWidth = 5 * v; c.stroke(); c.globalAlpha = 1; }
      if (e.k === 'mole') { const up = Math.sin(Math.min(1, u * 1.25) * Math.PI); c.globalAlpha = v; c.fillStyle = '#8a5a35'; c.beginPath(); c.moveTo(e.x - e.r * .5, e.y + 10); c.quadraticCurveTo(e.x - 14, e.y - 60, e.x - 22, e.y - 190 * up); c.lineTo(e.x + 22, e.y - 190 * up); c.quadraticCurveTo(e.x + 14, e.y - 60, e.x + e.r * .5, e.y + 10); c.fill(); c.strokeStyle = '#e0a565'; c.lineWidth = 18 * v; c.beginPath(); c.ellipse(e.x, e.y, e.r * Math.sqrt(u) * 1.1, e.r * Math.sqrt(u), 0, 0, TAU); c.stroke(); c.globalAlpha = Math.min(1, v * 3); spin(S.mole, e.x, e.y - 40 - 170 * up, 150, Math.sin(u * 7) * .5); base(); c.globalAlpha = 1; }
      if (e.k === 'bye') { const q = Math.max(0, u - .25) / .75, s = 330 * (1 + Math.sin(Math.min(1, u * 4) * Math.PI) * .2) * (1 - q * q); if (s > 4) { spin(S['boss' + day.s + 'happy'], e.x + (CART.x - e.x) * q * q, e.y - 40 - Math.sin(q * Math.PI) * 220 + (CART.y - e.y) * q * q, s, q * 9); base(); } }
    }
    fx = fx.filter(e => e.t < e.life);
    for (const r of day.rains) { const y = Math.max(-10, r.y - r.r - 190); c.strokeStyle = 'rgba(190,225,255,.75)'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 46; i++) { const x = r.x + (((i * 61) % 100) / 50 - 1) * r.r * .92, u = (t * 2.6 + i * .137) % 1, yy = y + 60 + u * (r.y + r.r * .6 - y - 60); c.moveTo(x, yy); c.lineTo(x - 4, yy + 20); } c.stroke(); c.globalAlpha = Math.min(1, r.left) * .8; img(S.cloudy, r.x, y + 20, r.r * 1.3); c.globalAlpha = 1; }
    // 粒と、荷車へ飛ぶ作物
    for (const p of dust) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.sp) p.vy += (p.solid && p.im === S.dirt ? 1300 : 420) * dt; const v = 1 - p.t / p.life; if (v <= 0) continue; const s = p.s * (p.sp ? Math.sin(v * Math.PI) : .4 + v * .6); c.globalAlpha = Math.min(1, v * 1.6); c.drawImage(p.im, p.x - s / 2, p.y - s / 2, s, s); } c.globalAlpha = 1; dust = dust.filter(p => p.t < p.life);
    let got = 0, gone = 0;
    for (const p of fly) {
      p.t += dt; p.r += p.vr * dt;
      if (p.t < (B && !B.down ? p.hold * .5 : p.hold)) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; spin(p.im, p.x, p.y, p.sz * Math.min(1, .6 + p.t * 3), p.r); }
      else { if (!p.go) { p.go = 1; p.t0 = p.t; p.sx = p.x; p.sy = p.y; p.d = R(.42, .6); p.up = R(60, 240); p.tx = CART.x; p.ty = CART.y - 22; if (B && !B.down) { p.b = 1; p.d = R(.2, .32); p.up = R(30, 130); p.tx = B.x + R(70, -70); p.ty = B.y + R(30, -90); } } const u = (p.t - p.t0) / p.d; if (u >= 1) { p.done = 1; if (!p.b) got++; else { gone = 1; if (!B.down && dust.length < 420) { dust.push({ im: S.gWhite, x: p.tx, y: p.ty, vx: 0, vy: 0, t: 0, life: .22, s: 70, sp: 1 }); if (B.hurt <= 0 && Math.random() < .3) B.hurt = .1; } } continue; } const q = u * u * (1.6 - .6 * u); p.x = p.sx + (p.tx - p.sx) * q; p.y = p.sy + (p.ty - p.sy) * q - Math.sin(u * Math.PI) * p.up; spin(p.im, p.x, p.y, p.sz * (1 - .35 * u), p.r); }
    }
    base(); if (got) { cartJ = Math.min(1.4, cartJ + got * .16); } if (got || gone) fly = fly.filter(p => !p.done); V.flying = fly.length;
    // 大豊作
    flat(); warm += ((day.fever > 0 ? 1 : 0) - warm) * Math.min(1, dt * 6);
    if (warm > .02) { c.save(); c.globalAlpha = warm * .13; c.fillStyle = '#ffe45c'; c.translate(W / 2, H * .54); c.rotate(t * .22); c.beginPath(); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.moveTo(0, 0); c.lineTo(1100, -120); c.lineTo(1100, 120); } c.fill(); c.restore(); c.strokeStyle = `rgba(255,214,60,${warm * .85})`; c.lineWidth = 16 + Math.sin(t * 10) * 5; c.strokeRect(6, 6, W - 12, H - 12); }
    for (const p of conf) { p.y += p.v * dt; p.a += p.w * dt; c.save(); c.translate(p.x + Math.sin(p.a) * 14, p.y); c.rotate(p.a); c.fillStyle = p.c; c.fillRect(-8, -5, 16, 10); c.restore(); } if (conf.length) conf = conf.filter(p => p.y < H + 20);
    if (flare > .02) { c.fillStyle = `rgba(255,248,220,${V.shake ? flare * .6 : 0})`; c.fillRect(-ox / k, -oy / k, W + 2 * ox / k, H + 2 * oy / k); flare *= Math.exp(-6 * dt); }
    // 夕暮れ
    const rest = day.len - day.t; if (rest < 8 && !(B && B.down)) { c.fillStyle = `rgba(255,110,40,${.2 * (1 - Math.max(0, rest) / 8)})`; c.fillRect(-ox / k, -oy / k, W + 2 * ox / k, H + 2 * oy / k); }
    // 自分の目印（にぎやかになっても見失わないように）
    base(); if (V.mark && fly.length + fx.length * 5 > 240) me(m.x, m.y, m.a, m.sw, m.dir, m.walk, 1, wheel);
    if (!day.over && aim) guide(m, E.reach, aim); if (!day.over && V.mark) { const y = m.y - 108 + Math.sin(t * 6) * 5; c.fillStyle = '#ffe45c'; c.strokeStyle = '#57382a'; c.lineWidth = 5; c.beginPath(); c.moveTo(m.x - 14, y - 9); c.lineTo(m.x + 14, y - 9); c.lineTo(m.x, y + 11); c.closePath(); c.stroke(); c.fill(); }
    // 数字
    pend.t += dt; if (pend.t > .16 && pend.n) { const lv = Math.min(1, pend.n / 26), nx = pend.x / pend.n + R(20, -20); let ny = pend.y / pend.n - 40; if (Math.abs(nx - m.x) < 150 && Math.abs(ny - m.y + 60) < 110) ny = m.y - 165; /* 自分を隠さない */ txt.push({ s: '+' + V.fmt(pend.v), x: nx, y: ny, t: 0, life: .8, size: 24 + 30 * lv, col: lv > .6 ? '#ffe45c' : '#fff' }); pend = { v: 0, n: 0, x: 0, y: 0, t: 0 }; }
    gulp.t += dt; gulp.cool -= dt; if (gulp.t > .55) { const n = gulp.n, lim = day.plots.length; if (gulp.cool <= 0 && !(B && B.down)) { const lv = n > lim * .62 ? 3 : n > lim * .4 ? 2 : n > Math.max(34, lim * .24) ? 1 : 0; if (lv) { say(['', 'ごっそり！', '大収穫！', '超・大収穫！！'][lv] + ' ' + n + '個', { size: [0, 48, 66, 88][lv], col: ['', '#fff', '#ffe45c', '#ff9ec4'][lv], y: 290, life: 1.1 }); gulp.cool = 2.6; boom(lv * 3); } } gulp.n = 0; gulp.t = 0; }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (txt.length > 40) txt.splice(0, txt.length - 40);
    for (const q of txt) { q.t += dt; const u = q.t / q.life; if (u >= 1) continue; if (q.big) flat(); else base(); const pop = q.big ? (q.t < .14 ? .5 + q.t / .14 * .65 : q.t < .24 ? 1.15 - (q.t - .14) * 1.5 : 1) : Math.min(1, .7 + q.t * 4); c.globalAlpha = Math.min(1, (1 - u) * 3); if (!q.fit) { q.fit = 1; if (tall) { c.font = `${q.size}px "Mochiy Pop One","Zen Maru Gothic",sans-serif`; const ww = c.measureText(q.s).width + q.size * .3; if (q.big) q.fit = Math.min(1, W * .94 / ww); else q.x = Math.max(vx + ww / 2, Math.min(vx + W / Z - ww / 2, q.x)); } }
      c.font = `${q.size * pop * q.fit}px "Mochiy Pop One","Zen Maru Gothic",sans-serif`; const y = q.y - (q.big ? 0 : u * 46); c.strokeStyle = '#57382a'; c.lineWidth = q.size * q.fit * .2; c.strokeText(q.s, q.x, y); c.fillStyle = q.col; c.fillText(q.s, q.x, y); } c.globalAlpha = 1; txt = txt.filter(q => q.t < q.life);
    // 指で歩くときの、うっすらした丸いスティック
    const s = V.stick; if (s) { c.setTransform(dpr, 0, 0, dpr, 0, 0); const ring = (x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); c.lineWidth = 5; c.strokeStyle = 'rgba(43,26,18,.4)'; c.stroke(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke(); }; ring(s.x0, s.y0, 46, 'rgba(255,255,255,.14)'); ring(s.x, s.y, 20, 'rgba(255,255,255,.5)'); }
  };
  V.fmt = n => { n = Math.floor(n); if (n < 1e4) return n.toLocaleString('ja-JP'); const U = ['', '万', '億', '兆', '京', '垓', '秭', '穣', '溝', '澗', '正', '載', '極']; let i = 0; while (n >= 1e4 && i < 12) { n /= 1e4; i++; } return (n >= 1000 ? Math.floor(n).toLocaleString('ja-JP') : String(+(n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)))) + U[i]; };
  window.V = V;
})();
