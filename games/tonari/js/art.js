// 絵はすべてここで描いて、画像としてためておく。1キャラ=100×100の座標。光は左上から。
// 野菜・動物・農夫・主は、前作「まるごと大収穫」の絵。かかし・ポップコーン・粒・切り身・納屋などは、このゲームで追加
(function () {
  const LINE = '#57382a', TAU = Math.PI * 2;
  const temp = []; // 絵を作るときに使ったcanvas
  function make(w, h, k, fn) { const c = document.createElement('canvas'); temp.push(c); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const x = c.getContext('2d'); x.scale(k, k); x.lineJoin = x.lineCap = 'round'; fn(x); return c; }
  const P = d => (typeof d === 'string' ? new Path2D(d) : d);
  const EL = (x, y, rx, ry = rx, r = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, r, 0, TAU); return p; };
  // 影つきの塗り: まず影色で塗り、少しずらした本体色を重ねる
  function f(c, d, base, shade, o = {}) {
    const p = P(d); c.fillStyle = shade || base; c.fill(p);
    if (shade) { c.save(); c.clip(p); c.translate(o.dx ?? -6, o.dy ?? -6); c.fillStyle = base; c.fill(p); c.restore(); }
    if (o.in) { c.save(); c.clip(p); o.in(c); c.restore(); }
    if (o.line !== 0) { c.strokeStyle = o.stroke || LINE; c.lineWidth = o.line || 3.6; c.stroke(p); }
  }
  const ln = (c, d, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.stroke(P(d)); };
  const shine = (c, x, y, rx, ry, r = -.6, a = .55) => { c.save(); c.globalAlpha *= a; c.fillStyle = '#fff'; c.fill(EL(x, y, rx, ry, r)); c.restore(); };
  function leaf(c, x, y, a, len, w, col = '#6dbb45', sh = '#4b9434') { c.save(); c.translate(x, y); c.rotate(a); f(c, `M0 0 C${-w} ${-len * .35} ${-w * .7} ${-len * .85} 0 ${-len} C${w * .7} ${-len * .85} ${w} ${-len * .35} 0 0Z`, col, sh, { dx: -2, dy: -2, line: 3 }); ln(c, `M0 -4 L0 ${-len * .7}`, sh, 2); c.restore(); }
  const tuft = (c, x, y, len, w, n = 3, sp = .55, col, sh) => { for (const i of [...Array(n).keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2))) leaf(c, x, y, (i - (n - 1) / 2) * sp, len * (1 - .12 * Math.abs(i - (n - 1) / 2)), w, col, sh); };
  const calyx = (c, x, y, r) => { for (let i = 0; i < 5; i++) leaf(c, x, y, i / 5 * TAU + .3, r, r * .32); };
  function star(x, y, R, r, n = 5, a0 = -Math.PI / 2) { const p = new Path2D(); for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r : R, a = a0 + i * Math.PI / n; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); return p; }

  const CROPS = {
    carrot(c) { tuft(c, 50, 38, 34, 8, 5, .42); f(c, 'M50 95 C41 82 27 54 31 42 C35 32 65 32 69 42 C73 54 59 82 50 95Z', '#ff9a3c', '#e8762a'); ln(c, 'M36 52 L47 54 M64 62 L54 63 M42 72 L50 73', '#d2641f', 2.6); shine(c, 40, 46, 5, 9); },
    strawberry(c) { f(c, 'M50 93 C30 82 14 56 25 42 C34 32 66 32 75 42 C86 56 70 82 50 93Z', '#f8495a', '#cf2c45', { in: c => { c.fillStyle = '#ffe08a'; for (const [x, y] of [[34, 54], [50, 52], [66, 55], [42, 66], [58, 66], [50, 79]]) c.fill(EL(x, y, 2.2, 3.4)); } }); calyx(c, 50, 38, 21); shine(c, 31, 50, 4, 8); },
    cabbage(c) { leaf(c, 50, 88, -1.05, 50, 22, '#8fce5d', '#5fa53f'); leaf(c, 50, 88, 1.05, 50, 22, '#8fce5d', '#5fa53f'); f(c, EL(50, 58, 34, 31), '#b7e480', '#86c457', { in: c => { ln(c, 'M50 90 C48 70 50 48 52 30 M50 72 C40 62 30 58 20 58 M50 66 C62 56 70 52 82 52 M51 52 C44 46 38 42 32 40', '#e6f8c4', 3.4); } }); ln(c, 'M22 48 C34 34 62 30 78 46', '#6fae48', 2.6); shine(c, 34, 42, 8, 5, -.6, .45); },
    turnip(c) { tuft(c, 50, 38, 34, 10, 3, .6); f(c, 'M50 95 C48 85 19 78 19 57 C19 40 34 35 50 35 C66 35 81 40 81 57 C81 78 52 85 50 95Z', '#fffaf2', '#e4d4dc', { in: c => { c.globalAlpha = .55; c.fillStyle = '#f3a9c8'; c.fill(EL(50, 32, 40, 14)); } }); shine(c, 32, 52, 5, 8, .4, .9); },
    tomato(c) { f(c, 'M50 37 C64 29 84 38 84 59 C84 80 68 90 50 90 C32 90 16 80 16 59 C16 38 36 29 50 37Z', '#f9513d', '#cf3128'); calyx(c, 50, 38, 20); shine(c, 30, 52, 6, 10); },
    corn(c) { leaf(c, 52, 94, .55, 62, 15); f(c, EL(50, 48, 18, 38), '#ffd84a', '#eeb023', { in: c => { ln(c, Array.from({ length: 9 }, (_, i) => `M28 ${16 + i * 9} Q50 ${22 + i * 9} 72 ${16 + i * 9}`).join('') + 'M42 6 L42 92 M50 6 L50 92 M58 6 L58 92', '#e39f1d', 1.8); } }); leaf(c, 48, 95, -.38, 64, 17, '#86cb50', '#559c39'); shine(c, 44, 28, 3, 9, .1); },
    eggplant(c) { f(c, 'M58 30 C76 38 82 64 70 80 C58 95 32 92 27 76 C23 60 40 54 43 36Z', '#7a4fb5', '#563089'); f(c, 'M38 38 C40 24 60 20 66 34 C62 42 58 38 54 44 C50 38 44 44 38 38Z', '#6dbb45', '#4b9434', { dx: -2, dy: -3 }); ln(c, 'M54 27 C54 20 58 16 62 13', '#4b9434', 6); shine(c, 37, 68, 4, 11, .5); },
    watermelon(c) { f(c, EL(50, 57, 37, 35), '#5fbf4d', '#3d9a3a', { in: c => { ln(c, 'M50 20 L46 34 L53 46 L46 60 L53 74 L48 94 M28 22 L22 36 L30 50 L20 64 L30 78 L26 90 M72 22 L78 36 L70 50 L80 64 L70 78 L74 90', '#24692e', 6); } }); ln(c, 'M50 22 C50 14 58 12 62 15', '#7a9a3a', 5); shine(c, 32, 40, 7, 10, .6, .5); },
    sweetpotato(c) { f(c, 'M12 70 C16 50 42 32 66 33 C82 34 94 44 88 56 C80 74 56 88 32 86 C18 84 10 80 12 70Z', '#c4527a', '#98345c'); ln(c, 'M34 60 L42 57 M58 50 L66 49 M50 72 L58 69 M70 64 L76 60', '#80274b', 2.6); shine(c, 36, 50, 9, 4, -.5, .4); },
    grape(c) { ln(c, 'M50 26 L52 12', '#8a6238', 5); leaf(c, 54, 24, 1.1, 32, 14); for (const [x, y] of [[50, 88], [40, 75], [60, 75], [30, 60], [50, 61], [70, 60], [24, 43], [41, 44], [59, 44], [76, 43], [50, 32], [34, 31], [66, 31]].reverse()) { f(c, EL(x, y, 11.5), '#8d5bd0', '#6538a3', { line: 2.8, dx: -3, dy: -3 }); shine(c, x - 4, y - 4, 2.6, 3.4); } },
    apple(c) { f(c, 'M50 40 C38 29 16 36 16 60 C16 82 36 95 50 88 C64 95 84 82 84 60 C84 36 62 29 50 40Z', '#ee3f3f', '#bd2631'); ln(c, 'M50 40 C49 30 50 24 55 17', '#7a4f2a', 5); leaf(c, 54, 26, 1.15, 28, 11); shine(c, 30, 54, 5, 11, .3); },
    pumpkin(c) { const o = ['#ff9b2f', '#e0741c']; f(c, EL(26, 60, 20, 27), ...o); f(c, EL(74, 60, 20, 27), ...o); f(c, EL(37, 60, 18, 30), ...o); f(c, EL(63, 60, 18, 30), ...o); f(c, EL(50, 60, 15, 31), ...o); f(c, 'M43 32 C44 24 40 18 44 13 L57 13 C56 20 58 26 60 32Z', '#74a03f', '#527c2b', { dx: -3, dy: 0 }); shine(c, 26, 48, 4, 9, .3); },
    daikon(c) { tuft(c, 50, 28, 26, 8, 5, .5); f(c, 'M35 32 C34 25 66 25 65 32 C68 58 62 82 50 98 C38 82 32 58 35 32Z', '#fffdf6', '#dfe3dc', { in: c => { const g = c.createLinearGradient(0, 26, 0, 52); g.addColorStop(0, '#b9dd86'); g.addColorStop(1, '#b9dd8600'); c.fillStyle = g; c.fillRect(20, 20, 60, 40); } }); ln(c, 'M42 62 L48 63 M58 72 L53 73', '#c2c8bd', 2.4); shine(c, 41, 46, 3, 10, 0, .9); },
    mikan(c) { f(c, EL(50, 61, 35, 30), '#ffa62b', '#ea7f17', { in: c => { c.fillStyle = '#e88a1c'; for (const [x, y] of [[40, 74], [52, 80], [64, 72], [70, 60], [58, 66]]) c.fill(EL(x, y, 1.6)); } }); leaf(c, 50, 34, .95, 28, 11); f(c, EL(50, 34, 5, 4), '#6dbb45', null, { line: 2.4 }); shine(c, 31, 51, 6, 9, .7); },
    hakusai(c) { f(c, 'M26 56 C16 34 30 14 50 12 C70 14 84 34 74 56 C74 80 66 94 50 94 C34 94 26 80 26 56Z', '#c5e98c', '#8fcb5c', { in: c => { f(c, 'M38 96 C36 74 42 52 50 40 C58 52 64 74 62 96Z', '#fffef2', '#e6efcf', { line: 0 }); ln(c, 'M42 70 C34 60 30 50 28 38 M58 70 C66 60 70 50 72 38 M50 42 L50 22', '#f2fbdc', 3); } }); ln(c, 'M30 30 C38 22 42 26 50 18 C58 26 62 22 70 30', '#7db94e', 2.8); },
    broccoli(c) { f(c, 'M38 62 L34 92 C42 97 58 97 66 92 L62 62Z', '#bfe08a', '#93c163'); const g = ['#4fa648', '#317b38']; for (const [x, y, r] of [[28, 52, 17], [72, 52, 17], [38, 34, 18], [62, 34, 18], [50, 50, 20]]) f(c, EL(x, y, r), ...g); c.fillStyle = '#7cc76a'; for (const [x, y] of [[24, 46], [36, 26], [46, 42], [58, 27], [70, 46], [52, 52], [40, 52]]) c.fill(EL(x, y, 2.8)); },
    peach(c) { leaf(c, 50, 90, -1.2, 40, 14); leaf(c, 50, 90, 1.2, 40, 14); f(c, 'M50 16 C70 26 86 44 84 62 C82 82 64 92 50 88 C36 92 18 82 16 62 C14 44 30 26 50 16Z', '#ffc2cb', '#f590a6', { in: c => { c.globalAlpha = .5; c.fillStyle = '#ff6f8f'; c.fill(EL(66, 30, 26, 22)); } }); ln(c, 'M50 18 C42 40 42 64 50 86', '#e2738d', 3); shine(c, 30, 52, 5, 11, .3, .75); },
    pineapple(c) { tuft(c, 50, 36, 34, 8, 5, .4, '#5cb05a', '#3b8743'); f(c, EL(50, 64, 26, 31), '#ffc93d', '#e89c1f', { in: c => { ln(c, 'M20 50 L60 100 M28 36 L76 96 M42 32 L82 80 M80 50 L40 100 M72 36 L24 96 M58 32 L18 80', '#c97e16', 2.4); } }); shine(c, 37, 52, 4, 9, .4); },
    melon(c) { ln(c, 'M36 15 L64 15 M50 15 L50 28', '#6f9c45', 6); f(c, EL(50, 59, 36, 34), '#bfe39a', '#8fc46f', { in: c => { ln(c, 'M20 40 C40 48 60 34 84 46 M14 60 C36 54 58 70 88 60 M22 80 C44 72 60 86 80 76 M34 24 C28 46 42 66 34 94 M52 22 C60 44 46 68 56 96 M70 28 C64 50 78 66 70 90', '#f1fae0', 2.8); } }); shine(c, 32, 44, 7, 9, .6, .6); },
    starfruit(c) { const p = star(50, 55, 43, 25); f(c, p, '#ffe45c', '#f5b92e', { line: 4 }); c.save(); c.clip(p); ln(c, 'M50 55 L50 12 M50 55 L91 42 M50 55 L75 90 M50 55 L25 90 M50 55 L9 42', '#fff4a8', 3); c.restore(); shine(c, 42, 36, 4, 8, .2, .8); },
  };
  const COLOR = { carrot: '#ff9a3c', strawberry: '#f8495a', cabbage: '#b7e480', turnip: '#fff3f6', tomato: '#f9513d', corn: '#ffd84a', eggplant: '#8b5fc7', watermelon: '#5fbf4d', sweetpotato: '#c4527a', grape: '#8d5bd0', apple: '#ee3f3f', pumpkin: '#ff9b2f', daikon: '#ffffff', mikan: '#ffa62b', hakusai: '#c5e98c', broccoli: '#4fa648', peach: '#ffb0be', pineapple: '#ffc93d', melon: '#bfe39a', starfruit: '#ffe45c' };

  function face(c, x, y, k = 1, mood = 'smile') {
    c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#3c2318';
    if (mood === 'ouch') { ln(c, 'M-15 -5 L-8 -1 L-15 3 M15 -5 L8 -1 L15 3', '#3c2318', 3); f(c, EL(0, 9, 4, 5), '#8c2f2f', null, { line: 2 }); }
    else if (mood === 'happy') { ln(c, 'M-16 1 Q-12 -5 -8 1 M8 1 Q12 -5 16 1', '#3c2318', 3); f(c, 'M-6 6 Q0 16 6 6Z', '#c23b3b', null, { line: 2.4 }); }
    else { c.fill(EL(-12, 0, 3.6, 4.8)); c.fill(EL(12, 0, 3.6, 4.8)); c.fillStyle = '#fff'; c.fill(EL(-13, -2, 1.3)); c.fill(EL(11, -2, 1.3)); ln(c, 'M-5 6 Q0 11 5 6', '#3c2318', 2.6); }
    c.globalAlpha = .55; c.fillStyle = '#ff7f7f'; c.fill(EL(-20, 7, 4.6, 3)); c.fill(EL(20, 7, 4.6, 3)); c.restore();
  }

  const sickle = c => { ln(c, 'M30 88 L52 46', LINE, 12); ln(c, 'M30 88 L52 46', '#b9793f', 6.5); f(c, 'M46 48 C48 22 70 10 92 26 C74 24 62 34 60 52Z', '#eef4f6', '#b4c4cc', { dx: -2, dy: -4 }); };
  const bolt = (c, x = 0, y = 0, k = 1) => { c.save(); c.translate(x, y); c.scale(k, k); f(c, 'M58 6 L24 56 L46 56 L36 94 L78 40 L54 40 L70 6Z', '#ffe14d', '#f7b52b', { dx: -4, dy: -4 }); c.restore(); };
  const cloud = (c, x = 0, y = 0, k = 1, a = '#ffffff', b = '#c9d8ea') => { c.save(); c.translate(x, y); c.scale(k, k); f(c, 'M24 66 C8 66 6 46 22 44 C20 26 44 20 52 32 C64 22 82 32 78 46 C96 46 94 66 78 66Z', a, b); c.restore(); };
  const coin = (c, x, y, r) => { f(c, EL(x, y, r), '#ffd44a', '#eda52a', { line: r > 14 ? 3.6 : 2.6 }); ln(c, EL(x, y, r * .66), '#d98f1c', r * .1); f(c, `M${x - r * .18} ${y - r * .36} h${r * .36} v${r * .72} h${-r * .36}Z`, '#d98f1c', null, { line: 0 }); };
  const meteor = (c, x = 0, y = 0, k = 1) => { c.save(); c.translate(x, y); c.scale(k, k); f(c, 'M92 6 C70 14 48 26 38 44 L62 66 C76 50 88 28 92 6Z', '#ffb347', '#ff7a3c', { line: 0 }); f(c, 'M84 16 C68 24 54 34 46 48 L58 58 C70 46 80 30 84 16Z', '#ffe58a', null, { line: 0 }); f(c, star(38, 64, 31, 18, 5, -.9), '#ffe45c', '#f5b92e'); face(c, 37, 64, .55); c.restore(); };

  const ACT = {
    hen(c) { f(c, 'M20 42 C4 38 8 62 22 66Z', '#fff', '#d9d3c6'); f(c, 'M18 54 C22 38 44 48 54 38 C56 22 82 22 82 42 C82 72 66 84 46 84 C28 84 16 72 18 54Z', '#fffdf7', '#e3dccd'); f(c, 'M58 26 C54 12 64 12 66 18 C68 8 78 12 75 25Z', '#ee4035', null, { line: 3 }); f(c, 'M81 40 L95 46 L81 51Z', '#ffb02e', null, { line: 3 }); c.fillStyle = '#3c2318'; c.fill(EL(71, 39, 3.4, 4.2)); f(c, 'M34 58 C42 54 56 56 56 64 C50 74 36 72 34 58Z', '#f1ebdd', '#d9d0bd', { line: 2.6 }); ln(c, 'M42 84 L40 95 M56 83 L58 95 M35 95 L43 95 M54 95 L62 95', '#ef9a27', 4); },
    bee(c) { c.globalAlpha = .85; f(c, EL(40, 26, 12, 20, -.5), '#e4f5ff', '#bcdcf0', { line: 3 }); f(c, EL(60, 24, 12, 20, .35), '#e4f5ff', '#bcdcf0', { line: 3 }); c.globalAlpha = 1; f(c, EL(50, 58, 33, 24), '#ffd23f', '#f0a928', { in: c => { ln(c, 'M36 30 Q30 58 36 86 M52 30 Q46 58 52 86', '#4b2f22', 8); } }); c.fillStyle = '#3c2318'; c.fill(EL(70, 53, 3.6, 4.6)); ln(c, 'M70 64 Q74 67 78 63', '#3c2318', 2.6); f(c, 'M18 54 L6 58 L18 63Z', '#4b2f22', null, { line: 2 }); },
    mole(c) { f(c, EL(50, 88, 44, 11), '#8a5a35', '#6b4327'); f(c, 'M20 88 C18 40 34 22 50 22 C66 22 82 40 80 88Z', '#8d7466', '#6b554a'); f(c, EL(50, 58, 17, 12), '#e9cdb8', null, { line: 3 }); f(c, EL(50, 51, 7, 5), '#f2777f', null, { line: 2.6 }); c.fillStyle = '#2f1b13'; c.fill(EL(37, 42, 3)); c.fill(EL(63, 42, 3)); f(c, 'M26 26 C34 8 66 8 74 26 L80 30 L20 30Z', '#ffcc33', '#e8a021', { line: 3.4 }); f(c, EL(50, 20, 6), '#fffbe0', null, { line: 2.6 }); f(c, EL(22, 74, 10, 8, .4), '#f3b7a6', null, { line: 3 }); f(c, EL(78, 74, 10, 8, -.4), '#f3b7a6', null, { line: 3 }); },
    cow(c) { ln(c, 'M12 44 C4 50 6 62 10 66', LINE, 5); for (const x of [22, 34, 56, 67]) f(c, `M${x} 66 h9 v26 h-9Z`, '#fff', '#d9d3cb', { line: 3 }); f(c, 'M12 44 C14 32 60 32 70 38 L72 68 C60 78 22 78 14 70Z', '#fffdf8', '#e0d9d0', { in: c => { c.fillStyle = '#4a3a35'; c.fill(EL(30, 44, 13, 10)); c.fill(EL(54, 64, 10, 8)); } }); f(c, 'M62 26 C62 14 92 14 93 30 C96 46 90 56 78 56 C66 56 60 44 62 26Z', '#fffdf8', '#e0d9d0'); f(c, EL(80, 48, 14, 9), '#f7b6ae', '#e8968f'); c.fillStyle = '#3c2318'; c.fill(EL(72, 32, 3.2, 4.2)); c.fill(EL(87, 32, 3.2, 4.2)); c.fill(EL(76, 48, 1.8)); c.fill(EL(85, 48, 1.8)); f(c, EL(60, 24, 8, 5, .5), '#4a3a35', null, { line: 3 }); ln(c, 'M68 17 L65 8 M86 16 L90 8', '#e9d9b0', 5); },
    tractor(c) { f(c, 'M58 18 L62 18 L62 44 L58 44Z', '#555', null, { line: 3 }); f(c, 'M14 40 L20 16 L48 16 L50 40Z', '#cfeef7', '#a5d3e2'); f(c, 'M12 12 L52 12 L52 19 L12 19Z', '#d8362f', null, { line: 3.4 }); f(c, 'M10 40 L82 40 C90 40 92 46 92 54 L92 66 L10 66Z', '#ee4a3c', '#bf2f2a'); f(c, 'M84 46 h6 v8 h-6Z', '#ffe27a', null, { line: 2.4 }); f(c, EL(30, 70, 23), '#4b4040', '#332a2a'); f(c, EL(30, 70, 10), '#ffcf4a', '#e3a42c', { line: 3 }); f(c, EL(78, 78, 14), '#4b4040', '#332a2a'); f(c, EL(78, 78, 6), '#ffcf4a', null, { line: 2.6 }); },
    windy(c) { for (const [y, w, x] of [[90, 8, 48], [78, 14, 53], [65, 21, 47], [50, 29, 52], [34, 37, 48], [18, 44, 51]]) f(c, EL(x, y, w, 9), '#e6f3f7', '#a9cddd', { line: 3, dy: -4 }); ln(c, 'M20 18 Q50 26 80 16 M24 35 Q50 42 74 33 M32 51 Q52 57 72 49 M36 66 Q48 70 58 65', '#8ab9cc', 2.6); face(c, 50, 34, .55, 'happy'); },
  };
  function farmer(c, st) { // 100×120
    const l = st === 1 ? 5 : st === 2 ? -5 : 0;
    f(c, EL(40, 110 - Math.max(0, l), 9, 6), '#7a4a2c', '#5d351d'); f(c, EL(60, 110 + Math.min(0, l), 9, 6), '#7a4a2c', '#5d351d');
    f(c, `M34 84 L33 ${106 - Math.max(0, l)} L47 ${106 - Math.max(0, l)} L50 92 L53 ${106 + Math.min(0, l)} L67 ${106 + Math.min(0, l)} L66 84Z`, '#4a78c9', '#3659a0');
    f(c, 'M28 70 C28 60 72 60 72 70 L68 92 L32 92Z', '#f2604f', '#cb4338'); f(c, 'M37 74 L63 74 L66 94 L34 94Z', '#5585d8', '#3f69b3'); ln(c, 'M39 74 L36 63 M61 74 L64 63', '#5585d8', 5); c.fillStyle = '#ffd44a'; c.fill(EL(39, 76, 2.6)); c.fill(EL(61, 76, 2.6));
    f(c, EL(50, 44, 25, 22), '#ffdcb8', '#f2b98c'); f(c, 'M25 42 C24 30 36 26 50 27 C64 26 76 30 75 42 C66 34 58 40 50 34 C42 40 34 34 25 42Z', '#6b4327', '#4f2f1a', { line: 3 });
    face(c, 53, 48, .82);
    f(c, 'M8 34 C10 26 28 26 32 24 C34 6 66 6 68 24 C72 26 90 26 92 34 C80 42 20 42 8 34Z', '#ffd977', '#e8b049'); ln(c, 'M32 25 C42 31 58 31 68 25', '#d9463c', 6); ln(c, 'M16 34 Q50 42 84 34 M38 16 Q50 20 62 16', '#d79c3a', 2);
  }
  function boss(i, mood) {
    return make(130, 130, 3, c => {
      c.translate(15, 18);
      if (i === 4) { c.save(); c.translate(50, 60); for (let k = 0; k < 14; k++) { c.rotate(TAU / 14); f(c, 'M-7 -46 L0 -63 L7 -46Z', k % 2 ? '#ffe45c' : '#ffb52e', null, { line: 3 }); } c.restore(); }
      if (i === 3) { c.translate(-22, 0); c.scale(1.44, 1); }
      CROPS[['turnip', 'watermelon', 'pumpkin', 'daikon', 'tomato'][i]](c);
      if (i === 0) { f(c, 'M28 40 L24 16 L38 27 L50 9 L62 27 L76 16 L72 40 C60 34 40 34 28 40Z', '#ffd44a', '#eda52a'); f(c, EL(50, 28, 4), '#ee4035', null, { line: 2.4 }); face(c, 50, 58, 1, mood); }
      if (i === 1) { ln(c, 'M17 72 Q50 88 83 72', LINE, 13); ln(c, 'M17 72 Q50 88 83 72', '#fff', 8); ln(c, 'M30 78 l5 6 M44 81 l5 6 M58 81 l5 6 M70 77 l4 5', '#d8cfc0', 2.6); for (const x of [36, 50, 64]) f(c, `M${x - 5} 85 h10 l-3 6 h5 l-9 10 l1 -7 h-5Z`, '#fff', null, { line: 2.2 }); face(c, 50, 52, 1.05, mood); }
      if (i === 2) face(c, 50, 60, 1.25, mood);
      if (i === 3) { f(c, 'M33 62 Q50 70 67 62 L66 72 Q50 80 34 72Z', '#ee4a3c', '#bf2f2a', { line: 3 }); f(c, 'M58 70 L70 90 L60 94 L52 74Z', '#ee4a3c', '#bf2f2a', { line: 3 }); f(c, 'M36 26 L40 6 L62 6 L64 26 L74 27 L74 33 L26 33 L26 27Z', '#47536e', '#323c53', { line: 3.4 }); face(c, 50, 47, .72, mood); }
      if (i === 4) face(c, 50, 63, 1.2, mood);
    });
  }

  const at = (c, x, y, k, fn, r = 0) => { c.save(); c.translate(x, y); c.scale(k, k); c.rotate(r); fn(c); c.restore(); };
  const burst = (c, col = '#ffe14d', R = 46, r = 28, n = 11) => f(c, star(50, 50, R, r, n), col, null, { line: 3 });
  const LAND = [
    { sky: ['#aee3f5', '#fdeef0'], hill: ['#a9d98a', '#8ccb6c'], grass: ['#9bd66c', '#7fc255'], soil: ['#a8734a', '#8c5b38'], tree: ['#ffc3d6', '#f59bb8'], flower: ['#ff8fae', '#fff2a0', '#ffffff'] },
    { sky: ['#5cc0f2', '#c9f0fa'], hill: ['#6cc05e', '#4ca84d'], grass: ['#74c94e', '#57b03e'], soil: ['#9c663e', '#7f4f2d'], tree: ['#4fae4a', '#33883b'], flower: ['#ffd23f', '#ff9130', '#ffffff'] },
    { sky: ['#f9c58a', '#fdeccb'], hill: ['#dca04f', '#c5823c'], grass: ['#d3bd58', '#b9a043'], soil: ['#8f5b38', '#734529'], tree: ['#f0813a', '#cf5a28'], flower: ['#e2553f', '#ffb52e', '#fff0c0'] },
    { sky: ['#a9c8ea', '#eef5fc'], hill: ['#e6eff8', '#c9d9ea'], grass: ['#f1f6fb', '#d8e4f0'], soil: ['#8a6a58', '#6f5243'], tree: ['#dfeaf5', '#a9c0d8'], flower: ['#ffffff', '#ee4a3c', '#cfe0f2'] },
    { sky: ['#6b7fe0', '#ffd0e4'], hill: ['#ffffff', '#e3dbf7'], grass: ['#c9f0d2', '#a0dcbb'], soil: ['#a97fb0', '#8a6296'], tree: ['#ffe08a', '#f3b95a'], flower: ['#fff4a8', '#ffb8dc', '#ffffff'] },
  ];
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  function tree(c, x, y, k, col, st) { c.save(); c.translate(x, y); c.scale(k, k); f(c, 'M-7 0 L-5 -34 L5 -34 L7 0Z', '#9a6a43', '#74492a'); if (st === 3) { f(c, 'M-34 -26 L0 -66 L34 -26Z', ...col); f(c, 'M-27 -48 L0 -86 L27 -48Z', ...col); f(c, 'M-19 -70 L0 -100 L19 -70Z', '#fff', '#d6e4f2'); } else { f(c, EL(-20, -46, 22), ...col); f(c, EL(20, -46, 22), ...col); f(c, EL(0, -66, 27), ...col); c.fillStyle = '#fff'; c.globalAlpha = .35; c.fill(EL(-9, -76, 8, 5, -.5)); } c.restore(); }
  function house(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); f(c, 'M-70 0 V-58 L0 -104 L70 -58 V0Z', '#e2574a', '#b83c34', { line: 4 }); f(c, 'M-84 -52 L0 -114 L84 -52 L76 -42 L0 -98 L-76 -42Z', '#fff6e6', '#dccbb0', { line: 4 }); f(c, 'M-26 0 V-44 H26 V0Z', '#fff6e6', '#dccbb0', { line: 4 }); ln(c, 'M-26 -44 L26 0 M26 -44 L-26 0 M0 -44 V0', '#b83c34', 4); f(c, EL(0, -70, 11), '#6b4327', null, { line: 4, stroke: '#fff6e6' }); c.restore(); }
  const glow = (col, n = 64) => make(n, n, 1, c => { const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); c.fillStyle = g; c.fillRect(0, 0, n, n); });

  // ---- ここから、このゲームで追加した絵 ----
  ACT.scare = c => {
    ln(c, 'M50 96 V40', LINE, 10); ln(c, 'M50 96 V40', '#b9793f', 5); ln(c, 'M8 58 H92', LINE, 10); ln(c, 'M8 58 H92', '#b9793f', 5);
    for (const [x, d] of [[10, -1], [90, 1]]) for (const k of [-6, 0, 6]) ln(c, `M${x} 58 l${d * 8} ${k}`, '#f0c95a', 4);
    f(c, 'M24 50 L76 50 L80 68 L66 68 L68 90 L32 90 L34 68 L20 68Z', '#4f9fd0', '#357cab', { in: c => ln(c, 'M20 60 H80 M20 74 H80 M42 46 V92 M58 46 V92', '#fff', 1.6) });
    f(c, 'M42 78 h14 v11 h-14Z', '#ffb84d', null, { line: 2.4 }); f(c, EL(50, 34, 20, 18), '#ffe9b8', '#e8c887'); face(c, 50, 36, .78);
    for (const x of [30, 36, 64, 70]) ln(c, `M${x} 46 l${(x - 50) * .16} 9`, '#f0c95a', 4);
    f(c, 'M14 24 C26 20 32 18 36 4 L62 2 C66 16 74 20 88 24 C72 32 28 32 14 24Z', '#e2b04a', '#b98630'); ln(c, 'M33 17 Q50 23 67 16', '#d9463c', 5);
  };
  ACT.farmer = c => { c.save(); c.scale(.86, .82); c.translate(8, 0); farmer(c, 0); c.restore(); };
  ACT.cloud = c => { bolt(c, 32, 50, .42); cloud(c, 0, -4, 1, '#e3e9f7', '#a9b6d8'); face(c, 50, 46, .86); };
  ACT.windy0 = ACT.windy; ACT.windy = c => { ACT.windy0(c); face(c, 50, 38, .8); };
  const small = {
    berry: c => { f(c, EL(50, 50, 34), '#9b6ade', '#7446b0', { line: 7 }); shine(c, 38, 36, 9, 6); face(c, 50, 54, 1.1); },
    popcorn: c => { for (const [x, y, r] of [[34, 40, 20], [66, 38, 20], [30, 64, 18], [70, 64, 18], [50, 72, 18], [50, 50, 24]]) f(c, EL(x, y, r), '#fffbe8', '#f0dfa8', { line: 5 }); c.fillStyle = '#fffbe8'; c.fill(EL(50, 54, 26, 20)); c.fillStyle = '#ffd35a'; c.fill(EL(50, 32, 9, 6)); face(c, 50, 56, 1); },
    slice: c => { f(c, 'M8 34 C20 96 80 96 92 34Z', '#4faf45', '#35833a'); f(c, 'M17 34 C28 82 72 82 83 34Z', '#fff4e0', null, { line: 0 }); f(c, 'M23 34 C32 74 68 74 77 34Z', '#ff5a5a', null, { line: 0 }); c.fillStyle = '#4a2320'; for (const [x, y] of [[32, 40], [68, 40], [38, 60], [62, 60], [50, 66]]) c.fill(EL(x, y, 2.4, 3.6)); face(c, 50, 47, .7); },
  };
  COLOR.berry = '#9b6ade'; COLOR.popcorn = '#fff3c0'; COLOR.slice = '#ff6b6b'; COLOR.boss = '#ffe45c';
  const FACE = { carrot: [50, 52, .72], strawberry: [50, 58, .85], cabbage: [50, 60, .95], turnip: [50, 58, .9], tomato: [50, 62, 1], corn: [50, 52, .66], eggplant: [48, 66, .85], watermelon: [50, 58, 1], sweetpotato: [50, 60, .8], grape: [50, 58, .9], apple: [50, 62, 1], pumpkin: [50, 62, 1], daikon: [50, 50, .7], mikan: [50, 62, .95], hakusai: [50, 50, .85], broccoli: [50, 76, .6], peach: [50, 62, .95], pineapple: [50, 64, .8], melon: [50, 60, 1], starfruit: [50, 58, .85] };
  // 卵: 相棒の性質の色のもようが入る
  const egg = (c, col) => { f(c, 'M50 8 C74 8 88 44 88 62 C88 84 70 94 50 94 C30 94 12 84 12 62 C12 44 26 8 50 8Z', '#fffaf0', '#e9d9c0', { line: 7, in: c => { if (col) { c.fillStyle = col; for (const [x, y, r] of [[30, 40, 11], [66, 34, 9], [50, 62, 13], [24, 72, 9], [76, 68, 11]]) c.fill(EL(x, y, r)); } } }); shine(c, 36, 30, 6, 11, .4, .8); };
  const heart = 'M15 26 C2 17 3 5 10 5 C13 5 15 8 15 10 C15 8 17 5 20 5 C27 5 28 17 15 26Z';
  // 納屋（200×190）。とびらが開いていて、収穫したものが飛びこむ
  const barn = c => { c.translate(100, 176); f(c, 'M-76 0 V-70 L0 -126 L76 -70 V0Z', '#e2574a', '#b83c34', { line: 5, in: c => ln(c, 'M-60 -90 V0 M-44 -100 V0 M44 -100 V0 M60 -90 V0', '#c9463c', 3) }); f(c, 'M-92 -62 L0 -140 L92 -62 L82 -50 L0 -120 L-82 -50Z', '#fff6e6', '#dccbb0', { line: 5 }); f(c, 'M-32 0 V-54 H32 V0Z', '#5b3524', '#432417', { line: 5, stroke: '#fff6e6' }); f(c, 'M-62 0 V-54 H-32 V0Z', '#fff6e6', '#dccbb0', { line: 4 }); f(c, 'M62 0 V-54 H32 V0Z', '#fff6e6', '#dccbb0', { line: 4 }); ln(c, 'M-60 -52 L-34 -2 M-34 -52 L-60 -2 M60 -52 L34 -2 M34 -52 L60 -2', '#b83c34', 4); f(c, EL(0, -86, 13), '#6b4327', null, { line: 5, stroke: '#fff6e6' }); };
  const bush = (c, L) => { f(c, EL(28, 66, 24, 20), ...L.tree); f(c, EL(72, 66, 24, 20), ...L.tree); f(c, EL(50, 52, 30, 26), ...L.tree); shine(c, 40, 38, 8, 5, -.5, .4); };
  const Art = { make, LINE, COLOR, LAND, S: {}, tree, EL, f, ln, star, rnd,
    // canvasのままだと、iPhoneがメモリ整理のときに中身を捨てて絵が消えることがある。PNGの画像に移せば、捨てられても自動で描き直される
    async keep() {
      const S = this.S, old = Object.entries(S).filter(([, v]) => v instanceof HTMLCanvasElement); let n = 0;
      for (const [id, cv] of old) { const im = new Image(); im.src = cv.toDataURL(); try { await im.decode(); if (im.width === cv.width) S[id] = im; } catch (e) { } if (++n % 12 === 0) await new Promise(r => setTimeout(r, 0)); }
      setTimeout(() => { for (const cv of temp) if (!Object.values(S).includes(cv)) cv.width = cv.height = 0; temp.length = 0; }, 4000);
    },
    url: id => { const v = Art.S[id]; return v instanceof HTMLCanvasElement ? v.toDataURL() : v.src; },
    load() {
      const S = this.S, col = Object.fromEntries(D.ORDER.map(k => [k, D.PROPS[D.UNITS[k].prop].color]));
      for (const id in CROPS) { const [x, y, k] = FACE[id]; S[id] = make(100, 100, 1, c => { CROPS[id](c); face(c, x, y, k); }); S['j_' + id] = make(100, 100, 1.6, c => { CROPS[id](c); face(c, x, y, k, 'happy'); }); }
      for (const id in small) { S[id] = make(100, 100, .8, small[id]); S['j_' + id] = S[id]; }
      for (const id in COLOR) S['d_' + id] = glow(COLOR[id], 24);
      for (const k of D.ORDER) { S['u_' + k] = make(100, 100, 2, ACT[k]); S['egg_' + k] = make(100, 100, .5, c => egg(c, col[k])); S['g_' + k] = glow(col[k], 96); S['wind_' + k] = make(100, 100, 1.6, c => { ACT.windy0(c); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .38; c.fillStyle = col[k]; c.fillRect(0, 0, 100, 100); }); }
      S.egg = make(100, 100, .5, c => egg(c)); S.wind = make(100, 100, 1.6, ACT.windy0); S.beeS = make(100, 100, .6, ACT.bee); S.cowS = make(100, 100, 1.4, ACT.cow); S.moleS = make(100, 100, 1.4, ACT.mole);
      S.leafS = make(40, 40, 1.2, c => f(c, 'M20 4 C36 8 38 26 20 37 C2 26 4 8 20 4Z', '#a9dd70', '#7fbf48', { line: 3 }));
      S.dirt = make(24, 24, 1.5, c => f(c, 'M4 14 C3 6 10 2 16 5 C22 8 22 17 16 20 C9 23 5 20 4 14Z', '#a06c44', '#6f4327', { line: 2, dx: -2, dy: -2 }));
      S.mound = make(100, 60, 1, c => { f(c, 'M6 52 C14 14 40 8 52 10 C74 10 90 28 94 52Z', '#a06c44', '#7a4a2c', { line: 5 }); leaf(c, 52, 16, -.5, 22, 8); leaf(c, 52, 16, .6, 24, 8); });
      S.crack = make(100, 100, 1, c => ln(c, 'M50 24 L42 40 L54 52 L44 68 L52 88 M42 40 L26 48 M54 52 L72 58', '#5d351d', 5));
      S.heart = make(30, 30, 2, c => f(c, heart, '#ff7f9f', '#dd4c77', { line: 2.4, dx: -2, dy: -2 }));
      S.crown = make(60, 44, 2, c => f(c, 'M8 38 L4 10 L18 22 L30 4 L42 22 L56 10 L52 38Z', '#ffd44a', '#eda52a', { line: 4 }));
      S.coin = make(100, 100, .8, c => coin(c, 50, 50, 42)); S.seed = make(100, 100, 1, c => { burst(c, '#fff0a8', 48, 38, 14); f(c, 'M50 18 C72 36 74 62 50 84 C26 62 28 36 50 18Z', '#e9a13a', '#b96f1f'); shine(c, 42, 42, 4, 11, .2); });
      S.lock = make(100, 100, .8, c => { ln(c, 'M32 48 V34 A18 18 0 0 1 68 34 V48', LINE, 12); ln(c, 'M32 48 V34 A18 18 0 0 1 68 34 V48', '#cfd5d8', 6); f(c, 'M22 46 H78 V88 H22Z', '#e0b45c', '#b98a35'); });
      S.door = make(100, 100, .9, c => { f(c, 'M14 94 V44 L50 12 L86 44 V94Z', '#e2574a', '#b83c34'); f(c, 'M30 94 V52 H70 V94Z', '#fff6e6', '#dccbb0'); ln(c, 'M32 54 L68 92 M68 54 L32 92', '#b83c34', 5); });
      S.barn = make(200, 190, 2, barn); for (let i = 0; i < 5; i++) { S['bush' + i] = make(100, 100, 1.4, c => bush(c, LAND[i])); for (const m of ['smile', 'ouch', 'happy']) S['boss' + i + m] = boss(i, m); }
      S.gGold = glow('#ffe06a', 96); S.gWhite = glow('#ffffff', 64); S.gFire = glow('#ff9a3c', 128); S.spark = make(40, 40, 1, c => { c.fillStyle = '#fff'; c.fill(star(20, 20, 19, 4, 4)); });
    } };
  window.Art = Art;
})();
