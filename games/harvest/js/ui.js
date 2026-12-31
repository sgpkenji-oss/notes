// 画面の切り替え・納屋（スキル）・保存・入力
{
  const $ = id => document.getElementById(id), C = Core, fmt = V.fmt;
  const { SLOTS, meta, opt } = Save;
  let G = null, mode = 'title', day = null, demo = null, last = null, pick = 0, heir = '', acc = 0, prev = 0, clock = 0, duskT = 0, paused = false, sure = '', slot = 0;
  slot = Math.min(SLOTS - 1, Math.max(0, opt.slot | 0));
  const inp = { dx: 0, dy: 0, mx: 800, my: 500, swing: false }, keys = {}; let down = false, touch = matchMedia('(pointer: coarse)').matches, stick = null, aimN = 0, hudT = 0;
  const small = matchMedia('(max-width: 600px)'), side = matchMedia('(orientation: landscape) and (max-height: 480px) and (pointer: coarse)'); // スマホの幅 / スマホの横持ち
  const shape = () => D.use(innerWidth / innerHeight < .8 ? 'tall' : 'wide'), hand = t => { touch = t; document.body.classList.toggle('touch', t); if (V.cv) apply(); };
  const time = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const jpTime = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + '時間' : '') + m + '分' + String(Math.floor(s % 60)).padStart(2, '0') + '秒'; };
  const url = {}, ic = id => url[id] ||= `url(${Art.icon(id, 128).toDataURL()})`;
  // 変わった所だけ書きかえる（強化の連打で画面全体を作り直すと、iPhoneの負担が大きい）
  const txt = (e, v) => { v = String(v); if (e.textContent !== v) e.textContent = v; }, cls = (e, v) => { if (e.className !== v) e.className = v; }, attr = (e, k, v) => { v = String(v); if (e.getAttribute(k) !== v) e.setAttribute(k, v); }, htm = (e, v) => { if (e.$h === v) return false; e.$h = v; e.innerHTML = v; return true; };
  const icons = root => root.querySelectorAll('[data-ic]').forEach(e => { e.style.backgroundImage = ic(e.dataset.ic); e.removeAttribute('data-ic'); });
  const save = now => { if (G) Save.put(slot, { G, last, pick }, now); }; // now: まとめずにすぐアカウント側へも書く
  function show(m) { mode = m; Save.step(m); Save.trace.mode = m; Save.trace.up = 0; if (m === 'barn') shape(); document.body.dataset.mode = m; for (const s of ['title', 'barn', 'end', 'dusk', 'reb']) $(s).hidden = s !== m; $('hud').hidden = m !== 'day' && m !== 'dusk'; $('tip').hidden = true; }

  // ---- 納屋 ----
  const nodes = {}, colors = Object.fromEntries(D.BRANCHES.map(b => [b.id, b.color]));
  function build() {
    $('vines').innerHTML = D.BRANCHES.map(b => {
      const btn = (id, art) => `<button type="button" class="nd${art ? ' art' : ''}" data-id="${id}"><i class="ic" data-ic="${id}"></i><b></b><em></em><span class="nm">${(D.SK[id] || D.ARTS.find(a => a.id === id)).name}</span></button>`;
      const rows = [`<div class="row" data-r="art">${D.ARTS.filter(a => a.br === b.id).map(a => btn(a.id, 1)).join('')}</div>`];
      for (let r = 3; r >= 0; r--) rows.push(`<div class="row" data-r="${r}">${D.SKILLS.filter(s => s.br === b.id && s.row === r).map(s => btn(s.id)).join('')}</div>`);
      const p = 'M50 100 C20 92 82 84 50 74 C18 64 84 56 50 46 C18 36 82 28 50 18 C34 13 42 6 50 2';
      return `<div class="vine" style="--c:${b.color}" data-b="${b.id}"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${p}" fill="none" stroke="#57382a" stroke-opacity=".18" stroke-width="13" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg><svg class="g" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${p}" fill="none" stroke="#5fae3f" stroke-width="9" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>${rows.join('')}<h3>${b.name}<small></small></h3></div>`;
    }).join('');
    $('tabs').innerHTML = D.BRANCHES.map((b, i) => `<button type="button" style="--c:${b.color}" data-i="${i}">${b.name}<small></small></button>`).join('');
    document.querySelectorAll('#tabs button').forEach(t => t.onclick = () => { Snd.play('hover'); $('vines').scrollTo({ left: t.dataset.i * $('vines').clientWidth, behavior: 'smooth' }); });
    $('vines').addEventListener('scroll', () => { if (!small.matches || mode !== 'barn') return; const i = Math.round($('vines').scrollLeft / $('vines').clientWidth); if (i !== tab) { tab = i; tabs(); detail(best(D.BRANCHES[i].id)); } });
    document.querySelectorAll('.nd').forEach(n => {
      const id = n.dataset.id; nodes[id] = n; let hold = 0;
      const stop = () => { clearTimeout(hold); hold = 0; };
      const again = () => { hold = setTimeout(() => { if (act(id, true)) again(); }, 170); };
      n.addEventListener('pointerdown', e => { if (e.button || small.matches) return; tip(id); act(id); clearTimeout(hold); if (D.SK[id]) hold = setTimeout(() => { if (act(id, true)) again(); }, 420); });
      n.addEventListener('click', e => { if (small.matches) { if (sel === id) act(id); else { Snd.play('hover'); detail(id); } } else if (e.detail === 0) act(id); });
      for (const k of ['pointerup', 'pointercancel']) n.addEventListener(k, stop);
      n.addEventListener('pointerleave', () => { stop(); $('tip').hidden = true; }); n.addEventListener('pointerenter', () => { if (small.matches) return; tip(id); Snd.play('hover'); });
      n.addEventListener('focus', () => { if (n.matches(':focus-visible')) tip(id); }); n.addEventListener('blur', () => { $('tip').hidden = true; });
    });
    $('lands').innerHTML = D.STAGES.map((s, i) => `<button type="button" class="land" data-i="${i}"><strong>${s.name}</strong><span class="cr">${s.crops.map(c => `<i class="ic" data-ic="${c}"></i>`).join('')}</span><span class="tx"></span><span class="pg"><i></i></span></button>`).join('');
    document.querySelectorAll('.land').forEach(l => l.addEventListener('click', () => { pick = +l.dataset.i; Snd.play('hover'); barn(); }));
    icons(document);
  }
  // スマホの納屋: 枝を1本ずつ見せ、選んだスキルの説明と「上げる」を下に出す
  let tab = 0, sel = 'h1';
  const best = br => { const a = D.SKILLS.filter(s => s.br === br && C.rowOpen(G, s) && G.lv[s.id] < s.max).sort((x, y) => C.cost(G, x.id) - C.cost(G, y.id))[0]; return (a || D.SKILLS.find(s => s.br === br)).id; };
  function tabs() { document.querySelectorAll('#tabs button').forEach((t, i) => { const b = D.BRANCHES[i].id, ok = D.SKILLS.some(s => s.br === b && C.canBuy(G, s.id)) || D.ARTS.some(a => a.br === b && C.artState(G, a.id) === 'ok'); cls(t, (i === tab ? 'on' : '') + (ok ? ' can' : '')); attr(t, 'aria-pressed', i === tab); txt(t.lastElementChild, 'Lv' + C.branchLv(G, b)); }); }
  function detail(id) {
    sel = id; for (const k in nodes) nodes[k].classList.toggle('sel', k === id); htm($('dt'), info(id)); const s = D.SK[id], b = $('bUp'), st = s ? '' : C.artState(G, id), ok = s ? C.canBuy(G, id) : st === 'ok', c = s ? C.cost(G, id) : 0;
    cls(b, ok ? 'ok' : ''); attr(b, 'aria-disabled', !ok); htm(b, s ? (G.lv[id] >= s.max ? '最大' : !C.rowOpen(G, s) ? `あと${D.ROW_NEED[s.row] - C.branchLv(G, s.br)}Lv<small>で解放</small>` : ok ? `上げる<small>${fmt(c)}</small>` : `${fmt(c)}<small>あと${fmt(Math.ceil(c - G.gold))}</small>`) : { own: '習得<small>ずみ</small>', ok: '習得する', seed: '種が<small>足りません</small>', lock: `あと${Math.max(1, D.ART_NEED - C.branchLv(G, D.ARTS.find(a => a.id === id).br))}Lv<small>で解放</small>` }[st]);
  }
  { let hold = 0; const stop = () => { clearTimeout(hold); hold = 0; }, again = ms => { hold = setTimeout(() => { if (D.SK[sel] && act(sel, true)) again(150); }, ms); };
    $('bUp').addEventListener('pointerdown', e => { if (e.button) return; act(sel); stop(); again(420); }); $('bUp').addEventListener('click', e => { if (e.detail === 0) act(sel); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) $('bUp').addEventListener(k, stop); }
  function act(id, quiet) {
    if (mode !== 'barn') return false; const n = nodes[id]; let ok;
    if (D.SK[id]) { ok = C.buy(G, id); if (ok) { Save.trace.up++; Save.step('+' + id); } if (ok) Snd.play('buy', G.lv[id]); } else { ok = C.takeArt(G, id); if (ok) Snd.play('art'); }
    if (ok) { n.classList.remove('hit'); void n.offsetWidth; n.classList.add('hit'); save(); if (small.matches) sel = id; barn(); tip(id); } else if (!quiet) Snd.play('no');
    return ok;
  }
  function info(id) {
    const s = D.SK[id]; let h;
    if (s) {
      const l = G.lv[id], open = C.rowOpen(G, s), lack = D.ROW_NEED[s.row] - C.branchLv(G, s.br), c = C.cost(G, id);
      h = `<h4>${s.name}<small>Lv ${l} / ${s.max}</small></h4><div>${s.desc}</div><div class="ch">${l >= s.max ? s.show(l) : l || !(small.matches || /^まだ/.test(s.show(0))) ? `${s.show(l)}<br>→ <b>${s.show(l + 1)}</b>` : `<b>${s.show(1)}</b>`}</div><div class="c">${!open ? `この枝をあと${lack}Lv上げると解放` : l >= s.max ? 'これ以上は上がりません' : G.gold >= c ? `${fmt(c)} で上げる` : `${fmt(c)}（あと ${fmt(Math.ceil(c - G.gold))}）`}</div>`;
    } else {
      const a = D.ARTS.find(a => a.id === id), st = C.artState(G, id);
      h = `<h4>奥義・${a.name}</h4><div>${a.desc}</div><div class="c">${{ own: '習得ずみ', ok: '奥義の種1つで習得（あとから変更できません）', seed: '奥義の種が足りません。畑の主を収穫すると手に入ります', lock: `この枝をあと${D.ART_NEED - C.branchLv(G, a.br)}Lv上げると解放` }[st]}</div>`;
    }
    return h;
  }
  function tip(id) {
    if (small.matches) return; const T = $('tip'), n = nodes[id]; T.innerHTML = info(id); T.hidden = false; const r = n.getBoundingClientRect(), w = 268, th = T.offsetHeight; let x = r.right + 14; if (x + w > innerWidth - 8) x = r.left - w - 14; T.style.left = Math.max(8, x) + 'px'; T.style.top = Math.max(8, Math.min(innerHeight - th - 8, r.top + r.height / 2 - th / 2)) + 'px';
  }
  function hits(i) { const E = C.effects(G), S = D.STAGES[i], best = Math.max(E.ph, E.hens || E.bees || E.tractor ? E.pf * 1.3 : 0, E.bolt || E.wind || E.stars ? E.pw : 0); return Math.ceil(S.hp * D.RE.hard(G.re.n, i) * 1.3 * E.soft / best); }
  function barn() {
    txt($('gGold'), fmt(G.gold));
    for (const s of D.SKILLS) { const n = nodes[s.id], l = G.lv[s.id], open = C.rowOpen(G, s), max = l >= s.max; cls(n, 'nd' + (l ? ' own' : '') + (max ? ' max' : '') + (!open ? ' lock' : C.canBuy(G, s.id) ? ' ok' : '') + (n.classList.contains('sel') ? ' sel' : '') + (n.classList.contains('hit') ? ' hit' : '')); txt(n.children[1], max ? '最大' : fmt(C.cost(G, s.id))); txt(n.children[2], l); n.children[2].hidden = !l; attr(n, 'aria-label', `${s.name} レベル${l}`); }
    for (const a of D.ARTS) { const n = nodes[a.id], st = C.artState(G, a.id); cls(n, 'nd art' + (st === 'own' ? ' own' : st === 'lock' ? ' lock' : st === 'ok' ? ' ok' : '') + (n.classList.contains('sel') ? ' sel' : '') + (n.classList.contains('hit') ? ' hit' : '')); txt(n.children[1], st === 'own' ? '習得' : '奥義'); n.children[2].hidden = true; attr(n, 'aria-label', '奥義 ' + a.name); }
    document.querySelectorAll('.vine').forEach(v => {
      const b = v.dataset.b, L = C.branchLv(G, b); if (v.$L === L) return; v.$L = L; v.querySelector('h3 small').textContent = 'Lv' + L; const top = [0, ...D.ROW_NEED.slice(1)].filter(x => L >= x).length; const g = v.querySelector('.g'); g.style.clipPath = `inset(${L >= D.ART_NEED && top >= 3 ? (top === 4 ? 0 : 22) : 100 - (L ? [22, 42, 62, 100][top - 1] : 5)}% -20px -20px)`;
      let shown = false; for (const r of [...v.querySelectorAll('.row')].reverse()) { r.querySelector('.need')?.remove(); const need = r.dataset.r === 'art' ? D.ART_NEED : D.ROW_NEED[r.dataset.r]; if (L < need && !shown) { r.insertAdjacentHTML('beforeend', `<span class="need">あと${need - L}Lvで解放</span>`); if (r.dataset.r !== 'art') shown = r.dataset.r !== '2'; } }
    });
    const S = $('gSeeds'); S.classList.toggle('have', G.seeds > 0); if (htm(S, G.bossAt.length || G.seeds ? `<i class="ic" data-ic="seed"></i><span>奥義の種 </span>${G.seeds}` : '')) icons(S);
    $('bReb').hidden = !G.cleared; if (pick > G.open) pick = G.open;
    document.querySelectorAll('.land').forEach((l, i) => {
      const s = D.STAGES[i], open = i <= G.open, done = !!G.bossAt[i], ready = open && C.bossReady(G, i); l.disabled = !open; cls(l, 'land' + (i === pick ? ' on' : '') + (ready ? ' full' : ''));
      htm(l.querySelector('.tx'), !open ? '前の主を収穫すると開く' : `<span>${done ? '主は収穫ずみ' : ready ? '主があらわれた！' : `主まで${(s.quota - G.reaped[i]).toLocaleString()}個`}</span> <span>約${fmt(hits(i))}発でとれる</span>`); l.querySelector('.pg i').style.transform = `scaleX(${open ? Math.min(1, G.reaped[i] / s.quota) : 0})`;
    });
    const rdy = C.bossReady(G, pick), left = G.bossLeft[pick]; $('bBoss').hidden = !rdy; txt($('bBoss'), left < 1 ? `主に再挑戦` : '主に挑む');
    const can = D.SKILLS.some(s => C.canBuy(G, s.id)), artOk = D.ARTS.some(a => C.artState(G, a.id) === 'ok');
    let h = artOk ? '奥義の種があります。つるの先で奥義を選べます。' : rdy ? `${D.STAGES[pick].boss}に挑めます${left < 1 ? `（残り${Math.ceil(left * 100)}%から）` : ''}。勝てば次の畑へ。` : can ? '光っているスキルを買えます。長押しで続けて買えます。' : G.day === 1 ? 'まずは畑へ。一日が終わるとここに戻ります。' : near();
    if (small.matches) {
      const s = D.STAGES[pick]; if (!artOk && !rdy) h = `${s.name}: ${G.bossAt[pick] ? '主は収穫ずみ' : `主まで${(s.quota - G.reaped[pick]).toLocaleString()}個`}・約${fmt(hits(pick))}発でとれる`;
      h = h.replace('つるの先で奥義を選べます', 'いちばん上の段で選べます'); const V = $('vines'), x = tab * V.clientWidth; if (Math.abs(V.scrollLeft - x) > 1) V.scrollLeft = x; tabs(); detail(sel);
    }
    txt($('hint'), h);
    result(); foresee();
  }
  // まだ何も買えないときは、いちばん近いスキルまでの残りを伝える
  function near() { const a = D.SKILLS.filter(s => C.rowOpen(G, s) && G.lv[s.id] < s.max).sort((x, y) => C.cost(G, x.id) - C.cost(G, y.id))[0]; return a ? `「${a.name}」まであと${fmt(Math.max(1, C.cost(G, a.id) - G.gold))}。畑でかせごう。` : `${G.day}日目の朝。次の畑仕事へ。`; }
  // 主の見込み: スキルを買うたびに計算し直す
  let fc = { key: '' };
  function foresee() {
    const i = pick, box = $('fc'), key = i + JSON.stringify([G.lv, G.arts, G.re.n, G.re.bl, G.day]); box.hidden = !!G.bossAt[i]; if (box.hidden) { fc = { key: '' }; return; } if (fc.key === key) return;
    const same = fc.i === i && fc.day === G.day, old = same ? fc.v : null; txt($('fcS'), `主への威力 ${mulT(C.effects(G).bossPow)}`); if (old != null && old >= G.bossLeft[i] * 1.15) { fc.key = key; return; } /* もう勝てる見込みなら計算し直さない */ clearTimeout(fc.tm); const me = fc = { key, i, day: G.day, v: old, tm: 0 }; if (old == null) { box.className = ''; $('fcT').textContent = '主の見込みを計算中'; $('fcB').style.transform = 'scaleX(0)'; }
    let run = null; const step = () => {
      if (fc !== me || mode !== 'barn') { if (fc === me) fc = { key: '' }; return; } if (!run) { run = C.forecast(G, i); Save.step('計算'); } const r = run(6); if (r === null) { me.tm = setTimeout(step, 12); return; } Save.step('計算済');
      const v = me.v = Math.max(r, old || 0), left = G.bossLeft[i], win = v >= left * 1.15, pc = Math.min(99, Math.floor(v / left * 100)); $('fcT').textContent = win ? '主を収穫できそう！' : `主の見込み ${pc}%`; $('fcB').style.transform = `scaleX(${Math.min(1, v / left)})`; box.className = win ? 'win' : ''; if (old != null && v > old) { void box.offsetWidth; box.classList.add('up'); }
    }; me.tm = setTimeout(step, old == null ? 180 : 900); // 連打のあいだは計算しない
  }
  const bindOf = id => D.BINDS.find(b => b.id === id);
  function result() {
    const r = last, bd = G.re.n && !G.cleared && Object.values(G.lv).some(l => l) ? C.binds(G).filter(b => b !== 'art')[0] : null, t = `${G.re.n ? `転生${G.re.n}回目・` : ''}${G.day}日目・${time(G.time)}${bd ? ` <b class="bd">${bindOf(bd).name}</b>` : ''}`; if (!r) { htm($('gRes'), t); return; }
    let s = `${t}<br>きのうは <b>${r.count.toLocaleString()}個</b> 収穫、<b>+${fmt(r.sum)}</b>`; const x = []; if (r.bulk) x.push('まとめ売り ' + fmt(r.bulk)); if (r.interest) x.push('利息 ' + fmt(r.interest)); if (x.length) s += `（うち${x.join('・')}）`;
    if (r.boss === 'lose') s += `。${D.STAGES[r.stage].boss}は残り${Math.ceil(r.left * 100)}%、次は${Math.ceil(r.carry * 100)}%から`; if (r.boss === 'win') s += `。${D.STAGES[r.stage].boss}を収穫！`; htm($('gRes'), s);
  }
  function toBarn() { show('barn'); barn(); $('vines').scrollTop = 1e4; /* 低い画面でも、最初に買う下の段から見せる */ Snd.song(pick); }

  // ---- 一日 ----
  function go(boss) { if (mode !== 'barn') return; G.stage = pick; save(true); shape(); day = new C.Day(G, pick, boss); stick = V.stick = null; aimN = hudT = 0; V.begin(day); acc = 0; down = false; show('day'); Snd.play('go'); Snd.song(pick, boss ? 1.14 : 1); V.say(boss ? D.STAGES[pick].boss + 'があらわれた！' : `${G.day}日目`, { size: boss ? 76 : 64, life: 1.3 }); $('hBoss').hidden = !boss; if (boss) V.say('収穫した実が主に当たる！ 光る急所もねらおう', { size: 38, y: 800, life: 3 }); else if (G.day === 1) V.say(touch ? '指をすべらせて歩く・刈るのは自動' : '押しっぱなしで刈る・WASDで歩く', { size: 42, y: 800, life: 4.5 }); }
  function endDay() {
    last = day.finish(); pick = last.boss === 'win' ? Math.min(4, G.open) : pick; save(true); Snd.play('end'); duskT = 0; const w = last.boss; show('dusk');
    $('dusk').querySelector('h2').textContent = w === 'win' ? D.STAGES[last.stage].boss + 'を収穫！' : w === 'lose' ? `${D.STAGES[last.stage].boss} 残り${Math.ceil(last.left * 100)}%` : '日が暮れた';
    $('dusk').querySelector('.n').textContent = '+' + fmt(last.sum); $('dusk').querySelector('.s').textContent = `${last.count.toLocaleString()}個を収穫・最大${last.maxCombo.toLocaleString()}コンボ` + (w === 'win' && last.stage < 4 ? '・奥義の種を手に入れた' : '');
  }
  function leaveDusk() { if (mode !== 'dusk' || duskT < .35) return; if (G.cleared && !G.seen) return ending(); toBarn(); V.drop(); }
  function hud() {
    const E = day.E, left = Math.max(0, day.len - day.t); txt($('hGold'), fmt(G.gold + (mode === 'dusk' ? 0 : day.gold)));
    const cb = day.combo; txt($('hCombo'), cb > 4 ? `${cb.toLocaleString()}コンボ 売値+${Math.round((day.comboMul() - 1) * 100)}%` : '');
    $('hTime').firstElementChild.style.transform = `scaleX(${left / day.len})`; txt($('hTime').lastElementChild, `のこり ${Math.ceil(left)}秒` + (E.dusk && left < 12 ? '・夕市 2.5倍' : E.season > 1 ? `・旬は${D.CROP_NAME[day.season]}` : ''));
    const f = day.fever > 0; $('hFever').classList.toggle('on', f); $('hFever').firstElementChild.style.transform = `scaleX(${f ? day.fever / E.fever : Math.min(1, day.gauge)})`; txt($('hFever').lastElementChild, f ? '大豊作タイム！' : '大豊作ゲージ');
    if (day.boss) { const B = day.boss; $('hBoss').firstElementChild.style.transform = `scaleX(${Math.max(0, B.hp / B.max)})`; txt($('hBoss').lastElementChild, `${day.S.boss} ${Math.ceil(B.hp / B.max * 100)}%`); }
  }

  // ---- 終わり ----
  const RANK = [[35, '伝説の農家'], [50, '大名人'], [70, '名人'], [100, '一人前の農家'], [1e9, '見習い卒業']];
  function ending() {
    G.seen = true; const first = !meta.clears; meta.clears++; const bk = G.re.n ? 'bestRe' : 'best', isBest = meta[bk] == null || G.time < meta[bk]; if (isBest) meta[bk] = G.time; const got = C.pay(G), n1 = G.re.n + 1, bv = 2 ** (G.re.bl.val || 0), bp = 1.8 ** (G.re.bl.pow || 0); const bs = C.binds(G), lvAll = D.SKILLS.reduce((a, s) => a + G.lv[s.id], 0), rec = meta.bind ||= {}, fresh = bs.filter(b => rec[b] == null), lvBest = meta.minLv == null || lvAll < meta.minLv; for (const b of bs) rec[b] = rec[b] == null ? G.time : Math.min(rec[b], G.time); if (lvBest) meta.minLv = lvAll; meta.runs.unshift({ t: Math.round(G.time), d: G.day - 1, h: G.heir, a: G.arts }); meta.runs.length = Math.min(8, meta.runs.length); Save.putMeta(); save(true); show('end'); V.drop(); startDemo(4); Snd.play('win'); Snd.song(4);
    const sum = Object.values(G.src).reduce((a, b) => a + b, 0) || 1, rows = [['h', '手で刈った'], ['f', 'なかま'], ['w', 'おてんき'], ['b', 'はじけた']], lv = D.BRANCHES.map(b => [b, C.branchLv(G, b.id)]), mx = Math.max(...lv.map(x => x[1]), 1);
    $('endBox').innerHTML = `<h2>5つの畑、まるごと大収穫！</h2><div class="top"><div class="time">${jpTime(G.time)}</div><div><div class="rank">${RANK.find(r => G.time / 60 <= r[0])[1]}</div>${isBest && (!first || G.re.n) ? '最速記録を更新' : `最速 ${jpTime(meta[bk])}`}<br>${G.day - 1}日・${G.total.toLocaleString()}個を収穫</div></div>${bs.length ? `<div class="bs">${bs.map(b => `<span><i class="ic" data-ic="${bindOf(b).icon}"></i>${bindOf(b).name}${fresh.includes(b) ? '<em>はじめて達成</em>' : ''}</span>`).join('')}</div>` : ''}
      <div class="cols"><div><h3>売上の内訳</h3>${rows.map(([k, n]) => { const v = (G.src[k] || 0) / sum; return `<div class="ln"><span>${n}</span><u style="width:${Math.max(1, v * 100)}%;background:${colors[k]}"></u><span>${Math.round(v * 100)}%</span></div>`; }).join('')}</div>
      <div><h3>育てた枝（スキル合計Lv${lvAll}${lvBest && !first ? '・最少記録' : ''}）</h3>${lv.map(([b, l]) => `<div class="ln"><span>${b.name}</span><u style="width:${Math.max(1, l / mx * 100)}%;background:${b.color}"></u><span>Lv${l}</span></div>`).join('')}</div>
      <div><h3>主を収穫した時間</h3>${G.bossAt.map((b, i) => `<div class="ln"><span>${D.STAGES[i].name}</span><span>${b.day}日目</span><span>${time(b.time)}</span></div>`).join('')}</div>
      <div><h3>選んだ奥義</h3><div class="ar">${G.arts.map(a => `<i class="ic" data-ic="${a}"></i>${D.ARTS.find(x => x.id === a).name}`).join('') || 'なし（奥義なしクリア！）'}</div></div></div>
      <div class="un"><i class="ic" data-ic="starfruit"></i><div><b>ごほうび: 豊穣の星 ${got}個${n1 > 1 ? '' : '・「転生」が開きました'}</b><br>転生すると、次の周はずっと 売値${mulT(D.RE.val(n1) * bv)}・威力${mulT(D.RE.pow(n1) * bp)}・育つ速さ${mulT(D.RE.grow(n1))}。星でさらに強くなれます。</div></div><div class="btns"><button type="button" id="eRe">転生へ進む</button><button type="button" id="eGo">この畑を続ける</button></div>`;
    icons($('endBox')); $('eRe').onclick = () => rebirth(); $('eGo').onclick = () => { V.drop(); demo = null; toBarn(); };
  }

  // ---- 転生 ----
  const mulT = v => '×' + (v < 10 ? +v.toFixed(2) : fmt(v));
  let keep = [], keepCap = 0, heirR = '', rebG = null; // rebG: いま転生の準備をしている畑。選んだ内容は、描き直しても納屋に戻っても残す
  function rebirth() {
    if (!G || !G.cleared) return; C.pay(G); save(); if (rebG !== G) { rebG = G; keep = []; keepCap = 0; heirR = G.heir; } keep = keep.filter(a => G.arts.includes(a));
    if (mode !== 'reb') { show('reb'); if (!demo) { V.drop(); startDemo(4); } Snd.song(4); }
    const R = G.re, B = id => R.bl[id] || 0, n = R.n + 1, cap = B('art'); if (keep.length > cap) keep.length = cap; if (cap > keepCap) for (const a of G.arts) if (keep.length < cap && !keep.includes(a)) keep.push(a); keepCap = cap; // はじめだけ自動で選ぶ。外した奥義は勝手に戻さない
    const now = [D.RE.val(R.n) * 2 ** B('val'), D.RE.pow(R.n) * 1.8 ** B('pow'), D.RE.grow(R.n)], nx = [D.RE.val(n) * 2 ** B('val'), D.RE.pow(n) * 1.8 ** B('pow'), D.RE.grow(n)];
    $('rebBox').innerHTML = `<div class="rt"><h2>${n}回目の転生</h2><div class="st"><i class="ic" data-ic="starfruit"></i>星 ${R.star}</div></div>
      <div class="ml">${['売値', '威力', '育つ速さ'].map((t, i) => `<div><span>${t}</span><small>${mulT(now[i])} →</small><b>${mulT(nx[i])}</b></div>`).join('')}</div>
      <p>スキルとお金は最初からになり、上の倍率とご利益はずっと残ります。夏の畑から先は、作物も手ごわくなります。重ねるほど、しぼった育て方でも主を倒せるようになります。</p>
      <h3>育った状態で始めるスキル（家宝をひとつ選ぶ）</h3><div class="kp hr">${D.HEIR.map(h => { const two = D.SKILLS.filter(s => s.br === h.id && s.row === 0); return `<button type="button" data-h="${h.id}" aria-pressed="${h.id === heirR}" class="${h.id === heirR ? 'on' : ''}"><b>${h.name}</b><span>${two.map(s => `<i class="ic" data-ic="${s.id}"></i>`).join('')}${two.length ? 'Lv2から' : 'なし'}</span></button>`; }).join('')}</div><p>${D.HEIR.find(h => h.id === heirR).desc}</p>
      <h3>星でご利益を授かる</h3><div class="bl">${D.BLESS.map(b => { const l = B(b.id), max = l >= b.max, c = D.blessCost(b, l), ok = !max && R.star >= c; return `<button type="button" id="bl_${b.id}" data-b="${b.id}" class="${max ? 'max' : ok ? 'ok' : ''}" ${ok ? '' : 'aria-disabled="true"'}><i class="ic" data-ic="${b.icon}"></i><strong>${b.name}</strong><span>${b.desc}</span><em>${l ? b.show(l) : 'なし'}${max ? '' : ` → ${b.show(l + 1)}`}</em><b>${max ? '最大' : `星${c}`}</b></button>`; }).join('')}</div>
      ${cap ? `<h3>引き継ぐ奥義（${cap}つまで。もう一度押すと外れます）</h3><div class="kp">${G.arts.map(a => `<button type="button" data-a="${a}" aria-pressed="${keep.includes(a)}" class="${keep.includes(a) ? 'on' : ''}"><i class="ic" data-ic="${a}"></i>${D.ARTS.find(x => x.id === a).name}</button>`).join('')}</div>` : ''}
      <h3>縛りの記録</h3><p>その条件でクリアすると、自動で記録されます。家宝と引き継いだ奥義も数えます。最少スキル: 合計Lv${meta.minLv ?? '—'}</p><div class="bd">${D.BINDS.map(b => { const t = (meta.bind || {})[b.id]; return `<div class="${t != null ? 'on' : ''}"><i class="ic" data-ic="${b.icon}"></i><strong>${b.name}</strong><span>${b.desc}</span><em>${t != null ? '最速 ' + jpTime(t) : 'まだ'}</em></div>`; }).join('')}</div>
      <div class="btns"><button type="button" id="rGo">転生する</button><button type="button" id="rBack">まだ続ける</button></div>`;
    const box = $('rebBox'); icons(box);
    box.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { if (C.bless(G, b.dataset.b)) { Snd.play('art'); save(); rebirth(); $('bl_' + b.dataset.b).classList.add('hit'); } else Snd.play('no'); });
    box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = b.dataset.a; keep = keep.includes(a) ? keep.filter(x => x !== a) : [a, ...keep].slice(0, cap); Snd.play('hover'); rebirth(); });
    box.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { heirR = b.dataset.h; Snd.play('hover'); rebirth(); });
    $('rBack').onclick = () => { demo = null; V.drop(); toBarn(); };
    $('rGo').onclick = () => { G = C.reborn(G, heirR, keep); keep = []; last = null; pick = 0; demo = null; V.drop(); save(); show('barn'); barn(); go(false); V.rebirth(G.re.n); };
  }

  // ---- タイトル ----
  function startDemo(s) { const H = C.newGame(); Object.assign(H.lv, { b1: 10, b2: 6, b4: 5, b5: 4, b6: 6, h1: 9 + 4 * s, h2: 4, h3: 3, h6: 2, f1: 7, f4: 3, f5: 2, f2: 9 + 4 * s, w2: 9 + 4 * s, w1: 4, w4: 3, w8: s === 4 ? 3 : 0 }); if (s === 4) H.arts = ['W2']; demo = { H, s, think: 0, tx: D.M.W / 2, ty: 500 }; shape(); demo.day = day = new C.Day(H, s, false); day.len = 1e9; V.begin(day); }
  const read = Save.read;
  function title() { heir = ''; /* 家宝は毎回「なし」から選び直す */ show('title'); startDemo(Math.floor(Math.random() * 5)); G = null; Save.active = -1; slots(); heirs(); record(); }
  function record() { $('rec').textContent = meta.clears ? `クリア ${meta.clears}回・最速 ${meta.best != null ? jpTime(meta.best) : '―'}${meta.bestRe != null ? `・転生後の最速 ${jpTime(meta.bestRe)}` : ''}` : '5つの畑の「主」を収穫すればクリア。はじめてなら1時間ほど。'; }
  function slots() {
    $('slots').innerHTML = [...Array(SLOTS).keys()].map(n => { const s = read(n), g = s && s.G; return `<button type="button" id="slot${n + 1}" data-n="${n}" aria-pressed="${n === slot}" class="${n === slot ? 'on' : ''}${g ? '' : ' free'}"><b>${n + 1}</b>${g ? `<i class="ic" data-ic="${D.STAGES[g.open].crops[3]}"></i><span>${g.cleared ? 'クリア' : D.STAGES[g.open].name}</span>${g.re && g.re.n ? `<small class="re">転生${g.re.n}</small>` : ''}<small>${g.day}日目</small><small>${time(g.time)}</small>` : '<span>空き</span>'}</button>`; }).join('');
    icons($('slots')); $('slots').querySelectorAll('button').forEach(b => b.onclick = () => { slot = +b.dataset.n; Snd.play('hover'); slots(); $('slot' + (slot + 1)).focus({ preventScroll: true }); });
    const has = !!read(slot); $('bCont').hidden = $('bDel').hidden = !has; $('bNew').textContent = has ? '最初から' : 'はじめる'; for (const b of ['bCont', 'bNew', 'bDel']) $(b).disabled = Save.state === 'wait'; sure = ''; $('sure').hidden = true;
  }
  // 消える操作は、同じボタンを2回押したときだけ実行する
  function confirmed(what) { if (!read(slot) || sure === what) return true; sure = what; $('sure').textContent = `スロット${slot + 1}の畑は消えます。` + (what === 'new' ? 'もう一度「最初から」を押すと、新しく始めます。' : 'もう一度「消す」を押すと、空きにします。'); $('sure').hidden = false; return false; }
  const useSlot = () => { Save.active = opt.slot = slot; Save.putOpt(); $('slotNo').textContent = slot + 1; saying(); };
  function heirs() { const H = $('heir'); if (!meta.clears) { H.innerHTML = ''; return; } H.innerHTML = `<div>クリア特典の家宝（新しく始めるときだけ・なしでも可）</div><div class="hs">${D.HEIR.map(h => `<button type="button" data-h="${h.id}" class="${h.id === heir ? 'on' : ''}">${h.name}</button>`).join('')}</div><p>${D.HEIR.find(h => h.id === heir).desc}</p>`; H.querySelectorAll('button').forEach(b => b.onclick = () => { heir = b.dataset.h; heirs(); }); }
  $('bDel').onclick = () => { if (!confirmed('del')) return; Save.del(slot); slots(); };
  $('bNew').onclick = () => { if (!confirmed('new')) return; Snd.start(); useSlot(); G = C.newGame(meta.clears ? heir : ''); last = null; pick = 0; demo = null; V.drop(); save(); show('barn'); barn(); go(false); };
  $('bCont').onclick = () => { if (!read(slot)) return; Snd.start(); useSlot(); resume(); };
  function resume() { const s = read(slot), base = C.newGame(s.G.heir); G = Object.assign(base, s.G, { lv: Object.assign(base.lv, s.G.lv) }); C.migrate(G, s.G.v); last = s.last; pick = s.pick || 0; demo = null; V.drop(); if (G.cleared && !G.seen) ending(); else toBarn(); }
  $('bReb').onclick = () => rebirth(); $('bGo').onclick = () => go(false); $('bBoss').onclick = () => go(true); $('dusk').onclick = leaveDusk; $('bEnd').onclick = e => { if (mode === 'day' && !(day.boss && day.boss.down)) { day.over = true; } e.currentTarget.blur(); };
  const pause = p => { paused = p; stick = V.stick = null; $('menu').hidden = !p; down = false; for (const k in keys) keys[k] = 0; Snd.hush(p); }; $('bMenu').onclick = $('bMenu2').onclick = e => { e.currentTarget.blur(); pause(true); }; $('bBack').onclick = () => pause(false); $('bQuit').onclick = () => { pause(false); save(true); demo = null; title(); };
  const apply = () => { Snd.se = opt.se; Snd.bg = opt.bg; Snd.vol(); V.shake = opt.shake; const eco = touch && !opt.smooth; if (V.eco !== eco) { V.eco = Snd.eco = eco; V.q = 1; V.size(); } };
  const knobs = () => { $('vSe').value = opt.se; $('vBg').value = opt.bg; $('oShake').checked = opt.shake; $('oAuto').checked = opt.auto; $('oSmooth').checked = !!opt.smooth; }, tune = () => { apply(); Save.putOpt(); };
  knobs(); $('vSe').oninput = e => { opt.se = +e.target.value; tune(); }; $('vBg').oninput = e => { opt.bg = +e.target.value; tune(); }; $('oShake').onchange = e => { opt.shake = e.target.checked; tune(); }; $('oAuto').onchange = e => { opt.auto = e.target.checked; tune(); }; $('oSmooth').onchange = e => { opt.smooth = e.target.checked; tune(); };

  // ---- 保存のようす ----
  const SAY = {
    here: 'このブラウザに自動で保存します。', wait: 'セーブを確認しています…', ok: 'Claudeのアカウントに自動で保存します。閉じても消えず、別の端末でも続きから遊べます。',
    late: 'アカウントのセーブにまだつながりません。つながるまでは、この端末だけに保存します。', local: 'この端末だけに保存中です。閉じると消えることがあります。Claudeにログインして開くと、アカウントに保存できます。', err: 'アカウントに保存できていません。通信を確かめてください。自動でやり直しています。',
  };
  function saying() { const s = Save.state, bad = s === 'late' || s === 'local' || s === 'err', t = Save.held ? '空きスロットがないため、この畑はこの端末だけに保存中です。空きを作って開き直すと、アカウントにも保存されます。' : SAY[s]; for (const i of ['sync', 'sync2']) { $(i).textContent = t; $(i).className = bad || Save.held ? 'bad' : ''; } $('unsaved').hidden = s !== 'err' && s !== 'local'; $('unsaved').textContent = s === 'err' ? '未保存' : 'この端末だけ'; }
  Save.on.state = () => { saying(); if (mode === 'title') slots(); };
  Save.on.change = first => { if (first) { knobs(); apply(); if (mode === 'title' && (Save.blank || !read(slot))) slot = Math.max(0, Save.newest()); } saying(); if (mode === 'title') { slots(); heirs(); record(); } };
  Save.on.takeover = () => { pause(false); resume(); $('hint').textContent = '別の端末で進めた続きを読み込みました。'; };
  Save.on.move = n => { slot = n; useSlot(); $('hint').textContent = `アカウントに別のセーブがあったため、この畑はスロット${n + 1}に移しました。`; };

  // ---- 入力 ---- (日本語入力がオンでも動くよう e.code を使う)
  addEventListener('keydown', e => { if (/^Key[WASD]$/.test(e.code)) keys[e.code] = 1; }); addEventListener('keyup', e => { keys[e.code] = 0; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = 0; down = false; }); addEventListener('contextmenu', e => e.preventDefault());
  const aim = e => { [inp.mx, inp.my] = V.world(e.clientX, e.clientY); }; addEventListener('pointermove', e => { if (stick && e.pointerId === stick.id) drag(e); else if (!touch) aim(e); });
  addEventListener('pointerdown', e => hand(e.pointerType !== 'mouse'), true); hand(touch); addEventListener('pointerup', () => { if (!paused && !side.matches) Snd.wake(); }, true);
  // 触れた場所を中心に、すべらせた向きへ歩く。指が遠くへ行ったら中心もついてくるので、すぐ切り返せる
  const drag = e => { const s = stick; s.x = e.clientX; s.y = e.clientY; const x = s.x - s.x0, y = s.y - s.y0, L = Math.hypot(x, y); if (L > 46) { s.x0 = s.x - x / L * 46; s.y0 = s.y - y / L * 46; } };
  $('cv').addEventListener('pointerdown', e => { if (touch) { if (mode === 'day' && !stick) stick = V.stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; } else { aim(e); down = true; } });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { down = false; if (stick && stick.id === e.pointerId) stick = V.stick = null; });
  small.addEventListener('change', () => { $('tip').hidden = true; if (mode === 'barn') barn(); }); side.addEventListener('change', () => { stick = V.stick = null; Snd.hush(side.matches || paused); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'day') pause(true); else if (!paused) Snd.hush(document.hidden); });

  function bot(q, dt) { const d = q.day, m = d.me; q.think -= dt; if (q.think <= 0) { q.think = .5; const p = d.ripeNear(m.x + Math.random() * 500 - 250, m.y + Math.random() * 300 - 150, 20); if (p) { q.tx = p.x; q.ty = p.y; } } const x = q.tx - m.x, y = q.ty - m.y, L = Math.hypot(x, y); return { dx: L > 40 ? x / L : 0, dy: L > 40 ? y / L : 0, mx: q.tx, my: q.ty, swing: true }; }
  function frame(now) {
    requestAnimationFrame(frame); if (V.eco && now - prev < 28) return; /* 省電力: 1秒30コマ。畑の計算は60刻みのまま */ const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; if (paused || document.hidden || side.matches) return; clock += dt;
    if (G && (mode === 'day' || mode === 'dusk' || mode === 'barn') && !G.cleared) G.time += dt;
    if (mode === 'barn') { const m = G.time | 0; if (m !== barn.t) { barn.t = m; result(); } return; }
    if (!day) return;
    if (mode === 'day') { inp.dx = (keys.KeyD || 0) - (keys.KeyA || 0); inp.dy = (keys.KeyS || 0) - (keys.KeyW || 0); if (!touch) inp.swing = down || opt.auto; /* スマホの鎌は autoAim が決める。ここで毎コマ戻すと、振れるのが0.1秒ごとになり「鎌の速さ」が効かない段階が出る */ if (touch) { if (stick) { const x = stick.x - stick.x0, y = stick.y - stick.y0, L = Math.hypot(x, y); if (L > 9) { inp.dx = x / L; inp.dy = y / L; } } } }
    if (mode !== 'dusk') { const i = demo ? bot(demo, dt) : inp; acc += dt; while (acc > 1 / 60) { if (touch && !demo && --aimN <= 0) { aimN = 6; day.autoAim(inp); } day.step(1 / 60, i); acc -= 1 / 60; } /* 照準も計算の刻みに合わせ、コマ数で収穫量が変わらないようにする */ }
    V.events(day.ev); V.mark = mode === 'day'; V.draw(dt, mode === 'day' && inp, clock);
    if (mode === 'day') { if ((hudT -= dt) <= 0 || day.over) { hudT = .1; hud(); } if (day.over) endDay(); } else if (mode === 'dusk') { duskT += dt; if (duskT > (last.boss ? 3.2 : 2.1)) leaveDusk(); }
  }
  document.documentElement.style.setProperty('--aim', `url("data:image/svg+xml,${encodeURIComponent(V.cursor(40))}") 20 20, crosshair`);
  Art.load(); V.init($('cv')); build(); Art.keep(); apply(); title(); saying(); Save.start(); requestAnimationFrame(frame);
  window.__game = { get G() { return G; }, set G(g) { G = g; }, get day() { return day; }, get mode() { return mode; }, barn, toBarn, go, inp, set pick(v) { pick = v; }, end: () => { day.over = true; } };
}
