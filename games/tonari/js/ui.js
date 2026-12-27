// 画面の部品・入力・保存・進行
(function () {
  const $ = id => document.getElementById(id), { UNITS, PROPS, ORDER, STAGES, CROPS, UP, PERMA } = D, KEY = 'tonari.v1';
  let g = null, sp = 1, held = false, last = 0, slow = 0, saveT = 0, ending = 0, tab = 'stages', toasts = [], toastT = 0, foundT = 0, page = null, ask = '', hudT = 0, heavy = 0, down = null;
  // ---- 保存 ----
  const blank = () => ({ v: 1, seeds: 0, perma: {}, clear: 0, best: [0, 0, 0, 0, 0], end: [0, 0, 0, 0, 0], zukan: {}, crops: {}, total: 0, run: null, opt: { se: .7, bg: .45, shake: true, auto: true } });
  let Sv = blank(); try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) Sv = { ...blank(), ...o, opt: { ...blank().opt, ...o.opt } }; } catch (e) { }
  // ルールを作り直したとき（rule 2）: 図鑑の並びを直し、古いルールの戦いは「たね」にかえる
  if (Sv.rule !== 2) { const z = {}; for (const k in Sv.zukan) z[D.pairKey(...k.split('+'))] = Sv.zukan[k]; Sv.zukan = z; if (Sv.run) { Sv.seeds += D.seedsFor(Sv.run.harvest || 0, Math.max(0, Sv.run.w - 1), false); Sv.run = null; } Sv.rule = 2; }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(Sv)); } catch (e) { } };
  const keepRun = () => { if (g && g.state !== 'over' && g.state !== 'clear') { Sv.run = g.save(); merge(); store(); } };
  const merge = () => { for (const k in g.best) if (k in Sv.zukan) Sv.zukan[k] = Math.max(Sv.zukan[k], g.best[k]); };
  const kinds = () => STAGES[Math.min(4, Sv.clear)].units; // いま使える仲間の数
  const ic = (id, cls = '') => `<i class="ic ${cls}" style="background-image:url(${pics[id] ||= Art.url(id)})"></i>`, pics = {};
  const num = n => Math.floor(n).toLocaleString();

  // ---- 画面の切りかえ ----
  const show = s => { for (const id of ['title', 'home', 'menu', 'end']) $(id).hidden = id !== s; const p = s === 'play'; $('hud').hidden = $('dock').hidden = !(p || s === 'menu' || s === 'end'); if (s === 'menu' || s === 'end') $(s).hidden = false; if (!p) $('held').hidden = true; };
  function home(t = 'stages') { tab = t; ask = ''; page = null; V.end(); g = null; show('home'); Snd.song(0); draw(); }
  function draw() {
    $('hSeed').textContent = num(Sv.seeds); for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.t === tab); const P = $('page');
    if (tab === 'stages') {
      const r = Sv.run; P.innerHTML = (r ? `<div class="resume"><span><b>${STAGES[r.si].name}</b> wave ${r.w} で中断中</span><div><button class="go" data-a="resume" type="button">つづきから</button><button data-a="drop" type="button">${ask === 'drop' ? '本当にやめる' : 'やめて、たねをもらう'}</button></div></div>` : '') +
        `<div class="stages">${STAGES.map((S, i) => { const open = i <= Sv.clear, end = Sv.clear >= 5; return `<div><button class="stage" data-a="go" data-i="${i}" type="button" ${open ? '' : 'disabled'} style="width:100%">${mini(i)}<span><h3>${i + 1}. ${S.name}</h3>${S.waves} wave${open ? `<br>${i < Sv.clear ? '<mark>クリア</mark>' : Sv.best[i] ? '最高 wave ' + Sv.best[i] : r && r.si === i ? '挑戦中' : 'まだ挑んでいない'}` : `<br>${i}面をクリアすると開く`}</span></button>${end ? `<button data-a="endless" data-i="${i}" type="button" style="width:100%;margin-top:8px">終わりなしの大群${Sv.end[i] ? '（最高 ' + Sv.end[i] + '）' : ''}</button>` : ''}</div>`; }).join('')}</div>` + (ask === 'over' ? '<p class="lead" style="margin-top:12px">中断中の戦いがあります。先に「つづきから」か「やめて、たねをもらう」を選んでください。</p>' : '') + (Sv.total ? `<p class="lead" style="margin:26px auto 0;text-align:center"><button data-a="reset" type="button">${ask === 'reset' ? '本当にすべて消す' : '記録を消して、最初から'}</button></p>` : '');
    } else if (tab === 'book') {
      const keys = []; ORDER.forEach((a, i) => ORDER.slice(i).forEach(b => keys.push([a, b]))); const n = keys.filter(([a, b]) => D.pairKey(a, b) in Sv.zukan).length;
      P.innerHTML = `<h3 class="sec" style="margin:0 auto 8px">仲間</h3><div class="cards">${ORDER.slice(0, kinds()).map(k => card(k)).join('')}</div><h3 class="sec">まざり方</h3><p class="lead">隣に置いて試したまざり方が残ります。${n} / ${keys.length}</p><div class="book">${keys.map(([a, b]) => { const k = D.pairKey(a, b); return k in Sv.zukan ? `<button class="pg ${page === k ? 'on' : ''}" data-a="page" data-k="${k}" type="button"><span>${ic('u_' + a)}${ic('u_' + b)}</span>最高 ${num(Sv.zukan[k])}</button>` : '<div class="pg no" aria-label="まだ見つけていない">？</div>'; }).join('')}</div>` + (page ? detail(page) : '') +
        (Object.keys(Sv.crops).length ? `<h3 class="sec">会ったことのある野菜と果物</h3><div class="veg">${Object.keys(CROPS).filter(t => Sv.crops[t]).map(t => `<div>${ic(t)}<span><b>${CROPS[t].name}</b>${CROPS[t].trait}</span></div>`).join('')}</div>` : '');
    } else {
      P.innerHTML = `<p class="lead">負けても、収穫した分だけ「たね」が残ります。ここでの強化は、ずっと続きます。</p><div class="shelf">${PERMA.filter(p => !p.unit || ORDER.indexOf(p.unit) < kinds()).map(p => { const l = Sv.perma[p.id] || 0, c = D.permaCost(l), f = l => '+' + (l * p.step * 100).toFixed(1).replace('.0', '') + '%'; return `<div class="pm">${ic(p.unit ? 'u_' + p.unit : p.id === 'dmg' ? 'j_carrot' : 'j_starfruit')}<span><b>${p.name}</b><small>${p.desc} ${f(l)} → ${f(l + 1)}</small></span><button data-a="perma" data-k="${p.id}" type="button" ${Sv.seeds < c ? 'disabled' : ''}>${ic('seed')}${num(c)}</button></div>`; }).join('')}</div>`;
    }
  }
  const mini = i => { const L = Art.LAND[i], S = STAGES[i], P = S.paths.map(p => 'M' + p.map(([c, r]) => `${c * 8 + 4} ${r * 8 + 4}`).join('L')).join(''); return `<svg viewBox="0 0 72 96" aria-hidden="true"><rect width="72" height="96" fill="${L.grass[0]}"/><path d="${P}" fill="none" stroke="${Art.LINE}" stroke-width="8" stroke-linejoin="round"/><path d="${P}" fill="none" stroke="${L.soil[0]}" stroke-width="5.4" stroke-linejoin="round"/><rect x="${S.paths[0].at(-1)[0] * 8 - 2}" y="${S.paths[0].at(-1)[1] * 8 - 3}" width="12" height="11" rx="2" fill="#e2574a" stroke="${Art.LINE}" stroke-width="1.6"/></svg>`; };
  const side = (a, b) => `<h3>${D.mixName(a, b)}</h3><p>${UNITS[a].name}の攻撃に「${PROPS[UNITS[b].prop].name}」がまざる。${PROPS[UNITS[b].prop].tip}。</p>`;
  const detail = k => { const [a, b] = k.split('+'); return `<div id="pgd">${a === b ? `<h3>${UNITS[a].name}どうし</h3><p>「${PROPS[UNITS[a].prop].name}」を分けあう。同じ種類どうしでは、もらえる力が弱い。</p>` : side(a, b) + side(b, a)}<p>一度にまとめて収穫した最高: ${num(Sv.zukan[k])}</p></div>`; };

  // ---- 仲間の特徴 ----
  const lv = (v, t) => 1 + t.filter(q => v >= q).length, bar = (n, l) => `<span class="mt">${l}<i>${[1, 2, 3, 4, 5].map(i => `<u class="${i <= n ? 'y' : ''}"></u>`).join('')}</i></span>`;
  const card = (k, x) => { const T = UNITS[k], p = PROPS[T.prop]; return `<div class="cd"><div class="ph">${ic('u_' + k)}<h3>${T.name}</h3><b class="role r_${k}">${T.role}</b><p></p>${x ? '<button data-a="x" type="button" aria-label="やめる">×</button>' : ''}</div><p class="ft">${T.feat}</p><div class="ms">${bar(lv(T.dmg, [5, 8, 20, 60]), '威力')}${bar(lv(T.rate, [.35, .7, 1.2, 2]), '速さ')}${bar(lv(T.cap, [2, 4, 6, 7]), '当たる数')}${bar(lv(T.range, [150, 180, 220, 280]), '届く広さ')}</div><p><b class="g">得意</b>${T.good}</p><p><b class="n">苦手</b>${T.bad}</p><p><b class="v">隣へ</b>「${p.name}」${p.tip}</p></div>`; };

  $('home').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) { tab = b.dataset.t; ask = ''; page = null; Snd.play('hover'); draw(); $('page').scrollTop = 0; return; } const a = b.dataset.a, i = +b.dataset.i;
    if (a === 'go' || a === 'endless') { if (Sv.run) { ask = 'over'; draw(); Snd.play('no'); } else begin(i, a === 'endless'); } else if (a === 'resume') begin(Sv.run.si, false, Sv.run);
    else if (a === 'drop') { if (ask !== 'drop') { ask = 'drop'; draw(); } else { settle(Sv.run, false); Sv.run = null; ask = ''; store(); Snd.play('gold'); draw(); } }
    else if (a === 'reset') { if (ask !== 'reset') ask = 'reset'; else { const o = Sv.opt; Sv = blank(); Sv.rule = 2; Sv.opt = o; store(); ask = ''; } draw(); }
    else if (a === 'page') { page = page === b.dataset.k ? null : b.dataset.k; draw(); Snd.play('hover'); } else if (a === 'perma') { const l = Sv.perma[b.dataset.k] || 0, c = D.permaCost(l); if (Sv.seeds >= c) { Sv.seeds -= c; Sv.perma[b.dataset.k] = l + 1; store(); Snd.play('buy', l); draw(); } }
  });

  // ---- 戦い ----
  function begin(si, endless, run) {
    g = run ? Core.Game.load(run) : new Core.Game(si, { perma: { ...Sv.perma }, endless, seed: Math.floor(Math.random() * 1e9) }); g.auto = Sv.opt.auto; V.pick = V.sel = V.drag = null; ending = 0; slow = 0; held = !!run; toasts = []; $('toast').hidden = $('found').hidden = true; foundT = 0;
    show('play'); shop(); V.begin(g); panel(); hud(true); pause(held); Snd.song(si); keepRun();
  }
  const pause = h => { held = h; $('bPause').classList.toggle('held', h); $('bPause').setAttribute('aria-label', h ? '再開' : '一時停止'); $('held').hidden = !h; if (h) $('toast').hidden = true; };
  function shop() {
    const n = Math.max(kinds(), g.S.units); $('units').innerHTML = ORDER.map((k, i) => i < n ? `<button class="un" data-k="${k}" type="button" aria-label="${UNITS[k].name}">${ic('u_' + k)}<span class="nm"><i style="grid-area:n;font-style:normal">${UNITS[k].name}</i><em class="role r_${k}">${UNITS[k].role}</em><b></b></span><span class="sm"><em class="role r_${k}">${UNITS[k].role}</em><b></b></span></button>` : `<button class="un lock" type="button" disabled aria-label="まだいない仲間">${ic('lock')}</button>`).join('');
    prices();
  }
  function prices() { for (const b of $('units').children) { const k = b.dataset.k; if (!k) continue; const p = g.price(k); for (const q of b.querySelectorAll('b')) if (q.textContent !== '' + p) q.textContent = p; b.classList.toggle('poor', g.gold < p); b.classList.toggle('on', !!V.pick && V.pick.k === k); } }
  function tip() {
    let s; if (V.pick) s = '光ったマスを押すと置けます';
    else if (!g.units.length) s = '仲間を選んで、光ったマスを押すと置けます'; else if (g.w === 0 && g.units.length < 2) s = '隣のマスに置くと、手をつないで力を分けあいます'; else if (g.w === 1 && Sv.clear === 0) s = '仲間を押すと、強くしたり動かしたりできます。動かした直後は少し休みます'; else s = coming();
    if ($('tip')._ !== s) $('tip').innerHTML = $('tip')._ = s; const b = $('bGo'), rest = g.state === 'rest' && !g.auto; b.hidden = !(g.state === 'ready' || rest) || !!V.pick; b.textContent = rest ? '次のwaveへ' : 'はじめる'; b.disabled = !g.units.length;
    b.style.opacity = b.disabled ? .5 : 1;
  }
  // 次に来る野菜の予告。特徴を見て備えられるように、初めての野菜はくせも出す
  let comeW = '', comeS = ''; function coming() {
    const w = g.w + 1, id = g.si + ':' + w; if (id === comeW) return comeS; comeW = id; if (w > g.S.waves && !g.endless) return comeS = '<b>最後のwave</b> 収穫しきれば勝ち';
    const W = Core.waveOf(g.si, w), n = {}; for (const q of W.groups) n[q.t] = (n[q.t] || 0) + q.n; const L = Object.entries(n).sort((a, b) => D.leak(b[0]) - D.leak(a[0])), f = W.fresh.find(t => !Sv.crops[t]);
    return comeS = `<b>次${W.last ? '（最後）' : W.rush ? '（大群）' : ''}</b><span class="cm">${L.map(([t, c]) => `<span title="${t === 'boss' ? g.S.boss : CROPS[t].name + ' ' + CROPS[t].trait}">${ic(t === 'boss' ? 'boss' + g.si + 'smile' : t)}${t === 'boss' ? '' : c}</span>`).join('')}</span>${f ? `<span class="nw"><b>${CROPS[f].name}</b> ${CROPS[f].trait}</span>` : ''}`;
  }
  const AIM = ['先頭', '丈夫な順', '後ろ'], fx = v => v < 10 ? v.toFixed(1) : Math.round(v);
  function effect(u, b) { const s = u.st, n = g.stat(u, u.a + (b === 'a'), u.b + (b === 'b')), o = [], up = (k, l) => { if (n[k] > s[k] * 1.001) o.push(l + '+' + D.pct(n[k] / s[k] - 1)); }; if (n.cap > s.cap) o.push(`一度に${s.cap}→${n.cap}個`); if (n.dmg > s.dmg) o.push(`威力${fx(s.dmg)}→${fx(n.dmg)}`); up('rate', '速さ'); up('life', '長さ'); if (UNITS[u.k].area) up('area', '広さ'); up('range', '届く広さ'); if (s.own) up('own', '「' + PROPS[UNITS[u.k].prop].name + '」'); if (o.length < 3) up('give', '隣へ'); return o.slice(0, 3).join('・'); }
  function panel() {
    const u = V.sel, P = $('panel'); P.hidden = !u && !V.pick; P.classList.toggle('pick', !u && !!V.pick); if (!u) { const h = V.pick ? card(V.pick.k, 1) : ''; if (P._ !== h) P.innerHTML = P._ = h; P.classList.remove('up'); return; } const T = UNITS[u.k], m = g.unit(u.mate), near = g.choices(u);
    const up = b => { const l = u[b], can = g.canUp(u, b), c = g.upCost(u, b), pips = `<span class="pips">${[0, 1, 2, 3].map(i => `<i class="${i < l ? 'y' : ''}"></i>`).join('')}</span>`, nm = T[b.toUpperCase()].name; return can ? `<button class="${b} ${g.gold < c ? 'poor' : ''}" data-a="up" data-b="${b}" type="button"><small>${nm} ${pips}<em>${ic('coin')}${num(c)}</em></small><strong>${T[b.toUpperCase()].names[l]}</strong><small>${effect(u, b)}</small></button>` : `<button class="${b} full" type="button" disabled><small>${nm} ${pips}</small><strong>${l >= 4 ? T[b.toUpperCase()].names[3] : 'ここまで'}</strong><small>${l >= 4 ? 'いちばん上まで育った' : '3段目より上は、片方だけ'}</small></button>`; };
    const pr = PROPS[T.prop], html = `<div class="ph">${ic('u_' + u.k)}<h3>${T.name}</h3><b class="role r_${u.k}">${T.role}</b><p>${m ? m.k === u.k ? `${T.name}どうし` : D.mixName(u.k, m.k) : '相棒なし'}<br>威力${fx(u.st.dmg)}・${u.st.rate >= 1 ? '毎秒' + u.st.rate.toFixed(1) + '回' : (1 / u.st.rate).toFixed(1) + '秒に1回'}・${u.st.cap}個ずつ</p><button data-a="x" type="button" aria-label="閉じる">×</button></div><div class="pb"><button data-a="mate" type="button" ${near.length > (m ? 1 : 0) ? '' : 'disabled style="opacity:.6"'}>${m ? '相棒' + ic('u_' + m.k) + (near.length > 1 ? '替える' : '') : '相棒なし'}</button><button data-a="aim" type="button">${AIM[u.aim]}</button><button data-a="move" class="${V.drag && V.drag.tap ? 'on' : ''}" type="button">動かす</button><button data-a="sell" type="button">売る ${num(u.spent * UP.refund)}</button></div><div class="pu">${up('a')}${up('b')}</div>`;
    if (P._ !== html) P.innerHTML = P._ = html; P.classList.toggle('up', V.screen(u.x, u.y)[1] > innerHeight - 230);
  }
  $('panel').addEventListener('click', e => {
    const b = e.target.closest('button'), u = V.sel; if (!b || !g) return; const a = b.dataset.a; if (!u) { V.pick = null; Snd.play('hover'); panel(); prices(); tip(); return; }
    if (a === 'up') { if (!g.upgrade(u, b.dataset.b)) Snd.play('no'); } else if (a === 'x') { V.sel = null; V.drag = null; } else if (a === 'aim') { u.aim = (u.aim + 1) % 3; Snd.play('hover'); } else if (a === 'sell') { V.sel = null; V.drag = null; g.sell(u); }
    else if (a === 'mate') { const n = g.choices(u); if (n.length) g.link(u, n[(n.findIndex(v => v.id === u.mate) + 1) % n.length]); } else if (a === 'move') { V.drag = V.drag ? null : { u, tap: true }; Snd.play('hover'); }
    panel(); prices();
  });
  $('units').addEventListener('click', e => { const b = e.target.closest('.un'); if (!b || !b.dataset.k) return; const k = b.dataset.k; V.sel = null; V.drag = null; V.pick = V.pick && V.pick.k === k ? null : { k }; Snd.play('hover'); panel(); prices(); tip(); });
  $('bGo').onclick = () => { g.start(); Snd.play('go'); pause(false); tip(); };

  function hud(all) {
    const set = (id, v) => { const el = $(id); if (el._ !== v) el.textContent = el._ = v; }; set('hDoor', '' + g.door); $('hDoor').parentNode.classList.toggle('low', g.door <= 30); set('hGold', num(g.gold)); set('hWave', g.endless ? '' + g.w : g.w + '/' + g.S.waves); set('hN', num(g.harvest)); const r = V.rate; set('hRate', r >= 1 ? `毎秒 ${r < 10 ? r.toFixed(1) : Math.round(r)}` : ''); $('hRate').style.transform = `scale(${1 + Math.min(.45, r / 90)})`; prices(); tip(); if (V.sel) panel();
  }
  const toast = h => { toasts.push(h); }, nextToast = dt => { if (toastT > 0 && (toastT -= dt) <= 0) $('toast').hidden = true; if (toastT <= 0 && toasts.length && !held && foundT <= 0) { $('toast').innerHTML = toasts.shift(); $('toast').hidden = false; toastT = 4.2; } };
  function events() {
    for (const e of g.ev) {
      if (e.k === 'found') { const nw = !(e.key in Sv.zukan), a = e.u.k, b = e.m.k; if (nw) { Sv.zukan[e.key] = 0; store(); slow = 1.5; V.found(e.u, e.m); Snd.play('found'); const F = $('found'); F.style.setProperty('--ca', PROPS[UNITS[a].prop].color); F.style.setProperty('--cb', PROPS[UNITS[b].prop].color); F.innerHTML = `<div class="duo">${ic('u_' + a)}${ic('u_' + b)}</div><p>はじめてのまざり方！</p><h2>${a === b ? UNITS[a].name + 'どうし' : D.mixName(a, b)}</h2>${a === b ? '' : `<p>と「${D.mixName(b, a)}」</p>`}`; F.style.top = V.screen(e.u.x, e.u.y)[1] < innerHeight * .4 ? '64%' : '27%'; $('toast').hidden = true; toastT = Math.max(toastT, 0) ? .01 : 0; F.hidden = true; void F.offsetWidth; F.hidden = false; foundT = 2.6; } else V.say(D.mixName(a, b), { x: V.wide ? e.u.y : e.u.x, y: (V.wide ? e.u.x : e.u.y) - 40, size: 24, life: 1.2, col: '#fff', edge: PROPS[UNITS[b].prop].color }); }
      else if (e.k === 'wave') { for (const t of e.wave.fresh) if (!Sv.crops[t]) { Sv.crops[t] = 1; toast(`${ic(t)}<span><b>${CROPS[t].name}がやってきた</b>${CROPS[t].trait}</span>`); } if (e.wave.rush && e.w > 1) { V.say('大群がくる！', big('#ffb3a0')); } if (e.wave.last) { V.say(g.S.boss + '！', big('#ffe45c')); toast(`${ic('boss' + g.si + 'smile')}<span><b>最後のwave ${g.S.boss}</b>納屋に入られたら負け。みんなで収穫しきろう</span>`); } }
      else if (e.k === 'clear' || e.k === 'over') { ending = e.k === 'clear' ? 3.2 : 1.8; V.pick = V.drag = V.sel = null; panel(); if (e.k === 'over') { Snd.play('end'); V.say('納屋がいっぱい…', big('#ffc9bd')); } else V.say('守りきった！', { ...big('#ffe45c'), life: 2.6 }); merge(); Sv.run = null; finish(e.k === 'clear'); }
    }
  }
  const big = col => { const [, , x, y] = V.cell((innerWidth - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--right')) || 0)) / 2, innerHeight * .34); return { x: V.wide ? y : x, y: V.wide ? x : y, size: 46, life: 1.7, col }; };
  let res = null;
  function settle(r, win) { const n = D.seedsFor(r.harvest, Math.max(0, r.w - (win ? 0 : 1)), win); Sv.seeds += n; Sv.total += r.harvest; const B = r.endless ? Sv.end : Sv.best; B[r.si] = Math.max(B[r.si], r.w); return n; }
  function finish(win) { const n = settle(g, win), first = win && g.si === Sv.clear && !g.endless; if (first) Sv.clear++; res = { win, n, first }; store(); }
  function result() {
    const { win, n, first } = res, top = Object.entries(g.count).filter(([t]) => t !== 'boss').sort((a, b) => b[1] - a[1]).slice(0, 5), nx = first && g.si < 4 ? ORDER[STAGES[g.si + 1].units - 1] : null, si = g.si, en = g.endless;
    $('endBox').innerHTML = `<h2>${win ? '守りきった！' : `wave ${g.w} で突破された`}</h2><p>収穫した数</p><div class="big" id="eN">0</div><div class="row">${top.map(([t, c]) => `<span>${ic(t)}${num(c)}</span>`).join('')}</div><p>一度の最高 ${num(g.bestBurst)}個</p><div class="gain">${ic('seed')}たね +${num(n)}</div>${nx ? `<div class="gain">${ic('u_' + nx)}${UNITS[nx].name}が仲間になった</div>` : first ? '<div class="gain">「終わりなしの大群」が開いた</div>' : ''}<div class="btns"><button id="eA" type="button">${win && si < 4 ? '次の面へ' : 'もう一度'}</button><button id="eB" type="button">たねの棚へ</button><button id="eC" type="button">面をえらぶ</button></div>`;
    show('end'); $('eA').onclick = () => begin(win && si < 4 ? si + 1 : si, en && !win); $('eB').onclick = () => home('shelf'); $('eC').onclick = () => home(); const el = $('eN'), t0 = performance.now(), N = g.harvest; const up = t => { const p = Math.min(1, (t - t0) / 900); el.textContent = num(N * (1 - (1 - p) ** 3)); if (p < 1 && el.isConnected) requestAnimationFrame(up); }; requestAnimationFrame(up);
  }

  // ---- 指とマウス ----
  const cv = $('cv'), unitAt = (px, py) => { const [c, r, x, y] = V.cell(px, py); return g.at(c, r) || g.units.map(u => [Math.hypot(u.x - x, u.y - y), u]).sort((a, b) => a[0] - b[0]).filter(z => z[0] < 52)[0]?.[1]; };
  cv.addEventListener('pointerdown', e => { if (!g || $('dock').hidden || !$('menu').hidden || !$('end').hidden || ending || down) return; Snd.start(); try { cv.setPointerCapture(e.pointerId); } catch (z) { } const [c, r] = V.cell(e.clientX, e.clientY); down = { id: e.pointerId, x: e.clientX, y: e.clientY, u: null }; if (V.pick) { V.pick.c = c; V.pick.r = r; } else if (V.drag && V.drag.tap) { V.drag.c = c; V.drag.r = r; } else down.u = unitAt(e.clientX, e.clientY); });
  cv.addEventListener('pointermove', e => { if (!g) return; const [c, r] = V.cell(e.clientX, e.clientY); if (V.pick && (down || e.pointerType === 'mouse')) { V.pick.c = c; V.pick.r = r; } else if (V.drag && (down || e.pointerType === 'mouse')) { V.drag.c = c; V.drag.r = r; } else if (down && down.u && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) { V.sel = null; V.drag = { u: down.u, c, r }; panel(); } });
  const up = e => {
    if (!down || down.id !== e.pointerId) return; const d = down; down = null; if (!g || ending) return; const [c, r] = V.cell(e.clientX, e.clientY), can = g.can(c, r);
    if (V.pick) { const o = g.at(c, r); if (can && !o) { const u = g.place(V.pick.k, c, r); if (u) { V.pick = null; keepRun(); } else { Snd.play('no'); toastNow('お金が足りません。野菜を収穫してためよう'); } } else if (o) { V.pick = null; V.sel = o; } else { V.pick.c = undefined; if (e.pointerType === 'mouse') Snd.play('no'); } }
    else if (V.drag) { const u = V.drag.u; V.drag = null; if (can && g.units.includes(u)) g.move(u, c, r); if (d.u === null) V.sel = g.units.includes(u) ? u : null; keepRun(); }
    else { V.sel = d.u && d.u !== V.sel ? d.u : null; if (V.sel) Snd.play('hover'); }
    panel(); prices(); tip();
  };
  const toastNow = s => { if (toastT > 0 && !$('toast').hidden && $('toast').querySelector('.ic')) return; $('toast').textContent = s; $('toast').hidden = false; toastT = 1.8; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { down = null; if (V.drag && !V.drag.tap) V.drag = null; }); cv.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (!g || !$('menu').hidden || !$('end').hidden || e.target.matches('input')) return; const n = +e.key; if (n >= 1 && n <= 8) { const b = $('units').children[n - 1]; if (!b.disabled) b.click(); } else if (e.key === ' ') { e.preventDefault(); if (g.state === 'ready') { if (g.units.length) $('bGo').click(); } else pause(!held); } else if (e.key === 'Escape') { if (V.pick || V.sel || V.drag) { V.pick = V.sel = V.drag = null; panel(); prices(); } else menu(); } else if (e.key === 'f') $('bSpeed').click(); });

  // ---- ボタン ----
  $('bSpeed').onclick = () => { sp = sp % 3 + 1; $('bSpeed').textContent = '×' + sp; $('bSpeed').classList.toggle('on', sp > 1); }; $('bPause').onclick = () => { if (g.state === 'ready') { $('bGo').click(); return; } pause(!held); };
  let quit = 0; function menu() { if (ending) return; keepRun(); quit = 0; $('bQuit').textContent = 'あきらめる'; $('menuNote').textContent = '戦いは自動で保存されています。中断しても続きから遊べます。'; show('menu'); } $('bMenu').onclick = menu;
  $('bBack').onclick = () => { show('play'); pause(false); }; $('bHome').onclick = () => { keepRun(); home(); };
  $('bQuit').onclick = () => { if (!quit++) { $('bQuit').textContent = '本当にあきらめる'; $('menuNote').textContent = 'この戦いは終わります。ここまでの収穫は「たね」になります。'; return; } merge(); Sv.run = null; finish(false); result(); };
  $('vSe').value = Snd.se = Sv.opt.se; $('vBg').value = Snd.bg = Sv.opt.bg; $('oShake').checked = V.shake = Sv.opt.shake; $('oAuto').checked = Sv.opt.auto;
  $('vSe').oninput = e => { Snd.se = Sv.opt.se = +e.target.value; Snd.vol(); store(); Snd.play('gold'); }; $('vBg').oninput = e => { Snd.bg = Sv.opt.bg = +e.target.value; Snd.vol(); store(); }; $('oShake').onchange = e => { V.shake = Sv.opt.shake = e.target.checked; store(); }; $('oAuto').onchange = e => { Sv.opt.auto = e.target.checked; if (g) g.auto = Sv.opt.auto; store(); };
  $('bPlay').onclick = () => { Snd.start(); if (!Sv.best[0] && !Sv.run && !Sv.clear) begin(0); else home(); }; document.addEventListener('pointerdown', () => Snd.start(), { once: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { keepRun(); if (g && g.state !== 'ready' && !ending && $('menu').hidden && $('end').hidden) pause(true); } Snd.hush(document.hidden); }); addEventListener('pagehide', keepRun); addEventListener('resize', () => { if (g) shop(); });

  // ---- 毎フレーム ----
  function frame(t) {
    requestAnimationFrame(frame); const raw = (t - last) / 1000, real = Math.min(.05, raw || 0); last = t; if (!g) { if (!$('title').hidden) poster(t / 1000); return; }
    const stop = held || !$('menu').hidden, k = slow > 0 ? .12 : sp; if (slow > 0) slow -= real; let dt = stop || (ending && g.state === 'over') ? 0 : real * k;
    if (dt) for (let q = dt; q > 1e-6; q -= 1 / 30) g.step(Math.min(q, 1 / 30)); events(); V.frame(stop ? 0 : Math.max(dt, ending ? real : 0), real); nextToast(real); if (foundT > 0 && (foundT -= real) <= 0) $('found').hidden = true;
    if ((hudT -= real) <= 0) { hudT = .1; hud(); } if (!stop && (saveT -= real) <= 0) { saveT = 1; keepRun(); } if (ending > 0 && (ending -= real) <= 0) { ending = 0; result(); }
    heavy = heavy * .97 + (raw > .03 && raw < .3 ? .03 : 0); if (heavy > .72 && V.q > .55) { V.q *= .82; heavy = 0; V.size(); } // 重いときは解像度を下げる
  }
  // タイトルの絵: 野菜の行列を仲間が迎える
  let pc = null; function poster(t) {
    const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1); pc ||= cv.getContext('2d'); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } const c = pc; c.setTransform(d, 0, 0, d, 0, 0); const G = c.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#7fd0f2'); G.addColorStop(.55, '#dff4e6'); G.addColorStop(.56, '#9bd66c'); G.addColorStop(1, '#6fb748'); c.fillStyle = G; c.fillRect(0, 0, w, h);
    const S = Art.S, z = Math.max(54, Math.min(104, w * .15)), im = (n, x, y, s, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(S[n], -s / 2, -s / 2, s, s); c.restore(); }; for (let i = 0; i < 9; i++) Art.tree(c, (i + .3) * w / 8, h * .57, .8, Art.LAND[0].tree, 0); c.fillStyle = '#a8734a'; c.fillRect(0, h * .73, w, z * 1.1); c.fillStyle = '#8c5b38'; c.fillRect(0, h * .73 + z * 1.02, w, z * .12);
    const ids = ['carrot', 'cabbage', 'grape', 'tomato', 'corn', 'pumpkin', 'strawberry', 'eggplant', 'watermelon', 'mikan'], gap = z * .92, n = Math.ceil(w / gap) + 2; for (let i = 0; i < n; i++) { const x = ((i * gap + t * 46) % (n * gap)) - gap; im(ids[i % 10], x, h * .73 + z * .5 - Math.abs(Math.sin(t * 6 + i)) * 9, z * .92, Math.sin(t * 6 + i) * .1); }
    const us = w > h ? ORDER : ORDER.slice(0, 5); us.forEach((k, i) => im('u_' + k, (i + .5) * w / us.length, h * .9 - Math.abs(Math.sin(t * 3 + i * .8)) * 7, z * 1.12));
  }

  Art.load(); for (const el of document.querySelectorAll('[data-ic]')) el.style.backgroundImage = `url(${Art.url(el.dataset.ic)})`; V.init(cv); requestAnimationFrame(frame); Art.keep();
  window.Dev = { get g() { return g; }, begin, get Sv() { return Sv; }, set speed(v) { sp = v; }, pause };
})();
