// 絵はすべてここで描いて、画像としてためておく。1キャラ=100×100の座標。光は左上から。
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
  function combine(c) { // 横長 1000×110 の刈り取り機
    f(c, 'M10 60 H990 V92 H10Z', '#3f9a49', '#2b7337', { line: 5 }); f(c, 'M4 88 H996 V104 H4Z', '#d9dfe2', '#aab6bd', { line: 4 }); let d = ''; for (let x = 14; x < 990; x += 24) d += `M${x} 104 l12 -14 l12 14`; ln(c, d, LINE, 3);
    for (const x of [90, 850]) { f(c, EL(x + 30, 70, 30, 30), '#4b4040', '#332a2a', { line: 4 }); f(c, EL(x + 30, 70, 12, 12), '#ffcf4a', null, { line: 3 }); }
    f(c, 'M420 14 H580 V84 H420Z', '#4fb25a', '#35853f', { line: 5 }); f(c, 'M440 22 H560 V54 H440Z', '#cfeef7', '#a5d3e2', { line: 4 }); c.save(); c.translate(478, 14); c.scale(.42, .42); farmer(c, 0); c.restore(); f(c, 'M410 2 H590 V16 H410Z', '#ffcf4a', '#e3a42c', { line: 4 });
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

  const ring = (c, col, w = 7) => { ln(c, 'M20 40 A34 34 0 0 1 78 34', col, w); ln(c, 'M80 60 A34 34 0 0 1 22 66', col, w); f(c, 'M84 42 L66 36 L82 22Z', col, null, { line: 0 }); f(c, 'M16 58 L34 64 L18 78Z', col, null, { line: 0 }); };
  const at = (c, x, y, k, fn, r = 0) => { c.save(); c.translate(x, y); c.scale(k, k); c.rotate(r); fn(c); c.restore(); };
  const burst = (c, col = '#ffe14d', R = 46, r = 28, n = 11) => f(c, star(50, 50, R, r, n), col, null, { line: 3 });
  const speed = c => ln(c, 'M6 34 H26 M2 50 H20 M8 66 H24', '#7fb7d8', 5);
  const goldOf = (id, k = 1) => make(100, 100, 2 * k, c => {
    CROPS[id](c); const w = 200 * k, src = make(100, 100, 2 * k, CROPS[id]), g = c.createLinearGradient(0, 0, 100, 100); g.addColorStop(0, '#fff3a0'); g.addColorStop(.5, '#ffc928'); g.addColorStop(1, '#e8900a'); c.fillStyle = g;
    c.globalCompositeOperation = 'color'; c.fillRect(0, 0, 100, 100); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .42; c.fillRect(0, 0, 100, 100); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(src, 0, 0, 100, 100);
  });
  const ICON = {
    h1: sickle, h2: c => { at(c, 0, 8, .92, sickle); ln(c, 'M12 34 L34 12 M12 34 V20 M12 34 H26 M34 12 H20 M34 12 V26', '#e2553f', 5); }, h3: c => { speed(c); at(c, 14, 6, .86, sickle); },
    h4: c => { speed(c); f(c, 'M34 14 L62 14 L62 52 C78 54 92 60 90 78 L34 78Z', '#c9763c', '#a0562a'); f(c, 'M32 78 H92 V88 H32Z', '#6b4327', null); f(c, 'M31 12 H65 V24 H31Z', '#f3dcb5', null); },
    h5: c => { f(c, 'M50 6 C58 26 82 36 80 62 C78 84 64 94 50 94 C34 94 20 82 20 62 C20 48 30 42 32 30 C42 34 48 22 50 6Z', '#ff7a35', '#e2452c'); f(c, 'M50 46 C56 56 66 62 64 74 C62 86 56 90 50 90 C42 90 36 84 36 74 C36 64 46 60 50 46Z', '#ffd84a', null, { line: 0 }); },
    h6: c => { for (const [x, a] of [[0, .4], [14, .65], [28, 1]]) { c.globalAlpha = a; f(c, `M${20 + x} 12 C${62 + x} 22 ${62 + x} 78 ${20 + x} 88 C${44 + x} 66 ${44 + x} 34 ${20 + x} 12Z`, '#d3f3f7', '#8fd0df', { line: 3 }); } },
    h7: c => { burst(c, '#ff6b4a'); f(c, star(50, 50, 28, 13), '#ffe45c', '#f5b92e'); }, h8: c => { ring(c, '#e2553f'); at(c, 22, 20, .58, sickle); },
    f1: c => ACT.hen(c), f2: c => { f(c, 'M28 66 C28 50 40 44 50 44 C60 44 72 50 72 66 C74 84 60 84 50 80 C40 84 26 84 28 66Z', '#c98a55', '#9d6438'); for (const [x, y] of [[22, 44], [39, 27], [61, 27], [78, 44]]) f(c, EL(x, y, 9.5, 12), '#c98a55', '#9d6438'); },
    f3: c => { f(c, 'M24 26 L76 26 C86 50 86 76 80 92 L20 92 C14 76 14 50 24 26Z', '#e9c68e', '#c99f62'); f(c, 'M26 26 C30 16 70 16 74 26 C60 32 40 32 26 26Z', '#ffd84a', '#e8a92a'); at(c, 30, 42, .4, CROPS.carrot); },
    f4: c => ACT.tractor(c), f5: c => ACT.bee(c), f6: c => { f(c, 'M50 90 C10 64 6 40 18 26 C30 14 46 20 50 34 C54 20 70 14 82 26 C94 40 90 64 50 90Z', '#ff7f8f', '#dd4c67'); at(c, 28, 28, .44, c => ACT.hen(c)); }, f7: c => ACT.mole(c), f8: c => ACT.cow(c),
    w1: c => bolt(c), w2: c => { f(c, star(50, 50, 47, 32, 12), '#ffb52e', null, { line: 3 }); f(c, EL(50, 50, 28), '#ffe05a', '#ffc02f'); face(c, 50, 50, .8, 'happy'); }, w3: c => { ring(c, '#3f8fd6'); cloud(c, 22, 24, .56); }, w4: c => ACT.windy(c),
    w5: c => { ln(c, 'M28 68 L22 86 M46 68 L40 90 M64 68 L58 86 M80 68 L74 82', '#4aa3df', 6); cloud(c, 0, -4, 1, '#d6e4f2', '#9db6d0'); }, w6: c => { bolt(c, 4, 4, .5); bolt(c, 48, 10, .42); bolt(c, 26, 46, .5); },
    w7: c => { ['#f2574b', '#ff9f38', '#ffdc48', '#62bd57', '#4a9fe0'].forEach((k, i) => ln(c, `M${8 + i * 7} 76 A${42 - i * 7} ${46 - i * 7} 0 0 1 ${92 - i * 7} 76`, k, 7.4)); cloud(c, -4, 46, .5); cloud(c, 54, 46, .5); }, w8: c => meteor(c),
    b1: c => { f(c, 'M8 34 L50 14 L92 34 L92 72 L50 92 L8 72Z', '#a56b40', '#7d4c2b'); ln(c, 'M20 40 L62 22 M32 50 L78 30 M20 60 L80 32 M22 74 L90 44 M40 82 L90 60', '#7d4c2b', 4); f(c, 'M42 38 H58 V48 H68 V62 H58 V72 H42 V62 H32 V48 H42Z', '#8ed05c', '#5fa53f'); },
    b2: c => { f(c, EL(50, 86, 34, 10), '#8a5a35', '#6b4327'); ln(c, 'M50 84 C50 66 50 56 50 44', '#4b9434', 7); leaf(c, 50, 50, -1, 42, 15); leaf(c, 50, 46, .95, 46, 16); }, b3: c => { CROPS.strawberry(c); f(c, star(78, 24, 16, 6, 4), '#fff', null, { line: 2.6 }); f(c, star(20, 28, 10, 4, 4), '#fff', null, { line: 2.2 }); },
    b4: c => { burst(c, '#fff0a8', 48, 38, 14); c.drawImage(goldOf('carrot'), 6, 4, 90, 90); }, b5: c => { CROPS.watermelon(c); face(c, 50, 58, 1); f(c, 'M20 30 C22 10 50 4 60 14 C48 14 40 20 36 30Z', '#ee4035', null, { line: 0 }); }, b6: c => { burst(c, '#ffb52e', 48, 30, 12); at(c, 20, 18, .6, CROPS.tomato); },
    b7: c => { at(c, 8, 4, .5, CROPS.apple); at(c, 44, 0, .5, CROPS.corn); at(c, 28, 14, .5, CROPS.carrot); at(c, 52, 20, .42, CROPS.tomato); f(c, 'M12 52 H88 L78 92 H22Z', '#d79a55', '#b0733a', { in: c => ln(c, 'M8 64 H92 M8 78 H92 M30 50 V94 M50 50 V94 M70 50 V94', '#9c6331', 2.6) }); f(c, 'M8 46 H92 V56 H8Z', '#e5b06c', null); },
    b8: c => { cloud(c, 2, 26, .96, '#fff', '#dfe6ee'); at(c, 22, 4, .56, CROPS.cabbage); }, c1: c => { ln(c, 'M64 64 L86 88', LINE, 16); ln(c, 'M64 64 L86 88', '#b9793f', 9); f(c, EL(42, 42, 32), '#d8f1f8', '#acd9e6'); at(c, 20, 18, .44, CROPS.apple); },
    c2: c => { f(c, EL(50, 52, 40), '#f7a53c', '#d97f22'); f(c, EL(50, 52, 29), '#fffaf0', null, { line: 3 }); ln(c, 'M50 52 V32 M50 52 L64 60', LINE, 5); c.fillStyle = '#e2553f'; c.fill(EL(50, 52, 4)); }, c3: c => { f(c, 'M10 44 L46 10 L88 14 L90 54 L54 90Z', '#ffdd6e', '#eab13c'); f(c, EL(74, 28, 6), '#fff', null, { line: 3 }); ln(c, 'M30 46 L54 68 M44 62 L42 48', '#e2553f', 6); },
    c4: c => { f(c, 'M20 44 H80 V92 H20Z', '#fffaf0', '#ddd2c0'); f(c, 'M20 72 H80 V92 H20Z', '#5c5a66', null, { in: c => ln(c, 'M20 92 L40 72 M36 92 L56 72 M52 92 L72 72 M68 92 L88 72 M20 76 L40 96 M36 72 L56 92 M56 72 L76 92', '#e9e4da', 2.4) }); f(c, 'M8 46 L50 14 L92 46Z', '#5f6e88', '#465269'); coin(c, 50, 58, 13); }, c5: c => { f(c, EL(50, 50, 40), '#ee4a3c', '#c2322b'); c.fillStyle = '#fff'; c.font = '800 48px "Mochiy Pop One","Zen Maru Gothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('旬', 50, 53); },
    c6: c => { for (const [x, y] of [[8, 52], [50, 52], [29, 12]]) f(c, `M${x} ${y} h42 v38 h-42Z`, '#dba463', '#b57c3e', { in: c => ln(c, `M${x} ${y + 13} h42 M${x} ${y + 26} h42`, '#9c6331', 3) }); at(c, 38, 18, .26, CROPS.tomato); at(c, 17, 58, .26, CROPS.carrot); at(c, 59, 58, .26, CROPS.grape); }, c7: c => { f(c, star(50, 62, 46, 32, 14), '#ffb52e', null, { line: 0 }); f(c, EL(50, 62, 26), '#ff7f50', '#ea5a3a'); f(c, 'M4 66 H96 V94 H4Z', '#79c258', '#569c3e'); }, c8: c => { f(c, 'M32 54 L22 94 L42 84 L50 94 L56 56Z', '#4a8fe0', null); f(c, 'M68 54 L78 94 L58 84 L50 94 L44 56Z', '#4a8fe0', null); f(c, star(50, 40, 36, 29, 12), '#ffd44a', '#eda52a'); f(c, star(50, 40, 18, 8), '#fff', null, { line: 2.6 }); },
    H1: c => { c.globalAlpha = .55; at(c, -6, 10, .62, c => farmer(c, 1)); at(c, 44, 10, .62, c => farmer(c, 2)); c.globalAlpha = 1; at(c, 14, 6, .74, c => farmer(c, 0)); }, H2: c => { f(c, 'M2 62 Q50 24 98 34 Q54 44 2 62Z', '#fff', '#a9e4ef'); ln(c, 'M10 78 Q50 50 90 48 M14 40 Q44 18 80 18', '#e2553f', 4); }, F1: c => { c.drawImage(make(200, 110, 1, c => { c.translate(-400, 0); combine(c); }), 0, 22, 100, 55); at(c, 30, 74, .24, CROPS.corn); at(c, 52, 74, .24, CROPS.tomato); }, F2: c => { ln(c, 'M22 6 V94', '#b9793f', 6); f(c, 'M24 8 L74 20 L24 38Z', '#ee4a3c', '#c2322b'); at(c, 32, 34, .62, c => ACT.hen(c)); at(c, 58, 14, .38, c => ACT.bee(c)); },
    W1: c => { bolt(c, 26, 0, .7); bolt(c, -4, 34, .56); bolt(c, 52, 34, .56); }, W2: c => { meteor(c, 30, 0, .62); meteor(c, 0, 28, .54); meteor(c, 40, 42, .52); }, B1: c => { burst(c, '#ff6b4a', 50, 32, 13); burst(c, '#ffd84a', 36, 22, 11); at(c, 28, 26, .44, CROPS.tomato); }, B2: c => { burst(c, '#fff0a8', 50, 40, 16); c.drawImage(goldOf('apple'), 4, 30, 48, 48); c.drawImage(goldOf('pumpkin'), 44, 34, 50, 50); c.drawImage(goldOf('corn'), 28, 6, 46, 46); },
    C1: c => { ln(c, 'M50 4 V16', LINE, 5); f(c, EL(50, 52, 34, 36), '#ff5a42', '#d43a2b', { in: c => ln(c, 'M10 36 H90 M10 48 H90 M10 60 H90 M10 72 H90', '#c33226', 2.4) }); f(c, 'M34 12 H66 V22 H34Z', '#3f2c25', null); f(c, 'M34 82 H66 V92 H34Z', '#3f2c25', null); shine(c, 36, 38, 6, 12, .3); }, C2: c => { ln(c, 'M22 90 L46 58', LINE, 13); ln(c, 'M22 90 L46 58', '#b9793f', 7); at(c, 52, 42, 1, c => { f(c, 'M-34 -20 H34 V20 H-34Z', '#ffcf4a', '#e3982c'); f(c, 'M-34 -20 h11 v40 h-11Z', '#ee4a3c', null); f(c, 'M23 -20 h11 v40 h-11Z', '#ee4a3c', null); }, -.6); coin(c, 80, 78, 13); coin(c, 60, 88, 9); },
    coin: c => coin(c, 50, 50, 42), seed: c => { burst(c, '#fff0a8', 48, 38, 14); f(c, 'M50 18 C72 36 74 62 50 84 C26 62 28 36 50 18Z', '#e9a13a', '#b96f1f'); shine(c, 42, 42, 4, 11, .2); }, lock: c => { ln(c, 'M32 48 V34 A18 18 0 0 1 68 34 V48', LINE, 12); ln(c, 'M32 48 V34 A18 18 0 0 1 68 34 V48', '#cfd5d8', 6); f(c, 'M22 46 H78 V88 H22Z', '#e0b45c', '#b98a35'); },
  };

  // 畑ごとの景色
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
  function cart(c) { // 180×130
    f(c, 'M14 40 H166 L156 92 H24Z', '#d79a55', '#b0733a', { line: 4.4, in: c => ln(c, 'M10 57 H170 M10 74 H170', '#9c6331', 3.4) }); f(c, 'M8 32 H172 V46 H8Z', '#e8b572', '#cb9150', { line: 4.4 });
    for (const x of [50, 130]) { f(c, EL(x, 100, 23), '#8a5a35', '#6b4327', { line: 4.4 }); f(c, EL(x, 100, 14), '#e8c48e', null, { line: 3 }); ln(c, `M${x} 86 V114 M${x - 14} 100 H${x + 14}`, '#8a5a35', 4); f(c, EL(x, 100, 4), '#6b4327', null, { line: 0 }); }
  }
  // 世界全体(1600×900)の背景。soil=畑の範囲
  function land(i, k, soil, W = 1600, H = 900, cv = document.createElement('canvas'), v = { x: 0, y: 0, w: W, h: H }) {
    const L = LAND[i], r = rnd(77 + i * 13);
    cv.width = Math.ceil(v.w * k); cv.height = Math.ceil(v.h * k); const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, -v.x * k, -v.y * k); c.lineJoin = c.lineCap = 'round'; {
      let g = c.createLinearGradient(0, 0, 0, 190); g.addColorStop(0, L.sky[0]); g.addColorStop(1, L.sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, 220);
      c.globalAlpha = .9; for (let n = 0; n < 6; n++) { const x = r() * (W - 100), y = r() * 60 - 20; cloudSoft(c, x, y, .9 + r() * .8); } c.globalAlpha = 1;
      c.fillStyle = L.hill[1]; c.beginPath(); c.moveTo(0, 220); for (let x = 0; x <= W; x += 20) c.lineTo(x, 116 + Math.sin(x / 150 + i) * 22 + Math.sin(x / 61) * 7); c.lineTo(W, 220); c.fill();
      c.fillStyle = L.hill[0]; c.beginPath(); c.moveTo(0, 220); for (let x = 0; x <= W; x += 20) c.lineTo(x, 142 + Math.sin(x / 210 + 2 + i) * 18); c.lineTo(W, 220); c.fill();
      for (let n = 0; n < 17; n++) { const x = 40 + n * 96 + r() * 40; if (x < 330 || x > W - (W > 1200 ? 310 : 0)) continue; tree(c, x, 172 + r() * 8, .55 + r() * .3, L.tree, i); }
      g = c.createLinearGradient(0, 160, 0, H); g.addColorStop(0, L.grass[0]); g.addColorStop(1, L.grass[1]); c.fillStyle = g; c.beginPath(); c.moveTo(0, 176); for (let x = 0; x <= W; x += 40) c.lineTo(x, 168 + Math.sin(x / 120) * 4); c.lineTo(W, H); c.lineTo(0, H); c.fill();
      house(c, 190, 188, 1.05); tree(c, 60, 196, 1, L.tree, i); tree(c, 318, 190, .78, L.tree, i);
      // 草むら・花
      for (let n = 0; n < 260; n++) { const x = r() * W, y = 205 + r() * (H - 210); if (soil && x > soil.x0 - 34 && x < soil.x1 + 34 && y > soil.y0 - 26 && y < soil.y1 + 34) continue; if (n % 3) { ln(c, `M${x} ${y} q-2 -7 -5 -10 M${x} ${y} q0 -9 1 -13 M${x} ${y} q3 -7 6 -9`, L.grass[1], 2.6); } else { const q = L.flower[n % L.flower.length]; c.fillStyle = q; for (let a = 0; a < 5; a++) c.fill(EL(x + Math.cos(a * TAU / 5) * 4, y + Math.sin(a * TAU / 5) * 4, 3)); c.fillStyle = '#f7b52b'; c.fill(EL(x, y, 2.6)); } }
      if (soil) {
        const { x0, x1, y0, y1 } = soil, p = new Path2D(); p.roundRect(x0 - 14, y0 - 10, x1 - x0 + 28, y1 - y0 + 26, 20);
        c.fillStyle = 'rgba(60,40,20,.22)'; c.save(); c.translate(5, 9); c.fill(p); c.restore(); c.fillStyle = L.soil[0]; c.fill(p); c.save(); c.clip(p);
        for (let y = y0; y < y1; y += 40) { c.fillStyle = L.soil[1]; c.beginPath(); c.roundRect(x0 - 4, y + 27, x1 - x0 + 8, 12, 6); c.fill(); c.fillStyle = 'rgba(255,235,200,.13)'; c.beginPath(); c.roundRect(x0 - 4, y + 5, x1 - x0 + 8, 9, 5); c.fill(); }
        c.restore(); c.strokeStyle = LINE; c.lineWidth = 4; c.stroke(p);
      }
    } return cv;
  }
  function cloudSoft(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(40, 50, 34, 16, 0, 0, TAU); c.ellipse(66, 42, 26, 18, 0, 0, TAU); c.ellipse(94, 50, 32, 15, 0, 0, TAU); c.fill(); c.restore(); }
  const glow = (col, n = 64) => make(n, n, 1, c => { const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); c.fillStyle = g; c.fillRect(0, 0, n, n); });

  // 畑に植わっている姿: 葉と土のもりあがりを足す
  function planted(id, k, gold) { return make(100, 116, k, c => {
    c.save(); c.translate(0, 8);
    if (!['carrot', 'turnip', 'daikon', 'cabbage', 'hakusai', 'broccoli', 'peach'].includes(id)) { leaf(c, 50, 92, -1.15, 46, 15); leaf(c, 50, 92, 1.15, 46, 15); }
    if (gold) { c.drawImage(goldOf(id), 0, 0, 100, 100); } else CROPS[id](c);
    c.restore(); f(c, 'M14 106 C18 90 82 90 86 106 C80 114 20 114 14 106Z', '#a06c44', '#7f4f2e', { line: 3, dy: -4, dx: 0 });
  }); }
  const Art = { make, LINE, CROPS, COLOR, LAND, ACT, face, ICON, land, S: {}, icon(id, px = 96) { return make(100, 100, px / 100, c => { c.translate(5, 5); c.scale(.9, .9); (ICON[id] || CROPS[id])(c); }); },
    // canvasのままだと、iPhoneがメモリ整理のときに中身を捨てて絵が消えることがある。PNGの画像に移せば、捨てられても自動で描き直される
    async keep() {
      const S = this.S, old = new Map(); for (const id in S) if (S[id] instanceof HTMLCanvasElement) { if (!old.has(S[id])) old.set(S[id], []); old.get(S[id]).push(id); }
      let n = 0; for (const [cv, ids] of old) { const im = new Image(); im.src = cv.toDataURL(); try { await im.decode(); if (im.width !== cv.width) continue; for (const id of ids) S[id] = im; } catch (e) { old.delete(cv); } if (++n % 12 === 0) await new Promise(r => setTimeout(r, 0)); }
      setTimeout(() => { for (const cv of [...old.keys(), ...temp]) if (!Object.values(S).includes(cv)) cv.width = cv.height = 0; temp.length = 0; }, 8000); // 飛んでいる途中の絵が使い終わってから手放す
    },
    load() {
      const S = this.S;
      for (const id in CROPS) { S[id] = make(100, 100, .72, CROPS[id]); S[id + '_g'] = make(72, 72, 1, c => c.drawImage(goldOf(id), 0, 0, 72, 72)); S['p_' + id] = planted(id, .72); S['pg_' + id] = planted(id, .72, true); S['pj_' + id] = make(100, 116, 1.5, c => { c.drawImage(planted(id, 1.5), 0, 0, 100, 116); face(c, 50, 68, .9); }); S['j_' + id] = make(100, 100, 1.5, c => { CROPS[id](c); face(c, 50, 60, .9, 'happy'); }); S['d_' + id] = glow(COLOR[id], 24); }
      S.dirt = make(24, 24, 1.5, c => f(c, 'M4 14 C3 6 10 2 16 5 C22 8 22 17 16 20 C9 23 5 20 4 14Z', '#a06c44', '#6f4327', { line: 2, dx: -2, dy: -2 })); S.gViolet = glow('#c58bff', 96); S.gHoney = glow('#ffb81f', 96); S.gPink = glow('#ff7fb8', 96);
      S.heart = make(30, 30, 1.5, c => f(c, 'M15 26 C2 17 3 5 10 5 C13 5 15 8 15 10 C15 8 17 5 20 5 C27 5 28 17 15 26Z', '#ff7f9f', '#dd4c77', { line: 2.4, dx: -2, dy: -2 }));
      S.crown = make(60, 44, 2, c => f(c, 'M8 38 L4 10 L18 22 L30 4 L42 22 L56 10 L52 38Z', '#ffd44a', '#eda52a', { line: 4 }));
      S.queen = make(100, 120, 2, c => { c.save(); c.translate(0, 20); ACT.bee(c); c.restore(); c.save(); c.translate(56, 34); c.scale(.6, .6); f(c, 'M8 38 L4 10 L18 22 L30 4 L42 22 L56 10 L52 38Z', '#ffd44a', '#eda52a', { line: 5 }); c.restore(); });
      S.bull = make(100, 100, 3, c => { ACT.cow(c); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .5; c.fillStyle = '#ffc21a'; c.fillRect(0, 0, 100, 100); });
      S.sprout = make(100, 116, .72, c => { c.translate(0, 8); ln(c, 'M50 92 V68', '#4b9434', 7); leaf(c, 50, 74, -1, 34, 12); leaf(c, 50, 72, 1, 36, 12); f(c, 'M20 98 C26 86 74 86 80 98 C74 105 26 105 20 98Z', '#a06c44', '#7f4f2e', { line: 3, dy: -4, dx: 0 }); });
      for (const a in ACT) S[a] = make(100, 100, 1.4, ACT[a]);
      for (const n of [0, 1, 2]) S['me' + n] = make(100, 120, 1.6, c => farmer(c, n));
      S.sickle = make(100, 100, 1.4, sickle); S.combine = make(1000, 110, 1.4, combine); S.cart = make(180, 130, 1.6, cart); S.cloudy = make(100, 80, 2.6, c => cloud(c, 0, 0, 1, '#dbe7f3', '#a5bcd4')); S.meteor = make(100, 100, 2, c => meteor(c));
      for (let i = 0; i < 5; i++) for (const m of ['smile', 'ouch', 'happy']) S['boss' + i + m] = boss(i, m);
      S.shade = make(96, 36, 1.5, c => { c.fillStyle = 'rgba(50,30,15,.24)'; c.beginPath(); c.ellipse(48, 18, 48, 17.3, 0, 0, TAU); c.fill(); });
      [S.blade1, S.blade2] = ['#f2fdff', '#7fdcff'].map(col => make(98, 170, 1, c => { c.translate(-102, -15); c.fillStyle = col; c.beginPath(); c.arc(100, 100, 100, -1, 1); c.arc(50, 100, 90, .92, -.92, true); c.fill(); })); // 飛ぶ刃（右向き。半径100の円の右側だけ）
      S.gGold = glow('#ffe06a', 96); S.gWhite = glow('#ffffff', 64); S.gBlue = glow('#9fdcff', 96); S.gFire = glow('#ff9a3c', 128); S.spark = make(40, 40, 1, c => { c.fillStyle = '#fff'; c.fill(star(20, 20, 19, 4, 4)); });
    } };
  window.Art = Art;
})();
